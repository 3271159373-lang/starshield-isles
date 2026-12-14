const W=1280,H=720,T=52,ROWS=32,BASE=12,STEP=1/60,PI=Math.PI;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const lerp=(a,b,f)=>a+(b-a)*f;
const center=i=>(i+.5)*T;
const cell=x=>Math.floor(x/T);
const zones=[
  {title:'风铃草原',land:'meadow',boss:'苔岩巨像',stone:'翠叶星',color:'#84f9a1',width:142,health:210},
  {title:'蓝晶矿坑',land:'world',boss:'果冻王',stone:'潮汐星',color:'#64e0ff',width:166,health:335},
  {title:'余烬要塞',land:'lava',boss:'赤焰龙',stone:'余烬星',color:'#ffa169',width:192,health:480}
];
const storageKey='starShield.shatteredIsles.1';
const DIRT=1,ROCK=2,ORE=3,BOARD=4,BRICK=5,EMBER=6,BEDROCK=7;
const tileNames=['','泥土','岩石','蓝水晶','木板','石砖','辉烬矿','基岩'];
let save=null,zone,area,world,hero,scene,progress;
let page='title',previousPage='title',tool='combat',blueprint=BOARD,bookPage=0;
let wallTime=0,buttons=[],hover=null,held=new Map(),pulses=new Set(),pointer=null;
let saveError=false,dirty=false,saveTimer=0,mutedMusic=false;
const coarse=window.matchMedia('(pointer: coarse)').matches;
function freshSave(){
  return {
    version:1,seed:Math.floor(Math.random()*10000000),index:0,cycle:1,perks:[],
    levels:{sword:0,armor:0,shield:0,pick:0},coins:0,ore:0,blocks:12,potions:3,
    zones:zones.map(()=>({edits:{},opened:[],defeated:[],fires:[0],checkpoint:0,clear:false,
      collected:[],lamps:[],furthest:0})),
    position:null,stats:{kills:0,breaks:0,built:0,deaths:0,parries:0,seconds:0}
  };
}
function readProgress(){
  try{
    const saved=JSON.parse(localStorage.getItem(storageKey));
    if(saved&&saved.version===1&&saved.zones&&saved.zones.length===3&&zones[saved.index]){
      save=saved;save.cycle=save.cycle||1;save.perks=save.perks||[];
    }
    const settings=JSON.parse(localStorage.getItem(storageKey+'.sound')||'{}');
    muted=!!settings.muted;mutedMusic=!!settings.mutedMusic;
  }catch{saveError=true}
}
function writeProgress(){
  if(!save||!scene)return;
  if(hero.hp<=0||scene.boss){
    save.position=null;
  }else{
    save.position={x:hero.x,y:hero.y,hp:hero.hp,energy:hero.energy};
  }
  try{
    localStorage.setItem(storageKey,JSON.stringify(save));
    saveError=false;
  }catch{saveError=true}
  dirty=false;saveTimer=0;
}
function storeSettings(){
  try{localStorage.setItem(storageKey+'.sound',JSON.stringify({muted,mutedMusic}))}catch{saveError=true}
}
function hash(x,y,s=save.seed){
  let v=Math.imul(x+233,1779033703)^Math.imul(y+789,12345391)^s;
  v=Math.imul(v^(v>>>16),0x45d9f3b);
  return ((v^(v>>>16))>>>0)/4294967296;
}
function makeIsland(index,data){
  const width=zones[index].width,last=width-25;
  const depth=Array(width).fill(BASE);
  const map=Array.from({length:ROWS},()=>Array(width).fill(0));
  const mid=Math.floor(width*.45),sky=last-20;
  const fires=[5,mid,last-5];
  const chests=[
    {i:27,j:BASE-1},{i:47,j:BASE+7},{i:sky,j:BASE-6},
    {i:mid+13,j:BASE+13}
  ];
  if(index===1){
    chests[0]={i:27,j:BASE+2};
    chests[2]={i:sky+1,j:BASE+6};
    chests[3]={i:mid+23,j:BASE+12};
  }else if(index===2){
    chests[0]={i:27,j:BASE-4};
    chests[1]={i:47,j:BASE+5};
    chests[2]={i:sky-3,j:BASE-8};
  }
  // The main road always connects the camps. The seed changes the side valleys and ore veins.
  for(let x=17;x<last-9;x++){
    const ridge=Math.floor(2.3*Math.sin(x*.17+index)+1.6*Math.sin(x*.093));
    depth[x]=BASE+clamp(ridge,-3,3);
  }
  for(const [i,n,h] of [[27,6,BASE-1],[44,9,BASE],[mid,5,BASE],[sky,8,BASE],[last-5,6,BASE]]){
    for(let x=i-n;x<=i+n;x++)depth[x]=h;
  }
  for(let x=1;x<width;x++)depth[x]=clamp(depth[x],depth[x-1]-2,depth[x-1]+2);
  for(let x=last-10;x<width;x++)depth[x]=BASE;
  for(let x=mid+5;x<=mid+13;x++)depth[x]=BASE;
  for(let x=0;x<width;x++){
    for(let j=depth[x];j<ROWS;j++){
      const chance=hash(x,j,index*8754+save.seed);
      let tile=index===0&&j<depth[x]+4?DIRT:ROCK;
      if(j>depth[x] && chance<.109)tile=ORE;
      if(j>depth[x]+5 && chance>.951)tile=EMBER;
      if(j===ROWS-1||(x>=last-7&&j===BASE)||(x<9&&j===BASE))tile=BEDROCK;
      map[j][x]=tile;
    }
  }
  function carve(i,j,rx,ry){
    for(let x=i-rx;x<=i+rx;x++){
      for(let y=j-ry;y<=j+ry;y++){
        if(((x-i)/rx)**2+((y-j)/ry)**2<=1&&map[y]&&map[y][x]!==BEDROCK)map[y][x]=0;
      }
    }
  }
  for(let i=16;i<last-3;i+=16)carve(i,24+Math.floor(hash(i,2)*3),6,3);
  carve(46,16,8,3);carve(mid+13,22,8,4);
  for(const [x,stop] of [[40,18],[mid+8,24]]){
    for(let y=depth[x]-1;y<=stop;y++)for(let dx=0;dx<3;dx++)map[y][x+dx]=0;
    for(let y=depth[x]+2;y<=stop;y+=3)map[y][x]=BOARD;
    map[stop][x+1]=ORE;
  }
  for(let x=sky-11;x<=sky-8;x++)map[BASE-3][x]=BOARD;
  for(let x=sky-5;x<=sky+5;x++)map[BASE-6][x]=index===0?DIRT:ROCK;
  for(let x=sky+7;x<=sky+9;x++)map[BASE-3][x]=BOARD;
  for(const x of [12,13,14,33,53,mid-5,mid+5,sky+8,last-9]){
    map[depth[x]-1][x]=ORE;
    if(x===13||x===53)map[depth[x]-2][x]=ORE;
  }
  const ruins=[];
  function bridge(a,b,row,tile=BRICK){
    for(let i=a;i<=b;i++)map[row][i]=tile;
  }
  function tunnel(a,b,floor,h){
    for(let i=a;i<=b;i++){
      for(let j=floor-h;j<floor;j++)map[j][i]=0;
      map[floor][i]=ROCK;
    }
  }
  if(index===1){
    // Two joined mine galleries. Shaft entrances and stairs are always reachable.
    tunnel(21,33,14,6);bridge(23,31,9,BOARD);
    tunnel(33,60,19,4);bridge(35,38,12,ROCK);
    for(let j=12;j<19;j++)for(let i=57;i<=59;i++)map[j][i]=0;
    bridge(56,57,17);bridge(59,60,14,BOARD);
    for(let x=mid+11;x<sky-6;x+=9){
      const h=8+(x%4);
      bridge(x,x+5,h,ROCK);
      map[h-1][x+2]=ORE;
    }
    tunnel(mid+10,sky+7,24,4);
    tunnel(sky-9,sky+8,18,4);
    for(const i of [sky-8,sky+6]){
      for(let j=12;j<18;j++)for(let dx=0;dx<3;dx++)map[j][i+dx]=0;
      bridge(i,i+1,15,BOARD);
    }
    for(const i of [34,50,mid+14,mid+26,sky-6,sky+5])
      ruins.push({i,j:i<mid?19:i<sky-6?24:18});
  }else if(index===2){
    // Ruined ramparts high over the furnace. Two routes under the suspended walkways.
    bridge(21,23,10);bridge(24,30,8);bridge(31,33,10);
    tunnel(41,54,17,4);bridge(45,48,14,ORE);
    for(let i=mid+19;i<sky-14;i++){
      for(let j=8;j<20;j++)map[j][i]=0;
      map[20][i]=ROCK;
    }
    for(let i=mid+17;i<sky-13;i+=7){
      bridge(i,i+3,10+(i%5));
      bridge(i+2,i+5,17,BOARD);
      map[19][i+3]=EMBER;
    }
    bridge(sky-12,sky-9,9);bridge(sky-8,sky-5,6);bridge(sky-4,sky+2,4);
    for(const i of [19,33,56,71,mid-11,sky-12,sky+11])ruins.push({i,j:depth[i]});
  }
  // The lift joins the deepest tunnels to the arena checkpoint above.
  for(let x=last-5;x<=last-2;x++)for(let j=BASE+1;j<ROWS-1;j++)map[j][x]=0;
  const scenery=[],mobs=[],coins=[],hazards=[];
  const safeCells=new Set();
  for(const {i,j} of chests){
    for(let x=i-1;x<=i+1;x++){
      map[j][x]=BEDROCK;
      for(let y=j-3;y<j;y++)map[y][x]=0;
      safeCells.add((j-1)*width+x);
    }
  }
  for(const i of fires){
    for(let dx=-1;dx<=1;dx++)map[BASE][i+dx]=BEDROCK;
  }
  for(const i of [37,mid+5,sky-10,last-8]){
    if(!map[depth[i]][i]||map[depth[i]-1][i])continue;
    hazards.push({i,j:depth[i]});
  }
  let previousTree=6;
  for(let i=11;i<last-7;i++){
    if(i===40||i===41||i===42)continue;
    if(map[depth[i]-1][i]||!map[depth[i]][i])continue;
    if(hash(i,18)<.16&&index===0&&i-previousTree>6){
      scenery.push({i,j:depth[i],id:5,size:178+hash(i,28)*82});
      previousTree=i;
    }
    else if(hash(i,6)<.24)scenery.push({i,j:depth[i],id:index===0?6:12,size:37+hash(i,3)*26});
  }
  for(const i of [10,39,mid+6,last-7]){
    scenery.push({i,j:depth[i],id:9,size:65});
  }
  for(const i of [15,30,54,mid+15,sky+3,last-13]){
    for(let k=0;k<4;k++){
      const x=center(i+k),y=depth[i+k]*T-62-Math.sin(k*PI/3)*77;
      coins.push({x,y});
    }
  }
  for(let i=0;i<coins.length;i++)coins[i].got=data.collected.includes(i);
  function enemy(x,y,type){
    const id=mobs.length;
    const hp=Math.round(([29,25,35,32][type]+index*10)*difficulty());
    const flying=type===1||type===3;
    mobs.push({id,type,x,y,home:x,base:y,flying,dead:data.defeated.includes(id),
      hp,max:hp,vx:0,vy:0,dir:-1,cd:1+hash(id,index),flash:0,wind:0,stun:0,ground:false});
  }
  for(let i=18,k=0;i<last-6;i+=7+Math.floor(hash(i,index)*4),k++){
    if(fires.some(f=>Math.abs(f-i)<4))continue;
    const types=[[0,2,1,0,2],[1,2,0,1,3],[3,1,3,2,0]][index];
    const id=types[k%types.length];
    enemy(center(i),depth[i]*T-((id===1||id===3)?114:4),id);
  }
  enemy(center(44),17*T,1);enemy(center(mid+11),23*T,index===2?3:1);
  for(const [key,id] of Object.entries(data.edits)){
    const i=key%width,j=Math.floor(key/width);
    if(map[j]&&map[j][i]!==BEDROCK)map[j][i]=id;
  }
  return {map,width,last,depth,mid,sky,coins,chests,scenery,mobs,hazards,fires,safeCells,ruins};
}
function difficulty(){return 1+(save.cycle-1)*.58}
function perkLevel(id){return save.perks.filter(key=>key===id).length}
function newCycle(){
  const previous=save;
  save=freshSave();save.levels=previous.levels;save.stats=previous.stats;
  save.perks=previous.perks;save.cycle=previous.cycle+1;
  save.ore=previous.ore;save.coins=previous.coins;save.blocks=previous.blocks;
  save.potions=Math.max(previous.potions,3);
  loadIsland(0);sound('charge');
}
function block(i,j){
  if(i<0||i>=world.width||j>=ROWS)return BEDROCK;
  return j<0?0:world.map[j][i];
}
function setBlock(i,j,value){
  world.map[j][i]=value;
  progress.edits[j*world.width+i]=value;dirty=true;
}
function maxHp(){return 6+save.levels.armor*2+save.zones.filter(z=>z.clear).length}
function maxEnergy(){return 3+save.levels.shield}
function resetHero(atSave){
  const pos=atSave?save.position:null;
  const x=center(world.fires[progress.checkpoint]);
  hero={x:pos?pos.x:x,y:pos?pos.y:BASE*T-2,vx:0,vy:0,dir:1,ground:false,
    hp:Math.min(maxHp(),pos?pos.hp:maxHp()),energy:Math.min(maxEnergy(),pos?pos.energy:maxEnergy()),
    walk:0,immune:0,guard:0,dash:0,shieldCd:0,attack:0,hit:false,action:'',combo:0,
    mining:null,aim:null,coyote:0,jumps:0,knock:0,buffer:0,comboTime:0,chargeTime:0};
  if(withinSolid(hero.x,hero.y,18,77)){
    hero.x=x;hero.y=BASE*T-1;
  }
}
function loadIsland(i,atSave=false){
  if(i<0||i>=zones.length||(i>0&&!save.zones[i-1].clear))return;
  save.index=i;area=i;zone=zones[i];progress=save.zones[i];world=makeIsland(i,progress);
  scene={t:0,cam:0,top:0,shake:0,freeze:0,flash:0,hitFlash:0,effects:[],bolts:[],warnings:[],
    message:'',timer:0,boss:null,gate:0,clearDelay:0,deathDelay:0,waves:[],leftPortal:true};
  resetHero(atSave);
  scene.cam=clamp(hero.x-458,0,world.width*T-W);
  scene.top=clamp(hero.y-475,0,ROWS*T-H);
  tool='combat';blueprint=BOARD;switchPage('game');writeProgress();
}
function startAdventure(){
  save=freshSave();loadIsland(0);
}
function relocate(fire){
  const i=world.fires[fire];
  if(i===undefined||!progress.fires.includes(fire))return;
  progress.checkpoint=fire;scene.boss=null;scene.bolts=[];scene.warnings=[];scene.waves=[];
  resetHero(false);scene.top=BASE*T-478;scene.cam=clamp(center(i)-446,0,world.width*T-W);
  scene.effects=[];scene.flash=.43;scene.freeze=0;scene.deathDelay=0;tool='combat';
  switchPage('game');writeProgress();sound('charge');notice('营火已恢复生命与星盾');
}

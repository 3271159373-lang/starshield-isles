const mutedText='#bbd3ee',nightPanel='#0c1832ec';
function textLine(value,x,y,size=24,color='white',align='center',bold=true){
  ctx.save();ctx.textBaseline='middle';ctx.textAlign=align;
  ctx.font=(bold?'bold ':'')+size+'px "Microsoft YaHei","PingFang SC",sans-serif';
  ctx.fillStyle=color;ctx.fillText(value,x,y);ctx.restore();
}
function grad(y,h,top,bottom){
  const g=ctx.createLinearGradient(0,y,0,y+h);
  g.addColorStop(0,top);g.addColorStop(1,bottom);return g;
}
function register(id,x,y,w,h){
  buttons.push({id,x,y,w,h});
  return hover&&hover.x>=x&&hover.x<=x+w&&hover.y>=y&&hover.y<=y+h;
}
function bevel(x,y,w,h,lit=false,hovered=false){
  const edge=lit?'#fff3b4':hovered?'#fff6cf':'#d5ab70';
  pill(x-2,y-1,w+4,h+8,'#080f23','#05081c',12);
  pill(x,y+4,w,h,lit?'#9b431b':'#142440',lit?'#7a3f22':'#513b36',11);
  pill(x,y,w,h,grad(y,h,lit?(hovered?'#fff694':'#ffe088'):(hovered?'#376488':'#233e62'),
      lit?'#f6a129':'#13243f'),edge,10);
  rect(x+10,y+3,w-20,3,lit?'#fff4bc':'#83b3ca51');
  rect(x+10,y+h-5,w-20,2,lit?'#d67921':'#091129');
}
function button(id,caption,x,y,w,h,lit=false,iconId=null,size=25){
  const over=register(id,x,y,w,h);
  bevel(x,y,w,h,lit,over);
  if(iconId!==null)icon(iconId,x+35,y+h/2,h*.68);
  textLine(caption,x+w/2+(iconId!==null?18:0),y+h/2+1,size,lit?'#462222':'#fff3ce');
}
function iconButton(id,ic,x,y,size=66){
  const over=register(id,x-size/2,y-size/2,size,size);
  bevel(x-size/2,y-size/2,size,size,false,over);
  if(typeof ic==='number')icon(ic,x,y,size*.74);
  else if(ic==='pause'){
    rect(x-13,y-13,8,26,gold);rect(x+5,y-13,8,26,gold);
  }else if(ic==='expand'){
    for(const a of [-1,1])for(const b of [-1,1])
      line([x+a*6,y+b*15,x+a*15,y+b*15,x+a*15,y+b*6],gold,4);
  }else if(ic==='close'){
    line([x-11,y-11,x+11,y+11],gold,5);line([x-11,y+11,x+11,y-11],gold,5);
  }
}
function titleScreen(){
  ctx.drawImage(art.cover,0,0,W,H);
  const t=wallTime;
  for(let i=0;i<58;i++){
    const x=(i*113.816+t*9)%W,y=(i*47.62+H-(t*15)%H)%H;
    ctx.globalAlpha=.4+.37*Math.sin(i+t*3);
    if(i%4===0)star(x,y,5+3*Math.sin(i+t*4),'#fff6be');
    else rect(x,y,3,3,'#ffffd4');
  }
  ctx.globalAlpha=1;
  light(1024,448,81,'#ffad32',.22+.16*Math.cos(t*2));
  const x=310;
  ctx.drawImage(art.emblem,43,105+3*Math.cos(t*1.75),541,208);
  for(const dx of [-1,1]){
    line([x+dx*96,344,x+dx*190,344],'#ffc775',2);
    star(x+dx*93,344,9,gold);
  }
  words('碎 星 岛',x,345,34,'#fff0bd');
  button('start',save?'继续冒险':'开始冒险',128,404,364,74,true,null,32);
  star(162,441,10,'#9a5619');star(458,441,10,'#9a5619');
  button('guide','冒险手册',128,498,364,64,false,11,26);
  if(save){
    const region=save.zones.filter(z=>z.clear).length;
    words(zones[save.index].title+'    ·    星石 '+region+'/3',310,610,22,'#f7e7c3');
    register('new',200,637,220,56);words('重新开始',310,662,21,'#d3e1f4');
  }
  iconButton('settings',15,1216,62,64);
  if(document.fullscreenEnabled)iconButton('expand','expand',1134,62,64);
}
function titleStats(){
  const hp=hero.hp,capacity=maxHp();
  pill(19,19,315,105,'#08132ddd','#9f9777',19);
  circle(74,70,43,'#142b50');circle(74,70,43,'#efc77b',3);
  icon(10,74,70,78);
  if(capacity<=8){
    for(let i=0;i<capacity;i++){
      const x=142+i*Math.min(30,165/(capacity-1));
      ctx.globalAlpha=i<hp?1:.25;icon(4,x,49,Math.min(29,180/capacity));
    }
    ctx.globalAlpha=1;
  }else{
    pill(128,35,189,29,'#360e28','#974664',7);
    if(hp)pill(130,37,185*hp/capacity,25,grad(37,25,'#ffa59a','#db2144'),null,6);
    words(hp+' / '+capacity,224,51,20);
  }
  for(let i=0;i<maxEnergy();i++){
    const x=140+i*32;
    ctx.globalAlpha=i<hero.energy?1:.26;
    sprite('props',8,x,106,32);ctx.globalAlpha=1;
    if(i===hero.energy)rect(x-11,110,23*hero.chargeTime/shieldRecovery(),3,cyan);
  }
  pill(23,133,210,47,nightPanel,'#90a4b170',13);
  icon(5,49,157,30);textLine(save.coins,71,157,21,gold,'left');
  sprite('props',8,147,171,30);textLine(save.ore,168,157,21,cyan,'left');
}
function drawObjective(){
  const b=scene.boss;
  if(b){
    pill(383,18,514,86,'#140d28eb','#bf94a2',14);
    const angry=b.hp<b.max*.5;
    textLine(zone.boss+(angry?'  ·  狂暴':''),640,45,26,angry?'#ffac86':gold);
    pill(406,69,468,17,'#261029',null,6);
    rect(407,70,466*b.trail/b.max,15,'#ffd491');
    rect(407,70,466*b.hp/b.max,15,'#e83353');rect(407,70,466*b.hp/b.max,5,'#ff899e');
    if(b.warning||b.action==='recover'){
      const text=b.warning||'破绽！靠近反击';
      pill(490,118,300,48,'#121632df',null,18);
      words(text,640,143,23,b.warning?'#ffdf91':cyan);
    }
  }else{
    const n=progress.opened.length;
    const stage=progress.clear?(area===2?'自由探索':'前往下一座岛'):n>=2?'挑战'+zone.boss:'开启宝箱  '+n+' / 2';
    const x=640;
    pill(x-177,23,354,58,'#07152cda','#d3b07a',17);
    textLine(zone.title,x-87,53,22,gold);
    rect(x-20,38,2,28,'#baa57985');textLine(stage,x+75,53,21,'#effaff');
    register('map',x-177,23,354,58);
  }
}
const actions=[
  ['left',95,619,60],['right',237,619,60],
  ['guard',886,620,55],['jump',1023,620,56],['attack',1170,596,79]
];
function roundControl(key,x,y,r,id){
  const active=down(key),guard=key==='guard',ready=guard&&hero.energy>0&&hero.shieldCd<=0;
  register(key,x-r-6,y-r-6,2*r+12,2*r+12);
  if(active)r-=4;
  circle(x,y+4,r+3,'#070c23cf');
  circle(x,y,r,active?'#327dacdc':ready?'#12588aea':'#081930be');
  circle(x,y,r-2,active?'white':ready?cyan:'#fff1be',3);
  circle(x,y,r-8,active?'#87e5ff':'#aac9ee70',2);
  if(id!==undefined){
    ctx.globalAlpha=guard&&!ready?.45:1;
    icon(id,x,y,r*1.16);ctx.globalAlpha=1;
  }else if(key==='left'||key==='right'){
    const d=key==='left'?-1:1;
    poly([x-12*d,y-23,x+16*d,y,x-12*d,y+23],gold);
  }else if(key==='jump'){
    for(const off of [-12,8])line([x-22,y+off+8,x,y+off-8,x+22,y+off+8],gold,8);
  }else if(key==='digDown'){
    line([x-16,y-5,x,y+10,x+16,y-5],gold,7);
  }
}
function gameControls(){
  titleStats();drawObjective();
  iconButton('bag',6,1039,59,65);iconButton('map',7,1124,59,65);iconButton('pause','pause',1209,59,65);
  for(const [key,x,y,r] of actions){
    let ic;
    if(key==='guard')ic=17;
    if(key==='attack'){
      const mining=hero.attack>0?hero.action==='mine':targetBlock()&&!nearestEnemy();
      ic=tool==='pick'||mining?1:0;
    }
    roundControl(key,x,y,r,ic);
  }
  const items=scene.boss?['potion']:['combat','pick','build','potion'];
  const start=640-(items.length-1)*47;
  for(const [i,key] of items.entries()){
    const cx=start+i*94,cy=642;
    register(key,cx-43,cy-43,86,86);
    const chosen=tool===key;
    bevel(cx-39,cy-39,78,78,chosen);
    icon({combat:0,pick:1,build:2,potion:9}[key],cx,cy,51);
    if(key==='build'||key==='potion')words(String(key==='build'?save.blocks:save.potions),cx+21,cy+25,20,gold);
  }
  if(tool==='pick')roundControl('digDown',164,474,45);
  if(tool==='build'){
    for(const [n,id] of [BOARD,BRICK,-1].entries()){
      const cx=546+94*n;
      register('material'+n,cx-43,509,86,82);bevel(cx-34,516,68,66,blueprint===id);
      sprite('tiles',id===BOARD?7:id===BRICK?2:10,cx,570,44);
    }
  }
  if(scene.timer>0){
    const w=clamp(scene.message.length*23+52,204,758);
    const cy=scene.boss?201:124;
    pill(640-w/2,cy-24,w,48,'#091129e8','#6f9ca97a',14);
    textLine(scene.message,640,cy+1,22,cyan);
  }else if(!scene.boss&&tool==='combat'&&area===0&&!progress.clear){
    let tip='';
    if(progress.furthest<10)tip=coarse?'按住右箭头出发':'方向键移动  ·  空格可二段跳';
    else if(!save.stats.breaks&&cell(hero.x)<14)tip=coarse?'按住右侧攻击键挖矿':'按住 J 挖矿或挥剑';
    else if(save.stats.kills===0&&cell(hero.x)<23)tip=coarse?'靠近小怪，按住剑连击':'按住 J 连击，K 盾冲';
    else if(cell(hero.x)>34&&cell(hero.x)<45&&!progress.opened.includes(1))tip='矿井下方有宝箱，打开地图查看';
    if(tip){pill(406,100,468,48,nightPanel,null,19);textLine(tip,640,125,22,gold)}
  }
  if(saveError)words('本机无法保存进度',642,563,21,'#ffafa4');
}

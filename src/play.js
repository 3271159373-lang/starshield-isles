function sound(id){playSound(id)}
function notice(text,duration=1.6){scene.message=text;scene.timer=duration}
function shake(value){scene.shake=Math.max(value,scene.shake)}
function fx(kind,x,y,duration,opts={}){
  scene.effects.push({kind,x,y,age:0,duration,...opts});
}
function burst(x,y,color,n=12,speed=220){
  for(let i=0;i<n;i++){
    const angle=Math.random()*2*PI,v=speed*(.32+Math.random()*.86);
    fx('chip',x,y,.28+Math.random()*.42,{color,i,vx:v*Math.cos(angle),
      vy:v*Math.sin(angle)-90,size:3+Math.random()*6});
  }
}
function dust(x,y,n=6){burst(x,y-4,'#fff2c8',n,92)}
function label(text,x,y,color='#ffefb3'){fx('damage',x,y,.88,{text,color})}
function ring(x,y,color,r=94){fx('ring',x,y,.32,{r,color})}
function withinSolid(x,y,r,h){
  for(let j=cell(y-h+.01);j<=cell(y-.01);j++)
    for(let i=cell(x-r+.01);i<=cell(x+r-.01);i++)if(block(i,j))return true;
  return false;
}
// Coordinates are always measured at the middle of the actor's feet.
function moveBody(actor,dt,r,h){
  const dx=actor.vx*dt;
  actor.x+=dx;
  actor.wall=false;
  if(dx&&withinSolid(actor.x,actor.y,r,h)){
    actor.x=dx>0?cell(actor.x+r-.01)*T-r:(cell(actor.x-r+.01)+1)*T+r;
    actor.vx=0;actor.wall=true;
  }
  actor.vy=Math.min(1030,actor.vy+2010*dt);
  actor.y+=actor.vy*dt;
  actor.ground=false;
  if(withinSolid(actor.x,actor.y,r,h)){
    if(actor.vy>0){
      actor.y=cell(actor.y-.01)*T;actor.ground=true;
    }else{
      actor.y=(cell(actor.y-h+.01)+1)*T+h;
    }
    actor.vy=0;
  }
}
function armTool(id){
  if(scene.boss&&id!=='combat'){notice('首领战中使用剑与盾');return}
  tool=tool===id?'combat':id;
  pointer=null;hero.attack=0;hero.mining=null;
  if(tool==='build')notice('点按附近空格搭建，点击已放置的方块回收',2.1);
  if(tool==='pick')notice('点按或拖动挖掘，长按镐向前开路',2.1);
}
function inReach(i,j){
  const distance=Math.hypot(center(i)-hero.x,center(j)-hero.y+44);
  return i>=0&&i<world.last-1&&j>1&&j<ROWS-1&&distance<4.1*T&&!scene.boss;
}
function canBreak(i,j){
  const tile=block(i,j);
  return tile!==0&&tile!==BEDROCK&&inReach(i,j);
}
function canPlace(i,j){
  if(!inReach(i,j)||block(i,j)||world.safeCells.has(j*world.width+i))return false;
  if(Math.abs(hero.x-center(i))<T*.5+19&&hero.y>j*T&&hero.y-77<(j+1)*T)return false;
  if(world.fires.some(x=>Math.abs(i-x)<=1&&j>=BASE-2&&j<BASE))return false;
  return true;
}
function buildBlock(i,j){
  const id=block(i,j);
  if(!inReach(i,j)){notice('走近一点再搭建',.8);return}
  if(id===BOARD||id===BRICK){
    setBlock(i,j,0);save.blocks++;burst(center(i),center(j),'#ffbe73');sound('step');return;
  }
  const k=j*world.width+i;
  if(progress.lamps.includes(k)){
    progress.lamps.splice(progress.lamps.indexOf(k),1);save.blocks++;dirty=true;sound('step');return;
  }
  if(!canPlace(i,j)){notice('这里没有足够空间',.75);return}
  if(save.blocks<1){notice('方块用完了，挖掘泥土或岩石可补充');return}
  if(blueprint===-1)progress.lamps.push(k);
  else setBlock(i,j,blueprint);
  save.blocks--;save.stats.built++;dirty=true;sound('step');dust(center(i),center(j),4);
}
function nearestEnemy(){
  const targets=world.mobs.filter(m=>!m.dead);
  if(scene.boss)targets.push(scene.boss);
  let closest=null,best=Infinity;
  for(const enemy of targets){
    const isBoss=enemy===scene.boss;
    if(Math.abs(hero.y-44-enemy.y+(isBoss?78:30))>(isBoss?145:96))continue;
    const d=Math.abs(enemy.x-hero.x);
    if(d<(isBoss?185:125)&&d<best){best=d;closest=enemy}
  }
  return closest;
}
function targetBlock(){
  if(pointer&&pointer.active){
    const {i,j}=pointer;
    return canBreak(i,j)?{i,j}:null;
  }
  const start=cell(hero.x+hero.dir*23);
  const feet=cell(hero.y-1);
  if(down('digDown')){
    for(const i of [cell(hero.x),cell(hero.x-17.9),cell(hero.x+17.9)]){
      if(canBreak(i,feet+1))return {i,j:feet+1};
    }
  }
  for(let dx=0;dx<=(tool==='pick'?2:1);dx++){
    const i=start+dx*hero.dir;
    for(const j of [feet,feet-1]){
      if(!canBreak(i,j))continue;
      const tile=block(i,j);
      if(tool==='pick'||tile===ORE||tile===EMBER||hero.wall)return {i,j};
    }
  }
  return null;
}
function breakBlock(pos){
  if(!pos||!canBreak(pos.i,pos.j))return;
  const {i,j}=pos,id=block(i,j),x=center(i),y=center(j);
  const valuable=id===ORE||id===EMBER;
  setBlock(i,j,0);save.stats.breaks++;
  if(valuable){
    const count=(id===EMBER?3:1)+(save.levels.pick>=2?1:0);
    save.ore+=count;hero.energy=Math.min(maxEnergy(),hero.energy+1);
    label('水晶 +'+count,x,y-20,'#84ffff');ring(x,y,'#79eeff',66);
    sound('mine');
  }else{save.blocks++;sound('step')}
  burst(x,y,valuable?'#54faff':'#e1b17f',valuable?19:10);shake(valuable?3:1.2);
}
function useAction(){
  const p=hero;
  if(p.attack>0||p.guard>0||p.knock>0)return;
  const tapped=pointer&&pointer.active;
  const enemy=nearestEnemy();
  const target=targetBlock();
  if(tapped&&!target)return;
  if(target&&(tapped||tool==='pick'||!enemy)){
    p.action='mine';p.mining=target;
    if(Math.abs(center(target.i)-p.x)>21)p.dir=Math.sign(center(target.i)-p.x);
    p.duration=.36-save.levels.pick*.066;
  }else if(tool==='pick'&& !enemy){
    return;
  }else{
    p.action='sword';
    if(enemy)p.dir=Math.sign(enemy.x-p.x)||p.dir;
    p.combo=p.comboTime>0?(p.combo+1)%3:0;
    p.duration=p.combo===2?.42:.303;
    p.comboTime=.72;
  }
  p.hit=false;p.attack=p.duration;
}
function slash(){
  const p=hero,combo=p.combo===2;
  const power=16+save.levels.sword*6;
  fx('slash',p.x+8*p.dir,p.y-46,.19,{dir:p.dir,reverse:p.combo===1,combo});
  sound('cut');
  harmEnemies(p.x,p.y,p.dir,Math.round(power*(combo?1.65:1)),combo?126:109,combo?'重击':'');
  if(combo&&perkLevel('fire'))scene.waves.push({x:p.x+p.dir*62,y:p.y-43,dir:p.dir,time:.62});
}
function guard(){
  if(hero.shieldCd>0||hero.knock>0)return;
  if(hero.energy<1){notice('星盾正恢复，先用剑反击',.82);return}
  const p=hero;
  p.energy--;p.attack=0;p.guard=.51;p.shieldCd=.72;p.immune=Math.max(.55,p.immune);
  const incoming=scene.bolts.find(b=>!b.reflected&&Math.abs(b.x-p.x)<358&&Math.abs(b.y-p.y+43)<107);
  const enemy=nearestEnemy();
  if(incoming)p.dir=Math.sign(incoming.x-p.x)||p.dir;
  else if(enemy)p.dir=Math.sign(enemy.x-p.x)||p.dir;
  if(!incoming){p.dash=.185;p.dashHit=false}
  ring(p.x,p.y-44,'#9fffff',82);sound('guard');
}
function heal(){
  if(hero.hp>=maxHp()){notice('生命已满',.8);return}
  if(!save.potions){notice('在锻造页补充药剂');return}
  save.potions--;const amount=Math.min(maxHp()-hero.hp,4);hero.hp+=amount;dirty=true;
  label('+'+amount,hero.x,hero.y-88,'#82ff99');ring(hero.x,hero.y-40,'#9bffca');sound('charge');
}
function updateHero(dt){
  const p=hero;
  for(const key of ['guard','dash','attack','coyote','shieldCd','immune','buffer','comboTime','knock'])
    p[key]=Math.max(0,p[key]-dt);
  const axis=Number(down('right'))-Number(down('left'));
  if(p.ground){p.coyote=.098;p.jumps=0}
  if(pulses.has('jump'))p.buffer=.14;
  if(p.buffer&&p.knock===0&&(p.coyote||p.jumps<2+Math.min(1,perkLevel('wind')))){
    const air=!p.coyote;
    p.vy=air?-739:-846;p.jumps=air?Math.max(2,p.jumps+1):1;
    p.buffer=0;p.coyote=0;p.ground=false;
    if(air)ring(p.x,p.y-3,'#aef6ff',53);
    dust(p.x,p.y);sound('jump');
  }
  if(pulses.has('potion'))heal();
  if(pulses.has('guard'))guard();
  if(p.energy<maxEnergy()){
    p.chargeTime+=dt;
    if(p.chargeTime>shieldRecovery()){
      p.chargeTime=0;p.energy++;
      fx('spark',p.x,p.y-96,.45);
    }
  }else p.chargeTime=0;
  if(axis&&p.guard===0&&p.attack===0)p.dir=axis;
  if(down('attack')||(pointer&&pointer.active)||down('digDown'))useAction();
  if(p.attack>0&&!p.hit&&p.attack<p.duration*.56){
    p.hit=true;
    if(p.action==='mine')breakBlock(p.mining);
    else slash();
  }
  if(p.knock<=0){
    let speed=p.attack>0?(p.action==='mine'?105:203):349;
    if(p.guard>0)speed=95;
    p.vx=axis*speed;
    if(p.dash>0){
      p.vx=p.dir*958;p.vy=Math.min(0,p.vy);
      if(Math.floor(scene.t*60)%2===0)fx('echo',p.x-25*p.dir,p.y,.18,{dir:p.dir});
      if(!p.dashHit&&harmEnemies(p.x,p.y,p.dir,32+save.levels.shield*9,83,'盾冲')){
        p.dashHit=true;p.dash=0;p.vx=0;
      }
    }
  }
  const grounded=p.ground,lastVy=p.vy;
  moveBody(p,dt,18,76);
  if(!grounded&&p.ground&&lastVy>260){dust(p.x,p.y);sound('step')}
  if(p.ground&&Math.abs(p.vx)>5){
    p.walk+=dt;
    if(Math.floor(p.walk*9)!==Math.floor((p.walk-dt)*9))dust(p.x-20*p.dir,p.y,2);
  }
  p.x=clamp(p.x,24,world.width*T-24);
  p.y=Math.max(80,p.y);
  if(scene.boss)p.x=clamp(p.x,world.last*T+32,world.width*T-32);
  progress.furthest=Math.max(progress.furthest,cell(p.x));
}
function getChest(id){
  const c=world.chests[id],x=center(c.i),y=c.j*T;
  progress.opened.push(id);
  save.coins+=16+area*5;save.ore+=2;save.potions++;
  sound('chest');burst(x,y-28,'#ffe070',32,319);
  fx('loot',x,y-55,1.5);
  if(progress.opened.length===3){
    const perk=treasures[area];
    if(!perkLevel(perk.id)){
      save.perks.push(perk.id);
      notice('星辉遗物  ·  '+perk.name+'    '+perk.info,3.45);
    }else notice('遗物共鸣  ·  获得 30 金币',2);
    if(save.cycle>1)save.coins+=30;
  }else if(progress.opened.length===4){
    save.coins+=40;hero.hp=maxHp();hero.energy=maxEnergy();
    notice('全岛宝箱集齐！额外获得 40 金币，恢复生命与星盾',3);
  }else notice('宝箱 '+progress.opened.length+'/4    水晶 +2    药剂 +1    金币 +'+(16+area*5),2.15);
  writeProgress();
}
function explore(){
  const p=hero;
  if(cell(p.x)>=world.last-4&&p.y>(BASE+2)*T&&!scene.boss){
    p.x=center(world.last-5);p.y=BASE*T-1;p.vy=0;
    scene.top=BASE*T-458;scene.flash=.43;
    notice('升降星门  ·  已返回地表');sound('charge');
  }
  for(let n=0;n<world.coins.length;n++){
    const coin=world.coins[n];
    if(!coin.got&&Math.hypot(p.x-coin.x,p.y-42-coin.y)<66){
      coin.got=true;progress.collected.push(n);save.coins+=2;dirty=true;
      burst(coin.x,coin.y,'#ffe562',6,125);sound('coin');
    }
  }
  for(const h of world.hazards){
    if(block(h.i,h.j)&&Math.abs(p.x-center(h.i))<28&&p.y>h.j*T-19&&p.y<h.j*T+37)
      hurt(Math.sign(p.x-center(h.i))||1);
  }
  world.chests.forEach(({i,j},id)=>{
    if(!progress.opened.includes(id)&&Math.abs(p.x-center(i))<65&&Math.abs(p.y-j*T)<66)getChest(id);
  });
  world.fires.forEach((i,id)=>{
    if(Math.abs(p.x-center(i))>55||Math.abs(p.y-BASE*T)>50)return;
    if(!progress.fires.includes(id)){
      progress.fires.push(id);progress.checkpoint=id;
      p.hp=maxHp();p.energy=maxEnergy();sound('charge');
      notice('营火点亮  ·  已记录复活点',1.85);writeProgress();
    }
  });
  if(p.x>=(world.last+.8)*T&&!progress.clear&&!scene.boss){
    if(progress.opened.length<2){
      p.x=(world.last+.8)*T;
      if(scene.timer<.1)notice('开启两个宝箱解除封印，点地图查看位置');
    }else summonBoss();
  }
  if(p.x<center(world.width-5))scene.leftPortal=true;
  if(progress.clear&&p.x>center(world.width-4)&&scene.gate<=0&&scene.leftPortal){
    scene.leftPortal=false;scene.gate=2;switchPage(area===2?'epilogue':'travel');
  }
}
const treasures=[
  {id:'wind',name:'风铃靴',info:'解锁第三跳',icon:3},
  {id:'tide',name:'潮汐盾',info:'星盾恢复加快 35%',icon:17},
  {id:'fire',name:'焰心刃',info:'第三剑发射火焰剑气',icon:0}
];
function shieldRecovery(){
  return (5.5-save.levels.shield*.6)*(perkLevel('tide')?.65:1);
}
const recipes=[
  {id:'sword',title:'星铁剑',icon:0,text:'每级攻击 +6',gold:18,ore:3},
  {id:'shield',title:'回响盾',icon:17,text:'蓄能 +1，盾冲伤害 +9',gold:16,ore:2},
  {id:'armor',title:'星银甲',icon:10,text:'每级生命上限 +2',gold:20,ore:3},
  {id:'pick',title:'探矿镐',icon:1,text:'加快挖掘，二级起增产',gold:12,ore:2},
  {id:'potion',title:'生命药剂',icon:9,text:'恢复 4 点生命',gold:8,ore:0},
  {id:'blocks',title:'建材包',icon:2,text:'搭建材料 +20',gold:5,ore:0}
];
function price(recipe){
  const level=save.levels[recipe.id]||0;
  return {gold:recipe.gold+level*12,ore:recipe.ore+level*2,level};
}
function craft(id){
  const recipe=recipes.find(r=>r.id===id),cost=price(recipe);
  if(cost.level>=3){notice('已升至最高等级');return}
  if(save.coins<cost.gold||save.ore<cost.ore){notice('材料不足，试试找宝箱或开采水晶');return}
  save.coins-=cost.gold;save.ore-=cost.ore;
  if(id==='potion')save.potions++;
  else if(id==='blocks')save.blocks+=20;
  else save.levels[id]++;
  if(id==='armor')hero.hp+=2;
  if(id==='shield')hero.energy++;
  sound('chest');notice(recipe.title+'已获得',1.05);writeProgress();
}

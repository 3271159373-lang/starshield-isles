function hurt(side,amount=1){
  const p=hero;
  if(p.immune>0||p.guard>0||p.hp<=0||scene.clearDelay>0)return;
  p.hp=Math.max(0,p.hp-amount);p.immune=1.18;p.knock=.134;p.attack=0;
  p.vx=side*274;p.vy=-253;scene.hitFlash=.32;
  shake(5);sound('hurt');label('−'+amount,p.x,p.y-103,'#ff9497');dirty=true;
  if(p.hp===0){
    scene.deathDelay=.7;save.stats.deaths++;writeProgress();
    burst(p.x,p.y-51,'#ffc893',25,284);
  }
}
function hitTarget(target,power,tag){
  const boss=target===scene.boss;
  if(boss&&target.hp<=0)return;
  const vulnerable=boss&&target.action==='recover';
  const amount=Math.round(power*(vulnerable?1.36:1));
  const color=tag==='反弹'||tag==='盾冲'?'#8efeff':'#ffe997';
  target.flash=.103;
  target.hp=Math.max(0,target.hp-amount);
  const x=target.x,y=target.y-(boss?84:30);
  shake(tag?6:3);
  burst(x,y,color,boss?22:11,235);ring(x,y,color,boss?108:59);
  label((tag?tag+' ':'')+'−'+amount,x,y-(boss?89:45),color);
  scene.freeze=tag?.049:.022;
  sound(tag?'blast':'hit');
  if(boss){
    if(target.hp===0)beatBoss();
  }else{
    target.stun=.29;
    target.vx=(Math.sign(target.x-hero.x)||hero.dir)*195;
    if(target.hp===0){
      target.dead=true;progress.defeated.push(target.id);save.stats.kills++;
      const money=5+area*2;
      save.coins+=money;dirty=true;
      fx('coin',x,y,.74,{amount:money});sound('coin');
      if(target.id%4===2){save.potions++;notice('掉落生命药剂 +1',.97)}
    }
  }
}
function harmEnemies(x,y,dir,power,reach,tag){
  let hit=false;
  const targets=world.mobs.filter(m=>!m.dead);
  if(scene.boss)targets.push(scene.boss);
  for(const m of targets){
    const boss=m===scene.boss;
    const dx=(m.x-x)*dir,dy=m.y-(boss?81:28)-(y-42);
    if(dx<-(boss?76:28)||dx>reach+(boss?75:20)||Math.abs(dy)>(boss?133:86))continue;
    hitTarget(m,power,tag);hit=true;
  }
  return hit;
}
function shoot(owner,speed,angle=0,kind='plasma'){
  const boss=owner===scene.boss;
  const dir=hero.x>owner.x?1:-1;
  const x=owner.x+(boss?68:26)*dir,y=owner.y-(boss?70:27);
  const target=hero.y-44;
  const a=Math.atan2(target-y,hero.x-x)+angle;
  scene.bolts.push({owner,x,y,vx:speed*Math.cos(a),vy:speed*Math.sin(a),kind,
    ttl:4.5,reflected:false,radius:boss?21:13});
  ring(x,y,kind==='fire'?'#ffc451':'#f1a9ff',39);sound('orb');
}
function updateBolts(dt){
  for(const wave of scene.waves){
    wave.x+=dt*754*wave.dir;wave.time-=dt;
    if(block(cell(wave.x),cell(wave.y))||harmEnemies(wave.x,wave.y+43,wave.dir,31,32,'星火'))wave.time=0;
  }
  scene.waves=scene.waves.filter(w=>w.time>0);
  for(const b of scene.bolts){
    b.ttl-=dt;
    if(b.reflected&&b.owner.dead){b.ttl=0;continue}
    if(b.reflected){
      const boss=b.owner===scene.boss;
      const dx=b.owner.x-b.x,dy=b.owner.y-(boss?84:28)-b.y;
      const distance=Math.hypot(dx,dy);
      if(distance<(boss?85:37)){
        hitTarget(b.owner,43+save.levels.shield*11,'反弹');b.ttl=0;continue;
      }
      b.vx=dx*807/distance;b.vy=dy*807/distance;
    }
    b.x+=b.vx*dt;b.y+=b.vy*dt;
    const proximity=Math.hypot(hero.x-b.x,(hero.y-42-b.y)*.87);
    if(!b.reflected&&hero.guard>0&&proximity<94){
      b.reflected=true;b.ttl=2;save.stats.parries++;hero.guard=.29;
      burst(b.x,b.y,'#7fffff',23,333);ring(b.x,b.y,'#94ffff',111);sound('parry');shake(5);
    }else if(!b.reflected&&proximity<b.radius+26){
      b.ttl=0;hurt(Math.sign(b.vx));
    }else if(!b.reflected&&block(cell(b.x),cell(b.y))){
      b.ttl=0;burst(b.x,b.y,'#e991ff',6,128);
    }
  }
  scene.bolts=scene.bolts.filter(b=>b.ttl>0);
}
function updateMobs(dt){
  if(scene.boss)return;
  for(const m of world.mobs){
    if(m.dead||Math.abs(m.x-hero.x)>950||Math.abs(m.y-hero.y)>701)continue;
    const dx=hero.x-m.x,dy=hero.y-m.y;
    const dist=Math.hypot(dx,dy);
    m.cd-=dt;m.flash=Math.max(0,m.flash-dt);m.stun=Math.max(0,m.stun-dt);
    m.dir=Math.sign(dx)||1;
    if(m.stun>0){
      if(m.flying)m.x+=m.vx*dt;
      else moveBody(m,dt,18,41);
      continue;
    }
    if(m.flying){
      const active=dist<443&&Math.abs(dy)<201;
      const shooting=m.type===3;
      const hoverY=m.base+13*Math.sin(scene.t*3+m.id);
      const idealY=active?hero.y-(shooting?115:52):hoverY;
      const idealX=active?hero.x-(shooting?209:0)*m.dir:m.home+59*Math.cos(scene.t*1.5+m.id);
      m.y+=clamp(idealY-m.y,-106*dt,106*dt);
      m.x+=clamp(idealX-m.x,-143*dt,143*dt);
      m.y+=Math.cos(scene.t*5+m.id)*dt*45;
      if(shooting&&active&&m.cd<=0){shoot(m,264,0,'fire');m.cd=2.5}
    }else{
      const chase=dist<388&&Math.abs(dy)<156;
      const to=chase?hero.x:m.home+75*Math.sin(scene.t*1.3+m.id);
      m.vx=clamp((to-m.x)*3,-85,85);
      if(m.ground&&(m.wall||(chase&&m.cd<=0))){
        m.vy=m.wall?-566:-404;m.cd=1.27;
        if(m.type===2&&chase)m.vx*=2.1;
      }
      moveBody(m,dt,19,44);
    }
    if(Math.abs(m.x-hero.x)<45&&Math.abs(m.y-26-hero.y+39)<56){
      if(hero.guard>0&&hero.dash===0)hitTarget(m,18,'格挡');
      else hurt(m.dir);
    }
  }
}
function summonBoss(){
  const floor=BASE*T;
  const health=Math.round(zone.health*difficulty());
  scene.boss={hp:health,max:health,trail:health,x:(world.width-6)*T,y:floor-535,
    action:'enter',remaining:.87,duration:.87,step:0,dir:-1,flash:0,phase:0,animation:0,
    target:0,from:0,warning:'',attacks:0};
  scene.bolts=[];scene.warnings=[];scene.waves=[];tool='combat';pointer=null;
  hero.attack=0;hero.energy=maxEnergy();hero.immune=1;
  hero.x=Math.max(hero.x,world.last*T+94);hero.y=Math.min(hero.y,floor);
  scene.timer=0;scene.gate=1;sound('boss');writeProgress();
}
function beatBoss(){
  const b=scene.boss;
  if(!b)return;
  const clear=!progress.clear;
  burst(b.x,b.y-90,'#ffcf60',53,489);burst(b.x,b.y-108,zone.color,60,385);
  ring(b.x,b.y-87,zone.color,279);fx('relic',b.x,b.y-74,1.7,{area});
  scene.clearDelay=1.63;scene.flash=.56;scene.freeze=.076;
  scene.boss=null;scene.bolts=[];scene.warnings=[];
  if(clear){
    progress.clear=true;save.coins+=50;save.ore+=5;save.stats.kills++;
    hero.hp=maxHp();hero.energy=maxEnergy();
  }
  scene.gate=2;scene.timer=0;sound('win');writeProgress();
}
function warning(x,r,delay,type){
  scene.warnings.push({x,r,delay,duration:delay,type});
}
function updateWarnings(dt){
  for(const w of scene.warnings){
    w.delay-=dt;
    if(w.delay<=0){
      const y=BASE*T;
      const blast=w.type==='meteor';
      shake(blast?7:5);sound('slam');
      burst(w.x,y-20,blast?'#ff8c3e':'#9affaa',29,375);
      fx('impact',w.x,y,.38,{r:w.r,type:w.type});
      if(Math.abs(hero.x-w.x)<w.r&&(blast||hero.y>y-78))hurt(Math.sign(hero.x-w.x)||1,1);
    }
  }
  scene.warnings=scene.warnings.filter(w=>w.delay>0);
}
function nextMove(b,action,duration){
  b.action=action;b.duration=duration;b.remaining=duration;b.warning='';
}
function chooseMove(b){
  const enraged=b.hp<b.max*.5;
  const patterns=[
    ['slam','stones','slam','jump'],
    ['orb','jump','orb','wave'],
    ['fire','rain','jump','fire','rain']
  ];
  const list=patterns[area];
  const attack=list[b.step++%list.length];
  b.pending=attack;
  const delay=enraged?.76:1.03;
  nextMove(b,'wind',delay);
  const floor=BASE*T;
  if(attack==='jump'){
    b.target=clamp(hero.x,world.last*T+99,world.width*T-100);
    b.warning='离开落点';
  }else if(attack==='slam'){
    b.warning='跳过地震波';
  }else if(attack==='stones'||attack==='rain'){
    b.warning=attack==='rain'?'躲避陨火':'避开石刺';
    for(const delta of (enraged?[-365,-180,0,180,365]:[-270,0,270])){
      warning(clamp(hero.x+delta,world.last*T+50,world.width*T-44),63,delay+.2+Math.abs(delta)/1210,
        attack==='rain'?'meteor':'rock');
    }
  }else b.warning='迎着光球举盾';
  b.y=floor;sound('warn');
}
function bossLanding(b,heavy){
  b.y=BASE*T;dust(b.x,b.y,24);sound('slam');shake(heavy?12:8);
  ring(b.x,b.y-14,zone.color,heavy?157:98);
  if(heavy&&Math.abs(hero.x-b.x)<154&&hero.y>b.y-74)hurt(Math.sign(hero.x-b.x)||1,2);
}
function updateBoss(dt){
  const b=scene.boss;
  if(!b)return;
  const floor=BASE*T;
  b.remaining-=dt;
  b.trail=lerp(b.trail,b.hp,dt*4);
  b.flash=Math.max(0,b.flash-dt);
  b.dir=Math.sign(hero.x-b.x)||-1;
  const u=clamp(1-b.remaining/b.duration,0,1);
  const rage=b.hp<b.max*.5;
  if(b.action==='enter'){
    b.y=floor-535*(1-u*u);
    if(b.remaining<=0){bossLanding(b,false);nextMove(b,'stalk',.96)}
  }else if(b.action==='stalk'){
    if(Math.abs(b.x-hero.x)>240)b.x+=b.dir*dt*(rage?179:135);
    if(b.remaining<=0)chooseMove(b);
  }else if(b.action==='wind'&&b.remaining<=0){
    if(b.pending==='jump'){
      b.from=b.x;nextMove(b,'leap',.87);sound('jump');
    }else if(b.pending==='slam'){
      bossLanding(b,true);
      for(const dir of [-1,1]){
        scene.bolts.push({x:b.x,y:floor-24,vx:dir*(rage?492:388),vy:0,kind:'quake',
          reflected:false,owner:b,ttl:3.32,radius:23});
      }
      nextMove(b,'recover',1.56);
    }else if(['orb','fire','wave'].includes(b.pending)){
      b.attacks=rage?3:2;
      if(b.pending==='wave')b.attacks=4;
      nextMove(b,'shoot',.04);
    }else nextMove(b,'recover',1.45);
  }else if(b.action==='leap'){
    b.x=lerp(b.from,b.target,u);b.y=floor-4*212*u*(1-u);
    if(b.remaining<=0){bossLanding(b,true);nextMove(b,'recover',1.94)}
  }else if(b.action==='shoot'&&b.remaining<=0){
    shoot(b,area===2?417:343,0,area===2?'fire':'plasma');
    b.attacks--;
    if(b.attacks>0)nextMove(b,'shoot',b.pending==='wave'?.48:.81);
    else nextMove(b,'recover',1.27);
  }else if(b.action==='recover'&&b.remaining<=0){
    nextMove(b,'stalk',rage?.48:.95);
  }
  if(b.action!=='recover'&&b.action!=='leap'&&Math.abs(hero.x-b.x)<85&&Math.abs(hero.y-b.y)<115){
    hurt(Math.sign(hero.x-b.x)||1);
  }
  updateWarnings(dt);
}
function tick(dt){
  const s=scene;
  s.t+=dt;s.timer-=dt;s.gate-=dt;
  s.shake*=.82;s.flash=Math.max(0,s.flash-dt*1.9);s.hitFlash=Math.max(0,s.hitFlash-dt);
  for(const e of s.effects)e.age+=dt;
  s.effects=s.effects.filter(e=>e.age<e.duration);
  if(s.deathDelay>0){
    s.deathDelay-=dt;if(s.deathDelay<=0)switchPage('dead');return;
  }
  if(s.clearDelay>0){
    s.clearDelay-=dt;if(s.clearDelay<=0)switchPage('victory');return;
  }
  if(s.freeze>0){s.freeze-=dt;return}
  save.stats.seconds+=dt;saveTimer+=dt;
  updateHero(dt);
  if(hero.hp>0&&s.clearDelay<=0){
    explore();updateMobs(dt);updateBoss(dt);updateBolts(dt);
  }
  const targetX=s.boss?world.width*T-W:clamp(hero.x-W*.39,0,world.width*T-W);
  s.cam=lerp(s.cam,targetX,.097);
  const targetY=s.boss?BASE*T-498:clamp(hero.y-468,0,ROWS*T-H);
  s.top=lerp(s.top,targetY,hero.ground?.113:.046);
  if((dirty&&saveTimer>.8)||saveTimer>5)writeProgress();
}

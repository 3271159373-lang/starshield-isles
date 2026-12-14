function icon(id,x,y,size){
  if(id===17&&!art.tiles){star(x,y,size*.42,gold);return}
  const sheet=id===17?'tiles':'icons';
  const index=id===17?11:id;
  const f=frames[sheet][index];
  const h=Math.round(size*Math.min(1,f[3]/f[2]));
  sprite(sheet,index,x,y+h*.5,h);
}
function shadow(x,y,w,h=7){
  ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,2*PI);ctx.fillStyle='#120f32a0';ctx.fill();
}
function background(){
  const s=scene,t=s.t;
  const bg=art[zone.land];
  const crop=area===1?.733:1;
  const width=H*bg.width/(bg.height*crop);
  const xpos=(width-W)*s.cam/(world.width*T-W);
  const dy=clamp((BASE*T-470-s.top)*.11,-32,24);
  ctx.drawImage(bg,0,0,bg.width,bg.height*crop,-xpos-6,dy-33,width+12,H+66);
  const sky=ctx.createLinearGradient(0,0,0,H);
  sky.addColorStop(0,'#04072570');sky.addColorStop(.22,'#19345d04');
  sky.addColorStop(.7,'#19204706');sky.addColorStop(1,'#080d29b5');
  ctx.fillStyle=sky;ctx.fillRect(-12,-12,W+24,H+24);
  const night=area===0?Math.max(0,-Math.cos(save.stats.seconds*.034))*.48:0;
  if(night)rect(-12,-12,W+24,H+24,'rgba(20,26,84,'+night+')');
  for(let n=0;n<51;n++){
    const x=((n*218.1+Math.sin(n+t*.87)*31-s.cam*.37)%1360+1360)%1360-38;
    const y=H-((n*89+t*(14+n%16))%H);
    ctx.globalAlpha=.4+.35*Math.sin(t*2+n);
    if(area===2)rect(x,y,3,6,'#ffbd67');
    else if(n%4===0)star(x,y,6,'#fff6bf');
    else rect(x,y,n%3+2,n%3+2,'#fffee3');
  }
  ctx.globalAlpha=1;
}
function tileSprite(sheet,id,x,y,w,h,margin=0){
  const [sx,sy,sw,sh]=frames[sheet][id];
  ctx.drawImage(art[sheet],sx+margin,sy+margin,sw-margin*2,sh-margin*2,x,y,w,h);
}
function tileAt(i,j,id){
  const x=i*T,y=j*T,top=!block(i,j-1),surface=top&&j<=BASE+3;
  const grass=surface&&area===0&&id!==BOARD&&id!==BRICK&&id!==ORE;
  const dirt=id===DIRT||(id===BEDROCK&&area===0&&j<=BASE+2);
  const base=dirt?'#412421':'#13162d';
  rect(x,y,T+1,T+1,base);
  if(id===ORE||id===EMBER){
    tileSprite('props',6,x-1,y-1,T+2,T+2,6);
    if(id===EMBER)rect(x,y,T,T,'#fc771a65');
  }else if(grass){
    tileSprite('tiles',0,x-1,y-8,T+2,T+9,5);
  }else if(id===BOARD){
    tileSprite('tiles',7,x-1,y-1,T+2,T+2,5);
  }else{
    const tile=dirt?1:(area===2&&surface&&i%4===1)?3:2;
    tileSprite('tiles',tile,x-1,y-1,T+2,T+2,10);
    if(id===BRICK)rect(x,y,T,T,'#93abff48');
    if(area===2)rect(x,y,T,T,'#54162950');
    if(top){
      rect(x,y,T,4,area===2?'#fc9d6d':area===1?'#8bc9ee':'#ae9d9a');
      rect(x,y+4,T,3,'#06082360');
    }
  }
  if(id!==ORE&&id!==BOARD&&id!==EMBER){
    const dark=clamp((j-world.depth[i])*.095+(top?0:.11)+hash(i,j)*.12,0,.59);
    rect(x,y,T,T,'rgba(8,9,28,'+dark+')');
  }
  if(!block(i-1,j))rect(x,y,3,T,'#ffe5c143');
  if(!block(i+1,j))rect(x+T-4,y,4,T,'#0d132c55');
  if(!block(i,j+1))rect(x,y+T-4,T,4,'#101127a3');
}
function drawCavernWalls(){
  const left=clamp(cell(scene.cam)-1,0,world.width-1);
  const end=Math.min(world.width,left+29);
  ctx.save();ctx.beginPath();
  // Follow the original surface, including passages dug out after the level was built.
  for(let i=left;i<end;i++){
    const top=world.depth[i]*T;
    ctx.rect(i*T,top,T+1,ROWS*T-top);
  }
  ctx.clip();
  const x=scene.cam-(scene.cam/(world.width*T-W))*610;
  const y=scene.top;
  rect(scene.cam-14,y-16,W+35,H+36,'#0c1734');
  ctx.globalAlpha=.61;
  ctx.drawImage(art.world,0,0,art.world.width,art.world.height*.745,x-20,y-16,W+660,H+48);
  ctx.globalAlpha=1;
  const gradient=ctx.createLinearGradient(0,BASE*T,0,(ROWS-4)*T);
  gradient.addColorStop(0,'#11163696');gradient.addColorStop(1,area===2?'#42143dbb':'#060728af');
  ctx.fillStyle=gradient;ctx.fillRect(scene.cam-22,y-15,W+45,H+38);
  ctx.restore();
}
function drawTerrain(){
  drawCavernWalls();
  const first=cell(scene.cam)-1,top=cell(scene.top)-1;
  for(let i=Math.max(0,first);i<=Math.min(first+27,world.width-1);i++){
    for(let j=Math.max(top,0);j<=Math.min(ROWS-1,top+16);j++){
      const id=block(i,j);if(!id)continue;
      tileAt(i,j,id);
      if(id===ORE||id===EMBER){
        const x=center(i),y=center(j);
        const glow=Math.sin(scene.t*4+i*.52+j);
        light(x,y,50,id===ORE?'#00b8ff':'#ff7d28',.23+.1*glow);
        star(x-3,y-4,4+glow*4,'#f2ffed');
      }
    }
  }
  for(const k of progress.lamps){
    const i=k%world.width,j=Math.floor(k/world.width),x=center(i),y=center(j);
    if(!visible(x,y,110))continue;
    light(x,y,143,'#ffb252',.55);sprite('tiles',10,x,y+15,38);
  }
  for(const h of world.hazards){
    if(!block(h.i,h.j))continue;
    const x=h.i*T,y=h.j*T;
    for(let n=0;n<3;n++){
      const a=x+n*T/3;
      const pts=[a,y+1,a+8,y-27,a+17,y+1];
      poly(pts,'#c02e59');line(pts,'#3d142d',3,true);
      poly([a+3,y-3,a+8,y-24,a+9,y-3],'#ffb794');
    }
  }
  if(scene.boss||scene.clearDelay>0)return;
  if(tool==='build'||tool==='pick'){
    const mid=cell(hero.x),row=cell(hero.y-34);
    for(let i=mid-4;i<=mid+4;i++)for(let j=row-4;j<=row+4;j++){
      const valid=tool==='build'?canPlace(i,j):canBreak(i,j);
      if(!valid)continue;
      ctx.strokeStyle=tool==='build'?'#a0f3ff6b':'#f7e39266';ctx.lineWidth=1.4;
      ctx.strokeRect(i*T+2,j*T+2,T-4,T-4);
      if(tool==='build')rect(center(i)-2,center(j)-2,4,4,'#ffffffaa');
    }
  }
  const target=pointer||(tool==='pick'?targetBlock():null);
  if(target&&inReach(target.i,target.j)){
    ctx.strokeStyle=tool==='build'?cyan:gold;ctx.lineWidth=4;
    ctx.strokeRect(target.i*T+1,target.j*T+1,T-2,T-2);
  }
}
function visible(x,y,r=92){
  return x>=scene.cam-r&&x<=scene.cam+W+r&&y>=scene.top-r&&y<=scene.top+H+r;
}
function drawProps(){
  const y=BASE*T,t=scene.t;
  if(scene.top+H>y+110&&scene.cam+W>=(world.last-6)*T){
    const x=center(world.last-4);
    rect(x-41,y+T,82,(ROWS-BASE-2)*T,'#87ecff29');
    for(let k=0;k<8;k++){
      const h=(ROWS-1)*T-((t*107+k*135)%882);
      line([x-15,h+4,x,h-9,x+15,h+4],'#82ffffba',5);
    }
    if(hero.y>y+2*T)words('升降星门',x,hero.y-110,22,cyan);
  }
  for(const post of world.ruins){
    const x=center(post.i),floor=post.j*T;
    if(!visible(x,floor,235)||!block(post.i,post.j))continue;
    ctx.save();ctx.globalAlpha=.83;
    const pillar=area===2?2:7;
    for(let k=1;k<=4;k++)tileSprite('tiles',pillar,x-19,floor-k*42,38,42);
    tileSprite('tiles',pillar,x-59,floor-185,118,20);
    if(area===1){
      rect(x+26,floor-170,4,42,'#5a3926');
      rect(x+17,floor-131,21,28,'#693214');rect(x+20,floor-127,15,18,'#ffe688');
      light(x+27,floor-118,98,'#ffb944',.8);
    }else{
      poly([x-13,floor-166,x+13,floor-166,x+13,floor-91,x,floor-107,x-13,floor-91],'#991f30');
      star(x,floor-142,11,gold);
    }
    ctx.restore();
  }
  if(scene.cam<665){
    if(area===0){
      sprite('tiles',5,73,y,310);
      sprite('tiles',4,149,y+3,224);
      sprite('tiles',6,49,y,45);
    }else sprite('tiles',8,120,y,171);
  }
  for(const prop of world.scenery){
    const x=center(prop.i),floor=prop.j*T;
    if(!visible(x,floor,prop.size+64)||!block(prop.i,prop.j)||block(prop.i,prop.j-1))continue;
    const sheet=prop.id===12?'props':'tiles',id=prop.id===12?7:prop.id;
    sprite(sheet,id,x,floor+1,Math.round(prop.size));
  }
  for(const [index,i] of world.fires.entries()){
    const x=center(i)+(index?-24:67);
    if(!visible(x,y,180))continue;
    const active=progress.fires.includes(index);
    if(active){
      light(x,y-32,122,'#ff9d24',.42+Math.sin(t*7)*.065);
      for(let k=0;k<6;k++)rect(x+13*Math.sin(k+t*3),y-22-(k*11+t*51)%74,3,3,'#ffe17a');
    }else ctx.globalAlpha=.69;
    sprite('tiles',10,x,y+2,58);ctx.globalAlpha=1;
  }
  for(const [id,c] of world.chests.entries()){
    const x=center(c.i),floor=c.j*T,open=progress.opened.includes(id);
    if(!visible(x,floor))continue;
    if(!open){
      light(x,floor-31,84,'#ffc842',.33+.09*Math.cos(t*5));
      star(x-6,floor-84+5*Math.sin(3*t),13,'#fff1a6');
    }
    shadow(x,floor,43);sprite('props',open?4:3,x,floor,open?72:64);
  }
  for(const coin of world.coins){
    if(coin.got||!visible(coin.x,coin.y))continue;
    const h=coin.y+Math.sin(t*4+coin.x)*5;
    light(coin.x,h,32,'#ffbf40',.37);icon(5,coin.x,h,31);
    star(coin.x-7,h-7,5+4*Math.sin(coin.x+t*4),'#fffbd7');
  }
  if(progress.clear){
    const x=center(world.width-3);light(x,y-83,149,zone.color,.45);
    sprite('tiles',8,x,y,187);
    words(area===2?'星门':'前往'+zones[area+1].title,x,y-210,22,gold);
  }else if(!scene.boss&&!scene.clearDelay){
    const x=(world.last+1.5)*T;
    sprite('tiles',8,x,y,201);
    const count=progress.opened.length;
    words(count>=2?zone.boss:'星门封印  '+count+' / 2',x,y-228,24,gold);
    if(count<2)for(let n=0;n<7;n++)rect(x-59+n*20,y-143,5,142,'#a7eaffaa');
  }
}
function paintHero(){
  const p=hero,x=p.x,y=p.y;
  if(!p.hp)return;
  if(p.ground)shadow(x,y,33);
  let id=4;
  const walking=p.ground&&Math.abs(p.vx)>5;
  if(walking)id=Math.floor(p.walk*13)%4;
  if(!p.ground)id=5;
  if(p.attack>0)id=(p.action==='mine'?8:10)+(p.hit?1:0);
  if(p.guard>0)id=p.dash>0||p.dashHit?7:6;
  const sizes=[98,94,98,94,98,95,82,88,100,96,100,92];
  const anchor=[.55,.53,.56,.55,.56,.54,.52,.51,.46,.44,.45,.39];
  if(p.immune>0&&p.guard===0&&Math.floor(scene.t*15)%2)ctx.globalAlpha=.5;
  if(scene.top>300)light(x,y-38,179,'#fff483',.34);
  sprite('knight',id,x,y+(id===4?Math.round(Math.sin(scene.t*5)):0),sizes[id],p.dir,anchor[id]);
  ctx.globalAlpha=1;
  if(p.guard>0){
    light(x+35*p.dir,y-43,93,'#23f6ff',.48);
    ctx.save();ctx.translate(x,y-44);ctx.scale(p.dir,1);
    for(const [r,color,width] of [[69,'#00cafa',8],[67,'#efffff',4],[76,'#8ef6ff',2]]){
      ctx.beginPath();ctx.arc(0,0,r,-1.19,1.08);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
    }
    star(70,-3,16,'white');ctx.restore();
  }
}
function drawMobs(){
  for(const m of world.mobs){
    if(m.dead||!visible(m.x,m.y))continue;
    if(m.ground)shadow(m.x,m.y,32);
    if(m.flash>0)ctx.filter='brightness(2)';
    const y=m.y+(m.ground?Math.sin(m.x*.08)*2:0);
    sprite('foes',m.type,m.x,y,[65,56,58,67][m.type],-m.dir);
    ctx.filter='none';
    if(m.hp<m.max){
      rect(m.x-30,y-85,60,10,'#0c1532');rect(m.x-28,y-83,56*m.hp/m.max,6,'#ff6b78');
    }
    if(m.type===3)light(m.x,y-31,67,'#ff6330',.33);
  }
}
function bossArt(index,x,y,size,face=-1,pose=0){
  if(index===1){
    sprite('props',pose,x,y,Math.round(size*[.91,.7,1.05][pose]),-face);
  }else sprite('foes',(index===0?4:6)+(pose?1:0),x,y,size,-face);
}
function danger(x,r,u,kind){
  const y=BASE*T;
  ctx.save();ctx.globalAlpha=.3+Math.sin(scene.t*23)*.09;
  rect(x-r,y-83,r*2,83,'#ff354e');ctx.restore();
  rect(x-r,y-5,2*r,6,'#ff5160');rect(x-r,y-9,2*r*u,4,'#ffdda2');
  for(let dx=-1;dx<=1;dx++){
    const ax=x+dx*r*.57,ay=y-44+Math.sin(scene.t*16)*5;
    line([ax-8,ay,ax,ay+7,ax+8,ay],'#fff4cc',5);
  }
  if(kind==='meteor'){
    const h=y-60-(1-u)*465;light(x,h,78,'#ff862d',.7);
    circle(x,h,24,'#fb6827');circle(x,h,16,'#ffe288');
    poly([x-17,h-9,x+5,h-94,x+17,h-9],'#ffb12e');
  }
}
function drawFight(){
  const b=scene.boss;
  for(const wave of scene.waves){
    light(wave.x,wave.y,74,'#ff914b',.6);
    ctx.save();ctx.translate(wave.x,wave.y);ctx.scale(wave.dir,1);
    ctx.beginPath();ctx.moveTo(-28,-48);ctx.quadraticCurveTo(61,0,-28,48);
    ctx.quadraticCurveTo(8,0,-28,-48);ctx.fillStyle='#ffeb90';ctx.fill();ctx.restore();
  }
  if(b){
    const wind=b.action==='wind',leap=b.action==='leap'||b.action==='enter';
    const pose=leap?2:wind||b.action==='shoot'?1:0;
    if((wind&&b.pending==='jump')||b.action==='leap')danger(b.target,154,1-b.remaining/b.duration,'jump');
    for(const w of scene.warnings)danger(w.x,w.r,1-w.delay/w.duration,w.type);
    const h=area===2?192:178;
    shadow(b.x,BASE*T,93,15);
    light(b.x,b.y-75,167,zone.color,.16);
    if(b.flash>0)ctx.filter='brightness(2)';
    bossArt(area,b.x,b.y+2,h,b.dir,pose);ctx.filter='none';
    if(wind)words('!',b.x,b.y-h-25+Math.sin(scene.t*18)*5,49,'#ffe256');
    if(b.action==='recover')for(let n=0;n<3;n++){
      const a=scene.t*5+n*2.094;star(b.x+58*Math.sin(a),b.y-h+13*Math.cos(a)-6,14,gold);
    }
  }
  for(const b of scene.bolts){
    const color=b.reflected?cyan:b.kind==='fire'?'#ff812a':b.kind==='quake'?'#a1ef73':'#f168ff';
    const r=b.radius;
    for(let i=5;i>0;i--){
      ctx.globalAlpha=.8-i*.135;circle(b.x-i*b.vx*.023,b.y-i*b.vy*.023,r*(1-.12*i),color);
    }
    ctx.globalAlpha=1;light(b.x,b.y,3.7*r,color,.51);
    circle(b.x,b.y,r+3,'#210d48');circle(b.x,b.y,r,color);
    circle(b.x,b.y,r*.79,'#fff7ee');star(b.x,b.y,r*.73,color);
  }
}
function drawEffects(){
  for(const e of scene.effects){
    const t=e.age/e.duration;
    ctx.save();ctx.globalAlpha=clamp((1-t)*3,0,1);
    const x=e.x,y=e.y;
    if(e.kind==='chip'){
      const dx=x+e.vx*e.age,dy=y+e.vy*e.age+533*e.age**2;
      ctx.globalAlpha=1-t*t;
      if(e.i%4===0)star(dx,dy,1.47*e.size,e.color);
      else rect(dx,dy,e.size,e.size,e.color);
    }else if(e.kind==='ring'){
      ctx.globalAlpha=(1-t)*.88;circle(x,y,1+e.r*(1-(1-t)**2),e.color,2+5*(1-t));
    }else if(e.kind==='echo'){
      ctx.globalAlpha=.36*(1-t);sprite('knight',7,x,y,88,e.dir);
    }else if(e.kind==='damage'){
      words(e.text,x,y-87*(1-(1-t)**2),25+t*3,e.color);
    }else if(e.kind==='spark'){
      star(x,y-34*t,19*(1-t),cyan);
    }else if(e.kind==='coin'){
      icon(5,x-17,y-82*t,31);words('+'+e.amount,x+18,y-82*t,23,gold);
    }else if(e.kind==='loot'||e.kind==='relic'){
      const hy=y-105*(1-(1-t)**4);
      light(x,hy,106,'#fff280',.63);
      sprite(e.kind==='loot'?'props':'foes',e.kind==='loot'?5:8+area,x,hy+36,77);
    }else if(e.kind==='impact'){
      const spike=91*Math.sin(PI*t);
      for(let i=-2;i<=2;i++){
        const ax=x+i*e.r*.41;
        poly([ax-16,y,ax,y-spike,ax+13,y],e.type==='rock'?'#a7fbe3':'#ffc74b');
      }
    }else if(e.kind==='slash'){
      ctx.translate(x,y);ctx.scale(e.dir,e.reverse?-1:1);
      ctx.globalAlpha=1-t;ctx.rotate(-.75+1.5*t);
      const r=e.combo?125:108;
      ctx.beginPath();ctx.arc(0,0,r,-1.35,1.13);ctx.quadraticCurveTo(r,18,25,-r);
      ctx.fillStyle=e.combo?'#79f6ff':'#fff3a9';ctx.fill();
      ctx.beginPath();ctx.arc(0,0,r+4,-1.3,.94);
      ctx.strokeStyle='white';ctx.lineWidth=4;ctx.stroke();
    }
    ctx.restore();
  }
}
function landscape(){
  ctx.save();
  const s=scene;
  rect(0,0,W,H,ink);
  if(s.shake>.24)ctx.translate(s.shake*Math.cos(s.t*95),s.shake*.7*Math.sin(s.t*133));
  background();ctx.translate(-Math.round(s.cam),-Math.round(s.top));
  drawTerrain();drawProps();drawMobs();drawFight();paintHero();drawEffects();
  ctx.restore();
  if(s.flash>0)rect(0,0,W,H,'rgba(255,242,221,'+s.flash+')');
  if(s.hitFlash>0)rect(0,0,W,H,'rgba(255,48,56,'+s.hitFlash*.7+')');
}

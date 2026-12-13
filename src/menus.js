function panel(title,x,y,w,h,canClose=true){
  rect(0,0,W,H,'#04081cb0');
  pill(x,y+6,w,h,'#050818','#090a1b',23);
  pill(x,y,w,h,grad(y,h,'#213659','#0b1732'),'#eabc7e',22);
  pill(x+7,y+7,w-14,h-14,'#0914285a','#b691625f',17);
  for(const dx of [22,w-22])for(const dy of [22,h-22])star(x+dx,y+dy,6,'#f5cc8d');
  textLine(title,x+w/2,y+49,33,gold);
  if(canClose)iconButton('back','close',x+w-57,y+49,52);
}
function card(x,y,w,h){
  pill(x,y,w,h,'#08132bbf','#5072978a',13);
}
function forge(){
  panel('背包与锻造',101,27,1078,666);
  icon(5,167,78,35);textLine(save.coins,193,78,24,gold,'left');
  sprite('props',8,295,96,38);textLine(save.ore,317,78,24,cyan,'left');
  textLine('建材  '+save.blocks,931,77,22,mutedText);
  for(const [i,r] of recipes.entries()){
    const x=137+(i%2)*514,y=126+Math.floor(i/2)*158;
    const cost=price(r),maxed=cost.level===3;
    card(x,y,491,142);
    icon(r.icon,x+58,y+64,72);
    const name=r.title+(r.id in save.levels?'  +'+cost.level:'');
    textLine(name,x+111,y+32,25,'#fff0c5','left');
    textLine(r.text,x+111,y+70,20,mutedText,'left');
    if(!maxed){
      icon(5,x+127,y+108,28);
      textLine(cost.gold,x+149,y+109,21,save.coins>=cost.gold?gold:'#ff9393','left');
      if(cost.ore){
        sprite('props',8,x+216,y+123,30);
        textLine(cost.ore,x+235,y+109,21,save.ore>=cost.ore?cyan:'#ff9393','left');
      }
      const affordable=save.coins>=cost.gold&&save.ore>=cost.ore;
      button('craft'+i,i<4?'升级':'购买',x+346,y+44,122,54,affordable,null,22);
    }else textLine('已满级',x+405,y+73,23,cyan);
  }
  if(scene.timer>0)textLine(scene.message,640,635,23,cyan);
  else textLine('攻击 '+(16+save.levels.sword*6)+'     生命 '+hero.hp+'/'+maxHp()+
    '     星盾 '+hero.energy+'/'+maxEnergy()+'     药剂 '+save.potions,640,635,24,'#cbdff6');
}
function atlasMap(){
  panel('岛屿地图',79,26,1122,668);
  const left=122,y0=192,w=1036,h=250;
  zones.forEach((z,i)=>{
    const unlocked=!i||save.zones[i-1].clear;
    const x=left+i*351;
    const selected=i===area;
    if(unlocked&&!selected)register('island'+i,x,113,332,61);
    pill(x,113,332,61,selected?'#345a86':'#101d36',selected?gold:'#516584',11);
    ctx.globalAlpha=unlocked?1:.5;
    sprite('foes',8+i,x+37,163,39);
    textLine(z.title,x+83,145,24,selected?gold:'white','left');
    textLine(selected?'所在岛':unlocked?'前往':'未开启',x+277,145,19,unlocked?cyan:mutedText);
    ctx.globalAlpha=1;
  });
  card(left,y0,w,h);
  const sx=w/world.width,sy=h/ROWS;
  for(let i=0;i<world.width;i++){
    for(let j=0;j<ROWS;j++){
      const id=block(i,j);
      if(!id)continue;
      const colors=['','#694233','#35425f','#56dfee','#daa45b','#7182af','#ef7f42','#454e69'];
      rect(left+i*sx,y0+j*sy,sx+.65,sy+.65,!block(i,j-1)&&id!==ORE?zone.color:colors[id]);
    }
  }
  world.chests.forEach((chest,i)=>{
    const x=left+(chest.i+.5)*sx,y=y0+chest.j*sy;
    if(progress.opened.includes(i))ctx.globalAlpha=.4;
    sprite('props',progress.opened.includes(i)?4:3,x,y,29);
    ctx.globalAlpha=1;
  });
  world.fires.forEach((f,i)=>{
    if(!progress.fires.includes(i))ctx.globalAlpha=.38;
    icon(14,left+f*sx,y0+BASE*sy-14,33);ctx.globalAlpha=1;
  });
  bossArt(area,left+(world.last+14)*sx,y0+BASE*sy,60);
  const px=left+hero.x/T*sx,py=y0+hero.y/T*sy;
  circle(px,py,8,'#fffcad');circle(px,py,13+Math.sin(wallTime*6)*3,'#fff799',2);
  words('你',clamp(px,147,1135),py-48,22);
  const goal=progress.clear?'已取得'+zone.stone:progress.opened.length>=2?'星门已经开启，在最右侧挑战'+zone.boss:'任意开启两个宝箱，即可在最右侧挑战首领';
  textLine(goal,640,483,23,gold);
  for(let i=0;i<3;i++){
    const x=145+i*336;
    if(progress.fires.includes(i))button('fire'+i,'传送到'+['起点','中途','星门'][i]+'营火',x,523,315,65,false,14,22);
    else {card(x,523,315,67);textLine('营火未点亮',x+156,558,22,mutedText)}
  }
  textLine('宝箱  '+progress.opened.length+' / 4     ·     击败怪物  '+progress.defeated.length+' / '+world.mobs.length+
    '     ·     星石  '+save.zones.filter(z=>z.clear).length+' / 3',640,641,22,mutedText);
}
const guidePages=[
  [
    [0,'移动与战斗','左右移动，连续按两次跳跃可以二段跳。靠近怪物后按住攻击，第三剑能打出重击。'],
    [17,'举盾反击','按盾牌向前冲刺。光球靠近时按盾牌会自动反弹。水晶能为星盾充能。'],
    [9,'补给与复活','红药恢复 4 点生命。经过新营火会自动恢复并记录位置。倒下后保留资源和装备。']
  ],[
    [1,'挖掘矿道','点按或拖过身边的方块挖掘。切换到矿镐，按向下键可向脚下挖。基岩支撑重要建筑。'],
    [2,'自由搭建','选择锤子，再选木板、石砖或火炬。点空格搭建，点已搭好的方块回收。挖土也能补充建材。'],
    [6,'升级装备','背包里可以用水晶和金币升级装备。升级矿镐能加快挖掘，达到二级后还能多采水晶。']
  ],[
    [13,'收集三颗星石','每座岛藏着四个宝箱，开启任意两个就能挑战最右侧的守关首领。击败它就能进入下一座岛。'],
    [7,'地图与传送','点地图看宝箱与营火。迷路时可以随时返回已点亮的营火，传送会重置当前首领战。'],
    [11,'电脑快捷键','A / D 移动，空格跳跃，J 攻击，K 盾冲，Q 药剂，1 / 2 / 3 选工具，S 下挖，B 背包，M 地图，Esc 暂停。']
  ]
];
function paragraph(str,x,y,width,size,color){
  let value='';
  ctx.save();ctx.font=size+'px "Microsoft YaHei","PingFang SC",sans-serif';
  for(const ch of str){
    if(ctx.measureText(value+ch).width>width){
      textLine(value,x,y,size,color,'left',false);y+=size*1.49;value='';
    }
    value+=ch;
  }
  textLine(value,x,y,size,color,'left',false);ctx.restore();
}
function guide(){
  panel('冒险手册',138,34,1004,652);
  guidePages[bookPage].forEach(([ic,title,info],n)=>{
    const y=129+n*148;
    card(176,y,928,135);icon(ic,247,y+65,78);
    textLine(title,323,y+30,25,gold,'left');
    paragraph(info,323,y+70,750,21,'#e0ebff');
  });
  button('prev','上一页',258,590,205,56);
  textLine((bookPage+1)+' / '+guidePages.length,640,619,24,mutedText);
  button('next','下一页',817,590,205,56);
}
function pausedScreen(){
  panel('冒险暂停',337,78,606,565);
  button(save.zones[2].clear?'ending':'journal',save.zones[2].clear?'通关记录与新周目':'冒险记录与遗物',420,153,440,50,false,13,21);
  button('resume','继续冒险',419,229,442,68,true);
  button('guide','冒险手册',418,321,212,62,false,11,21);
  button('settings','声音设置',650,321,212,62,false,15,21);
  button('rescue','返回营火',418,407,212,62,false,14,21);
  if(document.fullscreenEnabled)button('expand',document.fullscreenElement?'退出全屏':'进入全屏',650,407,212,62,false,null,22);
  else button('map','岛屿地图',650,407,212,62,false,7,21);
  button('home','保存并返回标题',419,499,442,62);
  if(saveError)textLine('本机无法自动保存',640,598,21,'#ffab9f');
}
function settings(){
  panel('声音设置',383,139,514,442);
  button('music','背景音乐   '+(mutedMusic?'关':'开'),446,255,388,67,!mutedMusic);
  button('sound','游戏音效   '+(muted?'关':'开'),446,350,388,67,!muted);
  button('back','返回',446,452,388,59);
}
function ending(){
  const final=area===2;
  panel(final?'三颗星石已归位':zone.boss+'已被击败',275,62,730,591,false);
  if(final){
    for(let n=0;n<3;n++){
      const x=640+(n-1)*145;
      light(x,247,103,zones[n].color,.4);sprite('foes',8+n,x,301+Math.round(5*Math.sin(wallTime*3+n)),111);
    }
  }else{
    light(640,245,147,zone.color,.35);sprite('foes',8+area,640,313+Math.round(Math.sin(wallTime*3)*6),139);
  }
  textLine('获得'+zone.stone+'   ·   生命上限 +1',640,364,28,zone.color);
  textLine('金币 +50      水晶 +5',640,410,24,gold);
  if(final){
    textLine('击败 '+save.stats.kills+' 只怪物     开启 '+save.zones.reduce((n,z)=>n+z.opened.length,0)+'/12 个宝箱',640,465,22,mutedText);
    button('ending','通关记录',345,530,265,65);
    button('resume','自由探索',668,530,265,65,true);
  }else{
    button('onward','前往'+zones[area+1].title,389,461,502,66,true);
    button('resume','留在本岛',389,550,502,56);
  }
}
function confirmation(title,info,proceed,name,back='back'){
  panel(title,312,178,656,364,false);
  textLine(info,640,332,24,'#e4eeff');
  button(back,'返回',381,406,241,63);button(proceed,name,658,406,241,63,true);
}
function journal(){
  const done=save.zones[2].clear;
  panel('第 '+save.cycle+' 周目   ·   '+(done?'碎星岛重现光芒':'星辉遗物'),140,39,1000,642);
  textLine('每座岛打开第三个宝箱可获得遗物，第四个宝箱额外奖励 40 金币',640,143,22,mutedText);
  treasures.forEach((item,i)=>{
    const x=178+i*313,j=save.zones[i],acquired=perkLevel(item.id);
    card(x,182,296,255);
    textLine(zones[i].title+'   '+j.opened.length+'/4',x+148,217,22,zones[i].color);
    ctx.globalAlpha=acquired?1:.48;icon(item.icon,x+148,285,87);ctx.globalAlpha=1;
    textLine(item.name+(acquired?'  ·  已生效':''),x+148,357,24,gold);
    textLine(item.info,x+148,400,20,mutedText);
  });
  const stats=save.stats;
  textLine('累计击败 '+stats.kills+'     反弹 '+stats.parries+'     采掘 '+stats.breaks+'     搭建 '+stats.built,640,488,23,gold);
  if(done){
    button('resume','继续探索',317,551,270,65);
    button('cycle','开启新周目',693,551,270,65,true);
  }else button('resume','继续探索',480,551,320,65,true);
}
function drawMenu(){
  switch(page){
    case 'bag':forge();break;
    case 'map':atlasMap();break;
    case 'guide':guide();break;
    case 'pause':pausedScreen();break;
    case 'settings':settings();break;
    case 'victory':ending();break;
    case 'epilogue':case 'journal':journal();break;
    case 'confirmCycle':confirmation('开启新周目','继承装备、遗物和背包，重建岛屿并强化敌人。','beginCycle','开启','ending');break;
    case 'new':confirmation('重新开始','开始新冒险将覆盖当前存档。','confirm','新冒险');break;
    case 'travel':confirmation('穿过星门','下一站是'+zones[area+1].title+'。','onward','出发','resume');break;
    case 'dead':
      panel('骑士倒下了',336,141,608,438,false);
      icon(14,640,298,113);
      textLine('保留建造、收集和装备进度',640,401,24,mutedText);
      button('rescue','在营火复活',423,453,434,70,true);
      break;
  }
}

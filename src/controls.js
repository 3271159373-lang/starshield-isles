const codes={
  ArrowRight:'right',KeyD:'right',ArrowLeft:'left',KeyA:'left',ArrowDown:'digDown',KeyS:'digDown',
  ArrowUp:'jump',Space:'jump',KeyW:'jump',KeyJ:'attack',KeyK:'guard',KeyQ:'potion',KeyP:'pause',
  Escape:'pause',KeyB:'bag',KeyM:'map',Digit1:'combat',Digit2:'pick',Digit3:'build',
  KeyF:'expand',KeyH:'guide',Enter:'primary'
};
const activeKeys=['left','right','guard','jump','attack','digDown'];
const down=key=>pulses.has(key)||Array.from(held.values()).includes(key);
let lastTime=0,accumulator=0,menuOrigin='title',lastMenu='',drawNeeded=true;
function resetInput(){
  held.clear();pulses.clear();pointer=null;hover=null;
}
function switchPage(next){
  if(page==='game'&&next!=='game')writeProgress();
  previousPage=page;page=next;resetInput();buttons=[];drawNeeded=true;
}
function showMenu(name){
  menuOrigin=page;
  if(name==='guide')bookPage=0;
  switchPage(name);
}
function back(){
  if(['guide','settings','new'].includes(page))switchPage(menuOrigin);
  else if(page==='game')switchPage('pause');
  else if(page==='dead')relocate(progress.checkpoint);
  else if(page!=='title')switchPage('game');
}
async function fullscreen(){
  try{
    if(document.fullscreenElement)await document.exitFullscreen();
    else if(document.fullscreenEnabled)await document.documentElement.requestFullscreen();
  }catch{if(scene)notice('浏览器未开启全屏')}
}
function act(id){
  if(!id)return;
  if(id==='expand'){fullscreen();return}
  if(id==='primary'){
    if(page==='title')id='start';
    else if(page==='victory')id=area<2?'onward':'resume';
    else if(page==='dead')id='rescue';
    else if(page!=='game'&&page!=='new')id='back';
  }
  if(id==='back'||id==='pause'){back();return}
  if(id==='start'){
    if(save)loadIsland(save.index,true);else startAdventure();
    sound('charge');return;
  }
  if(id==='home'){
    writeProgress();scene=null;switchPage('title');return;
  }
  if(['settings','guide','new'].includes(id)){showMenu(id);return}
  if(id==='confirm'){startAdventure();return}
  if(id==='cycle'){switchPage('confirmCycle');return}
  if(id==='beginCycle'){newCycle();return}
  if(id==='journal'){switchPage('journal');return}
  if(id==='ending'){switchPage('epilogue');return}
  if(id==='next'||id==='prev'){bookPage=(bookPage+(id==='next'?1:2))%3;return}
  if(id==='music'){mutedMusic=!mutedMusic;storeSettings();adjustMusic();return}
  if(id==='sound'){muted=!muted;storeSettings();sound('coin');return}
  if(id==='resume'){switchPage('game');scene.gate=2;return}
  if(id==='rescue'){relocate(progress.checkpoint);return}
  if(id==='onward'){loadIsland(area+1);sound('charge');return}
  if(id==='bag'||id==='map'){
    if(page===id)switchPage('game');
    else if(page==='game'||page==='pause'){
      scene.timer=0;switchPage(id);
    }
    return;
  }
  if(page==='bag'&&id.startsWith('craft')){craft(recipes[Number(id.slice(5))].id);return}
  if(page==='map'&&id.startsWith('fire')){relocate(Number(id.slice(4)));return}
  if(page==='map'&&id.startsWith('island')){loadIsland(Number(id.slice(6)));return}
  if(page!=='game')return;
  if(id.startsWith('material')){blueprint=[BOARD,BRICK,-1][Number(id.slice(-1))];return}
  if(id==='combat'||id==='pick'||id==='build')armTool(id);
  if(id==='potion')pulses.add('potion');
}
function press(key,id){
  if(!id)return;
  drawNeeded=true;
  if(page==='game'&&activeKeys.includes(id)){
    held.set(key,id);pulses.add(id);
  }else act(id);
}
function coords(e){
  const b=canvas.getBoundingClientRect();
  return {x:(e.clientX-b.left)*W/b.width,y:(e.clientY-b.top)*H/b.height};
}
function which(point){
  return buttons.find(b=>point.x>=b.x&&point.y>=b.y&&point.x<=b.x+b.w&&point.y<=b.y+b.h)?.id;
}
function selectTile(e,pos){
  const i=cell(pos.x+scene.cam),j=cell(pos.y+scene.top);
  if(pointer?.i===i&&pointer?.j===j&&pointer.active)return;
  pointer={i,j,id:e.pointerId,active:true};
  if(tool==='build'||e.button===2){
    buildBlock(i,j);pointer.active=false;
  }else if(canBreak(i,j))useAction();
  else if(!inReach(i,j))notice('靠近后再挖掘',.85);
}
function install(){
  canvas.addEventListener('pointerdown',e=>{
    e.preventDefault();canvas.setPointerCapture(e.pointerId);enableAudio();
    const pt=coords(e),key=which(pt);
    if(key)press(e.pointerId,key);
    else if(page==='game'&&!scene.boss)selectTile(e,pt);
  });
  canvas.addEventListener('pointermove',e=>{
    hover=coords(e);drawNeeded=true;
    const key=which(hover);
    canvas.style.cursor=key?'pointer':page==='game'?'crosshair':'default';
    if(page!=='game')return;
    if(held.has(e.pointerId)&&['left','right',''].includes(held.get(e.pointerId))){
      held.set(e.pointerId,key==='left'||key==='right'?key:'');
    }else if(pointer?.id===e.pointerId&&e.buttons&&!key&&!scene.boss){
      if(tool!=='build'||cell(hover.x+scene.cam)!==pointer.i||cell(hover.y+scene.top)!==pointer.j)selectTile(e,hover);
    }
  });
  for(const type of ['pointerup','pointercancel','lostpointercapture']){
    canvas.addEventListener(type,e=>{
      held.delete(e.pointerId);
      if(pointer?.id===e.pointerId)pointer=null;
    });
  }
  window.addEventListener('keydown',e=>{
    const key=codes[e.code];if(!key)return;
    e.preventDefault();if(e.repeat)return;
    enableAudio();drawNeeded=true;
    if(page!=='game'&&!['pause','primary','expand'].includes(key)&&page!==key)return;
    press(e.code,key);
  });
  window.addEventListener('keyup',e=>held.delete(e.code));
  function suspend(){
    resetInput();
    if(page==='game'&&scene.deathDelay<=0&&scene.clearDelay<=0)switchPage('pause');
    if(scene)writeProgress();
    adjustMusic();
  }
  window.addEventListener('blur',suspend);
  window.addEventListener('pagehide',suspend);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend();else adjustMusic()});
  document.addEventListener('contextmenu',e=>e.preventDefault());
}
function paint(){
  buttons=[];ctx.save();ctx.lineJoin='round';ctx.imageSmoothingQuality='medium';
  if(!scene)titleScreen();
  else landscape();
  if(page==='game')gameControls();
  else if(page!=='title'){buttons=[];drawMenu()}
  ctx.restore();
}
function loop(now){
  const delta=clamp((now-lastTime)/1000,0,.1);
  lastTime=now;wallTime+=delta;
  if(page==='game'){
    accumulator+=delta;
    while(accumulator>=STEP&&page==='game'){
      tick(STEP);pulses.clear();accumulator-=STEP;
    }
  }else{
    accumulator=0;
    if(scene?.timer>0){scene.timer-=delta;drawNeeded=true}
  }
  if(drawNeeded||page!==lastMenu||['title','game','map','victory'].includes(page)){
    paint();drawNeeded=false;lastMenu=page;
  }
  scheduleMusic();requestAnimationFrame(loop);
}
async function init(){
  await Promise.all(Object.entries(files).map(async([name,url])=>{
    const image=new Image();image.src=url;await image.decode();art[name]=image;
  }));
  readProgress();install();document.getElementById('loading').remove();paint();
  requestAnimationFrame(loop);
}
const ready=init().catch(error=>{
  document.getElementById('loading').textContent='加载失败，请用新版浏览器打开游戏。';
  throw error;
});

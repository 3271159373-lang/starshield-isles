let audioContext,muted=false;
const rate=44100;
function note(buffer,start,length,from,to,volume,type='sine'){
  const count=Math.round(length*rate),idx=Math.round(start*rate);
  let phase=0,noise=0,seed=3141;
  for(let i=0;i<count&&i+idx<buffer.length;i++){
    const u=i/count;
    phase+=2*Math.PI*lerp(from,to,u)/rate;
    const env=Math.min(1,i/180)*Math.min(1,(count-i)/340)*Math.pow(1-u,type==='bass'?1.2:2.1);
    let wave=Math.sin(phase);
    if(type==='triangle')wave=Math.asin(wave)*.64;
    if(type==='bell')wave=.76*wave+.18*Math.sin(phase*2.01)+.06*Math.sin(phase*3.01);
    if(type==='pluck')wave=.71*wave+.22*Math.sin(phase*2)+.07*Math.sin(phase*4);
    if(type==='noise'){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      noise=noise*.5+(seed/4294967296-.5);
      wave=noise;
    }
    buffer[idx+i]+=wave*volume*env;
  }
}
function effect(buf,t,id){
  const tone=(start,d,a,b,v,kind)=>note(buf,t+start,d,a,b,v,kind);
  const chime=(hz,i=0,v=.23)=>tone(i,.39,hz,hz,v,'bell');
  const hiss=(d,v)=>tone(0,d,1,1,v,'noise');
  const thump=v=>tone(0,.28,166,41,v,'bass');
  switch(id){
    case 'jump':tone(0,.21,286,747,.19,'triangle');break;
    case 'mine':hiss(.16,.39);thump(.22);chime(932);chime(1397,.07,.14);break;
    case 'charge':case 'chest':case 'win':{
      const scale=id==='charge'?[587,740,880]:id==='chest'?[523,659,784,1046,1318,1568]:[392,493,587,784];
      scale.forEach((f,i)=>chime(f,i*.086,.21));break;
    }
    case 'coin':chime(1175,0,.13);chime(1568,.048,.12);break;
    case 'warn':tone(0,.28,455,340,.14,'triangle');tone(.24,.3,510,400,.15,'triangle');break;
    case 'boss':tone(0,.79,155,53,.29,'triangle');tone(.09,.73,233,74,.2);break;
    case 'orb':tone(0,.32,620,84,.19,'triangle');break;
    case 'guard':tone(0,.23,252,779,.22,'bell');hiss(.17,.13);break;
    case 'parry':chime(1046);chime(1568,.06);tone(0,.22,455,1496,.14);break;
    case 'cut':hiss(.17,.38);tone(0,.11,550,85,.1);break;
    case 'step':hiss(.11,.16);tone(0,.1,114,61,.17);break;
    case 'hurt':tone(0,.32,302,54,.31,'triangle');break;
    case 'blast':case 'slam':case 'hit':thump(.4);hiss(id==='hit'?.14:.35,.36);tone(.06,.44,103,32,.21);break;
  }
}
function playSound(id){
  if(!audioContext||muted)return;
  const buffer=audioContext.createBuffer(1,rate*1.3,rate);
  effect(buffer.getChannelData(0),0,id);
  const src=audioContext.createBufferSource();
  src.buffer=buffer;src.connect(audioContext.destination);src.start();
}
let musicBus, nextBeat=0, beat=0, lastTune='';
function enableAudio(){
  const Context=window.AudioContext||window.webkitAudioContext;
  if(!Context)return;
  try{
    if(!audioContext){
      audioContext=new Context();
      musicBus=audioContext.createGain();musicBus.connect(audioContext.destination);
      nextBeat=audioContext.currentTime;adjustMusic();
    }
    if(audioContext.state==='suspended')Promise.resolve(audioContext.resume()).catch(()=>{});
  }catch{
    // Audio is optional. Keep accepting touch input if the host blocks it.
    audioContext=null;musicBus=null;
  }
}
function adjustMusic(){
  if(!musicBus)return;
  musicBus.gain.setTargetAtTime(mutedMusic||document.hidden?0:.77,audioContext.currentTime,.04);
}
const tunes=[
  [[60,64,67,71,74,72,67,64],[57,60,64,69,72,71,69,64],[53,57,60,64,69,67,64,60],[55,59,62,67,71,74,79,74]],
  [[52,59,64,67,78,76,71,67],[48,55,60,67,76,71,67,64],[50,57,62,66,74,78,69,66],[47,54,59,63,71,75,78,75]],
  [[50,57,62,65,69,72,74,69],[46,53,58,62,65,69,72,74],[48,55,60,64,67,72,76,72],[45,52,57,61,64,69,73,76]]
];
function voice(midi,t,d,volume,type){
  const osc=audioContext.createOscillator(),gain=audioContext.createGain();
  osc.type=type;osc.frequency.value=440*2**((midi-69)/12);
  gain.gain.setValueAtTime(.0001,t);
  gain.gain.exponentialRampToValueAtTime(volume,t+.017);
  gain.gain.exponentialRampToValueAtTime(.0001,t+d);
  osc.connect(gain);gain.connect(musicBus);osc.start(t);osc.stop(t+d+.03);
}
function scheduleMusic(){
  if(!audioContext||mutedMusic||document.hidden||audioContext.state!=='running')return;
  const battle=page==='game'&&scene.boss;
  const key=(area||0)+(battle?'battle':'calm');
  if(lastTune!==key){beat=0;lastTune=key}
  const now=audioContext.currentTime;
  nextBeat=Math.max(nextBeat,now);
  while(nextBeat<now+.12){
    const bar=Math.floor(beat/8)%4, index=beat%8;
    const chord=tunes[area||0][bar];
    if(!index||index===4)voice(chord[0]-12,nextBeat,1.4,.083,'sine');
    const pace=battle?.181:area===1?.325:.287;
    const tone=chord[index]+(beat%64>31&&index>=3?12:0);
    if(index!==7||battle)voice(tone,nextBeat,battle?.44:.83,index%2?.026:.047,'triangle');
    if(index%4===0)voice(chord[4]+12,nextBeat,1.26,.038,'sine');
    if(battle&&index%2===0)voice(chord[1]-12,nextBeat,.33,.068,'triangle');
    beat++;nextBeat+=pace;
  }
}

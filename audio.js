// One mixer per browser document. No audio context until a trusted gesture.
window.ForgeAudio=(()=>{
 let ac,master,music,sfx,bus,track='',world='',next=0,step=0,enabled=false,peak=0,plays=0;
 const samples=new Map(),active=new Set(),last=new Map();
 function mix(){
  if(!ac)return;
  const p=AV.prefs;
  for(const [node,v] of [[master,p.muted||!save.sound?0:p.master/100],[music,p.musicOn?p.music/100:0],[sfx,p.effectsOn?p.effects/100:0]])
   node.gain.setTargetAtTime(v,ac.currentTime,.022)
 }
 // Synthesize gradually outside input handling. AudioContext still needs a gesture.
 const pending=Object.keys(window.ForgeBank?.bank||{});
 function sample(id){
  if(!samples.has(id)&&window.ForgeBank?.bank[id])samples.set(id,ForgeBank.synth(id));
  let data=samples.get(id);
  if(ac&&data instanceof Float32Array){
   const buffer=ac.createBuffer(1,data.length,24000);buffer.copyToChannel(data,0);
   samples.set(id,buffer);data=buffer
  }
  return data
 }
 function warm(){
  try{if(pending.length)sample(pending.shift())}catch{}
  if(pending.length)setTimeout(warm,8)
 }
 setTimeout(warm,1);
 function init(){
  if(!enabled||!window.ForgeBank)return;
  try{
   if(!ac){
    ac=new (window.AudioContext||window.webkitAudioContext)();
    master=ac.createGain();music=ac.createGain();sfx=ac.createGain();
    master.connect(ac.destination);music.connect(master);sfx.connect(master);mix();
    setInterval(schedule,90)
   }
   if(ac.state==='suspended')ac.resume().catch(()=>{})
  }catch{}
 }
 const unlock=e=>{if(e.isTrusted){enabled=true;init()}};
 for(const ev of ['pointerdown','keydown','touchend'])document.addEventListener(ev,unlock,true);
 document.addEventListener('visibilitychange',()=>{try{if(ac)document.hidden?ac.suspend().catch(()=>{}):init()}catch{}});
 function voice(id,dest,gain,pitch,time,priority=0){
  const buffer=sample(id);if(!buffer)return;
  // Reserve voices for combat and priority announcements.
  if(active.size>=(dest===sfx?22:14)){
   if(!priority)return;
   const old=[...active].find(x=>x.priority<priority);if(!old)return;
   old.stop();active.delete(old)
  }
  const v=ac.createBufferSource(),g=ac.createGain();
  v.buffer=buffer;v.playbackRate.value=pitch;g.gain.value=gain;
  v.connect(g);g.connect(dest);v.priority=priority;
  v.onended=()=>{active.delete(v);v.disconnect();g.disconnect()};
  v.start(time);active.add(v);peak=Math.max(peak,active.size);plays++
 }
 function play(id,gain=.33,pitch=1,priority=1){
  if(!ac||!sfx||ac.state!=='running'||!save.sound||!AV.prefs.effectsOn||AV.prefs.muted)return;
  try{
   const t=ac.currentTime;
   if(t-(last.get(id)??-9)<(priority>=2?.055:priority?.085:.155))return;
   last.set(id,t);
   // Pitch variation uses the audio clock, never the gameplay random stream.
   voice(id,sfx,gain*(.95+.05*Math.sin(t*92)),pitch*(1+.025*Math.sin(t*56)),t,priority)
  }catch{}
 }
 function context(){
  if(panel==='mpResults'||panel==='results'){
   const win=G?.result?.win??(MP.room?.result?.winner===teamOf(MP.seat.i));
   return win?'victory':'defeat'
  }
  if(G&&!G.over)return G.ot?'overtime':G.units.some(u=>u.type==='boss')?'boss':'battle';
  if(MP.seat||tab==='battle'&&mode==='Multiplayer')return 'lobby';
  return tab==='battle'?'map':'home'
 }
 function schedule(){
  if(!ac||ac.state!=='running'||document.hidden)return;
  try{
   const now=ac.currentTime,name=context(),scene=G?.map?.theme||'green';
   if(name!==track||world!==scene){
    if(bus){const old=bus;old.gain.cancelScheduledValues(now);old.gain.setTargetAtTime(0,now,.13);setTimeout(()=>old.disconnect(),950)}
    bus=ac.createGain();bus.connect(music);bus.gain.value=0;bus.gain.linearRampToValueAtTime(1,now+.55);
    track=name;world=scene;next=now+.01;step=0
   }
   const [bpm,roots,melody]=ForgeBank.score[name],fight=['battle','boss','overtime'].includes(name);
   const key=fight?{green:0,fire:-2,ice:3,ruins:-4,gem:5}[scene]||0:0;
   if(next<now-.1)next=now;
   while(next<now+.23){
    const t=next,n=step++%64,beat=n%8,root=roots[n>>3],m=melody[n>>2];
    next+=30/bpm;
    if(fight&&n%16===0)play('wind',.066,scene==='fire'?1.5:.8,0);
    if(!save.sound||!AV.prefs.musicOn||AV.prefs.muted)continue;
    const note=(id,k,v)=>voice(id,bus,v,2**((k+key)/12),t);
    if(!beat){note('viol',root-24,.21);note('viol',root-17,.089)}
    if(!(n%4)&&m!==null)note(scene==='gem'||scene==='ice'?'harp':fight?'viol':'flute',m+(n>31?-12:0),.145);
    if(beat%2===0||fight||name==='lobby')note(scene==='ice'?'harp':'lute',root+[0,7,12,7,0,12,7,12][beat]-12,.16);
    if(fight||name==='lobby'||name==='victory'){
     if([0,3,4,6].includes(beat))note('drum',beat===0?-4:3,beat? .12:.24);
     if(beat===2||beat===6)note('S',7,.08)
    }
   }
  }catch{}
 }
 return {init,mix,play,get stats(){return {track,active:active.size,peak,plays,state:ac?.state,samples:samples.size}}}
})();

'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright'),{createServer}=require('../server');
(async()=>{
 const server=createServer(),browser=await chromium.launch();
 try{
  await new Promise(r=>server.server.listen(0,'127.0.0.1',r));
  const origin='http://127.0.0.1:'+server.server.address().port;
  const p=await browser.newPage({viewport:{width:360,height:740},hasTouch:true,isMobile:true});
  // Tap the local output bus for signal tests. No microphone or system volume access.
  await p.addInitScript(()=>{
   const connect=AudioNode.prototype.connect;
   AudioNode.prototype.connect=function(target,...args){
    if(target instanceof AudioDestinationNode){
     window.probe=this.context.createAnalyser();connect.call(this,probe)
    }
    return connect.call(this,target,...args)
   };
  });
  await p.goto(origin);assert.equal(await p.evaluate(()=>!!window.probe),false);
  await p.locator('[data-act=settings]').tap();
  assert(await p.evaluate(()=>$('box').scrollWidth<=$('box').clientWidth+1));
  const track=async name=>p.waitForFunction(s=>ForgeAudio.stats.track===s,name,{timeout:3000});
  await track('map');
  const volume=async()=>p.evaluate(async()=>{
   const data=new Float32Array(probe.fftSize);
   let max=0;
   for(let i=0;i<14;i++){
    await new Promise(r=>setTimeout(r,25));probe.getFloatTimeDomainData(data);
    for(const x of data)max=Math.max(max,Math.abs(x))
   }
   return max
  });
  assert(await volume()>.0002);
  await p.locator('[data-av=muted]').check();await p.waitForTimeout(380);assert(await volume()<.0001);
  await p.locator('[data-av=muted]').uncheck();
  await p.locator('[data-av=musicOn]').uncheck();
  await p.locator('[data-av=effectsOn]').uncheck();
  await p.waitForTimeout(420);await p.evaluate(()=>AV.play('craft'));assert(await volume()<.0001);
  await p.locator('[data-av=effectsOn]').check();await p.evaluate(()=>AV.play('craft'));assert(await volume()>.001);
  await p.locator('[data-av=musicOn]').check();
  await p.locator('[data-av=reduce]').check();await p.reload();
  assert(await p.evaluate(()=>AV.prefs.reduce&&document.body.classList.contains('av-still')));
  await p.mouse.click(8,8);
  await p.evaluate(()=>{tab='cards';menu()});await track('home');
  await p.evaluate(()=>{tab='battle';mode='Multiplayer';menu()});await track('lobby');
  await p.evaluate(()=>{save.tutorial=false;startBattle(1)});await track('battle');
  await p.evaluate(()=>spawn('boss','E'));await track('boss');
  await p.evaluate(()=>{G.ot=true});await track('overtime');
  await p.evaluate(()=>{G.ot=false;end(true)});await track('victory');
  await p.evaluate(()=>{startBattle(1);end(false)});await track('defeat');
  await p.emulateMedia({reducedMotion:'reduce'});
  assert(await p.evaluate(()=>{AV.prefs.reduce=false;AV.apply();return document.body.classList.contains('av-still')}));
  console.log('PASS gesture gate, output signal, mute, independent buses, eight music contexts, 360px settings, reduce motion');
 }finally{server.stop();await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

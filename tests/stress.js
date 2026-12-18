
'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {createServer}=require('../server'),{click}=require('./browser-tools');
(async()=>{
 const server=createServer(),browser=await chromium.launch(),pages=[],errors=[];
 const all=fn=>Promise.all(pages.map(fn));
 const wait=fn=>all(p=>p.waitForFunction(fn,null,{timeout:30000}));
 try{
  await new Promise(r=>server.server.listen(0,'127.0.0.1',r));
  const url='http://127.0.0.1:'+server.server.address().port;
  for(let i=0;i<4;i++){
   const p=await browser.newPage({viewport:i%2?{width:360,height:740}:{width:390,height:844},hasTouch:true,isMobile:true});
   pages.push(p);p.on('pageerror',e=>errors.push(String(e)));
   await p.goto(url);await p.evaluate(i=>{
    save.sound=false;save.tutorial=false;save.decks[save.active]=['bones','archers','patrol','knight'];store();
    stash('forgeName','Forge '+(i+1));menu()
   },i);
  }
  const [a,b,c,d]=pages;
  for(const k of ['settings','dev','mpDebug','mpTeamTest competitive'])await click(a,k);
  await a.waitForFunction(()=>MP.room?.phase==='lobby');
  const code=await a.evaluate(()=>MP.seat.code),r=server.rooms.get(code);
  for(const p of [b,c,d]){await p.goto(url+'/?room='+code);await p.waitForFunction(()=>MP.room?.phase==='lobby')}
  assert(r.test);await all(p=>click(p,'mpReady'));await wait(()=>G?.pvp&&!G.waiting);
  for(let i=0;i<4;i++)await all(p=>click(p,'play '+i));
  await wait(()=>G.units.length===40);
  await click(a,'pause');await click(a,'mpDebug');
  await a.waitForFunction(()=>MP.debug?.roster?.length===4&&MP.debug?.lane?.length===40);
  await click(a,'close');
  await b.waitForTimeout(2200);
  if(process.env.CAPTURE)await b.screenshot({path:process.env.CAPTURE+'/forty.png'});
  const perf=r.perf,t=r.match.t;
  console.log('40-unit burst',{seconds:t,meanTickMs:perf.ms/perf.steps,peakMs:perf.max,rate:perf.frames/4/t,kBPerSecPerPlayer:perf.bytes/4000/t});
  for(const p of [c,d]){await click(p,'pause');await click(p,'mpSurrender');await click(p,'mpConfirm')}
  await wait(()=>panel==='mpResults');
  await all(p=>click(p,'mpAgain'));await wait(()=>MP.room.phase==='lobby');
  await all(p=>click(p,'mpReady'));await wait(()=>G?.pvp&&!G.waiting&&MP.room.round===2);
  for(let i=0;i<4;i++)await Promise.all([a,b].map(p=>click(p,'play '+i)));
  await wait(()=>panel==='mpResults');
  assert.equal(r.result.reason,'castle');assert.equal(r.result.winner,0);
  assert.deepEqual(await all(p=>p.locator('#box h2').innerText()),['Victory','Victory','Defeat','Defeat']);
  assert.deepEqual(errors,[]);console.log('PASS 40-unit burst, developer tools and synchronized castle victory',r.result.seconds);
 }finally{server.stop();await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

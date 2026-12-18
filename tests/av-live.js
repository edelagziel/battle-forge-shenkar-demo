// Uses a running local game with four isolated, disposable browser profiles.
'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
const {click}=require('./browser-tools'),fs=require('node:fs');
(async()=>{
 const browser=await chromium.launch(),pages=[],errors=[],url='http://localhost:3000/';
 const all=fn=>Promise.all(pages.map(fn));
 try{
  for(let i=0;i<4;i++){
   const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
   pages.push(p);p.on('pageerror',e=>errors.push(String(e)));
   await p.goto(i&&process.env.BF_LAN?process.env.BF_LAN:url);
   await p.evaluate(i=>{
    save.tutorial=false;save.decks[save.active]=['bones','archers','patrol','knight'];store();
    stash('forgeName',['Aspen','Iris','Rune','Sage'][i]);menu()
   },i)
  }
  const [a,b,c,d]=pages;
  for(const k of ['settings','dev','mpDebug','mpTeamTest competitive'])await click(a,k);
  await a.waitForFunction(()=>MP.room?.phase==='lobby');
  const link=await a.evaluate(()=>[MP.seat.code,MP.seat.invite]);
  console.log('LAN invitation on',new URL(link[1]).origin);
  for(const p of [b,c,d]){
   await p.goto((process.env.BF_LAN||url)+'?room='+link[0]);
   await p.waitForFunction(()=>MP.room?.phase==='lobby')
  }
  await all(p=>click(p,'mpReady'));await all(p=>p.waitForFunction(()=>G?.pvp&&!G.waiting));
  await all(p=>p.evaluate(()=>{
   window.bench={ts:[],repeats:0,bad:0,peak:0,dust:0};
   const loop=t=>{
    if(!G?.pvp)return;
    bench.ts.push(t);bench.peak=Math.max(bench.peak,G.units.length);
    bench.dust=Math.max(bench.dust,AV.effects.dust.length);requestAnimationFrame(loop)
   };
   requestAnimationFrame(loop);
   MP.ws.addEventListener('message',e=>{
    const f=JSON.parse(e.data);if(f.type!=='frame'||!G?.pvp||!f.fx.length)return;
    const start=[G.fx.length,AV.effects.count,ForgeAudio.stats.plays];
    frameMP(f);bench.repeats++;
    if(start.join()!==[G.fx.length,AV.effects.count,ForgeAudio.stats.plays].join())bench.bad++
   })
  }));
  for(let i=0;i<4;i++)await all(p=>click(p,'play '+i));
  await all(p=>p.waitForFunction(()=>AV.actors.size===40));
  const dirs=await all(p=>p.evaluate(()=>[...new Set([...AV.actors.values()].map(a=>a.unit.side+':'+a.dir))].sort()));
  for(const pair of dirs)assert.deepEqual(pair,['E:-1','P:1']);
  await a.waitForTimeout(3050);
  await a.screenshot({path:path.resolve(__dirname,'../screenshots/team.png')});
  for(let j=0;j<5;j++){
   await all(p=>p.evaluate(()=>{if(!$('price-soldier').closest('button').disabled)action('unit','soldier')}));
   await a.waitForTimeout(2700)
  }
  await click(a,'pause');await click(a,'mpDebug');
  await a.waitForFunction(()=>MP.debug?.perf);
  const perf=await a.evaluate(()=>MP.debug.perf);
  const clients=await all(p=>p.evaluate(()=>{
   const {ts,...other}=bench,dt=ts.slice(1).map((v,i)=>v-ts[i]);
   return {...other,fps:+(1000*dt.length/(ts.at(-1)-ts[0])).toFixed(2),worst:+Math.max(...dt).toFixed(1),long:dt.filter(n=>n>50).length,voices:ForgeAudio.stats.peak,broken:AV.broken}
  }));
  for(const v of clients)assert(v.repeats>0&&!v.bad&&!v.broken&&v.voices<=22);
  const record={seconds:perf.steps/30,meanTick:perf.ms/perf.steps,peakTick:perf.max,Hz:perf.frames/4/(perf.steps/30),kBps:perf.bytes/4000/(perf.steps/30),clients};
  console.log(record);fs.writeFileSync(path.resolve(__dirname,'../team-performance.json'),JSON.stringify(record,null,2)+'\n');
  await click(a,'close');
  for(const p of [c,d]){await click(p,'pause');await click(p,'mpSurrender');await click(p,'mpConfirm')}
  await all(p=>p.waitForFunction(()=>panel==='mpResults'));assert.deepEqual(errors,[]);
  for(const p of pages)await click(p,'mpLeave');
  console.log('PASS mirrored views, duplicate frames, sustained combat, results and leave')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

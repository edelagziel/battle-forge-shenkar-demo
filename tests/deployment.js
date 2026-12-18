'use strict';
// Acceptance against an actual production server; no rule overrides or test rooms.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {click}=require('./browser-tools');
const url=process.env.DEMO_URL;
if(!url)throw Error('Set DEMO_URL to the deployed HTTPS origin');
const report={url,checks:[],errors:[],requestsFailed:[]};
const check=(name,data={})=>{report.checks.push({name,...data});console.log('PASS',name,JSON.stringify(data))};
async function knight(p){
 const touch=p.viewportSize().width<600;
 const cdp=touch?await p.context().newCDPSession(p):null;
 for(const [mat,cell] of [['I',0],['I',3],['S',6]]){
  const a=await p.locator(`[data-mat="${mat}"]`).boundingBox();
  const b=await p.locator(`[data-cell="${cell}"]`).boundingBox();
  const from={x:a.x+a.width/2,y:a.y+a.height/2},to={x:b.x+b.width/2,y:b.y+b.height/2};
  if(cdp){
   for(const [type,touchPoints] of [['touchStart',[from]],['touchMove',[to]],['touchEnd',[]]])await cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
  }else{
   await p.mouse.move(from.x,from.y);await p.mouse.down();
   await p.mouse.move(to.x,to.y,{steps:4});await p.mouse.up();
  }
 }
 if(cdp)await cdp.detach();
 await p.waitForFunction(()=>matched()==='knight');
 await click(p,'craft');await p.waitForFunction(()=>G.crafted>=1);
}
(async()=>{
 fs.mkdirSync('output/playwright',{recursive:true});
 const browser=await chromium.launch();
 const pages=[];
 try{
  for(const [width,height,mobile] of [[390,844,true],[1280,900,false],[360,740,true],[412,915,true]]){
   const ctx=await browser.newContext({viewport:{width,height},isMobile:mobile,hasTouch:mobile});
   const p=await ctx.newPage();pages.push(p);p.setDefaultTimeout(30000);
   p.on('pageerror',e=>report.errors.push(e.message));
   p.on('response',r=>{if(r.status()>=400)report.requestsFailed.push({url:r.url(),status:r.status()})});
   p.on('requestfailed',r=>report.requestsFailed.push({url:r.url(),error:r.failure()?.errorText}));
   await p.goto(url,{waitUntil:'networkidle',timeout:180000});
   await p.waitForFunction(()=>typeof save==='object');
   // Only bypass the first-run help and mute test playback. No unlocks or cheats.
   await p.evaluate(()=>{save.tutorial=false;save.sound=false;store();closePanel();menu()});
   assert.equal(await p.evaluate(()=>DEVELOPMENT),false);
   await click(p,'settings');assert.equal(await p.getByRole('button',{name:'Developer tools',exact:true}).count(),0);
   await click(p,'close');
  }
  const [a,b]=pages;
  await click(a,'stage 1');await click(a,'start');
  await a.waitForFunction(()=>G&&!G.pvp&&G.t>1);
  await click(a,'play 0');await knight(a);
  await a.waitForFunction(()=>G.units.some(u=>u.side==='P'));
  await a.screenshot({path:'output/playwright/deployed-campaign.png'});
  check('single-player campaign advances, deploys and crafts');
  await a.reload();await a.waitForFunction(()=>!G);
  for(const mode of ['classic','competitive'])for(const size of [1,2]){
   const active=pages.slice(0,size*2);
   await click(a,'mode Multiplayer');await click(a,'mpFormat '+size);await click(a,'mpMode '+mode);
   await click(a,'mpCreate');await a.waitForFunction(()=>MP.room?.phase==='lobby');
   const invite=await a.evaluate(()=>MP.seat.invite);
   assert.equal(new URL(invite).origin,new URL(url).origin);
   const test=await a.evaluate(()=>MP.seat.test);assert.equal(test,false);
   for(const p of active.slice(1)){await p.goto(invite);await p.waitForFunction(()=>MP.room?.phase==='lobby')}
   await Promise.all(active.map(p=>click(p,'mpReady')));
   await Promise.all(active.map(p=>p.waitForFunction(()=>G?.pvp&&!G.waiting&&G.t>1)));
   assert.equal(await a.evaluate(()=>MP.ws.url.startsWith(location.protocol==='https:'?'wss:':'ws:')),true);
   await Promise.all(active.map(p=>click(p,'play 0')));
   await Promise.all(active.map(p=>p.waitForFunction(()=>G.used>=1&&G.units.length>=2)));
   await knight(a);
   await knight(b);
   await a.reload();await a.waitForFunction(()=>G?.pvp&&!G.waiting&&G.crafted>=1);
   for(const p of active){
    const layout=await p.evaluate(()=>({width:innerWidth,overflow:document.documentElement.scrollWidth>innerWidth+2,cell:document.querySelector('.cell').getBoundingClientRect().width}));
    assert.equal(layout.overflow,false);assert(layout.cell>=40);
    check(`${size}v${size} ${mode} layout`,layout);
   }
   await a.screenshot({path:`output/playwright/deployed-${size}v${size}-${mode}.png`});
   await click(a,'pause');await click(a,'mpSurrender');await click(a,'mpConfirm');
   if(size===2){ // Seat order is host, then join order.
    await click(active[1],'pause');await click(active[1],'mpSurrender');await click(active[1],'mpConfirm');
   }
   await Promise.all(active.map(p=>p.waitForFunction(()=>panel==='mpResults')));
   await Promise.all(active.map(p=>click(p,'mpLeave')));
   check(`${size}v${size} ${mode} public room, invitations, live combat, crafting, reload/reconnect and results`);
  }
  for(const path of ['/healthz','/shared.js','/online.js','/audio.js','/presentation.js','/assets/audio/forge.js','/assets/characters/company.js','/assets/environments/kingdoms.js','/assets/effects/magic.js']){
   const r=await a.request.get(url+path);assert.equal(r.status(),200,path);
  }
  for(const path of ['/server.js','/.env','/.git/config','/package.json','/tests/browser.js','/debug.log','/.tools/render-auth/cli.yaml']){
   const r=await a.request.get(url+path);assert.equal(r.status(),404,path);
  }
  check('all runtime assets load and private files return 404');
  assert.deepEqual(report.errors,[]);assert.deepEqual(report.requestsFailed,[]);
  check('no browser exceptions or failed network requests');
 }finally{
  fs.writeFileSync('output/playwright/deployment-verification.json',JSON.stringify(report,null,2));
  await browser.close();
 }
})().catch(e=>{console.error(e);process.exitCode=1});

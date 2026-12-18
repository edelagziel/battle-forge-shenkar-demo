'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {createServer}=require('../server'),{RULES,CARDS}=require('../shared'),expected=require('./collection-v3.json');
const {click,book,craft}=require('./browser-tools');
async function collection(p){
 await p.evaluate(()=>{save.cash=500;save.tutorial=false;save.sound=false;save.up={castle:1,start:1};grant('archers');grant('nova');store();menu()});
 await click(p,'tab cards');
 assert.deepEqual(await p.locator('#cardGrid>.major>.shelfHead span:first-child').allTextContents(),['My Standard Cards','My Advanced Cards','Standard Cards Available to Buy','Advanced Cards Available to Buy','Other Material Combinations','Locked by Materials']);
 assert.equal(await p.locator('.rcard').count(),40);
 assert.equal(await p.locator('.rcard.advanced').count(),14);
 await click(p,'cardType spell');assert(await p.locator('.rcard.advanced.spell:visible').count()>0);
 await click(p,'cardType all');
 await click(p,'fold locked');await click(p,'inspect wall');assert.equal(await p.locator('[data-act="buy wall"]').count(),0);await click(p,'close');
 await click(p,'fold advanced');await click(p,'inspect berserker');await click(p,'buy berserker');await click(p,'pick berserker');
 assert(await p.evaluate(()=>deck().includes('berserker')&&save.cash===380&&known('berserker')));
 await click(p,'fold myAdvanced');await p.waitForFunction(()=>document.querySelector('#group-myAdvanced').hidden);
 await click(p,'fold myAdvanced');await click(p,'tab recipes');
 assert.equal(await p.locator('#group-other .recipeRow.advanced').count(),1);
 await click(p,'fold advanced');await click(p,'inspect berserker');await click(p,'mirror');await click(p,'hidePattern');
 assert.equal(await p.locator('.studyGrid.reflected.covered').count(),1);await click(p,'hidePattern');await click(p,'close');
 await click(p,'fold other');await click(p,'inspect nova');await click(p,'close');
 await click(p,'filter');await click(p,'tierFilter advanced');await click(p,'applyFilters');
 assert.equal(await p.locator('.recipeRow').count(),2);await click(p,'filter');await click(p,'resetFilters');
 await p.reload();assert(await p.evaluate(()=>save.owned.includes('berserker')&&deck().includes('berserker')));
 await click(p,'stage 1');await click(p,'start');await book(p);await click(p,'play 3');await craft(p,true,true);
 await click(p,'play 0');await click(p,'quick berserker');await click(p,'craft');
 assert(await p.evaluate(()=>G.metrics.advanced===2&&G.metrics.quick===1&&!G.recent[0].ready));
 await p.reload();
 console.log('PASS inventory, purchase, deck, study, practice, filters, reload, Campaign book, touch craft, Soul, Quick');
}
async function coverage(p){
 const r=await p.evaluate(ref=>{
  const old=save;save=fresh();
  if(rowsFor('recipes').some(x=>x.c.recipeVisibility==='advanced')||!studyCollection().includes('Advanced Recipes'))throw Error('Empty section');
  save.mats.push('F','D');save.cash=10000;grant('berserker');grant('stormbone');
  const mixed=rowsFor('cards');
  if(new Set(mixed.map(x=>x.group)).size!==6||mixed.length!==40)throw Error('Expected six nonempty groups');
  for(const x of mixed){
   const [,tier,recipe]=ref[x.id],keys=[...recipe.join('')].filter(k=>k!=='.');
   const group=save.owned.includes(x.id)?'my'+tierName(tier):keys.some(k=>!save.mats.includes(k))?'locked':keys.some(k=>!save.loadout.includes(k))?'other':tier;
   if(group!==x.group||x.canBuy!==(group!=='locked'&&!x.have))throw Error(x.id+' purchase or visibility');
  }
  save.mats=Object.keys(MAT);ids.forEach(grant);
  const checks=lab();if(checks.some(x=>!x.ok))throw Error(JSON.stringify(checks.filter(x=>!x.ok)));
  let cases=0;
  const sorted=x=>x.sort().join();
  for(const kit of allKits()){
   save.loadout=kit;
   const rec=rowsFor('recipes'),inv=rowsFor('cards');
   if(new Set(inv.map(x=>x.id)).size!==40||new Set(rec.map(x=>x.id)).size!==40)throw Error('coverage');
   for(const [id,[name,tier,recipe]] of Object.entries(ref)){
    const fits=recipe.join('').split('').every(k=>k==='.'||kit.includes(k));
    if(inv.find(x=>x.id===id).group!=='my'+tierName(tier)||rec.find(x=>x.id===id).group!==(fits?tier:'other'))throw Error(name);
   }
   const want=sorted(rec.filter(x=>x.group==='standard').map(x=>x.id));
   for(const mode of ['campaign','classic','competitive']){
    G=createBattle(1);G.pvp=mode!=='campaign';G.up={};G.pool=ids;G.hand=[{id:'knight'},null,null,null];
    const doc=document.createElement('div');doc.innerHTML=recipes(true);
    if(sorted([...doc.querySelectorAll('[data-recipe]')].map(x=>x.dataset.recipe))!==want||doc.querySelectorAll('.mini').length!==rec.filter(x=>x.group==='standard').length)throw Error(mode+kit);
    G=null;cases++;
   }
  }
  save=old;return {cases,lab:checks.length};
 },expected);console.log('PASS full ownership',r);
}
async function pair(a,b,mode,host,url){
 const classic=mode==='classic',both=fn=>Promise.all([a,b].map(fn));
 const saves=await both(p=>p.evaluate(()=>JSON.stringify(save)));
 await click(a,'mode Multiplayer');await click(a,'mpMode '+mode);await click(a,'mpCreate');
 await a.waitForFunction(()=>MP.room?.phase==='lobby');
 const [code,link]=await a.evaluate(()=>[MP.seat.code,MP.seat.invite]);
 if(link)assert(!/localhost|127\.0/.test(link));
 if(classic){
  await click(b,'mode Multiplayer');await click(b,'mpJoin');await b.fill('#mpCode',code);await click(b,'mpEnter');
 }else await b.goto(url+'/?room='+code);
 await both(p=>p.waitForFunction(()=>opponent()?.connected));
 const room=host.rooms.get(code);
 assert.equal(room.seats[1].progress.pool.length,classic?5:40);
 await click(a,'mpReady');await a.waitForFunction(()=>currentSeat().ready);await click(a,'mpEdit deck');
 await a.waitForFunction(()=>!currentSeat().ready);
 assert.equal(await a.locator('.mpList [data-act="mpPick berserker"]').count(),1);
 await click(a,'mpPick berserker');await a.waitForFunction(()=>currentSeat().build.deck.length===3);await click(a,'close');
 await click(b,'mpEdit kit');await click(b,'mpPick X');await b.waitForFunction(()=>currentSeat().build.kit.length===3);
 await click(b,'mpPick X');await b.waitForFunction(()=>currentSeat().build.kit.length===4);await click(b,'close');
 await both(p=>click(p,'mpReady'));await both(p=>p.waitForFunction(()=>MP.room?.phase==='countdown'));
 await both(p=>p.waitForFunction(()=>G?.pvp&&!G.waiting));
 const [left,right]=room.match.players;
 assert.equal(left.pMax,RULES.hp+(classic?40:0));assert.equal(right.pMax,RULES.hp);
 assert.equal(left.bonus.start,classic?5:0);
 await both(p=>book(p));
 await both((p,i)=>craft(p,i===0,i===0));
 assert(left.gold<right.gold);
 await both(p=>click(p,'play 3'));
 await both(p=>p.waitForFunction(()=>G.units.length===2&&G.units.find(x=>x.side==='P').x<G.units.find(x=>x.side==='E').x));
 await click(a,'quick berserker');await click(a,'craft');
 await a.waitForFunction(()=>G.crafted===2&&!G.recent[0].ready);
 assert.equal(right.crafted,1);
 await a.reload();await a.waitForFunction(()=>G?.pvp&&!G.waiting&&G.crafted===2);
 await both(p=>p.waitForFunction(()=>G.units.length<2));
 await both(p=>p.waitForFunction(()=>G.ot));
 assert(await a.evaluate(()=>G.pHp)===await b.evaluate(()=>G.eHp));
 if(classic){
  await click(b,'pause');await click(b,'mpSurrender');await click(b,'mpConfirm');
 }
 await both(p=>p.waitForFunction(()=>panel==='mpResults'));
 const results=await both(p=>p.evaluate(()=>MP.room.result));assert.deepEqual(...results);
 const [x,y]=results[0].stats.map(s=>s.hp/s.max);
 const winner=classic?0:x===y?-1:x>y?0:1;
 assert.equal(results[0].winner,winner);
 assert.equal(results[0].reason,classic?'surrender':'time');
 assert.deepEqual(await both(p=>p.locator('#box h2').innerText()),[0,1].map(i=>winner===-1?'Draw':winner===i?'Victory':'Defeat'));
 await click(a,'mpAgain');await a.waitForFunction(()=>currentSeat().again);assert.equal(room.phase,'results');
 await click(b,'mpAgain');await both(p=>p.waitForFunction(()=>G?.pvp&&MP.room.round===2&&!G.waiting));
 if(classic){
  await click(a,'pause');await click(a,'mpSurrender');await click(a,'mpConfirm');await both(p=>p.waitForFunction(()=>panel==='mpResults'));
  await click(a,'mpLobby');await both(p=>p.waitForFunction(()=>MP.room.phase==='lobby'));
  await both(p=>click(p,'mpLeave'));
 }else{
  await b.evaluate(()=>{MP.ws.onclose=null;MP.ws.close()});
  await a.waitForFunction(()=>panel==='mpResults');assert.equal(room.result.reason,'forfeit');
  await click(a,'mpLeave');
 }
 assert.deepEqual(await both(p=>p.evaluate(()=>JSON.stringify(save))),saves);
 console.log('PASS',mode,'two clients, lobby, ready reset, timers, mirrored combat, crafting, refresh, results, rematch, save isolation');
 if(classic)await both(p=>p.reload());
}
(async()=>{
 const browser=await chromium.launch(),host=createServer({normal:13,overtime:7,reconnect:4}),errors=[];
 const pages=[];
 try{
  await new Promise(r=>host.server.listen(0,'127.0.0.1',r));
  const url='http://127.0.0.1:'+host.server.address().port;
  for(const options of [{viewport:{width:390,height:844},hasTouch:true,isMobile:true},{viewport:{width:1220,height:900}}]){
   const p=await browser.newPage(options);pages.push(p);p.setDefaultTimeout(15000);
   p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)});await p.goto(url);
  }
  const [a,b]=pages;
  assert.deepEqual(await a.evaluate(()=>CARDS),CARDS);
  await coverage(a);await collection(a);
  await b.evaluate(()=>{save.sound=false;grant('archers');grant('berserker');store()});
  for(const mode of ['classic','competitive'])await pair(a,b,mode,host,url);
  assert.deepEqual(errors,[]);console.log('PASS no browser errors');
 }catch(e){
  for(const p of pages)console.error(await p.evaluate(()=>[document.body.innerText.slice(-260),panel,MP.room?.phase,G?.t,G?.table,MP.errors]));
  throw e;
 }finally{host.stop();await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})


'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {createServer}=require('../server'),{RULES,TEAM}=require('../shared');
const {click,book,craft}=require('./browser-tools');
const names=['Eden','Mira','Ori','Kai'];
const capture=async(p,name)=>{if(process.env.CAPTURE)await p.screenshot({path:process.env.CAPTURE+'/'+name+'.png'})};
async function test(mode){
 const classic=mode==='classic',browser=await chromium.launch(),host=createServer({reconnect:5}),errors=[],pages=[];
 const all=fn=>Promise.all(pages.map(fn));
 const wait=fn=>all(p=>p.waitForFunction(fn));
 async function measure(label){
  const data=await all(p=>p.evaluate(()=>{
   const shown=s=>[...document.querySelectorAll(s)].filter(el=>el.offsetWidth);
   const overflow=shown('body,.online,.teamRow,.teamFooter,.btop,#s-battle,#b-table,#box').filter(el=>el.scrollWidth>el.clientWidth+2);
   const widths=shown('.cell').map(el=>el.getBoundingClientRect().width);
   const btn=shown('.online button:not([disabled])');
   return {overflow:overflow.map(el=>el.className),cell:widths[0],min:btn.length?Math.min(...btn.map(b=>b.getBoundingClientRect().height)):undefined};
  }));
  for(const d of data){assert.deepEqual(d.overflow,[]);if(d.cell)assert(d.cell>=40);if(d.min)assert(d.min>=44)}
  console.log(label,data.map(x=>x.cell||x.min));
 }
 try{
  await new Promise(r=>host.server.listen(0,'127.0.0.1',r));
  const url='http://127.0.0.1:'+host.server.address().port;
  for(const [width,height] of [[390,844],[360,740],[412,915],[375,667]]){
   const ctx=await browser.newContext({viewport:{width,height},hasTouch:true,isMobile:true});
   const p=await ctx.newPage();pages.push(p);p.setDefaultTimeout(12500);
   p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)});
   await p.goto(url);
  }
  const saves=await all((p,i)=>p.evaluate(({name,i,classic})=>{
   save.sound=false;save.tutorial=false;grant('archers');
   if(classic)grant('berserker');
   save.up=i===0?{start:2,castle:3,guard:1}:i===2?{castle:1}:{};
   store();stash('forgeName',name);menu();
   return ({save,stored:JSON.parse(localStorage.getItem(KEY))});
  },{name:names[i],i,classic}));
  const [a,b,c,d]=pages;
  await all(p=>click(p,'mode Multiplayer'));await click(a,'mpFormat 2');await click(a,'mpMode '+mode);
  await measure('Landing');await capture(a,'formats');await click(a,'mpCreate');
  await a.waitForFunction(()=>MP.room?.phase==='lobby');
  const code=await a.evaluate(()=>MP.seat.code),room=host.rooms.get(code);
  const join=async p=>{await p.goto(url+'/?room='+code);await p.waitForFunction(()=>!!MP.room)};
  await click(b,'mpJoin');await b.fill('#mpCode',code);await click(b,'mpEnter');await b.waitForFunction(()=>MP.room?.players.filter(Boolean).length===2);
  await click(b,'mpReady');await b.waitForFunction(()=>currentSeat().ready);
  await click(b,'mpMove 1-3');await b.waitForFunction(()=>MP.seat.i===3&&!currentSeat().ready);
  await join(c);await join(d);await wait(()=>MP.room?.players.every(Boolean));
  await click(c,'mpReady');await a.waitForFunction(()=>MP.room.players[1].ready);

  for(const p of [b,c,d])assert.equal(await p.locator('[data-act="mpSwap"]').count(),0);
  for(const p of [a,b]){
   await click(p,'mpSlot 2');assert.equal(await p.locator('#box .miniBuild').count(),2);
   assert.equal(await p.locator('#box [data-act^="mpMove"]').count(),0);await click(p,'close');
  }
  const roster=async expected=>{
   await all(p=>p.waitForFunction(expected=>!MP.room.swapId&&MP.room.players.map(p=>p.name).join('|')===expected,expected.join('|')));
   await all(async(p,i)=>{
    assert.equal(await p.evaluate(()=>currentSeat().name),names[i]);
    assert.equal(await p.evaluate(()=>MP.room.host),expected.indexOf('Eden'));
    const shown=await p.locator('.teamSlot .seatName').allTextContents();
    assert.equal(shown.length,4);expected.forEach((name,j)=>assert(shown[j].includes(name)));
   });
  };
  const choose=async(i,j)=>{
   await a.tap('[data-act="mpSwap"]');
   await a.tap(`[data-act="mpSelect ${i}"]`);
   assert(await a.locator('[data-act="mpSwapConfirm"]').isDisabled());
   await a.tap(`[data-act="mpSelect ${j}"]`);
   assert.equal(await a.locator('.picked[aria-pressed="true"]').count(),2);
   assert(await a.locator('[data-act="mpSwapConfirm"]').isEnabled());
  };
  await capture(a,'swap-full');
  await choose(1,3);await measure('Selecting');await capture(a,'swap-pair');
  assert.equal(room.seats[1].name,'Ori');
  await click(a,'mpSelect 1');assert.equal(await a.locator('.picked').count(),1);
  await click(a,'mpSwapCancel');await roster(['Eden','Ori','Kai','Mira']);assert(room.seats[1].ready);
  await choose(1,3);await click(a,'mpSwapConfirm');await roster(['Eden','Mira','Kai','Ori']);
  await wait(()=>!MP.room.players.some(p=>p.ready));
  await choose(2,3);await click(a,'mpSwapConfirm');await roster(names);
  await all(p=>click(p,'mpReady'));await wait(()=>MP.room.phase==='countdown');
  await choose(0,3);await wait(()=>MP.room.phase==='lobby'&&!!MP.room.swapId);
  await a.waitForTimeout(3150);
  assert.equal(room.phase,'lobby');assert(room.seats.every(p=>p.ready));
  await click(a,'mpSwapConfirm');await roster(['Kai','Mira','Ori','Eden']);
  await wait(()=>MP.room.players.map(p=>Number(p.ready)).join('')==='0110');
  await choose(3,0);await click(a,'mpSwapConfirm');await roster(names);
  await Promise.all([b,c].map(p=>click(p,'mpReady')));
  await wait(()=>!MP.room.players.some(p=>p.ready));
  console.log('PASS 4/4 player and host swaps, inspection, cancel, highlight, countdown and readiness');

  await all((p,i)=>p.waitForFunction(i=>MP.seat.i===i,i));
  assert.equal(room.mode,mode);
  await measure('Lobby');await capture(a,'team-lobby');await capture(d,'short-lobby');
  await click(a,'mpReady');await a.waitForFunction(()=>currentSeat().ready);await click(a,'mpEdit deck');
  await a.waitForFunction(()=>!currentSeat().ready);await click(a,'mpPick berserker');await a.waitForFunction(()=>currentSeat().build.deck.length===4);
  await click(a,'mpPick snare');await a.waitForFunction(()=>currentSeat().build.deck.length===3);await click(a,'close');
  await all(p=>click(p,'mpReady'));await wait(()=>MP.room?.phase==='countdown');
  await wait(()=>G?.pvp&&!G.waiting);await measure('Battle');
  const m=room.match;
  assert.equal(m.teams.length,2);assert.equal(m.players.length,4);
  assert.equal(m.teams[0].pMax,RULES.hp*TEAM.castleScale+(classic?60:0));
  assert.equal(m.teams[1].pMax,RULES.hp*TEAM.castleScale+(classic?20:0));
  assert.equal(m.players[0].bonus.start,classic?10:0);
  assert(m.players.every(g=>g.pool.length===(classic?5:40)));
  await all(p=>book(p));await all((p,i)=>craft(p,true,i%2===0));
  assert(m.players.every(g=>g.crafted===1&&g.hand[3].id==='berserker'));
  await all(p=>click(p,'play 3'));await wait(()=>G.units.length===4);
  await all(p=>p.waitForFunction(()=>G.units.find(u=>u.owner===MP.seat.i).x<200&&new Set(G.units.map(u=>u.tint)).size===4));
  await all(p=>click(p,'play 0'));await wait(()=>G.units.length===8);
  await capture(a,'team-battle');await capture(d,'red-battle');
  await click(b,'quick berserker');await click(b,'craft');await b.waitForFunction(()=>G.crafted===2);
  assert(m.players.every((g,i)=>g.recent[0].ready===(i!==1)));
  await c.reload();await c.waitForFunction(()=>G?.pvp&&!G.waiting&&G.crafted===1&&MP.seat.i===2);
  await all(p=>click(p,'play 1'));await wait(()=>G.used===3);
  await capture(b,'dense-battle');
  const perf=room.perf;
  console.log(mode,'server metrics',{...perf,kBPerClientSec:perf.bytes/4000/m.t,Hz:perf.frames/4/m.t});
  async function surrender(p){await click(p,'pause');await click(p,'mpSurrender');await click(p,'mpConfirm')}
  await surrender(b);await b.waitForFunction(()=>panel==='mpOut');assert.equal(room.phase,'fight');
  await surrender(a);await wait(()=>panel==='mpResults');
  assert.deepEqual(await all(p=>p.locator('#box h2').innerText()),['Defeat','Defeat','Victory','Victory']);
  await capture(c,'results');
  await Promise.all([a,b,c].map(p=>click(p,'mpAgain')));await d.waitForFunction(()=>MP.room.players.filter(p=>p.again).length===3);
  await click(d,'mpAgain');await wait(()=>MP.room?.phase==='lobby'&&!currentSeat().ready);
  await click(b,'mpEdit kit');await click(b,'mpPick X');await b.waitForFunction(()=>currentSeat().build.kit.length===3);
  await click(b,'mpPick X');await b.waitForFunction(()=>currentSeat().build.kit.length===4);await click(b,'close');
  await all(p=>click(p,'mpReady'));await wait(()=>MP.room?.round===2&&G?.pvp&&!G.waiting);
  await all(p=>click(p,'play 0'));await wait(()=>G.units.length===4);
  await d.evaluate(()=>{MP.ws.onclose=null;MP.ws.close()});
  await c.waitForFunction(()=>MP.room.players[3].out);
  assert.equal(room.phase,'fight');await click(c,'unit soldier');await c.waitForFunction(()=>G.bought.soldier===1);
  await surrender(c);await a.waitForFunction(()=>panel==='mpResults');assert.equal(room.result.winner,0);
  await click(a,'mpLobby');await b.waitForFunction(()=>MP.room.phase==='lobby'&&!MP.room.players[3]);
  assert.deepEqual(await all(p=>p.evaluate(()=>({save,stored:JSON.parse(localStorage.getItem(KEY))}))),saves);
  assert.deepEqual(errors,[]);console.log('PASS 2v2',mode,'4 isolated contexts · touch · reconnect · surrender · consent · expired seat · save isolation');
 }catch(e){
  console.error(await all(p=>p.evaluate(()=>[document.body.innerText.slice(-220),panel,MP.room?.phase,G?.t,G?.table,MP.errors])));
  throw e;
 }finally{host.stop();await browser.close()}
}
(async()=>{for(const mode of ['classic','competitive'])await test(mode)})().catch(e=>{console.error(e);process.exitCode=1})

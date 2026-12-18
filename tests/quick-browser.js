'use strict';
// Run with node tests/quick-browser.js. Each participant has a fresh browser context.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {createServer}=require('../server');
const expected={slow:'...WSW...',blizzard:'SSS.I.I..'};
const price={slow:40,blizzard:46};
const button=act=>`[data-act="${act}"]`;
const sync=p=>p.waitForFunction(()=>!G.pvp||(!G.waiting&&!MP.queue.length));
async function testPlayer(p,touch,seat){
 const press=async act=>{
  const b=p.locator(button(act));
  if(touch)await b.tap();else await b.click();
  await sync(p)
 };
 const cdp=touch?await p.context().newCDPSession(p):null;
 const center=async selector=>{const b=await p.locator(selector).boundingBox();return {x:b.x+b.width/2,y:b.y+b.height/2}};
 async function place(k,i){
  const from=await center(`[data-mat="${k}"]`),to=await center(`[data-cell="${i}"]`);
  if(touch){
   for(const [type,touchPoints] of [['touchStart',[from]],['touchMove',[to]],['touchEnd',[]]])
    await cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
  }else{
   await p.mouse.move(from.x,from.y);await p.mouse.down();await p.mouse.move(to.x,to.y,{steps:3});await p.mouse.up()
  }
  await sync(p);
  const result=await p.evaluate(i=>[G.table[i],G.table,MP.room?.phase,MP.errors,panel],i);
  assert.equal(result[0],k,`Drag ${k} into cell ${i}: ${JSON.stringify(result)}`)
 }
 async function state(){
  const view=await p.evaluate(()=>({
   grid:G.table.map(k=>k||'.').join(''),shown:[...$('b-table').children].map(el=>el.dataset.content==='empty'?'.':el.dataset.content).join(''),
   recent:G.recent,quick:G.quick,hand:G.hand.filter(Boolean).map(c=>[c.id,c.mult]),created:G.crafted,
   errors:MP.errors||0,balance:G.gold-G.t*goldRate(),spent:G.metrics.spent.cards
  }));
  assert.equal(view.shown,view.grid);assert.equal(view.errors,0);
  if(seat){
   assert.equal(seat.table.map(k=>k||'.').join(''),view.grid);
   assert.equal(view.quick,seat.quick);assert.deepEqual(view.recent,seat.recent);
   assert.equal(seat.crafted,view.created);view.spent=seat.metrics.spent.cards
  }
  return view
 }
 async function manual(id,soul=false){
  for(const [i,k] of [...expected[id]].entries())if(k!=='.')await place(k,i);
  if(soul)await place('X',8);
  const before=await state();assert.equal(before.grid,soul?expected[id].slice(0,8)+'X':expected[id]);await press('craft');
  const after=await state();
  assert.deepEqual(after.hand,[[id,soul?1.08:1]]);
  assert.equal(after.spent-before.spent,price[id]+(soul?10:0));
  assert.equal(after.created,before.created+1);
  assert.deepEqual(after.recent.filter(r=>r.id===id),[{id,ready:true}]);
  await press('play 0')
 }
 await press('play 0');
 for(const id of Object.keys(expected)){
  const quick='quick '+id;
  await manual(id,true);
  assert.equal(await p.locator(button(quick)).isEnabled(),true);
  const before=await state();
  assert.equal(before.grid,'.........');assert.deepEqual(before.hand,[]);
  // Hit the actual nested charge icon, including the touch pointer-up path.
  const badge=p.locator(button(quick)+' .charge svg');
  if(touch)await badge.tap();else await badge.click();
  await sync(p);
  const filled=await state();
  assert.equal(filled.grid,expected[id]);assert.equal(filled.quick,id);
  assert.deepEqual(filled.recent,before.recent);assert.deepEqual(filled.hand,[]);
  assert.equal(filled.created,before.created);assert.equal(filled.spent,before.spent);
  assert(Math.abs(filled.balance-before.balance)<.01);
  await press('clear');await place('W',0);await press(quick);
  const occupied=await state();
  assert.equal(occupied.grid,'W........');assert.equal(occupied.quick,null);
  assert.deepEqual(occupied.recent,before.recent);
  await press('clear');await press(quick);await press('craft');
  const made=await state();
  assert.equal(made.grid,'.........');assert.equal(made.quick,null);
  assert.equal(made.spent-before.spent,price[id]);assert.deepEqual(made.hand,[[id,1]]);
  assert.equal(made.created,before.created+1);
  assert.deepEqual(made.recent.filter(r=>r.id===id),[{id,ready:false}]);
  assert(await p.locator(button(quick)).isDisabled());await press('play 0');
  await manual(id);await manual(id);
  await press(quick);await press('craft');assert(await p.locator(button(quick)).isDisabled());
  await press('play 0')
 }
 if(cdp)await cdp.detach()
}
// Freeze real Web Animations at deterministic times. A press must land on the
// same button even when the glow ends between mouse-down and mouse-up.
async function pulseTest(p,touch){
 for(const count of [1,3]){
  const point=await p.evaluate(({count,touch})=>{
   G.recent=[];G.hand.fill(null);clearTable();updateUI();
   for(const id of count===1?['slow']:['fireball','knight','slow']){
    G.table=shape(id);if(!craftCard()||!play(0))throw Error('Fixture setup');updateUI()
   }
   const rail=$('b-recent'),button=rail.querySelector('[data-act="quick slow"]');
   const effects=rail.getAnimations();
   if(!effects.length)throw Error('Missing charge feedback');
   const at=t=>{for(const a of effects){a.pause();a.currentTime=t}return button.getBoundingClientRect()};
   const initial=at(0),rest=at(335),peak=at(95);
   if(touch)at(0);
   return {x:Math.floor(touch?rest.left+2:peak.left+1),y:Math.round(rest.top+rest.height/2),shift:Math.abs(initial.left-rest.left)}
  },{count,touch});
  if(touch)await p.touchscreen.tap(point.x,point.y);
  else{
   await p.mouse.move(point.x,point.y);await p.mouse.down();
   await p.evaluate(()=>$('b-recent').getAnimations().forEach(a=>a.finish()));
   await p.mouse.up()
  }
  assert.equal(await p.evaluate(()=>G.quick),'slow',`Missed ${touch?'tap':'click'} with ${count} recent recipes`);
  assert(point.shift<.1,`Button moved ${point.shift} pixels`);
  await p.evaluate(()=>$('b-recent').getAnimations().forEach(a=>a.finish()))
 }
}
async function quickRaceTest(p,touch){
 const cdp=touch?await p.context().newCDPSession(p):null;
 async function gesture(recent,expectedQuick,expectedReason){
  const point=await p.evaluate(()=>{
   G.table.fill(null);G.auto.fill(false);G.quick=null;
   G.recent=[{id:'slow',ready:true},{id:'blizzard',ready:true}];G.recentKey=null;
   $('toast').style.display='none';updateUI();
   $('b-recent').getAnimations().forEach(a=>a.finish());
   const b=$('b-recent').querySelector('[data-recipe-id="slow"]'),r=b.getBoundingClientRect();
   b.dataset.pressIdentity='slow';
   return {x:r.left+r.width/2,y:r.top+r.height/2,touchAction:getComputedStyle(b).touchAction}
  });
  assert.equal(point.touchAction,'none');
  if(touch)await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:point.x,y:point.y}]});
  else{await p.mouse.move(point.x,point.y);await p.mouse.down()}
  await p.evaluate(recent=>{G.recent=recent;G.recentKey=null;updateUI()},recent);
  assert.equal(await p.locator('[data-recipe-id="slow"]').evaluate(b=>b.dataset.pressIdentity),'slow',
   'the pressed recipe button must retain its DOM identity');
  if(touch){
   await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:point.x+2,y:point.y+2}]});
   await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  }else{
   await p.mouse.move(point.x+2,point.y+2);await p.mouse.up()
  }
  await p.waitForTimeout(20);
  const result=await p.evaluate(()=>({quick:G.quick,toast:$('toast').textContent,shown:$('toast').style.display}));
  assert.equal(result.quick,expectedQuick);
  if(expectedReason)assert.equal(result.toast,expectedReason);
  else assert.equal(result.shown,'none','one pointer gesture must not activate twice');
  if(expectedReason)assert.equal(await p.locator(button('quick slow')).count(),0,
   'an evicted button should be removed after release');
 }
 await gesture([{id:'blizzard',ready:true},{id:'slow',ready:true}],'slow',null);
 await gesture([{id:'blizzard',ready:true}],null,'Recipe left the recent list · craft it manually');
 if(cdp)await cdp.detach()
}
async function run(browser,size,mode){
 const host=createServer({countdown:1}),pages=[],errors=[];
 const all=fn=>Promise.all(pages.map(fn));
 try{
  await new Promise(resolve=>host.server.listen(0,'127.0.0.1',resolve));
  const url='http://127.0.0.1:'+host.server.address().port;
  for(let i=0;i<Math.max(2,2*size);i++){
   const p=await browser.newPage(i%2?{viewport:{width:390,height:844},isMobile:true,hasTouch:true}:{viewport:{width:1280,height:800}});
   p.setDefaultTimeout(15000);p.on('pageerror',e=>errors.push(String(e)));pages.push(p);
   await p.goto(url);
   await p.evaluate(()=>{
    save.tutorial=false;grant('slow');grant('blizzard');save.decks[save.active]=['fireball'];store();menu()
   })
  }
  let match;
  if(size){
   const a=pages[0],click=act=>a.locator(button(act)).click();
   await click('mode Multiplayer');if(size===2)await click('mpFormat 2');
   await click('mpMode '+mode);await click('mpCreate');await a.waitForFunction(()=>!!MP.room);
   const code=await a.evaluate(()=>MP.seat.code);
   for(const guest of pages.slice(1))await guest.goto(url+'/?room='+code);
   await all(p=>p.waitForFunction(()=>MP.room?.players.every(Boolean)));
   await all(p=>p.locator(button('mpReady')).click());
   await all(p=>p.waitForFunction(()=>G?.pvp&&!G.waiting));
   match=host.rooms.get(code).match;
   for(const g of match.players)g.gold=2000;
   await all(p=>p.waitForFunction(()=>G.gold>=2000))
  }else{
   await all(p=>p.evaluate(()=>{startBattle(1);G.gold=2000;G.nextWave=Infinity}))
  }
  await all(async(p,i)=>testPlayer(p,!!(i%2),match?.players[await p.evaluate(()=>MP.seat?.i)]));
  if(!size){
   await all((p,i)=>pulseTest(p,!!i));
   await all((p,i)=>quickRaceTest(p,!!i))
  }
  assert.deepEqual(errors,[]);
  console.log('PASS',mode,size?size+'v'+size:'',pages.length,'clients · mouse + touch · Slow + Blizzard · charges, Soul, board, spending')
 }finally{await all(p=>p.context().close());host.stop()}
}
(async()=>{
 const browser=await chromium.launch();
 try{
  await run(browser,0,'Campaign');
  for(const size of [1,2])for(const mode of ['classic','competitive'])await run(browser,size,mode)
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

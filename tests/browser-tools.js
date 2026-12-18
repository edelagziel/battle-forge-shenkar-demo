'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {createServer}=require('../server'),{RULES,CARDS}=require('../shared'),expected=require('./collection-v3.json');
const act=(p,a)=>p.locator(`[data-act="${a}"]:visible`).first();
async function click(p,a){await act(p,a).click()}
async function book(p){
 await click(p,'book');
 const {found,want,offDeck,paused}=await p.evaluate(ref=>{
  const want=Object.keys(ref).filter(id=>ref[id][1]==='standard'&&(G.pvp?G.pool:save.owned).includes(id)&&ref[id][2].join('').split('').every(x=>x==='.'||G.loadout.includes(x)));
  const found=[...document.querySelectorAll('#box [data-recipe]')].map(x=>x.dataset.recipe);
  if(document.querySelectorAll('#box .mini').length!==found.length)throw Error('Unexpected diagram');
  const offDeck=want.some(id=>!(G.pvp?currentSeat().build.deck:deck()).includes(id));
  const before=G.pin;action('pin','berserker');if(G.pin!==before||panel!=='book')throw Error('Advanced hint');
  return {found,want,offDeck,paused:G.paused};
 },expected);
 assert.deepEqual(found.sort(),want.sort());assert(offDeck&&!paused);
 await click(p,'close');
}
async function craft(p,touch,soul){
 const cdp=touch?await p.context().newCDPSession(p):null;
 const center=async s=>{const r=await p.locator(s).boundingBox();return {x:r.x+r.width/2,y:r.y+r.height/2}};
 const cells=[['I',0],['I',2],['W',4],['I',7]];
 if(soul)cells.push(['X',5]);
 for(const [k,n] of cells){
  const a=await center(`[data-mat="${k}"]`),b=await center(`[data-cell="${n}"]`);
  if(touch){
   for(const [type,touchPoints] of [['touchStart',[a]],['touchMove',[b]],['touchEnd',[]]])
    await cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
  }else{
   await p.mouse.move(a.x,a.y);await p.mouse.down();await p.mouse.move(b.x,b.y,{steps:3});await p.mouse.up();
  }
 }
 if(cdp)await cdp.detach();
 await p.waitForFunction(()=>matched()==='berserker');
 await click(p,'craft');await p.waitForFunction(()=>G.crafted===1);
 assert(await p.evaluate(s=>G.recent[0].ready&&G.recent[0].id==='berserker'&&G.hand.some(x=>x?.id==='berserker'&&!!(x.mult>1)===s),soul));
}

module.exports={click,book,craft};

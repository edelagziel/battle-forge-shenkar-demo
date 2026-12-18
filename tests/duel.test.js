'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {RULES,ids,MAT,CARDS,acceptProgress,validBuild,duel,intent,stepDuel,snapshot,withPlayer,spawn,losses}=require('../shared');
const baseline=require('./collection-v3.json');
const all=acceptProgress('competitive'),kit=['W','S','I','X'];
const pair=(a=all,b=all,materials=kit,rules={})=>duel([a,b].map(progress=>({progress,build:{deck:['knight'],kit:materials}})),rules);
const send=(m,i,op,k,to)=>intent(m,i,{op,k,to,from:null,seq:m.players[i].ack+1});
test('Collection UX v3 matches every server card, tier, price and pattern',()=>{
 assert.equal(ids.length,40);assert.equal(Object.keys(MAT).length,8);
 assert.equal(ids.filter(k=>CARDS[k].recipeVisibility==='advanced').length,14);
 assert.deepEqual(Object.fromEntries(ids.map(k=>{const c=CARDS[k];return [k,[c.name,c.recipeVisibility,c.recipe,c.price]]})),baseline);
});
test('Classic validates progress and freezes it for battle, Competitive ignores it',()=>{
 const data={pool:['knight'],mats:kit,up:{castle:1,start:1}};
 for(const bad of [{pool:['missing']},{up:{castle:99}},{up:{start:-1}},{mats:['R']},{up:{income:1}}])assert.equal(acceptProgress('classic',{...data,...bad}),null);
 const p=acceptProgress('classic',data);
 assert(!validBuild(p,{deck:['berserker'],kit}));assert(!validBuild(p,{deck:['knight'],kit:['W','S','F','X']}));
 assert(!validBuild(p,{deck:[],kit}));
 const m=pair(p,acceptProgress('competitive',data)),[a,b]=m.players;
 data.up.castle=3;p.pool.push('berserker');
 assert.equal(a.pool.length,1);assert.equal(b.pool.length,40);assert.equal(a.pMax,b.pMax+40);assert.equal(a.gold,b.gold+5);
 assert(!send(m,0,'place','F',1));
 for(const [n,k] of [[0,'I'],[2,'I'],[4,'W'],[7,'I']])assert(send(m,0,'place',k,n));
 assert(!send(m,0,'craft'));assert.equal(a.gold,RULES.start+5);
});
test('Every card on either side with mirrored manual crafting, Soul, one Quick charge and deployment',()=>{
 for(const [id,[name,tier,rows]] of Object.entries(baseline))for(const i of [0,1])for(const soul of [false,true]){
  const materials=[...new Set(['X',...rows.join('').replaceAll('.',''),...kit])].slice(0,4);
  const m=pair(all,all,materials),g=m.players[i],act=(...args)=>send(m,i,...args);
  g.gold=500;assert(!act('quick',id));
  const cells=rows.flatMap((row,r)=>[...row].reverse().map((k,c)=>[k,r*3+c])).filter(([k])=>k!=='.');
  for(const [k,n] of cells)assert(act('place',k,n),name);
  if(soul)assert(act('place','X',Array.from({length:9},(_,j)=>j).find(j=>!g.table[j])));
  assert(act('craft'),name);assert.equal(g.metrics[tier],1);assert.equal(g.hand[1].id,id);assert.equal(g.hand[1].mult>1,soul);
  assert(act('quick',id));assert(act('craft'));assert(!act('quick',id));assert.equal(g.metrics.quick,1);
  assert.equal(g.metrics[tier],2);
  const friend=withPlayer(m,i,()=>spawn('knight','P'));friend.hp-=50;g.pHp-=100;
  const foes=withPlayer(m,1-i,()=>Array.from({length:4},()=>spawn('knight','P')));
  foes.forEach(x=>x.x=i?310:60);
  const c=CARDS[id];assert(act('play',1));assert(!act('play',1));
  if(c.trigger==='fallen'){friend.hp=0;losses(m)}
  if(c.trigger)assert.equal(g.triggers,1,name);
  if(c.team)assert.deepEqual(m.units.filter(x=>x.side===friend.side&&x!==friend).map(x=>x.type),c.team,name);
  else if(c.effect==='heal')assert(g.pHp>g.pMax-100);
  else if(c.effect==='rage')assert(friend.rage>0&&!foes[0].rage);
  else if(c.effect==='barrier')assert(g.barrier>0&&!m.players[1-i].barrier);
  else if(['wall','ground'].includes(c.effect))assert.equal(g.zones[0].kind,c.effect);
  else if(['ambush','grave'].includes(c.effect))assert(m.units.some(x=>x.side===friend.side&&x!==friend));
  else if(['slow','curse','blizzard','freeze','prison','burn'].includes(c.effect)){
   const key={burn:'fire',prison:'freeze'}[c.effect]||c.effect;
   assert(foes[0][key]&&!friend[key],name);
  }else assert(foes.some(x=>x.hp<x.max),name);
  stepDuel(m);
 }
});
const {createServer}=require('../server'),{WebSocket}=require('ws'),{once}=require('node:events');
test('Real sockets reject invalid invitations, private state edits, duplicate purchases and expired rooms',async()=>{
 const app=createServer({countdown:.1,reconnect:1});
 try{
  app.server.listen(0,'127.0.0.1');await once(app.server,'listening');
  const client=async()=>{
   const ws=new WebSocket(`ws://127.0.0.1:${app.server.address().port}/play`);await once(ws,'open');
   return (payload,type)=>new Promise((resolve,reject)=>{
    const timeout=setTimeout(()=>reject(Error('Timeout '+type)),3000);
    function on(raw){const r=JSON.parse(raw);if(r.type!==type)return;clearTimeout(timeout);ws.off('message',on);resolve(r)}
    ws.on('message',on);ws.send(JSON.stringify(payload))
   })
  };
  const a=await client(),b=await client(),c=await client(),build={kit,deck:['knight']};
  assert.match((await c({type:'join',code:'?'},'error')).msg,/five/);
  const seat=await a({type:'create',build,mode:'competitive'},'seat'),code=seat.code;
  assert.doesNotMatch(seat.invite,/localhost|127\.0/);
  await b({type:'join',build,code},'seat');
  assert.match((await c({type:'join',code},'error')).msg,/taken/);
  assert((await c({type:'resume',code,token:'invalid'},'error')).expired);
  await a({type:'ready',value:true},'room');await b({type:'ready',value:true},'frame');
  assert.match((await c({type:'join',code},'error')).msg,/started/);
  const act={type:'act',round:1,op:'unit',seq:1};
  await a(act,'frame');await a(act,'frame');
  const info=await a({type:'inspect'},'debug');assert.equal(info.ack,1);assert.equal(info.units,1);
  await a({...act,seq:2,op:'place',k:'W',from:null,to:1},'frame');
  const frame=await b({type:'ping'},'frame');assert(!frame.self.table.some(Boolean));assert(!frame.other);
  await a({...act,seq:3,op:'craft',id:'berserker',manual:true,gold:1000},'reject');
  assert.equal(app.rooms.get(code).match.players[0].crafted,0);
  await a({type:'leave'},'left');await b({type:'leave'},'left');
  assert.equal(app.rooms.size,0);assert.match((await c({type:'join',code},'error')).msg,/not found/);
 }finally{app.stop()}
});
test('Reject forged balance and duplicate actions, keep tables and hands private',()=>{
 const m=pair(),[a,b]=m.players;
 assert(!intent(m,0,{seq:1,op:'win',gold:99999,hp:1}));assert.equal(a.gold,RULES.start);assert(!m.result);
 assert(send(m,0,'play',0));assert(!intent(m,0,{seq:2,op:'play',k:0}));assert.equal(m.units.length,1);
 assert(send(m,0,'unit'));const gold=a.gold;assert(!intent(m,0,{seq:3,op:'unit'}));assert.equal(a.gold,gold);
 assert(send(m,0,'place','S',3));assert(send(m,0,'place','I',4));
 const frame=snapshot(m,1);assert.deepEqual(frame.self.hand,b.hand);assert(!frame.self.table.some(Boolean));
 assert.equal(JSON.stringify(frame).split('"table":').length,2);
 assert.equal(b.gold,RULES.start);assert(send(m,1,'income'));assert.equal(a.inc,0);assert.equal(b.inc,1);
 a.gold=500;a.hand.fill({id:'knight',mult:1});assert(!send(m,0,'craft'));assert.equal(a.gold,500);
});
test('Overtime, percentage tiebreak, no campaign waves or boss, draw and castle destruction',()=>{
 const m=pair(),[a,b]=m.players;
 for(let j=0;j<5400;j++)stepDuel(m);
 assert(m.ot);assert.equal(m.units.length,0);const before=a.gold;
 for(let j=0;j<30;j++)stepDuel(m);
 assert(Math.abs(a.gold-before-a.profile.rate-m.rules.extra)<.001);assert.equal(a.gold,b.gold);
 for(let j=0;j<1770;j++)stepDuel(m);
 assert.equal(m.result.winner,-1);
 const timed=pair(all,all,kit,{normal:1,overtime:1});Object.assign(timed.players[0],{pMax:1000,pHp:510});
 for(let j=0;j<60;j++)stepDuel(timed);
 assert.equal(timed.result.winner,1);
 for(const i of [0,1]){
  const battle=pair();assert(send(battle,i,'play',0));
  for(let j=0;j<5400&&!battle.result;j++)stepDuel(battle);
  assert.equal(battle.result.reason,'castle');assert.equal(battle.result.winner,i);
 }
});

test('Slow Quick Craft retains its one charge and base board across rejected attempts',()=>{
 const m=pair(),g=m.players[0],act=(...args)=>send(m,0,...args);
 for(const [i,k] of [...'WSW'].entries())assert(act('place',k,i));
 assert(act('craft'));assert(act('quick','slow'));
 const board=[null,null,null,'W','S','W',null,null,null];
 for(const cause of ['insufficient Gold','full hand']){
  g.gold=cause==='full hand'?40:39;
  if(cause==='full hand')g.hand.fill({id:'knight',mult:1});
  const balance=g.gold;
  assert(!act('craft'),cause);
  assert.equal(g.gold,balance);assert.equal(g.crafted,1);
  assert.deepEqual(g.table,board);assert.equal(g.quick,'slow');
  assert.deepEqual(g.recent,[{id:'slow',ready:true}])
 }
 g.hand[3]=null;assert(act('craft'));assert.equal(g.gold,0);
 assert.equal(g.crafted,2);assert.equal(g.recent[0].ready,false);
 assert(!act('quick','slow'));assert(!g.table.some(Boolean))
});

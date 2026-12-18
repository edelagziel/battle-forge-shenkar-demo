'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {RULES,ids,MAT,CARDS,acceptProgress,validBuild,duel,intent,stepDuel,snapshot,withPlayer,spawn,losses}=require('../shared');
const baseline=require('./collection-v3.json');
const all=acceptProgress('competitive'),kit=['W','S','I','X'];
const send=(m,i,op,k,to)=>intent(m,i,{op,k,to,from:null,seq:m.players[i].ack+1});

function team(options={},materials=kit,ups=[],deck=['knight']){
 return duel([0,1,2,3].map(i=>({progress:{...all,up:ups[i]||{}},build:{deck,kit:materials}})),options)
}
function unit(m,i,k='knight'){return withPlayer(m,i,()=>spawn(k,'P'))}
function tick(m,n){while(n-->0)stepDuel(m)}
test('2v2: every card on either side with mirrored manual crafting, Soul, one Quick charge and deployment',()=>{
 for(const [id,[name,tier,rows]] of Object.entries(baseline))for(const i of [0,1,2,3])for(const soul of [false,true]){
  const materials=[...new Set(['X',...rows.join('').replaceAll('.',''),...kit])].slice(0,4);
  const m=team({},materials),g=m.players[i],act=(...args)=>send(m,i,...args);
  g.gold=500;assert(!act('quick',id));
  const cells=rows.flatMap((row,r)=>[...row].reverse().map((k,c)=>[k,r*3+c])).filter(([k])=>k!=='.');
  for(const [k,n] of cells)assert(act('place',k,n),name);
  if(soul)assert(act('place','X',Array.from({length:9},(_,j)=>j).find(j=>!g.table[j])));
  assert(act('craft'),name);assert.equal(g.metrics[tier],1);assert.equal(g.hand[1].id,id);assert.equal(g.hand[1].mult>1,soul);
  assert(act('quick',id));assert(act('craft'));assert(!act('quick',id));assert.equal(g.metrics.quick,1);
  assert.equal(g.metrics[tier],2);
  const friend=withPlayer(m,i^1,()=>spawn('knight','P'));friend.hp-=50;g.pHp-=100;
  const foes=withPlayer(m,i^2,()=>Array.from({length:4},()=>spawn('knight','P')));
  foes.forEach(x=>x.x=i>=2?310:60);
  const c=CARDS[id];assert(act('play',1));assert(!act('play',1));
  if(c.trigger==='fallen'){friend.hp=0;losses(m)}
  if(c.trigger)assert.equal(g.triggers,1,name);
  if(c.team)assert.deepEqual(m.units.filter(x=>x.side===friend.side&&x!==friend).map(x=>x.type),c.team,name);
  else if(c.effect==='heal')assert(g.pHp>g.pMax-100);
  else if(c.effect==='rage')assert(friend.rage>0&&!foes[0].rage);
  else if(c.effect==='barrier')assert(g.barrier>0&&!m.players[i^2].barrier);
  else if(['wall','ground'].includes(c.effect))assert.equal(g.zones[0].kind,c.effect);
  else if(['ambush','grave'].includes(c.effect))assert(m.units.some(x=>x.side===friend.side&&x!==friend));
  else if(['slow','curse','blizzard','freeze','prison','burn'].includes(c.effect)){
   const key={burn:'fire',prison:'freeze'}[c.effect]||c.effect;
   assert(foes[0][key]&&!friend[key],name);
  }else assert(foes.some(x=>x.hp<x.max),name);
  for(const x of m.units)assert.equal(x.team,x.owner>>1);
  for(const x of [...g.armed,...g.zones,...g.fx.filter(f=>f.k==='shot'||f.k==='bolt')])assert.equal(x.owner,i);
  for(const j of [i^1,i^2,i^3]){
   const self=snapshot(m,j).self;assert(!self.table.some(Boolean)&&!self.recent.length&&!self.quick);assert.equal(self.gold,RULES.start);
  }
  stepDuel(m);
 }
});

test('Shared castle, personal economy and army, no friendly fire, team healing, guard and damage credit',()=>{
 const m=team({},kit,[{castle:3,guard:2,start:1,heroHP:2,basicHP:1},{castle:1,bounty:1}],['heal','rage','lightning','barrier']);
 const [a,b,c,d]=m.players;
 assert.equal(m.teams[0].guard,4);assert.equal(a.pMax,RULES.hp*2+80);assert.equal(c.pMax,RULES.hp*2);
 assert.equal(a.gold,b.gold+5);a.pHp-=150;assert.equal(a.pHp,b.pHp);
 const u=unit(m,0),v=unit(m,1);assert(u.hp>v.hp);
 tick(m,90);assert.equal(u.hp,u.max);assert.equal(v.hp,v.max);
 u.hp-=80;v.hp-=90;const x=unit(m,2);x.hp-=15;
 assert(send(m,1,'play',0));assert.equal(u.hp,u.max);assert.equal(v.hp,v.max);assert.equal(x.hp,x.max-15);
 assert.equal(b.healed,282);assert.equal(a.healed,0);
 assert(send(m,1,'play',1));assert(u.rage&&v.rage&&!x.rage);assert.deepEqual(u.sources.rage,{owner:1,team:0});
 assert(send(m,1,'play',3));assert.equal(b.armed[0].owner,1);
 x.x=180;stepDuel(m);assert(a.barrier&&b.barrier&&!d.barrier);assert.deepEqual(m.teams[0].sources.barrier,{owner:1,team:0});
 const initial=u.hp;assert(send(m,3,'play',2));assert(initial-u.hp<220);
 x.hp=1;const money=[a.gold,b.gold];
 assert(send(m,1,'play',2));assert.equal(b.kills,1);assert.equal(a.kills,0);
 assert.deepEqual([a.gold,b.gold],[money[0],money[1]+6]);
 assert(send(m,1,'unit'));assert.deepEqual([a.bought.soldier,b.bought.soldier],[0,1]);
 assert(send(m,0,'income'));assert.equal(b.inc,0);
});
test('Burn ticks once, projectile, zone, necromancer, melee, siege and kill reward track origin',()=>{
 const m=team({},kit,[],['inferno','wall']);
 const foe=unit(m,3),raiser=unit(m,0,'necromancer');foe.x=150;foe.hp=8;raiser.cd=50;
 send(m,1,'play',0);assert.equal(foe.fire.owner,1);
 tick(m,14);assert.equal(foe.hp,8);tick(m,1);assert.equal(m.players[1].kills,1);
 assert.equal(m.units.find(u=>u.type==='shade').owner,0);
 const z=unit(m,2);z.x=200;z.hp=1;
 send(m,1,'play',1);stepDuel(m);assert.equal(m.players[1].kills,2);
 const duel=team();
 const archer=unit(duel,3,'archer'),target=unit(duel,1);target.x=300;target.hp=1;
 stepDuel(duel);assert.equal(duel.players[3].kills,1);assert.equal(duel.players[3].fx.find(f=>f.k==='shot').owner,3);
 archer.x=80;archer.cd=0;stepDuel(duel);assert.equal(duel.players[3].siege,11);
 assert.equal(duel.players[0].pHp,duel.players[1].pHp);
});
test('Overtime is symmetric, percentage tiebreak and simultaneous lethal hits draw',()=>{
 const m=team({normal:1,overtime:1},kit,[{castle:2}]);
 tick(m,30);assert(m.ot);const before=m.players[0].gold;
 tick(m,30);assert(m.players.every(g=>Math.abs(g.gold-before-g.profile.rate-m.rules.extra)<1e-6));
 assert.equal(m.result.winner,-1);
 const timed=team({normal:1,overtime:0},kit,[{castle:3},{castle:3}]);
 timed.teams[0].pHp-=70;timed.teams[1].pHp-=65;tick(timed,30);assert.equal(timed.result.winner,0);
 const death=team();
 for(const [i,x] of [[1,338],[2,62]]){unit(death,i).x=x;death.teams[i>>1].pHp=1}
 stepDuel(death);assert.equal(death.result.reason,'castle');assert.equal(death.result.winner,-1);
 for(const i of [0,1,2,3]){
  const win=team();unit(win,i);tick(win,2000);
  assert.equal(win.result.winner,i>>1);assert.equal(win.result.stats.length,4);
 }
});

const {createServer}=require('../server'),{WebSocket}=require('ws'),{once}=require('node:events');
test('Four sockets: seats, readiness, privacy, action isolation, resume, expiration and forfeit',async()=>{
 const app=createServer({countdown:.2,reconnect:.7});
 try{
  app.server.listen(0,'127.0.0.1');await once(app.server,'listening');
  const client=async()=>{
   const ws=new WebSocket(`ws://127.0.0.1:${app.server.address().port}/play`);await once(ws,'open');
   const send=d=>ws.send(JSON.stringify(d));
   const ask=(data,type,ok=()=>true)=>new Promise((resolve,reject)=>{
    const timeout=setTimeout(()=>reject(Error(`Timeout: ${type} ${JSON.stringify(data)}`)),4000);
    function read(raw){const msg=JSON.parse(raw);if(msg.type!==type||!ok(msg))return;clearTimeout(timeout);ws.off('message',read);resolve(msg)}
    ws.on('message',read);if(data)send(data);
   });
   return {ws,send,ask}
  };
  const [a,b,c,d,x]=await Promise.all(Array.from({length:5},client));
  const build={kit,deck:['knight']},progress={pool:['knight','berserker'],mats:kit,up:{}};
  const host=await a.ask({type:'create',mode:'classic',size:2,build,progress},'seat');
  const code=host.code,r=app.rooms.get(code),join={type:'join',code,build,progress,mode:'competitive',size:1};
  const guest=await b.ask(join,'seat');assert.equal(guest.size,2);assert.equal(guest.mode,'classic');
  await c.ask(join,'seat');await d.ask(join,'seat');await x.ask(join,'error');
  await b.ask({type:'move',from:1,to:2},'error');
  await b.ask({type:'edit',build:{kit,deck:['heal']}},'error');
  await b.ask({type:'edit',build:{kit:kit.slice(0,3),deck:['knight']}},'room');
  const ready=position=>({type:'ready',position,value:true});
  await b.ask(ready(1),'error');assert(!r.seats[1].ready);
  await b.ask({type:'edit',build},'room');
  const group=[a,b,c,d];
  group.forEach((q,i)=>q.send(ready(i)));
  await a.ask(null,'room',msg=>msg.phase==='countdown');
  await b.ask({type:'swapBegin'},'error');
  const pick=await a.ask({type:'swapBegin'},'room',msg=>msg.phase==='lobby'&&msg.swapId);
  assert.equal(r.begin,0);assert(r.seats.every(p=>p.ready));
  const swap={type:'swap',swapId:pick.swapId,from:1,to:2};
  await b.ask(swap,'error');await c.ask({type:'swapCancel',swapId:pick.swapId},'error');
  for(const changes of [{to:1},{to:4},{from:-1},{from:1.2},{from:'1'},{swapId:0},{type:'placePlayer'}])await a.ask({...swap,...changes},'error');
  await new Promise(resolve=>setTimeout(resolve,250));
  assert.equal(r.phase,'lobby');assert(r.seats.every(p=>p.ready));
  await a.ask(swap,'room',msg=>msg.phase==='lobby'&&!msg.swapId);
  assert.deepEqual(r.seats.map(p=>p.ready),[true,false,false,true]);
  assert.equal(r.seats[2].token,guest.token);
  await a.ask(swap,'error');
  const again=await a.ask({type:'swapBegin'},'room',msg=>!!msg.swapId);
  await a.ask(swap,'error');
  await a.ask({...swap,swapId:again.swapId},'room',msg=>!msg.swapId);
  assert.equal(r.seats[1].token,guest.token);
  b.send(ready(1));c.send(ready(2));
  const info=await a.ask(null,'room',msg=>msg.phase==='fight');
  assert(!info.players[1].build);assert.deepEqual(info.players[0].build,build);
  const act=(seq,op,k,extra={})=>({type:'act',round:1,seq,op,k,from:null,...extra});
  const m=r.match;
  await a.ask({type:'swapBegin'},'error');await a.ask(swap,'error');assert.equal(r.seats[1].token,guest.token);
  await x.ask(join,'error');b.send({type:'move',from:0,to:1});b.send({type:'edit',build:{kit:[],deck:[]}});
  await b.ask(act(1,'play',0,{owner:0}),'reject');
  await b.ask(act(2,'unit',null,{gold:999}),'reject');
  assert.deepEqual(r.seats[1].build,build);assert.equal(r.seats[1].token,guest.token);
  assert.equal(m.units.length,0);assert(m.players.every(g=>g.hand[0]));
  const order=act(3,'play',0);b.send(order);b.send(order);
  await a.ask(null,'frame',v=>v.units.length===1);
  assert.equal(m.units[0].owner,1);assert(m.players[0].hand[0]);
  const seq=[0,3,0,0];
  await Promise.all(group.map(async(q,i)=>{
   for(const [to,k] of [[0,'I'],[2,'I'],[4,'W'],[7,'I']])q.send(act(++seq[i],'place',k,{to}));
   q.send(act(++seq[i],'craft'));
   const frame=await q.ask(null,'frame',f=>f.self.ack===seq[i]);
   assert.equal(frame.self.crafted,1);assert(frame.self.recent[0].ready);
   for(const k of ['table','hand','recent','quick'])assert.equal(JSON.stringify(frame).split('"'+k+'":').length,2);
  }));
  await b.ask(act(++seq[1],'place','I',{to:1}),'frame',f=>f.self.table[1]==='I');
  const before=m.players[1].gold;
  b.ws.close();await a.ask(null,'room',f=>!f.players[1].connected);
  const back=await client();await back.ask({type:'resume',code,token:guest.token},'seat');
  const snap=await back.ask(null,'frame');assert(snap.self.gold>=before);assert.equal(snap.self.table[1],'I');
  back.ws.close();await a.ask(null,'room',f=>f.players[1]?.out);
  assert.equal(r.phase,'fight');assert(m.units.some(u=>u.owner===1));assert(m.players[1].out);
  await x.ask({type:'resume',code,token:guest.token},'error');
  a.ws.close();const end=await c.ask(null,'room',v=>v.phase==='results');
  assert.equal(end.result.winner,1);assert.equal(end.result.reason,'forfeit');
  assert(!end.players[0]&&!end.players[1]);assert.equal(end.host,2);
 }finally{app.stop()}
});

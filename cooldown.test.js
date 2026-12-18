// Run from the update folder, or put under tests/ and run node --test.
const assert=require('node:assert/strict'),test=require('node:test');
const fs=require('node:fs'),path=require('node:path');
const E=require(fs.existsSync(path.join(__dirname,'shared.js'))?'./shared':'../shared');
const {CARDS,GOLD,COOLDOWN,CARD_BALANCE,MAT,ids,duel,intent,stepDuel,snapshot,acceptProgress,shape,cooldownRemaining}=E;
function fixture(size,mode,id){
 const progress=acceptProgress(mode,{pool:ids,mats:Object.keys(MAT),up:{}});
 const kit=[...new Set([...CARDS[id].recipe.join('').replaceAll('.',''),'X','W','S','I',...Object.keys(MAT)])].slice(0,4);
 const other=id==='knight'?'fireball':'knight';
 const m=duel(Array.from({length:2*size},()=>({progress,build:{deck:[id,other],kit}})));
 for(const g of m.players)g.gold=10000;
 const act=(i,op,k,to,from=null,onReject)=>intent(m,i,{seq:m.players[i].ack+1,op,k,to,from},onReject);
 function craft(i,key,soul=false){const board=shape(key);if(soul)board[board.indexOf(null)]='X';board.forEach((v,j)=>{if(v)assert.equal(act(i,'place',v,j),true)});assert.equal(act(i,'craft'),true)}
 return {m,act,craft,other};
}
test('complete canonical price and cooldown catalog',()=>{
 assert.equal(ids.length,40);assert.equal(ids.filter(k=>CARDS[k].recipeVisibility==='advanced').length,14);
 for(const id of ids){const [power,allow,seconds]=CARD_BALANCE[id];assert.equal(GOLD[id],power-allow);assert.equal(COOLDOWN[id],seconds);assert.ok(GOLD[id]>0&&seconds>0&&allow>=0&&allow/power<=.17)}
});
for(const size of [1,2])for(const mode of ['classic','competitive'])test(`${size}v${size} ${mode}: all 40 cards, shared per-id cooldown, craft, soul, Quick Craft, private snapshot`,()=>{
 for(const id of ids){
  const {m,act,craft,other}=fixture(size,mode,id),g=m.players[0];
  craft(0,id);const firstGold=g.gold;assert.equal(act(0,'play',0),true,id);assert.equal(cooldownRemaining(id,g),COOLDOWN[id]);
  let reason;assert.equal(act(0,'play',2,undefined,null,r=>reason=r),false,id);assert.ok(reason.includes('ready in'));assert.equal(g.hand[2].id,id);assert.equal(g.gold,firstGold);
  assert.equal(act(0,'play',1),true,'different card not blocked');
  assert.equal(act(1,'play',0),true,'independent teammate/opponent');
  assert.equal(act(0,'quick',id),true);assert.equal(act(0,'craft'),true);assert.equal(g.recent.find(r=>r.id===id).ready,false);assert.equal(g.gold,firstGold-GOLD[id]);
  craft(0,id,true);assert.equal(g.gold,firstGold-2*GOLD[id]-E.RULES.soulFee);
  assert.equal(act(0,'play',0),false,'quick-created card still blocked');
  assert.equal(act(0,'play',1),false,'Soul-enhanced card still blocked');
  const frame=snapshot(m,0);assert.equal(frame.self.cooldowns[id],COOLDOWN[id]);assert.equal('cooldowns' in frame,false);
  g.t=COOLDOWN[id]-.001;assert.equal(act(0,'play',2),false,'before expiry');
  g.t=COOLDOWN[id];assert.equal(act(0,'play',2),true,'at expiry');assert.equal(act(0,'play',0),false,'cooldown restarts');
 }
});
test('simulation clock advances cooldown, new match resets it',()=>{
 const {m,act}=fixture(2,'competitive','knight');assert.equal(act(0,'play',0),true);
 for(let i=0;i<30*5;i++)stepDuel(m);assert.ok(cooldownRemaining('knight',m.players[0])<1e-8);
 assert.deepEqual(fixture(2,'competitive','knight').m.players[0].cooldowns,{});
});

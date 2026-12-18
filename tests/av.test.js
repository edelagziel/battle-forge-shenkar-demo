'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {CARDS,ids,acceptProgress,duel,intent,stepDuel,withPlayer,spawn,snapshot}=require('../shared');
const {bank,synth,score}=require('../assets/audio/forge').ForgeBank;
test('Every untriggered trap stays off the public effects stream in either orientation',()=>{
 for(const id of ids.filter(id=>CARDS[id].type==='trap'))for(const seat of [0,3]){
  const kit=[...new Set([...CARDS[id].recipe.join('').replaceAll('.',''),'W','S','I','X'])].slice(0,4);
  const m=duel([0,1,2,3].map(i=>({progress:acceptProgress('competitive'),build:{kit,deck:[i===seat?id:'knight']}})));
  assert(intent(m,seat,{op:'play',k:0,seq:1}));stepDuel(m);
  const mine=snapshot(m,seat),theirs=snapshot(m,3-seat);
  assert.equal(mine.self.armed[0].id,id);assert.equal(theirs.self.armed.length,0);
  assert.deepEqual(theirs.fx,[]);assert.deepEqual(theirs.zones,[])
 }
});
test('One mirrored melee swing reports existing damage once and cleared units cannot attack',()=>{
 const m=duel([0,1].map(()=>({progress:acceptProgress('competitive'),build:{kit:['W','S','I','X'],deck:['knight']}})));
 const [a,b]=[0,1].map(i=>withPlayer(m,i,()=>spawn('soldier','P')));
 a.x=195;b.x=205;b.cd=4;stepDuel(m);
 const f=snapshot(m,1).fx.filter(f=>f.k==='swing');
 assert.equal(f.length,1);assert.equal(f[0].uid,a.uid);assert.equal(f[0].target,b.uid);
 assert.equal(b.hp,b.max-a.dmg);a.hp=0;const hp=b.hp;
 for(let i=0;i<40;i++)stepDuel(m);assert.equal(b.hp,hp);assert.ok(!m.units.includes(a))
});
test('All score contexts and original sample buffers render finite, non-silent PCM',()=>{
 assert.equal(Object.keys(score).length,8);
 for(const k of Object.keys(bank)){
  const pcm=synth(k);assert(pcm.every(Number.isFinite));assert(pcm.some(x=>Math.abs(x)>.08),k)
 }
});

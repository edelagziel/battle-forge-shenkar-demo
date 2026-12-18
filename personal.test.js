const test=require('node:test'),assert=require('node:assert/strict');
const E=require(require('node:fs').existsSync(require('node:path').join(__dirname,'shared.js'))?'./shared':'../shared');
const {acceptProgress,validBuild,duel,intent,shape,snapshot,ids,MAT,COOLDOWN,MATCH_PROTOCOL}=E;
const p1={pool:['knight','fireball','golem','berserker'],mats:['W','S','I','X','D'],up:{castle:1}};
const p2={pool:['fireball','slow','knight'],mats:['W','S','I','X'],up:{}};
const build1={deck:['knight','golem'],kit:['W','S','I','X']},build2={deck:['fireball','slow'],kit:['W','S','I','X']};
for(const size of [1,2])test(`${size}v${size} personal collection and material validation`,()=>{
 const seats=Array.from({length:size*2},(_,i)=>i===0?{progress:acceptProgress('classic',p1),build:build1}:{progress:acceptProgress('classic',p2),build:build2});
 const m=duel(seats),g=m.players[0];
 assert.deepEqual(g.pool,p1.pool);assert.deepEqual(m.players[1].pool,p2.pool);assert.equal(g.bonus.castle,40);
 assert.equal(validBuild(seats[0].progress,{...build1,deck:['slow']}),false);
 assert.equal(validBuild(seats[0].progress,{...build1,kit:['W','S','I','F']}),false);
 assert.equal(g.hand[1].id,'golem'); // previously owned starting cards may be played once even if kit is incompatible.
 g.gold=10000;
 const act=(op,k,to,from=null)=>intent(m,0,{seq:g.ack+1,op,k,to,from});
 function tryRecipe(id){act('clear');for(const [i,k] of shape(id).entries())if(k)act('place',k,i);return act('craft')}
 assert.equal(tryRecipe('slow'),false,'unowned compatible recipe cannot be crafted');
 assert.equal(tryRecipe('golem'),false,'owned recipe requiring unequipped material cannot be crafted');
 assert.equal(tryRecipe('berserker'),true,'owned compatible advanced can be manually crafted');
 assert.equal(act('play',0),true);assert.equal(snapshot(m,0).self.cooldowns.knight,COOLDOWN.knight);
 assert.equal(snapshot(m,1).self.cooldowns.knight,undefined);
});
test('open rules grant temporary independent catalog and remove upgrades',()=>{
 const p=acceptProgress('competitive',p1),q=acceptProgress('competitive',p2);
 assert.equal(p.pool.length,40);assert.equal(p.mats.length,8);assert.deepEqual(p.up,{});
 p.pool.pop();assert.equal(q.pool.length,40);assert.equal(ids.length,40);assert.equal(p1.pool.length,4);
 assert.equal(MATCH_PROTOCOL,'bf-personal-cooldown-1');
});

'use strict';
// Reproducible scenarios. These drivers only call legal player actions.
const {duel,acceptProgress,stepDuel,shape,intent,CARDS}=require('../shared');
const plans={
 rush:['viking','berserker','rage','knight'],
 swarm:['archers','patrol','necromancer','ambush'],
 splash:['wizard','meteor','chain','fireball'],
 sustain:['knight','guardian','heal','rebirth'],
 crystal:['sentinel','barrier','flame','inferno'],
 control:['knight','freeze','blizzard','snare'],
 soldiers:[],
 mixed:['patrol','wizard','lightning','heal']
};
const pairs={rush:['rush','rush'],spam:['soldiers','soldiers'],density:['swarm','swarm'],area:['mixed','splash'],shield:['sustain','crystal'],ice:['mixed','control'],rushHeal:['rush','sustain'],mixed:['mixed','swarm']};
function seat(key){
 const deck=plans[key],kit=[...new Set([...deck.flatMap(id=>shape(id).filter(Boolean)),...'WSIX'])].slice(0,4);
 return {progress:acceptProgress('competitive'),build:{deck:deck.length?deck:['knight'],kit}};
}
function run(a,b,castleScale,offset){
 const plans4=[...pairs[a],...pairs[b]];
 const m=duel(plans4.map(seat),{castleScale});
 let peak=0,gold=0,control=0,occupied=0;
 const turn=[0,0,0,0];
 while(!m.result){
  if(m.tick%30===0){
   const t=m.tick/30;
   for(let j=0;j<4;j++){
    const i=(j+t+offset)%4,g=m.players[i],key=plans4[i],deck=plans[key];
    const act=(op,k,to)=>intent(m,i,{op,k,to,from:null,seq:g.ack+1});
    if(!deck.length){act('unit');continue}
    if(t<4){act('play',t);continue}
    if(t%3!==i%2)continue;
    if(t>18&&key!=='rush'&&g.inc<2&&act('income'))continue;
    const id=deck[turn[i]%4];
    if(!g.table.some(Boolean))shape(id).forEach((k,n)=>{if(k)act('place',k,n)});
    if(act('craft')){act('play',0);turn[i]++}
   }
   peak=Math.max(peak,m.units.length);
   for(const u of m.units){occupied++;if(u.slow||u.freeze||u.blizzard)control++}
   gold=Math.max(gold,...m.players.map(g=>g.gold));
  }
  stepDuel(m);
 }
 return {win:m.result.winner,sec:m.result.seconds,peak,gold:Math.floor(gold),control:control/(occupied||1),heal:m.players.reduce((n,g)=>n+g.healed,0)};
}
const names=Object.keys(pairs);
for(const scale of [1.5,1.75,2]){
 const rows=[],wins=Object.fromEntries(names.map(k=>[k,0]));
 for(const a of names)for(const b of names)if(a!==b)for(const offset of [0,1]){
  const r=run(a,b,scale,offset);rows.push(r);if(r.win!==-1)wins[[a,b][r.win]]++;
 }
 const mean=k=>+(rows.reduce((n,r)=>n+r[k],0)/rows.length).toFixed(2),max=k=>Math.round(Math.max(...rows.map(r=>r[k])));
 const secs=rows.map(r=>r.sec).sort((a,b)=>a-b);
 console.log({scale,n:rows.length,min:secs[0],median:secs[secs.length/2],avg:mean('sec'),fast:secs.filter(t=>t<20).length,ot:secs.filter(t=>t>=180).length,max:max('sec'),density:mean('peak'),peak:max('peak'),control:mean('control'),maxHeal:max('heal'),gold:max('gold'),wins});
}
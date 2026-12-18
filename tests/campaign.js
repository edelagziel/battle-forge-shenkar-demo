const {chromium}=require("playwright"),assert=require('node:assert/strict'),url=require('url').pathToFileURL(require('path').resolve(__dirname,'../index.html')).href;
(async()=>{const b=await chromium.launch();try{
const ctx=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,offline:true});
const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>{errors.push(e.message);console.log(e.message,e.stack?.slice(0,300))});
p.setDefaultTimeout(6000);await p.goto(url);const ev=(f,a)=>p.evaluate(f,a),tap=async act=>p.locator('[data-act="'+act+'"]:visible').first().tap(),wait=n=>p.waitForTimeout(n);
const sim=await ev(()=>{
 checking=true;
 const regular=(()=>{
function run(st,mode,profile='competitive',quick=true,limit=210){
 save=fresh();save.profile=profile;save.quickEnabled=quick;save.tutorial=false;save.sound=false;
 const kit={fire:'F',ice:'D',bone:'B',crystal:'C'}[mode];
 const pairs={fire:['flame','inferno'],ice:['golem','arctic'],bone:['boneguard','grave'],crystal:['sentinel','crystal']};
 const starter=mode==='starter'||mode==='progress'||kit;
 if(!starter){['archers','wizard','heal','freeze','burst','lightning','viking'].forEach(grant);save.decks[0]=['knight','fireball','snare','archers']}
 if(kit){save.mats.push(kit);save.loadout=['W','S','I',kit];pairs[mode].forEach(grant)}
 if(kit)save.decks[0].push(pairs[mode][0]);
 if(mode==='progress'||kit){
  if(st>=2)save.up.heroHP=1;
  if(st>=3)save.up.heroDmg=1;
  if(st>=4){save.up.start=1;save.up.income=1}
  if(st>=5&&!kit)save.up.heroHP=2;
  if(st>=6){save.up.bounty=1;save.up.heroDmg=2}
 }
 if(mode==='standard'){
  save.up=st>=12?{heroDmg:3,heroHP:3,start:2,income:2,bounty:1,discount:2}:st>=7?{heroDmg:2,heroHP:2,start:1,income:1}:st>=4?{heroHP:1,heroDmg:1}:{};
 }
 G=createBattle(st);
 let next=0,steps=[],plan=null,n=0,first=null,idle=0,boss=null,peak=0,firstHit=null;
 function decide(){
  if(mode==='none')return;
  if(mode==='soldier'){recruit('soldier');next=G.t+.4;return}
  const foes=enemies(),team=allies(),big=hasBoss(),threat=foes.some(f=>f.x<150);
  const slow=mode==='slow',tactic=mode==='tactical'||mode==='standard',repeat=mode.startsWith('repeat');
  for(const [i,s] of G.hand.entries()){
   if(!s)continue;
   if(s.id==='fireball'||s.id==='inferno'||s.id==='crystal'){
    if(foes.length<(starter&&st>=3?4:2)&&!big&&!threat)continue;
   }
   if(s.id==='heal'&&!team.some(a=>a.hp<a.max*.6)&&G.pHp>350)continue;
   if(s.id==='freeze'&&!big&&foes.length<3)continue;
   if(s.id==='snare'&&G.armed.length)continue;
   play(i);next=G.t+(slow?1.3:.35);return;
  }
  if(plan){
   if(steps.length){const [m,i]=steps.shift();place(m,i);next=G.t+(slow?2.55:.51);return}
   if(craftCard()){plan=null;n++;next=G.t+(slow?1.2:.35)}else next=G.t+.24;
   return;
  }
  if((kit||mode==='progress'||tactic)&&G.t>3&&G.inc===0&&income()){next=G.t+.35;return}
  if(!G.hand.includes(null)){next=G.t+.3;return}
  const frontline=team.some(u=>u.d.range<=25&&u.hp>45);
  let id;
  if(repeat) id=mode.split('-')[1]||'knight';
  else if(kit)id=({fire:['flame','knight','inferno'],ice:['golem','arctic','knight','arctic'],bone:['knight','boneguard','grave'],crystal:['knight','sentinel','crystal']})[mode][n%({ice:4}[mode]||3)];
  else if(starter)id=foes.length>=2&&!G.hand.some(c=>c?.id==="fireball")?'fireball':'knight';
  else if(tactic){
   if(team.length>=3&&team.filter(a=>a.hp<a.max*.68).length>=2)id='heal';
   else if(big&&!foes[0].freeze&&team.length>=2)id='freeze';
   else if(foes.length>=3)id='fireball';
   else if(!frontline)id='knight';
   else if(!G.armed.length&&G.wave<5&&n%4===3)id='burst';
   else id=team.some(a=>a.type==='wizard')?'archers':'wizard';
  }else id=foes.length>=3?'fireball':!frontline?'knight':n%2?'archers':'wizard';
  if((slow||!quick||!quickCraft(id))){
   steps=shape(id).map((m,i)=>[m,i]).filter(([m])=>m);
   if(id==='fireball'&&starter&&!kit&&st>=5)steps.push(['X',8]);next=G.t+(slow?2.7:.52);
  }else next=G.t+.27;
  plan=id;
 }
 const dt=1/30;
 while(!G.over&&G.t<limit){
  if(G.t>=next)decide();
  update(dt);
  if(!enemies().length)idle+=dt;else first??=G.t;
  if(G.bossKills)boss??=G.t;
  if(G.pHp<G.pMax)firstHit??=G.t;
  peak=Math.max(peak,enemies().length);
 }
 const m=G.metrics;
 return [st,G.result?.win?'W':G.over?'L':'-',Math.round(G.t),+idle.toFixed(1),G.crafted,m.quick,G.kills,Math.round(G.gold),Math.round(G.pHp),Math.round(G.eHp),boss?+(G.t-boss).toFixed(1):null,firstHit?+firstHit.toFixed(1):null,peak,m.placements,+m.longest.toFixed(1),+m.present.toFixed(1),+m.wait.toFixed(1),G.patrols,Math.round(m.active),Math.round(G.t*10)/10,G.used,+m.unaffordable.toFixed(1),+m.first.toFixed(2),+m.earned.toFixed(1),+m.active.toFixed(1),G.result?.stars];
}
;return run})();
 const story=(()=>{
function run(st,mode,profile='competitive',quick=true,limit=210){
 if(st===1){save=fresh();save.tutorial=false;save.sound=false}
 const kit=null,starter=false;
 G=null;
 if(!available(st)||st<50&&available(st+1))throw Error('gate '+st);
 const buy={2:['archers'],3:['wizard'],4:['heroHP','heroDmg'],5:['start','income'],6:['heroHP'],7:['heroDmg'],8:['heal'],9:['freeze'],10:['burst'],11:['bounty'],12:['heroHP'],13:['heroDmg'],14:['start'],15:['income'],16:['discount'],17:['discount']};
 for(const k of buy[st]||[]){
  if(CARDS[k]?(!buyCard(k)||advanced(k)):!train(k))throw Error('purchase '+st+' '+k+' balance '+save.cash);
 }
 if(st===2)deck().push('archers');
 G=createBattle(st);
 let next=0,steps=[],plan=null,n=0,first=null,idle=0,boss=null,peak=0,firstHit=null;
 function decide(){
  if(mode==='none')return;
  if(mode==='soldier'){recruit('soldier');next=G.t+.4;return}
  const foes=enemies(),team=allies(),big=hasBoss(),threat=foes.some(f=>f.x<150);
  const slow=mode==='slow',tactic=mode==='tactical'||mode==='standard',repeat=mode.startsWith('repeat');
  for(const [i,s] of G.hand.entries()){
   if(!s)continue;
   if(s.id==='fireball'||s.id==='inferno'||s.id==='crystal'){
    if(foes.length<(starter&&st>=3?4:2)&&!big&&!threat)continue;
   }
   if(s.id==='heal'&&!team.some(a=>a.hp<a.max*.6)&&G.pHp>350)continue;
   if(s.id==='freeze'&&!big&&foes.length<3)continue;
   if(s.id==='snare'&&G.armed.length)continue;
   play(i);next=G.t+(slow?1.3:.35);return;
  }
  if(plan){
   if(steps.length){const [m,i]=steps.shift();place(m,i);next=G.t+(slow?2.55:.51);return}
   if(craftCard()){plan=null;n++;next=G.t+(slow?1.2:.35)}else next=G.t+.24;
   return;
  }
  if((kit||mode==='progress'||tactic)&&G.t>3&&G.inc===0&&income()){next=G.t+.35;return}
  if(!G.hand.includes(null)){next=G.t+.3;return}
  const frontline=team.some(u=>u.d.range<=25&&u.hp>45);
  let id;
  if(repeat) id=mode.split('-')[1]||'knight';
  else if(kit)id=({fire:['flame','knight','inferno'],ice:['golem','arctic','knight','arctic'],bone:['knight','boneguard','grave'],crystal:['knight','sentinel','crystal']})[mode][n%({ice:4}[mode]||3)];
  else if(starter)id=foes.length>=2&&!G.hand.some(c=>c?.id==="fireball")?'fireball':'knight';
  else if(tactic){
   if(team.length>=3&&team.filter(a=>a.hp<a.max*.68).length>=2)id='heal';
   else if(big&&!foes[0].freeze&&team.length>=2)id='freeze';
   else if(foes.length>=3)id='fireball';
   else if(!frontline)id='knight';
   else if(!G.armed.length&&G.wave<5&&n%4===3)id='burst';
   else id=team.some(a=>a.type==='wizard')?'archers':'wizard';
  }else id=foes.length>=3?'fireball':!frontline?'knight':n%2?'archers':'wizard';
  if(!known(id))id=frontline&&known("archers")?"archers":"knight";
  if((slow||!quick||!quickCraft(id))){
   steps=shape(id).map((m,i)=>[m,i]).filter(([m])=>m);
   if(id==='fireball'&&starter&&!kit&&st>=5)steps.push(['X',8]);next=G.t+(slow?2.7:.52);
  }else next=G.t+.27;
  plan=id;
 }
 const dt=1/30;
 while(!G.over&&G.t<limit){
  if(G.t>=next)decide();
  update(dt);
  if(!enemies().length)idle+=dt;else first??=G.t;
  if(G.bossKills)boss??=G.t;
  if(G.pHp<G.pMax)firstHit??=G.t;
  peak=Math.max(peak,enemies().length);
 }
 const m=G.metrics;
 return [st,G.result?.win?'W':G.over?'L':'-',Math.round(G.t),+idle.toFixed(1),G.crafted,m.quick,G.kills,Math.round(G.gold),Math.round(G.pHp),Math.round(G.eHp),boss?+(G.t-boss).toFixed(1):null,firstHit?+firstHit.toFixed(1):null,peak,m.placements,+m.longest.toFixed(1),+m.present.toFixed(1),+m.wait.toFixed(1),G.patrols,Math.round(m.active),Math.round(G.t*10)/10,G.used,+m.unaffordable.toFixed(1),+m.first.toFixed(2),+m.earned.toFixed(1),+m.active.toFixed(1),G.result?.stars];
}
;return run})();
 const all={};
 for(const mode of ['soldier','slow','progress','repeat-wizard','tactical','fire','ice','bone','crystal','standard']){
  all[mode]=STAGES.map(s=>regular(s.n,mode));
 }
 for(const profile of ['current','high'])all[profile]=STAGES.map(s=>regular(s.n,'standard',profile));
 const results=[];
 for(const s of STAGES){
   const row=story(s.n,'standard');results.push(row);
   if(!G.result?.win||save.completed.length!==s.n||save.chests!==s.n||!save.stars[s.id]||G.result.unlock!==(s.n<50?s.n+1:0)||!save.owned.every(c=>!advanced(c)))throw Error('campaign '+JSON.stringify(row));
   const snap=JSON.stringify(save);end(true);if(JSON.stringify(save)!==snap)throw Error('duplicate payout');
   if(s.major)draw();
   closePanel();
 }
 all.real=results;
 checking=false;store();return all
});

for(const [k,rows] of Object.entries(sim)){
 const wins=rows.filter(r=>r[1]==='W');
 console.log(k,'wins',wins.length,'mean',Math.round(wins.reduce((sum,r)=>sum+r[2],0)/wins.length),'preboss',wins.filter(r=>r[10]==null).length,'slowest',wins.sort((a,b)=>b[2]-a[2]).slice(0,4).map(r=>r[0]+'='+r[2]),'timeout',rows.filter(r=>r[1]==='-').map(r=>r[0]));
 if(k==='real')console.log(rows.map(r=>r[2]+'s/'+r.at(-1)).join(' '));
}
await p.reload();assert(await ev(()=>save.completed.length===50&&save.chests===50&&save.awarded.length===50&&save.mats.length===4&&document.querySelectorAll('.cleared').length===50));assert.deepEqual(errors,[]);console.log("PASS")}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1})

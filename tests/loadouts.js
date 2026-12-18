const {chromium}=require("playwright"),assert=require('node:assert/strict'),url=require('url').pathToFileURL(require('path').resolve(__dirname,'../index.html')).href;
(async()=>{const b=await chromium.launch();try{
const ctx=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,offline:true});
const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>{errors.push(e.message);console.log(e.message,e.stack?.slice(0,300))});
p.setDefaultTimeout(6000);await p.goto(url);const ev=(f,a)=>p.evaluate(f,a),tap=async act=>p.locator('[data-act="'+act+'"]:visible').first().tap(),wait=n=>p.waitForTimeout(n);

console.log(await ev(()=>{
 let n=0;
 const check=(val,msg)=>{if(!val)throw Error(msg);n++}
 save=fresh();save.tutorial=false;save.mats=Object.keys(MAT);
 save.loadout=['W','W','S','I'];check(!validKit(),'duplicate');save.loadout=[...START_MATS];
 startBattle(1);
 const kits=allKits();check(kits.length===70,'kit count');
 for(const id of ids){
  save.loadout=[...new Set([...required(id),'X',...START_MATS])].slice(0,4);G=createBattle(1);G.gold=1000;G.table=shape(id);
  if(!owned(id))check(!craftCard()&&!matched(),'locked '+id)
 }
 ids.forEach(grant);
 for(const kit of kits){
  save.loadout=kit;G=createBattle(1);const book=recipes(true);
  const list=craftables();check(list.length>=4&&Object.keys(KIND).every(t=>list.some(id=>CARDS[id].type===t)),kit);
  materialAction(kit[0]);check(save.loadout.length===4,'battle change');
  for(const k in MAT){check(place(k,0)===kit.includes(k),'extraneous '+k);clearTable()}
  for(const id of ids){
   const c=CARDS[id],ok=[...c.recipe.join('')].every(m=>m==='.'||kit.includes(m));
   check(book.includes('data-act="pin '+id+'"')===(ok&&!advanced(id)),'pin '+kit+id);
   G.table=shape(id);G.gold=1000;G.hand.fill(null);
   check(matched()===(ok?id:null),'match '+kit+id);
   check(craftCard()===ok,'craft '+id);
   if(!ok){
    G.recent=[{id,ready:true}];clearTable();check(!quickCraft(id)&&!G.table.some(Boolean),'bypass '+id);
   }else{
    check(quickCraft(id)&&matched()===id,'quick '+id);
    G.table[G.table.indexOf(null)]='X';
    check(craftCard()===kit.includes('X'),'soul '+id);
   }
   clearTable();
  }
 }
 check(lab().every(x=>x.ok),'lab');
 const setup=id=>{save.loadout=[...new Set([...required(id),'X',...START_MATS])].slice(0,4);G=createBattle(1);G.hand=[{id,mult:1},null,null,null];return spawn('grunt','E')};
 let f=setup('wall');f.x=175;f.hp=500;play(0);terrain(.05);terrain(.05);check(f.hp===408,'wall once');const g=spawn('grunt','E');g.x=175;terrain(.1);check(g.hp<0,'entry');terrain(10);check(!G.zones.length,'expires');
 f=setup('inferno');f.hp=500;play(0);for(let j=0;j<200;j++)terrain(.033);check(Math.abs(f.hp-398)<.01,'burn '+f.hp);
 f=setup('barrier');f.x=160;play(0);const u=spawn('soldier','P');harm(u,20);check(Math.abs(u.hp-41.6)<.01,'protection');terrain(8);harm(u,20);check(Math.abs(u.hp-21.6)<.01,'expire');
 f=setup('ground');f.x=175;play(0);terrain(.05);check(f.slow===5,'ground');terrain(9);check(!G.zones.length,'expire');
 f=setup('grave');play(0);check(G.armed.length===1,'grave armed');spawn('soldier','P').hp=0;casualties();check(allies().length===4,'grave');
 return n+' loadout checks'
}))

console.log(await ev(()=>{
 let n=0;
 const check=(v,m)=>{if(!v)throw Error(m);n++},eq=(a,b)=>Math.abs(a-b)<1e-6;
 save=fresh();save.mats=Object.keys(MAT);save.tutorial=false;startBattle(1);
 function reset(){G=createBattle(1);G.hand.fill(null);G.gold=600;}
 const keys=new Map();
 for(const id of ids){save.mats=Object.keys(MAT);save.loadout=[...new Set([...required(id),'X',...START_MATS])].slice(0,4);
  const rec=CARDS[id].recipe,rows=rec.length,cols=rec[0].length;
  check(rows<=3&&cols<=3&&rec.every(row=>row.length===cols&&/^[.IWSFDBC]+$/.test(row)),'shape');
  for(const flip of [false,true])for(let dr=0;dr<=3-rows;dr++)for(let dc=0;dc<=3-cols;dc++){
   const a=Array(9).fill(null);
   rec.forEach((row,i)=>[...row].forEach((m,j)=>{if(m!=='.')a[3*(dr+i)+dc+(flip?cols-1-j:j)]=m}));
   const key=a.join('/');check(!keys.has(key)||keys.get(key)===id,'collision '+id);keys.set(key,id);
   reset();G.table=a;
   if(advanced(id)){renderForge();check(!matched()&&!craftCard()&&G.gold===600&&$('b-launch').textContent==='Craft'&&!$('b-info').innerText.includes(CARDS[id].name),'locked leak '+id)}
  }
 }
 ids.forEach(grant);
 for(const [k,id] of keys){save.mats=Object.keys(MAT);save.loadout=[...new Set([...required(id),'X',...START_MATS])].slice(0,4);
  reset();G.table=k.split('/').map(m=>m||null);
  check(matched()===id,'shift '+id);
  G.table.forEach((m,i)=>{if(!m){G.table[i]='X';check(matched()===id,'soul '+id);G.table[i]=null}});
 }
 save.loadout=[...START_MATS];reset();
 for(const id of ids.filter(advanced)){save.mats=Object.keys(MAT);save.loadout=[...new Set([...required(id),'X',...START_MATS])].slice(0,4);reset();
  check(!recipes(true).includes(CARDS[id].name)&&recipes(false).includes(CARDS[id].name),'visibility '+id);
  action('pin',id);check(G.pin!==id,'pin '+id);
  G.pin=id;renderForge();check(!$('b-table').querySelector('.ghost'),'ghost '+id);
  const rec=shape(id),rot=rec.map((v,i)=>rec[(2-i%3)*3+Math.floor(i/3)]);
  G.table=rot;check(matched()=== (keys.get(rot.join('/'))||null),'rotation '+id);clearTable();
 }
 for(const id of ids.filter(id=>advanced(id)&&!elementalText(id)))for(const soul of [false,true]){save.mats=Object.keys(MAT);save.loadout=[...new Set([...required(id),'X',...START_MATS])].slice(0,4);
  reset();const mult=soul?1.08:1;
  shape(id).forEach((k,i)=>{if(k)place(k,i)});if(soul)place('X',G.table.indexOf(null));
  const c=CARDS[id];check(craftCard()&&G.hand[0].mult===mult&&!G.units.length,'stored');
  const foe=(x)=>{const u=spawn('grunt','E');u.hp=u.max=500;u.x=x;u.cd=1;return u};
  const friend=spawn('soldier','P');friend.cd=1;
  let a=foe(240),bb=foe(265),cc=foe(290),dd=foe(120);
  if(c.trigger){G.units=[friend,a];check(play(0)&&G.armed.length===1,'armed '+id);
   a.x=150;bb=foe(170);cc=foe(250);triggers();
   check(G.triggers===1&&!G.armed.length,'trigger '+id);
  }else check(play(0),'activate '+id);
  const hero=allies()[1],power=c.power*mult;
  if(c.team)check(hero.max===U[id].hp*mult&&hero.dmg===U[id].dmg*mult,'boost');
  switch(id){
   case 'berserker':hit(hero,a);hero.hp*=.5;hit(hero,bb);check(eq(500-a.hp,hero.dmg)&&eq(500-bb.hp,hero.dmg*1.55),'berserker');break;
   case 'necromancer':a.hp=0;casualties();check(allies().length===2,'distant');
    for(let i=0;i<5;i++)foe(90).hp=0;casualties();
    check(allies().length===5&&allies()[2].max===32*mult,'skeletons');break;
   case 'guardian':harm(friend,20);harm(hero,20);check(eq(friend.hp,39.2)&&eq(hero.hp,hero.max-20),'aura');friend.x=220;harm(friend,20);check(eq(friend.hp,19.2),'aura range');break;
   case 'meteor':check([a,bb,cc].every(o=>o.hp===500-power)&&dd.hp===500,'meteor');break;
   case 'chain':check(eq(dd.hp,500-power)&&a.hp===500,'gap');
    dd.x=185;effect({id,mult});check(eq(cc.hp,500-power*.85**3),'jumps');break;
   case 'blizzard':check(a.blizzard===power,'blizzard');update(.1);check(eq(a.cd,.93)&&eq(a.x,240-22*G.profile.speed*.028),'blizzard rate');break;
   case 'rage':check(friend.rage===power,'rage');update(.1);check(eq(friend.cd,.86)&&eq(friend.x,PB+29*.14),'rage rate');break;
   case 'prison':check(a.freeze===power&&bb.freeze===power&&!cc.freeze,'radius');break;
   case 'ambush':check(allies().length===3&&hero.max===60*mult&&eq(hero.x,ambushLine()),'ambush');break;
   case 'curse':check(a.curse===power,'curse');hit(a,friend);check(eq(friend.hp,54-a.dmg*.62),'curse damage');break;
  }
  if(['blizzard','rage','curse','prison'].includes(id)){
   G.units=[id==='rage'?friend:a];G.nextWave=100;
   for(let i=0;i<Math.ceil(power*50)+2;i++)update(.02);
   check(!a.blizzard&&!a.curse&&!a.freeze&&!friend.rage,'expired '+id);
  }
 }
 save.loadout=[...START_MATS];reset();update(1);shape('meteor').forEach((k,i)=>{if(k)place(k,i)});update(1);craftCard();
 quickCraft('meteor');update(.5);craftCard();shape('knight').forEach((k,i)=>{if(k)place(k,i)});update(3);craftCard();
 const r=report();check(r.manual===2&&r.quick===1&&r.uniqueAdvanced===1&&r.advanced===2&&r.standard===1&&eq(r.avgManual,2),'metrics');
 check(!save.recent&&G.recent.length===2,'battle only');
 return [n+' extra checks',keys.size+' unique translated / mirrored boards'];
}))
assert.deepEqual(errors,[]);console.log("PASS")}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1})

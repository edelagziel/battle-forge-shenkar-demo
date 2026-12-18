'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright'),{createServer}=require('../server'),path=require('node:path');
(async()=>{
 const s=createServer(),browser=await chromium.launch(),errors=[];
 try{
  await new Promise(r=>s.server.listen(0,'127.0.0.1',r));
  const url=`http://127.0.0.1:${s.server.address().port}`;
  const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2});
  p.on('pageerror',e=>errors.push(String(e)));p.on('console',m=>{if(m.type()==='warning')console.log(m.text())});
  await p.goto(url);
  assert.equal(await p.evaluate(()=>ForgeAudio.stats.state),undefined);
  await p.locator('[data-act=settings]').tap();
  await p.locator('[data-av=quality]').selectOption('High');
  await p.locator('[data-av=musicOn]').uncheck();
  await p.locator('[data-av=master]').fill('56');
  await p.reload();await p.mouse.click(6,7);
  const setup=await p.evaluate(()=>{
   save.tutorial=false;save.mats=Object.keys(MAT);ids.forEach(grant);save.freeStages=true;
   return [AV.prefs.quality,AV.prefs.master,AV.prefs.musicOn,ids.filter(id=>CARDS[id].team?!CARDS[id].team.every(k=>Company.designs[k]):!Magic.spells[id])]
  });
  assert.deepEqual(setup,['High',56,false,[]]);
  for(const stage of [10,20,30,40,50]){
   const theme=await p.evaluate(stage=>{
    closePanel();G=createBattle(stage);mountField();G.wave=5;G.nextWave=Infinity;
    const squads=[['knight','archer','wizard','viking'],['flame','mage','guardian','berserker'],['golem','arctic','soldier','knight'],['boneguard','necromancer','shade','skeleton'],['sentinel','archer','guardian','wizard']];
    const roster=squads[stage/10-1];
    G.hand=roster.map(k=>({id:ids.find(id=>CARDS[id].team?.includes(k))||'freeze',mult:1}));
    const types=[...roster,'boss','guard','orb','mage'];
    types.forEach((k,i)=>{
     const u=spawn(k,i<4?'P':'E');u.x=[151,86,126,166,213,244,288,304][i];
     u.y=LANE[0]+(LANE[1]-LANE[0])*[.14,.5,.94,.65,.48,1,.03,.74][i];
    });
    updateUI();return G.map.theme
   },stage);
   await p.waitForTimeout(theme==='fire'||theme==='ice'?365:580);
   const info=await p.evaluate(()=>[AV.broken,AV.actors.size,ForgeAudio.stats,H]);
   console.log(theme,info,errors);
   await p.screenshot({path:path.join(__dirname,'../screenshots/'+theme+'.png')});
   assert.equal(info[0],false);assert.ok(info[1]>0);assert.ok(info[2].plays>0)
  }
  const report=await p.evaluate(()=>{
   G=createBattle(1);mountField();const a=spawn('archer','P'),b=spawn('grunt','E');a.x=146;b.x=189;
   const t=performance.now();AV.frame(t);
   const facing=[AV.actors.get(a).dir,AV.actors.get(b).dir];hit(a,b);const after=b.hp;AV.frame(t+50);
   const pose=AV.actors.get(a).pose,fx=AV.effects.count;
   for(let i=2;i<6;i++)AV.frame(t+50*i);
   const stable=after===b.hp&&AV.effects.count===fx;
   harm(b,999);casualties();AV.frame(t+300);
   const removed=!AV.actors.has(b)&&!G.units.includes(b);
   for(const id of ids.filter(k=>!CARDS[k].team)){
    const o=spawn('grunt','E');o.x=150;effect({id,mult:1});AV.frame(t+400+ids.indexOf(id)*60)
   }
   return {facing,pose,stable,removed,broken:AV.broken,voices:ForgeAudio.stats.peak}
  });
  console.log(report);assert.deepEqual(report.facing,[1,-1]);assert.equal(report.pose,'shoot');assert.ok(report.stable&&report.removed&&!report.broken&&report.voices<=22);
  await p.waitForTimeout(200);assert.equal(await p.evaluate(()=>AV.broken),false);
  await p.route('**/assets/**',r=>r.abort());await p.reload();
  await p.evaluate(()=>{save.tutorial=false;startBattle(1);spawn('soldier','P');AV.frame(performance.now())});
  await p.waitForTimeout(320);assert.deepEqual(errors,[]);
  console.log('PASS coverage, settings persistence, animation state, damage isolation, local assets unavailable');
 }finally{s.stop();await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

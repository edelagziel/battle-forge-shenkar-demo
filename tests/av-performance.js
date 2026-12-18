// Rendering benchmark only. Use stress.js separately for authoritative multiplayer load.
'use strict';
const {chromium}=require('playwright'),{createServer}=require('../server'),fs=require('node:fs'),path=require('node:path');
(async()=>{
 const s=createServer(),browser=await chromium.launch({args:['--enable-precise-memory-info']}),rows=[];
 try{
  await new Promise(r=>s.server.listen(0,'127.0.0.1',r));
  for(const mobile of [false,true]){
   const p=await browser.newPage(mobile?{viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:2}:{viewport:{width:1366,height:900}});
   p.on('pageerror',e=>console.error(e));await p.goto('http://127.0.0.1:'+s.server.address().port);
   await p.mouse.click(4,5);
   const loading=await p.evaluate(()=>{
    const assets=performance.getEntriesByType('resource').filter(e=>e.name.includes('/assets/'));
    return {ms:+(Math.max(...assets.map(e=>e.responseEnd))-Math.min(...assets.map(e=>e.startTime))).toFixed(1),bytes:assets.reduce((a,e)=>a+e.transferSize,0)}
   });
   for(const n of [20,40,80])for(const quality of ['Original','High','Low']){
    const result=await p.evaluate(async({n,quality})=>{
     save.tutorial=false;G=createBattle(1);mountField();G.nextWave=Infinity;G.over=true;
     AV.classic=quality==='Original';AV.prefs.quality=quality;
     const types=['knight','archer','mage','arctic','wizard','berserker','soldier','skeleton','guardian','viking'];
     for(let i=0;i<n;i++){
      const u=spawn(types[i%10],'P');u.side=i%2?'E':'P';u.uid=i+1;u.x=64+i*53%267;
      u.y=183+(i*37%100)/100*(LANE[1]-183);u.hp-=1;
     }
     const times=[],cost=[],start=performance.now();let last=0,lastCast=0,particles=0,voices=0;
     await new Promise(resolve=>requestAnimationFrame(function step(t){
      if(t-start>=3300)return resolve();
      if(quality==='Low'&&last&&t-last<32)return requestAnimationFrame(step);
      const delta=last?(t-last)*.001:0;
      G.fx=G.fx.filter(f=>(f.t-=delta)>0);
      for(const u of G.units)u.x+=delta*12*(u.side==='E'?-1:1);
      if(t-lastCast>=480){
       lastCast=t;
       for(const u of G.units.slice(0,n/4))hit(u,G.units.at(-u.uid));
       for(const u of G.units)u.hp=u.max-1;
       for(const id of ['chain','meteor','crystal'])effect({id,mult:.01});
       for(const u of G.units)u.hp=u.max-1;
      }
      const before=performance.now();AV.frame(t);
      if(t-start>500&&last){cost.push(performance.now()-before);times.push(t-last)}
      particles=Math.max(particles,AV.effects.dust.length);voices=Math.max(voices,ForgeAudio.stats.active);
      last=t;requestAnimationFrame(step)
     }));
     if(AV.broken||!times.length)throw Error('Invalid renderer run');
     const mean=a=>a.reduce((x,y)=>x+y,0)/a.length,fix=x=>+x.toFixed(2);
     return {fps:fix(1000/mean(times)),interval:fix(mean(times)),draw:fix(mean(cost)),worst:fix(Math.max(...times)),long:times.filter(t=>t>50).length,heap:fix(performance.memory.usedJSHeapSize/1048576),particles,voices}
    },{n,quality});
    const row={mobile,n,quality,...result,...loading};console.log(JSON.stringify(row));rows.push(row)
   }
   await p.close()
  }
  fs.writeFileSync(path.join(__dirname,'../performance.json'),JSON.stringify(rows,null,2)+'\n')
 }finally{s.stop();await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

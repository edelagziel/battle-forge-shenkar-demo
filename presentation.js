// Read-only adapter from the combat model to local artwork, animations and audio.
window.AV=(()=>{
 const storage='battleforge-presentation-v1',motion=matchMedia('(prefers-reduced-motion: reduce)');
 const prefs={master:70,music:36,effects:68,musicOn:true,effectsOn:true,muted:false,quality:'Medium',reduce:false};
 try{const s=JSON.parse(localStorage.getItem(storage));for(const k of Object.keys(prefs))if(typeof s?.[k]===typeof prefs[k])prefs[k]=s[k]}catch{}
 const reduced=()=>prefs.reduce||motion.matches;
 const play=(...args)=>window.ForgeAudio?.play(...args);
 const controls=()=>`<div class="av-panel">
 ${['master','music','effects'].map((k,i)=>`<label>${['Master Volume','Music Volume','Sound Effects Volume'][i]}<input type="range" min="0" max="100" data-av="${k}" value="${prefs[k]}"><output>${prefs[k]}</output></label>`).join('')}
 <div>${[['musicOn','Music'],['effectsOn','Sound Effects'],['muted','Mute All'],['reduce','Reduce motion & effects']].map(([k,label])=>`<label><input type="checkbox" data-av="${k}" ${prefs[k]?'checked':''}> ${label}</label>`).join('')}</div>
 <label>Graphics Quality<select data-av="quality">${['Low','Medium','High'].map(q=>`<option ${prefs.quality===q?'selected':''}>${q}</option>`).join('')}</select></label>
 </div>`;
 function apply(){document.body.classList.toggle('av-still',reduced());window.ForgeAudio?.mix()}
 motion.addEventListener?.('change',apply);
 document.addEventListener('input',e=>{
  const el=e.target,k=el.dataset.av;if(!Object.hasOwn(prefs,k))return;
  prefs[k]=el.type==='checkbox'?el.checked:el.type==='range'?+el.value:el.value;
  if(el.type==='range')el.nextElementSibling.textContent=el.value;
  try{localStorage.setItem(storage,JSON.stringify(prefs))}catch{}
  apply()
 });
 document.addEventListener('pointerdown',e=>{
  const b=e.target.closest('button');
  if(!b)return;
  if(b.id==='b-launch'&&b.disabled&&live()){
   play(!matched()?'invalid':!G.hand.includes(null)?'full':'poor',.36);pulse(b,'error')
  }else if(!b.disabled&&b.dataset.act&&!b.closest('#s-battle'))play('ui',.18)
 },true);
 function pulse(el,type='gain'){
  if(!el||reduced()||!el.animate)return;
  const hue={gain:'#fff671',soul:'#d667ff',error:'#ff4939',play:'#68eaff'}[type];
  el.animate([{transform:'scale(.91)',boxShadow:'inset 0 0 20px '+hue},{transform:'scale(1.04)',offset:.42},{transform:'scale(1)',boxShadow:'none'}],{duration:340,easing:'ease-out'})
 }
 // Quick Craft is a live input surface. Animate only colour, never the
 // rail or badge transforms: those can destabilize hit testing under scaling.
 function pulseRecent(type){
  if(reduced())return;
  const row=$('b-recent'),color=type==='play'?'#68eaff':'#fff671';
  queueMicrotask(()=>row.querySelectorAll('.charge').forEach(badge=>{
   badge.animate?.([{boxShadow:'inset 0 0 12px '+color},{boxShadow:'none'}],{duration:280,easing:'ease-out'})
  }))
 }
 const actors=new Map(),fallen=[],seen=new WeakSet(),hit=[0,0];
 let current=null,lastUI=null,effects,clock=0,when=0,lastWave=0,ot=false,hp=[],classic=false,broken=false;
 function begin(){
  current=G;lastUI=null;actors.clear();fallen.length=0;clock=when=lastWave=0;ot=false;hp=[];hit.fill(0);
  if(window.Magic)effects=new Magic.Effects(play);
  cv.style.transform=''
 }
 function ui(id,soul){
  if(checking||G!==current||G.waiting)return;
  const now={id,soul,hand:G.hand.map(x=>x?.id),gold:Math.floor(G.gold),quick:G.quick,crafted:G.crafted,armed:G.armed.length};
  const old=lastUI;lastUI=now;if(!old)return;
  if(now.id&&old.id!==id){play('valid',.23);pulse($('b-launch'))}
  if(now.soul&&!old.soul){play('soul',.33);pulse($('b-table'),'soul')}
  if(now.quick&&old.quick!==now.quick){play('quick',.32);pulseRecent('play')}
  if(now.crafted>old.crafted){play('craft',.52,1,2);pulse($('b-table'));pulseRecent('gain')}
  if(now.armed>old.armed){play('arm');pulse($('b-armed'),'play')}
  if(now.gold<old.gold||now.gold-old.gold>=3){pulse($('b-gold').parentElement,now.gold<old.gold?'error':'gain');if(now.gold>old.gold)play('coin',.16)}
  now.hand.forEach((k,i)=>{
   if(k===old.hand[i])return;
   pulse($('b-hand').children[i],!k?'play':G.hand[i]?.mult>1?'soul':'gain')
  })
 }
 const key=u=>u.uid??u;
 function state(a,name,length){a.pose=name;a.start=clock;a.until=clock+length}
 function updateActor(u,quiet){
  let a=actors.get(key(u));
  if(!a){
   const id=Company.key(u,G),boss=u.type==='boss',color=u.tint||(u.side==='E'?'#e93145':'#2876ff');
   a={id,world:!G.pvp&&u.side==='E'?G.map.theme:'',color,size:(Company.designs[id]||Company.designs.soldier)[4],dir:u.side==='E'?-1:1,x:u.x,y:u.y,hp:u.hp,step:0,hurt:0};
   actors.set(key(u),a);state(a,quiet?'idle':'spawn',quiet?0:.25);
   if(!quiet){play(boss?'boss':'spawn',boss?.49:.19,boss?1:u.side==='E'?.8:1,boss?3:0);effects.burst(u.x,u.y+7,boss?'#ff9b41':'#fee6ad',boss?26:6);if(boss)effects.shake=.19}
  }
  const dx=u.x-a.x;
  if(u.hp<a.hp){a.hurt=clock+.14;if(a.until<=clock)state(a,'hit',.11)}
  if(u.hp>a.hp)effects.burst(u.x,u.y-7,'#69ffaf',6);
  if(Math.abs(dx)>.0001){a.step+=Math.abs(dx);a.walk=clock+.085;a.dir=Math.sign(dx)}
  a.hp=u.hp;a.x=u.x;a.y=u.y;a.unit=u;
  if(clock>=a.until){
   const next=!u.freeze&&a.walk>clock?'walk':'idle';
   if(a.pose!==next)state(a,next,0);
   if(next==='idle')a.dir=u.side==='E'?-1:1
  }
  return a
 }
 function observe(){
  const quiet=G.resumed&&!hp.length;
  for(const a of actors.values())a.present=false;
  for(const u of G.units)updateActor(u,quiet).present=true;
  for(const [k,a] of actors)if(!a.present){
   actors.delete(k);state(a,'death',.39);fallen.push(a);if(fallen.length>40)fallen.shift();
   effects.burst(a.x,a.y,'#ffe3b3',6);play('death',.19,1,0)
  }
  const find=(uid,x,y)=>uid!=null?actors.get(uid):[...actors.values()].find(a=>Math.abs(a.x-x)<5&&a.y===y);
  for(const f of G.fx){
   if(seen.has(f))continue;
   seen.add(f);
   if(f.k==='cast'){effects.cast(f);continue}
   if(f.k==='special'){
    const a=find(f.uid,f.x,f.y);if(a)state(a,'cast',.46);
    effects.add('prism',f.x,f.y,'#98ffed');play('magic',.26);continue
   }
   if(f.k==='bolt'||f.k==='shot'&&!f.kind){
    if(f.c==='#fb923c')continue; // meteor arrival uses the matching cast
    effects.add('bolt',f.x??f.x2,f.y??f.y2,'#ffed87',.33,{x1:f.x1??f.x,y1:f.y1??0});continue
   }
   if(f.k==='ring'){effects.add('blast',f.x,f.y,'#e7cfff',.23);continue}
   if(f.k==='text'&&['Parry','◇','Ward'].includes(f.s)){play('shield',.23);effects.add('shield',f.x,f.y,'#93fcff');continue}
   if(f.k!=='shot'&&f.k!=='swing')continue;
   const a=find(f.uid,f.x1,f.y1),b=find(f.target,f.x2,f.y2),x=b?.x??f.x2,y=(b?.y??f.y2)-6;
   const shot=f.k==='shot',bow=a?.id==='longbow'||['archer','arctic'].includes(f.kind);
   if(a){a.dir=Math.sign(x-a.x)||a.dir;state(a,!shot?'attack':bow?'shoot':'cast',.35)}
   const col=shot?f.c||'#feeaac':a?.id==='flame'?'#ff9228':'#fff0bd';
   if(shot){
    effects.add('shot',x,y,col,.235,{x1:a?.x??f.x1,y1:(a?.y??f.y1)-8,kind:a?.id==='longbow'?'archer':f.kind});
    play(bow?'bow':'magic',.19,1,0)
   }else{
    effects.add('slash',x,y,col,.21);play('blade',.2,1,0)
   }
   if(b?.unit.protected||b?.unit.shield||b?.unit.d.armor||['knight','guardian','guard'].includes(b?.id))play('shield',.15,1,0);
   else if(bow)play('arrow',.13,1,0);
   effects.burst(x,y,col,5)
  }
  for(const [i,v] of [G.pHp,G.eHp].entries()){
   if(hp[i]>v){hit[i]=clock+.2;effects.burst(i?355:45,209,'#ffd985',13);play('wall',.34,1,1)}
   hp[i]=v
  }
  if(G.wave!==lastWave){lastWave=G.wave;play('wave',.3,G.wave===5?.82:1,2)}
  if(G.ot&&!ot&&!quiet)play('boss',.44,1.3,3);ot=!!G.ot
 }
 function units(c){
  for(let i=fallen.length-1;i>=0;i--){
   const a=fallen[i],p=(clock-a.start)/.39;
   if(p>=1){fallen.splice(i,1);continue}
   c.globalAlpha=1-p;Company.paint(c,a,'death',Math.round(p*6),1-.55*p);c.globalAlpha=1
  }
  const crowd=actors.size>=32?.76:actors.size>=16?.89:1;
  for(const a of [...actors.values()].sort((a,b)=>a.y-b.y)){
   const u=a.unit,pose=u.freeze?'idle':a.pose,x=a.x,y=a.y;
   const p=Math.min(1,(clock-a.start)/Math.max(.001,a.until-a.start));
   const frame=pose==='walk'?Math.floor(a.step/2.55)%8:pose==='idle'?(u.freeze||reduced()?0:Math.floor(clock*3+y)%3):['cast','attack','shoot'].includes(pose)?Math.floor(p*5.99):0;
   const h=a.size*crowd;
   c.fillStyle='#2615394d';c.beginPath();c.ellipse(x,y+9,h*.36,3.4,0,0,7);c.fill();
   if(a.hurt>clock)c.globalAlpha=.63;
   Company.paint(c,a,pose,frame,crowd*(pose==='spawn'&&!reduced()?.48+.52*Math.sqrt(p):1));
   c.globalAlpha=1;
   if(a.hurt>clock)Magic.flash(c,x,y-6,9,'#ff9678');
   effects.status(c,u,x,y+9-h*.48,h,clock);
   const w=Math.round(h*.67),top=y+5-h;
   c.fillStyle='#21182e';c.fillRect(x-w/2-1,top-1,w+2,5);
   c.fillStyle=a.color;c.fillRect(x-w/2,top,Math.max(0,w*u.hp/u.max),3);
   if(G.pvp&&u.owner===MP.seat.i){c.fillStyle='#fff';c.fillRect(x-w/2,top,3,3)}
  }
 }
 function frame(now){
  if(current!==G)begin();
  const low=prefs.quality==='Low';
  if(when&&low&&now-when<32)return;
  const dt=G.paused?0:Math.max(0,Math.min(.12,(now-(when||now))/1000));when=now;clock+=dt;
  if(classic||broken||!window.Company||!window.Kingdoms||!effects){
   cv.style.transform='';drawOriginal();return
  }
  try{
   effects.level=reduced()||low?0:prefs.quality==='High'?2:1;
   if(!G.waiting&&!G.paused)observe();
   const shake=effects.shake>0&&!reduced()&&!G.paused?`translateX(${Math.sin(now*.12)*2}px)`:'';
   if(cv.style.transform!==shake)cv.style.transform=shake;
   ctx.save();ctx.textAlign='center';
   Kingdoms.background(ctx,G.map.theme,H,reduced()?0:clock,effects.level);
   for(const z of G.zones)effects.zone(ctx,z,clock);
   for(let i=0;i<2;i++)Kingdoms.castle(ctx,i,i?G.eHp:G.pHp,i?G.eMax:G.pMax,Math.max(0,(hit[i]-clock)*5),clock,effects.level);
   units(ctx);effects.draw(ctx,dt);hud();ctx.restore()
  }catch(error){ctx.restore();broken=true;console.warn('Using basic battlefield',error);drawOriginal()}
 }
 function hud(){
  ctx.fillStyle='#fff6dfde';ctx.beginPath();ctx.roundRect(6,3,388,22,9);ctx.fill();
    const patrol=G.wave===5&&Number.isFinite(G.nextPatrol);
  if(!G.pvp&&(G.wave<5||patrol)){
    const eta=Math.max(0,Math.ceil((patrol?G.nextPatrol:G.nextWave)-G.t));
    const row=patrol?G.map.patrol[G.patrols%G.map.patrol.length]:G.map.waves[G.wave];
    const label=patrol?'Reinforcements':G.wave===4?'BOSS':'Wave '+(G.wave+1);
    const group=[['CHFS','melee'],['RM','ranged']].map(([tags,name])=>{const n=[...row].filter(c=>tags.includes(c)).length;return n?n+' '+name:''}).filter(Boolean).join(' · ');
    ctx.fillStyle=G.wave===4?'#991b1b':'#163775';ctx.font='bold 14px system-ui';
    ctx.fillText(label+' in '+eta+'s · '+group,200,19,345);
  }
  if(G.pvp&&isSquad())teamHUD();else if(G.pvp){ctx.fillStyle=G.ot?'#a43112':'#193657';ctx.font='bold 14px system-ui';ctx.fillText(G.ot?'Overtime · +'+MP.seat.rules.extra+' Gold/s':modeName(MP.seat.mode)+' Battle',200,19)}

  if(G.armed.length){
    ctx.fillStyle='#171631dc';ctx.beginPath();ctx.roundRect(69,137,262,22,8);ctx.fill();
    ctx.fillStyle='#fff';ctx.font='bold 12px system-ui';ctx.fillText('◆ '+G.armed.map(s=>CARDS[s.id].name).slice(0,3).join(' · ')+(G.armed.length>3?' +'+(G.armed.length-3):''),200,152,250)
  }
  const busy=G.units.length>16;
  const labels=[];
  for(const f of G.fx.slice(busy?-22:-44).reverse()){
   if(f.k!=='text'&&f.k!=='coin')continue;
   let y=f.y-26-(.8-f.t)*32;
   for(const point of labels)if(Math.abs(point.x-f.x)<21&&Math.abs(point.y-y)<12)y=point.y-13;
   if(y<98||labels.some(q=>Math.abs(q.x-f.x)<20&&Math.abs(q.y-y)<11))continue;
   labels.push({x:f.x,y});
   ctx.font='800 11px system-ui';ctx.strokeStyle='#251b32';ctx.lineWidth=2.5;ctx.fillStyle=f.c||'#ffce39';ctx.strokeText(f.s,f.x,y);ctx.fillText(f.s,f.x,y)
  }
  if(G.banner){
   const big=/boss|king|queen|overtime|drake|regent/i.test(G.banner.s);
   ctx.fillStyle=big?'#67273ddd':'#171631db';ctx.beginPath();ctx.roundRect(73,31,254,31,10);ctx.fill();
   ctx.fillStyle=big?'#ffdb70':'#fff';ctx.font='800 16px system-ui';ctx.fillText(G.banner.s,200,52,240)
  }
  if(G.paused&&panel==='pause'){ctx.fillStyle='#10112855';ctx.fillRect(0,0,W,H)}
 }
 function finish(win,destroyed=true,castles=null){
  if(checking||current!==G)return;
  if(destroyed)play('collapse',.54,1,3);
  if(reduced()||!window.Kingdoms)return;
  // Results are available immediately. The final tower falls over the existing sheet.
  const layer=document.createElement('canvas'),r=cv.getBoundingClientRect();
  layer.width=800;layer.height=H*2;
  layer.style.cssText=`position:fixed;pointer-events:none;z-index:999;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`;
  document.body.append(layer);
  const c=layer.getContext('2d'),start=performance.now();c.scale(2,2);
  const sides=castles?.every(v=>v[0]<=0)?[0,1]:[win?1:0];
  function ending(t){
   const p=Math.min(1,(t-start)/1020);
   if(p>=1||!['mpResults','results'].includes(panel)){layer.remove();return}
   c.clearRect(0,0,400,H);c.globalAlpha=1-p;
   if(destroyed)for(const i of sides)for(let j=0;j<8;j++){
    const x=i?336:0,y=78+j*24;
    c.drawImage(Kingdoms.towers[i],0,j*60,160,60,x+p*(j%2?34:-31),y+p*p*(245-j*22),64,24);
    c.fillStyle=j%2?'#ffae29':'#ff5b25';c.fillRect(x+32+Math.sin(j*45)*p*57,y-60*p,6,6)
   }
   if(win)for(let i=0;i<48;i++){c.fillStyle=['#ffe466','#78fdff','#fc748e'][i%3];c.fillRect((i*73)%400,H*p-(i%7)*13,4,7)}
   requestAnimationFrame(ending)
  }
  requestAnimationFrame(ending)
 }
 return {prefs,controls,apply,play,pulse,begin,ui,frame,finish,get actors(){return actors},get effects(){return effects},get broken(){return broken},get classic(){return classic},set classic(v){classic=v}};
})();

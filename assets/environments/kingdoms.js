// Hand-built landscape plates. Seeded details stay still between frames.
window.Kingdoms=(()=>{
 const colors={
  green:['#5cb9ef','#ffefbd','#74afb2','#367b78','#235452','#65b65a','#a7d765','#f8d490','#d89a59','#faffba'],
  fire:['#4c345e','#ffae62','#af5043','#743d4a','#3d2c41','#743940','#d95528','#b5694e','#633947','#ffdb42'],
  ice:['#427dda','#ffefff','#98bfe4','#669cc6','#27567f','#74b6cf','#defaff','#e2f7ff','#84bbdf','#fff'],
  ruins:['#2e3269','#b9a4c9','#786d97','#544e74','#2d2a4b','#426370','#648186','#a4a0ac','#70607b','#9bffdf'],
  gem:['#49329b','#f090eb','#9563cf','#6a48ac','#392e7b','#5c58b8','#af75dc','#c5abe6','#8263b3','#7effff']
 };
 function studio(w,h,d=2){
  const image=document.createElement('canvas');image.width=w*d;image.height=h*d;
  const c=image.getContext('2d');c.scale(d,d);c.lineJoin='round';
  function rect(x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
  function oval(x,y,w,h,col){c.beginPath();c.ellipse(x,y,w,h,0,0,7);c.fillStyle=col;c.fill()}
  function poly(col,...p){c.beginPath();c.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);c.closePath();c.fillStyle=col;c.fill()}
  function grad(y,h,...stops){const g=c.createLinearGradient(0,y,0,y+h);stops.forEach((s,i)=>g.addColorStop(i/(stops.length-1),s));return g}
  return {image,c,rect,oval,poly,grad}
 }
 function plate(t,h){
  const {image,c,rect,oval,poly,grad}=studio(400,h);
  const [sky,haze,far,mid,dark,grass,leaf,sand,edge,light]=colors[t],fire=t==='fire',ice=t==='ice',gem=t==='gem',ruin=t==='ruins';
  let seed=748;const rnd=()=>((seed=seed*16807%2147483647)/2147483647);
  rect(0,0,400,150,grad(0,117,sky,haze));
  const sun=c.createRadialGradient(283,65,12,283,65,69);sun.addColorStop(0,'#fff5c799');sun.addColorStop(1,'#fff5c700');rect(188,0,200,142,sun);
  oval(283,65,19,19,fire?'#ffdc65':'#fffae8');
  if(ruin)oval(276,61,18,18,'#8683ad');
  for(let i=0;i<40;i++)oval(rnd()*400,26+rnd()*50,rnd()*(gem||ruin?1.1:26),rnd()*(gem||ruin?1.2:2.3),'#ffffff58');
  for(let i=-50;i<470;i+=39){
   const y=42+rnd()*44,x=i+12,b=y+10;
   poly(far,i-68,122,x-6,y,x+7,y+1,i+73,122);poly(mid,x-6,y,x+7,y+1,i+73,122,x+19,108,x+27,104);
   if(fire){poly('#ff6129',x-6,y,x+7,y+1,x+18,b+11,x+6,b,x+1,b+15,x-2,b-2,x-14,b+2);rect(x-6,y,12,2,light)}
   else poly(ice?'#f9ffff':'#ffffff99',x-21,b+10,x-6,y,x+7,y+1,x+24,b+12,x+6,b+5,x,b+10,x-7,b+3)
  }
  for(let i=0;i<15;i++){
   const x=i*31,y=rnd()*10+100;
   oval(x,y+20,51,27,mid);
   if(i%5===0||i===6){
    for(let j=0;j<4;j++){const b=x+j*7,a=y-7-rnd()*16;
     rect(b,a,8,30,mid);rect(b,a,3,25,far);if(!ruin)poly(dark,b-2,a+1,b+4,a-12,b+10,a+1);rect(b+4,a+3,2,5,light)}
   }
  }
  rect(0,115,400,h-115,grad(115,60,mid,grass,leaf));
  function shard(x,y,r){
   poly(dark,x-r,y,x-r*.8,y-2*r,x,y-3.6*r,x+r*.7,y-2*r,x+r,y);
   poly(light,x-r*.8,y-2*r,x,y-3.6*r,x+.1*r,y-r*2.2,x,y);
   poly(leaf,x,y-3.6*r,x+r*.7,y-2*r,x+r,y,x,y-2.2*r)
  }
  for(let i=0;i<49;i++){
   const x=i*9-12,y=124+Math.sin(i*.4)*6+rnd()*9,r=6+rnd()*11;
   if(gem){shard(x,y,r*.68);continue}
   if(fire){poly(dark,x-r,y,x-4,y-r,x+7,y-r*.85,x+r,y+5);poly(mid,x-r,y,x-4,y-r,x,y-4);continue}
   if(ruin&&i%3===0){rect(x,y-r*1.7,5,r*2,dark);rect(x-4,y-r,13,4,dark);continue}
   rect(x-2,y-19,4,21,dark);
   if(ice||i%4===0){for(let j=0;j<3;j++){const b=y-4-j*r*.58;poly(dark,x-r*.7,b,x,b-r*1.75,x+r*.7,b);poly(ice?'#e6fcff':grass,x-r*.52,b-r*.36,x,b-r*1.75,x+r*.3,b-r*.57,x,b-r*.7)}}
   else{oval(x,y-r,r,r,dark);oval(x-3,y-r*1.3,r*.88,r*.86,grass);oval(x-5,y-r*1.68,r*.62,r*.38,leaf)}
  }
  for(let i=0;i<150;i++)oval(rnd()*400,133+rnd()*30,rnd()*11,1.4,'#fff4b528');
  // Worn cobble road between the gates.
  const road=(x,b)=>b?h-22+Math.cos(x*.04)*5:162+Math.sin(x*.035)*4;
  for(let j=0;j<3;j++){
   const points=[];for(const b of [0,1])for(let i=0;i<=40;i++){
    const x=(b?40-i:i)*10;points.push(x,road(x,b)+(b?1:-1)*(9-j*5+rnd()*3))
   }
   poly([fire?'#ff6d18':grass,edge,grad(160,h-178,sand,ice?'#c7edf8':sand,edge)][j],...points)
  }
  for(let i=0;i<220;i++){
   const x=rnd()*400,y=170+rnd()*(h-202),w=1+rnd()*8;
   poly(i%3?'#fff3dd31':'#38204214',x-w,y,x-w*.5,y-2,x+w,y-1,x+w*.9,y+1,x,y+2)
  }
  for(let i=0;i<150;i++){
   const x=rnd()*400,y=i%2?road(x,1)+6+rnd()*22:road(x,0)-4-rnd()*18,r=2+rnd()*6;
   if(fire){oval(x,y,r*2,2,light);oval(x,y+1,r,1,'#ff9637')}
   else if(gem&&i%5===0)shard(x,y,r*.6);
   else if(i%3){poly(grass,x-r,y-r,x,y-2,x+3,y-r,x+2,y,x,y+2);if(i%7===0)oval(x,y-3,1.6,1.5,light)}
   else{oval(x,y,r,2.6,mid);oval(x-1,y-1,r*.72,1.8,far)}
  }
  for(const x of [68,312]){rect(x,128,2,21,dark);poly(x<200?'#2879f9':'#db3052',x+2,128,x+19,130,x+12,134,x+18,139,x+2,137);oval(x+6,133,1.8,2,gold)}
  return image
 }
 const gold='#ffd668',ink='#2b2542';
 function keep(enemy){
  const {image,c,rect,oval,poly,grad}=studio(64,196,2.5);
  const cloth=enemy?'#e9334d':'#237afb',roof=enemy?'#8d2345':'#293980',stone=enemy?'#ac8490':'#949bb5',shine=enemy?'#eed0bc':'#fff0d2';
  function arch(x,y,r,h,col){rect(x-r,y,r*2,h,col);oval(x,y,r,r,col)}
  function tower(x,y,w,h){
   const l=x-w/2;rect(l-1.5,y-1,w+3,h+3,ink);rect(l,y,w,h,stone);rect(l,y,w*.62,h,shine);rect(l+w*.76,y,w*.24,h,'#30245750');
   for(let b=7;b<h-1;b+=7){rect(l,y+b,w,1,'#46395642');rect(l+((b/7)%2?.3:.55)*w,y+b-7,1,7,'#46395638')}
   for(const b of [y+6,y+h-6]){rect(l-2,b,w+4,5,ink);rect(l-1,b,w+2,3,stone);rect(l-1,b,w*.75,2,shine)}
   arch(x,y+18,3,7,ink);arch(x+.4,y+18,1.2,5,gold);
   poly(ink,l-4,y+2,x,y-w*1.35,l+w+4,y+2);
   poly(roof,l-2,y,x,y-w*1.35+4,l+w+2,y);poly(cloth,l-2,y,x,y-w*1.35+4,x+2,y);
   for(let i=1;i<=2;i++)rect(l+(i-1)*3,y-i*5,w-(i-1)*6,1,'#ffffff55');
   oval(x,y-w*1.35+2,2,2,gold)
  }
  oval(32,187,32,8,'#27183155');rect(30,3,2,36,ink);poly(roof,31,3,56,6,49,11,54,17,31,14);poly(cloth,31,3,55,6,48,10,31,13);oval(31,3,2,2,gold);
  tower(31,53,25,120);tower(13,89,18,94);tower(51,89,18,94);
  rect(12,122,40,64,ink);rect(14,124,36,58,stone);rect(14,124,30,58,shine);
  for(let b=130;b<182;b+=8)rect(14,b,36,1,'#51415b55');
  for(let i=0;i<4;i++){rect(11+i*11,115,9,13,ink);rect(12+i*11,116,7,10,shine)}
  rect(9,127,46,6,ink);rect(10,128,44,3,stone);
  arch(32,165,14,19,ink);arch(32,166,11,17,'#633638');
  for(let x=24;x<=40;x+=4)rect(x,160,1.7,23,'#ab6642');
  for(const y of [165,175])rect(21,y,22,2,ink);
  poly(ink,21,130,43,130,41,146,32,154,23,146);poly(cloth,23,131,41,131,39,145,32,151,25,145);
  poly(gold,26,136,30,139,32,134,35,139,38,136,37,144,27,144);
  return image
 }
 let back,key;const towers=[keep(false),keep(true)];
 function background(c,t,h,time,level){
  if(key!==t+h){back=plate(t,h);key=t+h}
  c.drawImage(back,0,0,400,h);
  if(!level)return;
  const snow=t==='ice',cloud=t==='green',n=cloud?4:level*16;
  c.fillStyle=cloud?'#ffffff68':colors[t][9];
  for(let i=0;i<n;i++){
   const x=(73*i+time*(cloud?4:8))%460-30,y=cloud?33+11*i:(i*83+time*14)%155;
   c.beginPath();c.ellipse(x,snow||cloud?y:155-y,cloud?22:1+i%2*.45,cloud?2.6:1.2,0,0,7);c.fill()
  }
 }
 function castle(c,i,hp,max,hit,time,level){
  const x=i?368:32,low=hp/max<.33,col=i?'#ef3651':'#2975ff';
  c.drawImage(towers[i],x-32,78,64,196);
  if(low){
   c.strokeStyle=ink;c.lineWidth=2;c.beginPath();c.moveTo(x+11,138);c.lineTo(x,164);c.lineTo(x+5,166);c.lineTo(x-5,191);c.stroke();
   for(let j=0;j<3;j++){
    const a=x-20+j*18,b=163-j%2*34;
    c.fillStyle='#ff7027';c.beginPath();c.moveTo(a-6,b);c.lineTo(a+3,b-16-4*Math.sin(time*9+j));c.lineTo(a+6,b);c.fill();
    if(level){c.fillStyle='#42384c77';c.beginPath();c.arc(a,b-16-time*16%24,6,0,7);c.fill()}
   }
  }
  if(hit>0){c.fillStyle=`rgba(255,186,120,${hit*.4})`;c.fillRect(x-22,160,44,95)}
  c.fillStyle='#191930ef';c.beginPath();c.roundRect(x-30,44,60,32,8);c.fill();
  c.fillStyle='#fff';c.font='bold 11px system-ui';c.textAlign='center';c.fillText((i?'Enemy':G.pvp&&isSquad()?'Team':'You')+' '+Math.max(0,Math.ceil(hp)),x,59,55);
  c.fillStyle='#565776';c.fillRect(x-25,64,50,6);c.fillStyle=low?'#ff8c31':col;c.fillRect(x-25,64,Math.max(0,50*hp/max),6)
 }
 return {background,castle,towers,colors}
})();

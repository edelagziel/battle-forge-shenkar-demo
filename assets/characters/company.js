// Original articulated vector miniatures. Local coordinates: boots +15, face -7.
window.Company=(()=>{
 const ink='#201932',gold='#ffbf44',bone='#fff2cf',steel='#9bb2cd';
 // weapon, head, coat, trim, height, optional off-hand / body
 const designs={
  soldier:['blade','cap',steel,'#e8f6ff',31],
  knight:['sword','visor','#657ea0','#e3f2ff',42,'shield'],
  flame:['brand','visor','#a12e26','#ffa82c',42,'shield'],
  mage:['sun','hat','#a12336','#ff9826',38,'robe'],
  wizard:['star','hat','#4835a5','#b6acff',39,'robe'],
  archer:['bow','hood','#22694d','#a2d85d',33],
  arctic:['icebow','hood','#1980ad','#bcffff',36],
  viking:['axe','horn','#915130','#ef8a38',38,'beard'],
  berserker:['great','mane','#972536','#ff6b36',40,'beard'],
  guardian:['hammer','crest','#c08831','#ffe08f',43,'tower'],
  sentinel:['prism','gem','#552797','#e68dff',42,'tower'],
  golem:['fist','ice','#2287bb','#a8ffff',46,'rock'],
  skeleton:['blade','skull','#817888',bone,28,'bones'],
  boneguard:['axe','skull','#484158',bone,41,'tower'],
  necromancer:['death','cowl','#382352','#a2fc95',39,'robe'],
  shade:['claw','ghost','#51327e','#c979ff',27,'robe'],
  raider:['knife','mask','#5d382a','#fdba64',31],
  grunt:['club','tusk','#854037','#a5c14d',32],
  runner:['knife','ears','#a6332c','#d7c847',29],
  swarm:['claw','bat','#492855','#e699f7',24],
  guard:['hammer','horn','#55506e','#daaa72',38,'shield'],
  orb:['orb','eye','#663460','#ff6969',31,'robe'],
  longbow:['bow','mask','#66372a','#ffb64b',36],
  warlock:['orb','cowl','#4d365e','#fd9268',36,'robe'],
  captain:['great','horn','#482d51','#ed9747',50,'shield'],
  green:['hammer','antler','#23544a','#caf056',57,'beard'],
  fire:['breath','drake','#972338','#ffaf29',60,'wings'],
  ice:['frost','queen','#2856a2','#96ffff',55,'robe'],
  ruins:['death','lich','#3b2850','#81ffd8',56,'robe'],
  gem:['prism','regent','#682dae','#ff9ef7',57,'tower']
 };
 const key=(u,g)=>u.type==='boss'?(g.map.major?g.map.theme:'captain'):u.type==='mage'&&!g.pvp&&u.side==='E'?(g.map.theme==='green'?'longbow':'warlock'):u.type;
 const cache=new Map();
 function sprite(id,team,pose,frame,world){
  const hash=[id,team,pose,frame,world].join('/');
  if(cache.has(hash))return cache.get(hash);
  const sheet=document.createElement('canvas');sheet.width=sheet.height=128;
  const c=sheet.getContext('2d');c.translate(60,72);c.scale(3,3);c.lineJoin=c.lineCap='round';
  function path(d,f,s=ink,w=1.25){const p=new Path2D(d);if(f){c.fillStyle=f;c.fill(p)}if(s){c.strokeStyle=s;c.lineWidth=w;c.stroke(p)}}
  function oval(x,y,w,h,f,s=ink){c.beginPath();c.ellipse(x,y,w,h,0,0,7);c.fillStyle=f;c.fill();if(s){c.strokeStyle=s;c.lineWidth=1.1;c.stroke()}}
  function line(d,col,w=1){path(d,null,col,w)}
  function facet(x,y,w,h,color){path(`M${x} ${y-h}l${w} ${h} -${w} ${h} -${w} -${h}Z`,color,ink,.85);path(`M${x} ${y-h+.7}v${h}h${-w+.7}Z`,'#ffffffbf',null)}
  let [weapon,head,coat,trim,,body]=designs[id]||designs.soldier;
  if(world&&['warlock','orb','captain','guard','runner','grunt','swarm'].includes(id)){
   trim={fire:'#ff9336',ice:'#a3ffff',gem:'#f4a4ff',ruins:'#a9edbb',green:trim}[world]||trim;
   coat={fire:'#892134',ice:'#255e90',gem:'#533592',ruins:'#423753'}[world]||coat;
  }
  const bow=weapon.endsWith('bow'),cast=pose==='cast',attack=pose==='attack'||cast||pose==='shoot';
  const cycle=frame*Math.PI/4,walk=pose==='walk',stride=walk?Math.sin(cycle):0;
  const swing=attack?[-.48,-.25,1,.84,.38,.12][frame]:0;
  const bob=walk?Math.abs(Math.sin(cycle))*1.6:pose==='idle'?frame*.45:0;
  const lean=pose==='hit'?-2.7:cast?0:swing*2;
  const rock=body==='rock',robe=body==='robe',ghost=['ghost','bat','eye'].includes(head);
  if(!ghost)for(const s of [-1,1]){
   const x=s*(3+stride*3),y=14-Math.max(0,stride*s)*3;
   line(`M${s*3} 7L${x} ${y-1}`,ink,4.2);oval(x+.6,y-1,rock?4:2.7,2,rock?trim:'#694237');line(`M${x} ${y-2}h1.5`,trim,.9)
  }
  c.translate(lean,-bob-(ghost?1:0));
  if(!rock&&!ghost&&body!=='bones'){
   path(`M-4 -2 Q-8 2 -13 ${9-stride*2} L-6 9 -5 12 3 8 3 0Z`,team);
   line('M-6 2l-4 5', '#ffffff8a',1.2);
  }
  if(body==='wings'||head==='bat'){
   path(`M-3 3Q-12 -15 -19 ${-11-bob}L-15 -4 -18 2Q-12 0 -9 7Z`,coat);
   line('M-16 -8L-6 2 -14 -2',trim,1.2)
  }
  if(head==='drake')path('M-3 9Q-17 15 -17 3L-20 6 -17 -2 -13 4 -15 4Q-12 9 -4 6Z',coat);
  if(robe)path('M-5 -2L-9 12Q-3 16 8 12L5 -2Z',coat);
  else path('M-6 -2L-5 8 0 10 6 8 6 -2Z',coat);
  if(robe){line('M1 1L3 12M-7 11Q0 14 7 11',trim,1.4)}
  else if(body==='bones'){for(let y=2;y<=7;y+=2.3)line(`M-3 ${y}q3 2 7 0`,bone,1.1)}
  else{path('M-4 0L1 1 5 0 3 5 0 6 -3 4Z',trim,null);line('M-5 7h10',ink,2);facet(1,7,1.6,1.6,gold)}
  // Far arm and shield, raised above the hip.
  if(body==='shield'||body==='tower'){
   c.save();c.translate(-5,4);if(body==='tower')c.scale(1.22,1.24);
   path('M-5 -4L0 -6 5 -4 4 3Q3 6 0 7Q-5 4 -5 0Z',trim);
   path('M-3.5 -3L0 -4.5 3.5 -3 3 2 0 5 -3 2Z',team,ink,.7);
   facet(0,0,1.8,3,id==='sentinel'?trim:gold);c.restore()
  }
  if(rock)for(let i=-1;i<=1;i+=2){facet(i*6,-3,4,8,trim);oval(i*7+Math.max(0,swing)*3,5,4.8,5,coat);facet(i*7,4,3,3,trim)}
  // Face, helmet, eyes and distinctive crown.
  c.save();c.translate(0,pose==='hit'?-1:0);c.rotate(lean*.045);
  const skull=['lich','skull'].includes(head),monster=['ears','tusk','drake'].includes(head);
  if(skull){
   path('M-6 -6Q-7 -14 2 -14Q9 -14 8 -6L6 -4 6 0 0 0 -1 -3Q-6 -3 -6 -6Z',bone);
   oval(1,-7,2.3,2,ink,null);oval(6,-7,1.5,2,ink,null);line('M2 -1v-1m2 1v-1',ink);
  }else if(monster){
   path('M-4 -10L-12 -12 -6 -5Q-6 0 1 0L8 -1 9 -6 6 -7Q7 -14 -4 -12Z',head==='drake'?coat:trim);
   line('M0 -9L4 -8',ink,2.2);path('M5 -1L4 -5 7 -2Z',bone,ink,.6);
   if(head==='drake'){path('M-4 -6L-12 -7 -6 -11 -10 -17 -2 -13 5 -14 3 -10Z',trim);line('M2 -9l3 1','#fff486',1.7)}
  }else{
   oval(0,-7,7.6,7.2,coat);
   path('M-3 -8Q2 -10 7 -8L7 -4Q3 0 -3 -3Z',['hood','mane','queen','horn','hat'].includes(head)?'#ffbd85':ink,ink,.9);
   if(head==='eye'){oval(3,-6,4,4,trim);oval(4,-6,1,2,ink,null)}
   else if(['visor','crest','horn','cap'].includes(head)){
    path('M-7 -7Q-6 -16 2 -14Q8 -13 8 -8L1 -9 -4 -6 -4 -1 -7 -3Z',coat);
    line('M-6 -8Q-2 -14 4 -12',trim,1.6);
    if(head==='visor'||head==='crest'){path('M-2 -5L8 -6 7 -1 2 1 -2 -1Z',steel);line('M1 -4v2m2 -2v3m2 -3v2',ink,.8)}
    line('M1 -7l5 -.3',head==='visor'?trim:'#fff',1.2)
   }else{
    const eyes=['hood','mane','queen','hat'].includes(head)?ink:trim;
    line('M0 -7l2 1M6 -7v1',eyes,1.7);
   }
  }
  switch(head){
   case 'hat':path('M-10 -8L-6 -11 -4 -17 -8 -19 1 -18 6 -11 10 -9Q0 -11 -10 -8Z',coat);line('M-5 -12L4 -13',trim,1.8);facet(1,-13,1.5,2,gold);break;
   case 'horn':for(const i of [-1,1]){c.save();c.scale(i,1);path('M5 -11Q10 -11 10 -16Q14 -10 6 -7Z',bone);c.restore()}break;
   case 'antler':for(const i of [-1,1]){c.save();c.scale(i,1);line('M4 -10L10 -14 9 -20M9 -14L15 -16 16 -19',ink,3.8);line('M4 -10L10 -14 9 -20M9 -14L15 -16 16 -19',gold,2);c.restore()}break;
   case 'crest':case 'visor':path('M2 -14Q0 -21 -10 -17L-13 -11 -7 -14 -8 -12 -2 -15Z',id==='flame'?trim:team);break;
   case 'queen':case 'lich':case 'regent':path('M-7 -10L-9 -18 -4 -14 0 -21 4 -14 8 -18 6 -10Z',head==='queen'?trim:gold);facet(0,-14,2,3,coat);break;
   case 'ice':case 'gem':for(let j=-1;j<=1;j++)facet(j*4,-12-Math.abs(j)*-2,3,j?5:7,trim);break;
   case 'mane':path('M-7 -4L-10 -12 -6 -11 -8 -17 -2 -14 2 -19 3 -15 9 -16 5 -10 -3 -9Z',trim);break;
   case 'hood':case 'mask':case 'ghost':case 'cowl':path('M-7 -3Q-10 -8 -6 -13L-9 -16Q3 -17 8 -8Q-3 -11 -4 -3Z',coat);line('M-5 -5Q-4 -11 6 -9',trim,1.2);break;
  }
  if(body==='beard')path('M-5 -6L0 -3 6 -4 6 2 2 1 0 5 -5 0Z',trim);
  line('M-4 0Q0 2 5 0',team,2.4);c.restore();
  // Bowstring draw, casting reach and jointed melee sweep.
  c.save();c.translate(7+(bow?swing*2:0),3-(cast?Math.max(0,swing)*5:0));
  c.rotate(bow?0:(cast?.2:.14)+swing*(cast?.35:1.45)+stride*.14);
  if(bow){
   const draw=pose==='shoot'&&frame<2?7:1;
   line(`M3 -11L${3-draw} 0 3 10`,bone,.8);line('M3 -11Q13 0 3 10',ink,3.5);line('M3 -11Q13 0 3 10',weapon==='icebow'?trim:gold,1.9);
   if(draw>1){line('M-5 0h18',ink,1.5);facet(12,0,2,1.5,trim);line('M-8 3L-4 0','#ffc396',2)}
  }else if(['axe','great','hammer','club'].includes(weapon)){
   line('M1 4L1 -14',ink,3.7);line('M1 4L1 -14','#be733a',1.8);
   if(weapon==='axe'||weapon==='great'){
    path('M-1 -14L6 -17Q9 -12 6 -7L-1 -10Z',steel);line('M6 -15Q8 -12 6 -9',bone,1.5);
    if(weapon==='great')path('M0 -14L-5 -17Q-8 -12 -5 -7L0 -10Z',trim)
   }else{path('M-3 -16H6L7 -10 4 -8H-2Z',weapon==='club'?'#ac6138':steel);line('M-2 -14h7',trim,1.6)}
  }else if(['sword','blade','brand','knife','claw'].includes(weapon)){
   const length=weapon==='knife'||weapon==='claw'?10:weapon==='blade'?13:17;
   path(`M0 -2L0 ${5-length} 2 ${-length} 4 ${5-length} 3 -2Z`,weapon==='brand'?'#ff7825':'#d8f2ff');
   line(`M2 -3V${4-length}`,weapon==='brand'?'#ffeb4a':'#fff',1.3);line('M-1 -2h6',gold,2)
  }else if(!rock&&weapon!=='breath'){
   line('M2 9V-11',ink,3.6);line('M2 9V-11',gold,1.6);
   if(weapon==='death'){oval(2,-12,4,3.6,bone);line('M0 -12v1m4 -1v1',ink,1.6)}
   else{oval(2,-12,4,4,trim);facet(2,-12,2,4,'#fff')}
   if(cast)oval(2,-12,6,6,trim+'75',null)
  }
  if(!rock)oval(1,0,2.25,2.35,skull?bone:'#e99e60');
  c.restore();
  if(cache.size>=320)cache.delete(cache.keys().next().value);cache.set(hash,sheet);return sheet
 }
 function paint(c,a,pose,frame,scale=1){
  const h=a.size*scale;
  c.save();c.translate(a.x,a.y+9);c.scale(a.dir*h/32,h/32);c.translate(0,-15);
  if(pose==='death')c.rotate(frame*.21);
  c.drawImage(sprite(a.id,a.color,pose,frame,a.world),-20,-24,128/3,128/3);c.restore()
 }
 return {designs,key,paint,cache,sprite};
})();

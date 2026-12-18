// Transient visual records only. Never apply gameplay damage or change a timer.
window.Magic=(()=>{
 const fire='#ff792b',ice='#7ceaff',bone='#e4dbff',sun='#ffe556',gem='#d58aff',green='#64ffa3',dark='#ad66ff';
 const spells={
  fireball:[fire,'fire','comet'],lightning:[sun,'bolt','thunder'],heal:[green,'heal','cross'],
  freeze:[ice,'frost','shards'],slow:['#9db4ff','frost','clock'],snare:['#ffe595','trap','net'],
  burst:['#ffc44d','fire','blast'],rebirth:[green,'heal','wings'],ward:['#76cfff','shield','shield'],
  storm:[sun,'bolt','storm'],meteor:[fire,'fire','meteor'],blizzard:[ice,'frost','snow'],
  rage:['#ff562d','rage','up'],chain:[sun,'bolt','chain'],prison:[ice,'frost','cage'],
  ambush:['#9afe74','blade','blades'],curse:[dark,'dark','moon'],inferno:[fire,'fire','flames'],
  grave:[bone,'dark','grave'],crystal:[gem,'magic','prism'],barrier:[gem,'shield','shield'],
  wall:[fire,'fire','flames'],nova:[ice,'frost','nova'],ground:[ice,'frost','floor'],stormbone:[bone,'dark','bones']
 };
 function line(c,col,w,...p){
  c.beginPath();c.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);c.strokeStyle=col;c.lineWidth=w;c.stroke()
 }
 function ring(c,x,y,r,col,w=2,v=1){
  c.beginPath();c.ellipse(x,y,r,r*v,0,0,7);c.lineWidth=w;c.strokeStyle=col;c.stroke()
 }
 function crystal(c,x,y,r,col){
  c.beginPath();c.moveTo(x,y-r);c.lineTo(x+r*.42,y);c.lineTo(x,y+r);c.lineTo(x-r*.42,y);c.closePath();c.fillStyle=col;c.fill();line(c,'#ffffffbc',1,x,y-r,x,y+r*.72)
 }
 function flame(c,x,y,r){
  c.beginPath();c.moveTo(x-r*.5,y);c.quadraticCurveTo(x-r,y-r*.45,x+r*.3,y-2*r);c.quadraticCurveTo(x,y-r,x+r*.5,y-r);c.quadraticCurveTo(x+r,y+r*.6,x-r*.5,y);c.fillStyle='#ff5c26';c.fill();
  c.fillStyle='#ffec58';c.fillRect(x-r/4,y-r*.7,r*.55,r*.75)
 }
 function arc(c,x,y,X,Y,t){
  const p=[x,y];for(let i=1;i<8;i++){const a=i/8,k=Math.sin(i*38+Math.floor(t*28))*7;p.push(x+(X-x)*a+k,y+(Y-y)*a-k*.8)}
  p.push(X,Y);line(c,'#875eff',5,...p);line(c,'#fffecd',2,...p)
 }
 const glows=new Map();
 function flash(c,x,y,r,col){
  if(!glows.has(col)){
   const tile=document.createElement('canvas');tile.width=tile.height=64;
   const q=tile.getContext('2d'),g=q.createRadialGradient(32,32,0,32,32,32);
   g.addColorStop(0,'#fff');g.addColorStop(.24,col);g.addColorStop(1,col+'00');
   q.fillStyle=g;q.fillRect(0,0,64,64);glows.set(col,tile)
  }
  c.drawImage(glows.get(col),x-r,y-r,r*2,r*2)
 }
 function shot(c,x,y,X,Y,p,col,type){
  const angle=Math.atan2(Y-y,X-x);c.save();c.translate(x+p*(X-x),y+p*(Y-y));c.rotate(angle);
  if(type==='archer'||type==='arctic'){
   line(c,'#332237',3,-17,0,0,0);line(c,type==='archer'?'#ffddad':ice,1.5,-16,0,0,0);
   line(c,col,2,-18,-3,-14,0,-18,3);line(c,'#352747',3,-4,-2,1,0,-4,2);line(c,'#fff',1,-4,-2,1,0,-4,2)
  }else{
   const r=type==='meteor'?14:type==='comet'?10:6;
   for(let j=4;j>=1;j--){c.globalAlpha=(5-j)*.19;c.fillStyle=col;c.beginPath();c.ellipse(-j*r*.6,0,r,r/j,0,0,7);c.fill()}
   c.globalAlpha=1;flash(c,0,0,r*1.55,col);
   if(type==='meteor'){c.fillStyle='#5b303c';c.beginPath();c.arc(0,0,8,0,7);c.fill();line(c,fire,2,-6,-6,1,2,5,-3)}
   if(type==='sentinel'||type==='necromancer')crystal(c,0,0,6,'#fff')
  }
  c.restore()
 }
 class Effects{
  constructor(play){this.play=play;this.list=[];this.dust=[];this.pool=[];this.shake=0;this.count=0;this.level=1}
  add(type,x,y,col,duration=.4,fields={}){
   if(this.list.length>=110)this.list.shift();
   this.list.push({type,x,y,col,duration,t:0,...fields});this.count++
  }
  burst(x,y,col,n=9,smoke=false){
   const max=[14,64,136][this.level];
   for(let i=0;i<Math.ceil(n*[.2,.6,1][this.level])&&this.dust.length<max;i++){
    const a=(i+this.count)*2.394,r=18+(i*17)%65,p=this.pool.pop()||{};
    Object.assign(p,{x,y,dx:r*Math.cos(a),dy:r*Math.sin(a)-23,t:0,l:.24+(i%5)*.07,col,smoke});
    this.dust.push(p)
   }
  }
  cast(f){
   const [col,sound,type]=spells[f.id]||[gem,'magic','blast'];
   if(CARDS[f.id]?.trigger)this.play('trap',.28,1,2);
   this.play(sound,.41,f.id==='meteor'?.68:1,2);
   this.add(type,f.x,f.y,col,.72,{home:f.home});
   if(['meteor','blast','comet'].includes(type))this.shake=.13;
   if(['comet','flames','meteor'].includes(type))this.burst(f.x,f.y,'#44313e',9,true);
   this.burst(f.x,f.y,col,20)
  }
  status(c,u,x,y,r,time){
   if(u.shield||u.protected||!G.pvp&&shelter(u)){
    ring(c,x,y,r*.58,'#8af5ff',1.8,1.12);ring(c,x,y,r*.55,'#ffffff96',1,1.12)
   }
   if(u.rage||u.curse||u.blizzard||u.slow){
    const col=u.curse?dark:u.rage?fire:ice;ring(c,x,y+r*.46,r*.46,col,2,.28);
    for(let j=0;j<3;j++){
     const b=y+12-((time*24+j*11)%30),a=x+(j%2?1:-1)*r*.34;
     if(u.rage)line(c,fire,2,a-3,b,a,b-3,a+3,b);else crystal(c,a,b,3,col)
    }
   }
   if(u.fire||u.type==='flame'){
    flame(c,x-r*.27,y+5,5+Math.sin(time*15));if(u.fire)flame(c,x+r*.22,y-6,6)
   }
   if(u.freeze){
    c.fillStyle='#72ebff70';c.fillRect(x-r*.34,y-r*.45,r*.68,r*.9);
    for(let j=-1;j<=1;j++)crystal(c,x+j*r*.27,y+r*.25,j?8:12,'#72eaffdb')
   }
  }
  zone(c,z,time){
   const x=z.x-z.radius;
   c.fillStyle=z.kind==='ground'?'#52eaff59':'#ff6b2744';c.fillRect(x,164,z.radius*2,H-186);
   for(let i=0;i<8;i++){
    const a=x+z.radius*2*(i+.4)/8,b=LANE[0]+(LANE[1]-LANE[0])*(i%3)/2;
    if(z.kind==='wall')flame(c,a,b+10,10+Math.sin(12*time+i)*3);else crystal(c,a,b,7,ice)
   }
  }
  draw(c,dt){
   for(let i=this.list.length-1;i>=0;i--){
    const e=this.list[i],{type,x,y,col}=e;
    const p=e.t/e.duration;e.t+=dt;
    if(p>=1){this.list.splice(i,1);continue}
    c.save();c.globalAlpha=Math.min(1,2*(1-p));c.lineCap=c.lineJoin='round';
    if(type==='shot')shot(c,e.x1,e.y1,x,y,Math.min(1,p*1.35),col,e.kind);
    else if(type==='bolt')arc(c,e.x1,e.y1,x,y,p);
    else if(type==='slash'){
     c.beginPath();c.arc(x,y,9+p*9,-2+p*2,1+p*2);c.strokeStyle=col;c.lineWidth=4*(1-p);c.stroke();
     line(c,'#fff',1,x-6,y+6,x+6,y-6)
    }else if(type==='hit'||type==='spawn'){flash(c,x,y,type==='hit'?10:16,col)}
    else{
     const fly=type==='comet'||type==='meteor';
     if(fly&&p<.35)shot(c,type==='meteor'?x+55:e.home,type==='meteor'?0:142,x,y,p/.35,col,type);
     else{
      const r=10+Math.sqrt(p)*(type==='meteor'?45:29);
      ring(c,x,y,r,col,3*(1-p),.52);
      if(p<.55)flash(c,x,y,r*.69,col);
      for(let j=0;j<6;j++){
       const a=j*Math.PI/3+p,b=x+Math.cos(a)*r,d=y+Math.sin(a)*r*.6;
       switch(type){
        case 'cross':case 'wings':line(c,col,3,b-4,d,b+4,d);line(c,col,3,b,d-4,b,d+4);if(type==='wings')line(c,'#fff',1,x,y,b,d-12);break;
        case 'blades':case 'blast':case 'nova':line(c,col,2,x,y,b,d);break;
        case 'grave':case 'bones':line(c,bone,4,b-4,d-5,b+4,d+5);line(c,bone,3,b-6,d-3,b-2,d-7);line(c,bone,3,b+2,d+7,b+6,d+3);break;
        case 'up':line(c,col,3,b-4,d,b,d-6,b+4,d);break;
        case 'net':line(c,col,1.5,b,d,2*x-b,2*y-d);break;
        case 'cage':case 'shards':case 'prism':crystal(c,b,d,type==='cage'?24:11,col);break;
        case 'floor':case 'snow':crystal(c,b,d-55+p*61,5,ice);break;
        case 'flames':flame(c,b,d,11);break;
        case 'shield':line(c,col,2,b,d,x+Math.cos(a+1.05)*r,y+Math.sin(a+1.05)*r*.6);break;
        case 'storm':if(j%2)arc(c,b,0,x,y,p);break;
        case 'moon':c.beginPath();c.arc(b,d,6,0,4);c.strokeStyle=dark;c.lineWidth=3;c.stroke();break;
        case 'clock':if(!j)line(c,col,2,x,y-13,x,y,b,d);break;
       }
      }
     }
    }
    c.restore()
   }
   for(let i=this.dust.length-1;i>=0;i--){
    const a=this.dust[i];a.t+=dt;
    if(a.t>a.l){this.pool.push(a);this.dust.splice(i,1);continue}
    c.globalAlpha=1-a.t/a.l;c.fillStyle=a.col;const x=a.x+a.t*a.dx,y=a.y+a.t*a.dy;
    if(a.smoke){c.beginPath();c.arc(x,y,2+a.t*12,0,7);c.fill()}
    else c.fillRect(x,y+80*a.t*a.t,2.6,2.6)
   }
   c.globalAlpha=1;this.shake=Math.max(0,this.shake-dt)
  }
 }
 return {Effects,spells,ring,flash}
})();

// Original score and sample bank. The same synthesis functions run offline in Node.
(function(root){
 const tau=Math.PI*2;
 // length, initial Hz, final Hz, noise mix, harmonic recipe
 const bank={
  W:[.13,270,130,.24,'wood'],S:[.16,178,65,.55,'wood'],I:[.31,785,778,.04,'steel'],
  X:[.51,390,880,0,'bell'],D:[.32,1570,1290,.08,'bell'],B:[.1,530,282,.34,'wood'],F:[.28,230,65,.92,'wind'],C:[.49,1050,1050,0,'bell'],
  ui:[.07,635,525,.025],pick:[.09,380,622,.05],remove:[.13,490,185,.1],clear:[.25,525,96,.55],
  valid:[.32,880,880,0,'bell'],craft:[.79,440,440,.01,'chord'],soul:[.89,660,990,0,'chord'],quick:[.29,335,1300,.04,'steel'],
  invalid:[.14,165,112,.14],poor:[.31,185,130,.05,'steel'],full:[.22,298,234,.16,'wood'],coin:[.32,1270,1265,.02,'steel'],
  spawn:[.22,196,98,.44],blade:[.2,314,84,.78,'wind'],shield:[.33,408,392,.24,'steel'],bow:[.23,720,153,.27,'wood'],arrow:[.12,245,104,.58],
  magic:[.27,610,1080,.18,'bell'],fire:[.64,120,33,.77,'wind'],bolt:[.46,665,56,.83,'arc'],frost:[.5,1490,1180,.31,'bell'],
  heal:[.66,392,490,.01,'chord'],dark:[.54,194,76,.35,'steel'],rage:[.48,145,298,.21,'horn'],arm:[.16,360,320,.18,'wood'],
  trap:[.3,740,108,.36,'steel'],death:[.3,225,54,.43],wall:[.35,115,50,.53],
  collapse:[1.18,90,30,.65,'wind'],boss:[1.32,92,70,.16,'horn'],wave:[.67,220,294,.02,'horn'],
  wind:[2.6,94,103,.96,'wind'],lute:[1.52,261.63,261.63,.006,'wood'],flute:[1.38,261.63,261.63,.016,'flute'],
  viol:[2.5,261.63,261.63,.01,'horn'],harp:[1.9,261.63,261.63,0,'bell'],drum:[.56,149,44,.12,'wood']
 };
 function synth(id,rate=24000){
  const [seconds,lo,hi,mix,type]=bank[id],a=new Float32Array(Math.ceil(seconds*rate));
  let phase=0,seed=99341,air=0;
  for(let i=0;i<a.length;i++){
   const t=i/rate,p=t/seconds,slow=type==='flute'||type==='horn'||id==='wind';
   const noise=(seed=seed*16807%2147483647)/1073741824-1;
   air+=.115*(noise-air);
   phase+=tau*(hi+(lo-hi)*(1-p)**3)*(slow?1+.004*Math.sin(32*t):1)/rate;
   const s=n=>Math.sin(phase*n);
   let signal=s(1)+.14*s(2);
   if(type==='steel')signal=.61*s(1)+.34*s(2.78)+.24*s(4.19);
   if(type==='wood')signal=.73*s(1)+.37*s(2.002)+.17*s(3.01)+.09*s(4);
   if(type==='bell')signal=.76*s(1)+.29*s(2.01)+.11*s(3.98);
   if(type==='horn')signal=.51*s(1)+.33*s(2)+.18*s(3)+.12*s(4)+.08*s(5);
   if(type==='chord')signal=.4*s(1)+.36*s(1.25)*Math.min(1,t*10)+.35*s(1.5)*Math.min(1,t*6)+.23*s(2)*Math.min(1,t*4);
   const hiss=type==='wind'?air*3:type==='arc'?noise*(.55+.45*s(.12)):noise;
   const env=Math.min(1,t/(slow?.085:type==='wind'?.032:.003))*(1-p)**(slow?1:2)*Math.exp(-(slow?.26:2.1)*p);
   a[i]=Math.tanh((signal*(1-mix)+hiss*mix)*env*1.24)
  }
  return a
 }
 // Eight bars per phrase, written as semitone offsets from C. Dashes are rests.
 const score={
  home:[84,[0,5,9,7,0,5,2,7],[12,16,19,21,19,16,14,12,9,12,16,19,17,14,12,null]],
  map:[92,[2,10,5,0,2,7,10,0],[14,17,21,24,21,17,19,16,17,21,26,24,21,19,17,16]],
  lobby:[106,[7,0,2,5,7,10,5,2],[19,19,22,24,26,22,21,17,19,14,17,19,17,14,12,14]],
  battle:[123,[2,2,10,0,2,5,7,9],[14,21,17,14,22,21,19,16,14,17,21,24,22,19,21,16]],
  boss:[139,[2,3,2,9,10,7,3,9],[14,15,14,9,14,17,21,15,14,10,17,14,15,12,9,13]],
  overtime:[158,[9,9,5,7,9,5,2,4],[21,24,28,21,17,21,19,23,24,21,17,21,14,17,16,20]],
  victory:[112,[0,5,7,0,9,5,7,0],[12,16,19,24,21,24,23,19,21,19,17,16,14,19,24,null]],
  defeat:[67,[2,10,7,9,2,0,10,9],[21,17,14,null,17,14,12,9,14,12,10,null,9,10,9,null]]
 };
 root.ForgeBank={bank,synth,score}
})(typeof window==='undefined'?module.exports:window);

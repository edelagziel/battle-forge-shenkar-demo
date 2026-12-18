
'use strict';
const http=require('node:http'),os=require('node:os'),fs=require('node:fs'),path=require('node:path');
const {randomInt,randomBytes}=require('node:crypto');
const {WebSocketServer,WebSocket}=require('ws');
const {MATCH_PROTOCOL,formatRules,publicFrame,RULES,acceptProgress,validBuild,duel,intent,stepDuel,finishDuel,snapshot}=require('./shared');
function addresses(){
 const all=Object.entries(os.networkInterfaces()).flatMap(([name,ifs])=>ifs.filter(v=>v.family==='IPv4'&&!v.internal).map(v=>({name,ip:v.address})));
 const rank=x=>/virtual|vethernet|vmware|vpn|docker|wsl|loopback|tailscale/i.test(x.name)?3:/wi-fi|wlan|wireless/i.test(x.name)?0:1;
 return [...new Set([process.env.BF_HOST,...all.sort((a,b)=>rank(a)-rank(b)).map(x=>x.ip)].filter(x=>x&&!/^(127\.|localhost|0\.0\.0\.0)/i.test(x)))];
}
function createServer(options={}){
 const production=process.env.NODE_ENV==='production';
 const publicOrigin=process.env.RENDER_EXTERNAL_URL||process.env.PUBLIC_ORIGIN;
 if(publicOrigin&&!/^https?:\/\/[^/]+$/.test(publicOrigin))throw Error('PUBLIC_ORIGIN must be an HTTP(S) origin without a trailing slash');
 const rooms=new Map(),ips=addresses();
 const server=http.createServer((req,res)=>{
  const name=req.url.split('?')[0];
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Referrer-Policy','same-origin');
  res.setHeader('X-Frame-Options','DENY');
  if(!['GET','HEAD'].includes(req.method)){res.writeHead(405,{'Allow':'GET, HEAD'});return res.end()}
  if(name==='/healthz'){res.writeHead(200,{'Content-Type':'application/json'});return res.end(req.method==='HEAD'?undefined:'{"status":"ok"}')}
  if(name==='/runtime-config.js'){res.writeHead(200,{'Content-Type':'text/javascript; charset=utf-8','Cache-Control':'no-store'});return res.end(req.method==='HEAD'?undefined:`globalThis.BF_DEVELOPMENT=${!production};`)}
  if(!['/','/index.html','/shared.js','/online.js','/audio.js','/presentation.js','/assets/audio/forge.js','/assets/characters/company.js','/assets/environments/kingdoms.js','/assets/effects/magic.js'].includes(name)){res.writeHead(404);return res.end()}
  if(!fs.existsSync(path.join(__dirname,name==='/'?'index.html':name.slice(1)))){res.writeHead(404);return res.end()}
  res.writeHead(200,{'Content-Type':name.endsWith('.js')?'text/javascript; charset=utf-8':'text/html; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
  if(req.method==='HEAD')return res.end();
  fs.createReadStream(path.join(__dirname,name==='/'?'index.html':name.slice(1))).pipe(res);
 });
 const sockets=new WebSocketServer({server,path:'/play',maxPayload:8192,perMessageDeflate:false});
 const send=(ws,data)=>{if(ws?.readyState===WebSocket.OPEN)ws.send(JSON.stringify(data))};
 const error=(ws,msg,expired=false)=>send(ws,{type:'error',msg,expired});
 function roomCode(){
  const chars='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';let code;
  do{code=Array.from({length:5},()=>chars[randomInt(chars.length)]).join('')}while(rooms.has(code));return code;
 }
 function welcome(r,p){
  const local=p.ws._socket.localAddress.replace(/^::ffff:/,'');
  const ip=process.env.BF_HOST|| (ips.includes(local)?local:ips[0]);
  const origin=publicOrigin||p.ws.gameOrigin||(ip?`http://${ip}:${server.address().port}`:'');
  send(p.ws,{type:'seat',rulesVersion:MATCH_PROTOCOL,token:p.token,code:r.code,invite:origin?`${origin}/?room=${r.code}`:'',mode:r.mode,i:r.seats.indexOf(p),progress:p.progress,rules:r.rules,size:r.size,test:r.test});
 }
 function inform(r){
  const players=r.seats.map(p=>p&&({name:p.name,connected:!!p.ws,ready:p.ready,again:p.again,out:!!p.out,
   build:r.phase==='fight'?undefined:p.build}));
  r.seats.forEach((p,i)=>{
   if(!p?.ws)return;
   send(p.ws,{type:'room',i,swapId:r.swapId,host:r.seats.indexOf(r.host),players:players.map((q,j)=>j===i?{...q,build:p.build}:q),phase:r.phase,round:r.round,
    result:r.result,seconds:Math.max(0,Math.ceil((r.begin-Date.now())/1000))});
  });
 }
 function broadcast(r){
  const m=r.match,frame=publicFrame(m);
  frame.batch=m.batch=(m.batch||0)+1;
  r.seats.forEach((p,i)=>{
   if(!p?.ws||p.ws.bufferedAmount>=65536)return;
   const json=JSON.stringify({...snapshot(m,i,frame),round:r.round});
   p.ws.send(json);r.perf.frames++;r.perf.bytes+=Buffer.byteLength(json);
  });
  m.players.forEach(g=>g.fx.length=0);
 }
 function checkStart(r){
  const ready=!r.swapId&&r.seats.every(p=>p?.ws&&p.ready&&validBuild(p.progress,p.build));
  if(ready&&r.phase==='lobby'){r.phase='countdown';r.begin=Date.now()+r.rules.countdown*1000;r.count=r.rules.countdown}
  if(!ready&&r.phase==='countdown'){r.phase='lobby';r.begin=0;r.count=0}
  inform(r);
 }
 function complete(r){
  if(r.phase!=='fight')return;
  r.result={...r.match.result,names:r.seats.map(p=>p.name)};
  r.phase='results';r.idle=Date.now();r.match=null;
  r.seats.forEach((p,i)=>{
   p.ready=p.again=p.out=false;
   if(p.retired)r.seats[i]=null;
  });
  if(!r.seats.includes(r.host))r.host=r.seats.find(Boolean);
  if(!r.host)rooms.delete(r.code);
  else inform(r);
 }
 function withdraw(r,p,reason){
  const i=r.seats.indexOf(p),m=r.match,g=m.players[i];
  p.out=g.out=true;
  if(m.teams[g.team].members.every(j=>m.players[j].out)){
   finishDuel(m,1-g.team,reason);complete(r);
  }else inform(r);
 }
 function detach(r,p){
  const i=r.seats.indexOf(p);if(i<0)return;
  if(p.ws)p.ws.seat=null;
  p.ws=null;p.retired=true;
  if(r.phase==='fight'){withdraw(r,p,'forfeit');return}
  r.seats[i]=null;r.swapId=null;
  if(r.host===p)r.host=r.seats.find(Boolean);
  if(!r.host){rooms.delete(r.code);return}
  for(const q of r.seats)if(q)q.ready=q.again=false;
  checkStart(r);
 }

 function changeSeats(r,p,d){
  if(r.size!==2||!['lobby','countdown'].includes(r.phase)||r.match)
   return error(p.ws,'Team changes are only available before a 2v2 match.');
  const host=p===r.host;
  if(d.type==='move'){
   // Anyone can move themselves to an empty slot outside host selection.
   if(r.swapId||d.from!==r.seats.indexOf(p)||!Number.isInteger(d.to)||r.seats[d.to]!==null)
    return error(p.ws,'Choose an available position.');
  }else{
   if(!host)return error(p.ws,'Only the host can swap players.');
   if(d.type==='swapBegin'){
    if(r.swapId)return;
    r.swapId=++r.swapSerial;
    return checkStart(r);
   }
   // Each selection expires on confirmation, cancellation or roster changes.
   if(!r.swapId||d.swapId!==r.swapId)return error(p.ws,'The team selection changed. Select again.');
   if(d.type==='swapCancel'){r.swapId=null;return checkStart(r)}
  }
  const {from,to}=d;
  if(![from,to].every(n=>Number.isInteger(n)&&n>=0&&n<r.seats.length)||
     from===to||!r.seats[from]||(d.type==='swap'&&!r.seats[to])||
     (d.type==='placePlayer'&&r.seats[to]))return error(p.ws,'Choose two different valid positions.');
  [r.seats[from],r.seats[to]]=[r.seats[to],r.seats[from]];
  for(const j of [from,to])if(r.seats[j])r.seats[j].ready=false;
  r.swapId=null;
  checkStart(r);
 }
 function message(ws,d){
  if(!d||typeof d!=='object')return;
  if(d.type==='ping')return send(ws,{type:'pong',at:d.at});
  if(!ws.seat){
   if(d.rulesVersion!==undefined&&d.rulesVersion!==MATCH_PROTOCOL)return error(ws,'Version mismatch. Update the game files on the host, restart the server, and reload every device.',true);
   const code=typeof d.code==='string'?d.code.trim().toUpperCase():'';
   let r=rooms.get(code);
   if(d.type==='resume'){
    const p=r?.seats.find(q=>q&&q.token===d.token);
    if(!p||p.retired)return error(ws,'This room session has ended.',true);
    if(p.ws){if(p.ws._socket.destroyed)p.ws=null;else return error(ws,'This seat is open in another window.',true)}
    if(Date.now()>=p.until)return error(ws,'Reconnect time expired.',true);
    p.ws=ws;ws.seat={r,p};welcome(r,p);inform(r);if(r.match)broadcast(r);return;
   }
   if(!['create','join'].includes(d.type))return;
   const create=d.type==='create';
   if(!create){
    if(!/^[A-HJ-NP-Z2-9]{5}$/.test(code))return error(ws,'Enter the five characters on the invitation.');
    if(!r)return error(ws,'Room not found. Check the code or ask for a new invite.');
    if(['countdown','fight'].includes(r.phase))return error(ws,'This match has already started.');
    if(r.seats.every(Boolean))return error(ws,'All seats are taken.');
    if(r.phase==='results')return error(ws,'The players are viewing results. Try again shortly.');
   }else if(rooms.size>=100)return error(ws,'The server is busy. Please try again later.');
   const size=create?(d.size??1):r.size;
   if(![1,2].includes(size))return error(ws,'Unknown battle format.');
   const mode=create?d.mode:r.mode,progress=acceptProgress(mode,d.progress);
   if(!progress)return error(ws,'Check your collection and skill levels before joining.');
   if(create){
    r={code:roomCode(),mode,size,swapId:null,swapSerial:0,rules:{...formatRules(size),...options},phase:'lobby',test:!production&&d.test===true,seats:Array(2*size).fill(null),round:0,begin:0,match:null,idle:Date.now(),result:null};
    rooms.set(r.code,r);
   }
   const i=r.seats.indexOf(null),name=typeof d.name==='string'?d.name.replace(/[^\p{L}\p{N} _.-]/gu,'').trim().slice(0,16):'';
   const build={deck:legalSubset(d.build?.deck,progress.pool),kit:legalSubset(d.build?.kit,progress.mats)};
   const p={token:randomBytes(24).toString('hex'),ws,progress,build,name:name||'Player '+(i+1),ready:false,again:false};
   r.seats[i]=p;r.host??=p;r.swapId=null;ws.seat={r,p};r.idle=Date.now();welcome(r,p);inform(r);return;
  }
  const {r,p}=ws.seat,i=r.seats.indexOf(p);
  if(i<0||p.ws!==ws)return;
  if(['i','player','owner','team','playerId','teamId','gold','hp'].some(k=>Object.hasOwn(d,k))&&d.type!=='act')return error(ws,'Use your own seat.');
  if(d.type==='leave'){detach(r,p);send(ws,{type:'left'});return}
  if(['move','swapBegin','swapCancel','swap','placePlayer'].includes(d.type)){
   r.idle=Date.now();return changeSeats(r,p,d);
  }
  if(d.type==='inspect'){
   if(production)return error(ws,'Unavailable.');
   const m=r.match,g=m?.players[i];
   const overview=r.test&&m?{
    roster:m.players.map(q=>({owner:q.owner,team:q.team,gold:Math.floor(q.gold),ack:q.ack,crafted:q.crafted,used:q.used,out:q.out})),
    lane:m.units.map(u=>[u.uid,u.owner,u.team]),perf:r.perf
   }:{};
   send(ws,{type:'debug',code:r.code,mode:r.mode,phase:r.phase,round:r.round,tick:m?.tick,players:r.seats.filter(q=>q?.ws).length,
    units:m?.units.length,hp:m?.teams.map(t=>t.pHp),ownGold:g?.gold,ack:g?.ack,ownBonus:g?.bonus,rate:r.rules.hz,...overview});return;
  }
  if(r.phase==='fight'){
   if(p.out)return error(ws,'You surrendered this round.');
   if(d.type==='surrender'&&d.round===r.round){withdraw(r,p,'surrender');return}
   if(d.type!=='act'||d.round!==r.round)return;
   const g=r.match.players[i];
   if(Number.isSafeInteger(d.seq)&&d.seq<=g.ack)return;
   let reason;
   if(!intent(r.match,i,d,message=>{reason=message})){
    if(d.op==='quick'&&!reason)reason='Quick Craft is out of sync · waiting for the server';
    send(ws,{type:'reject',seq:d.seq,ack:g.ack,reason})
   }
   return;
  }
  if(r.phase==='results'){
   if(d.type==='lobby'){
    r.phase='lobby';r.result=null;r.idle=Date.now();
    r.seats.forEach(q=>{if(q)q.again=q.ready=false});inform(r);
   }else if(d.type==='rematch'&&r.seats.every(q=>q?.ws)){
    p.again=d.value===true;
    if(r.seats.every(q=>q.again)){
     r.phase='lobby';r.result=null;r.seats.forEach(q=>{q.again=false;q.ready=r.size===1});checkStart(r);
    }else inform(r);
   }
   return;
  }
  r.idle=Date.now();
  if(d.type==='edit'){
   const b=d.build;
   if(b&&(!isList(b.deck,p.progress.pool)||!isList(b.kit,p.progress.mats)))return error(ws,'Choose up to four different available items.');
   p.ready=false;if(b)p.build={deck:b.deck,kit:b.kit};checkStart(r);
  }
  if(d.type==='ready'){
   if(r.size===2&&d.position!==i)return error(ws,'Seat changed. Confirm your new position.');
   if(d.value&&!validBuild(p.progress,p.build))return error(ws,'Select four materials and at least one card.');
   p.ready=d.value===true;checkStart(r);
  }
 }
 function legalSubset(a,pool){return Array.isArray(a)?[...new Set(a.filter(x=>pool.includes(x)))].slice(0,4):[]}
 function isList(a,pool){return Array.isArray(a)&&legalSubset(a,pool).length===a.length}
 sockets.on('connection',(ws,req)=>{
  const allowed=publicOrigin?[publicOrigin]:[`http://${req.headers.host}`,`https://${req.headers.host}`];
  if(req.headers.origin&&!allowed.includes(req.headers.origin)){ws.close(1008);return}
  ws.gameOrigin=publicOrigin||req.headers.origin;
  ws.alive=true;ws.on('pong',()=>ws.alive=true);
  ws.on('error',()=>ws.terminate());
  let window=0,count=0;
  ws.on('message',data=>{
   if(Date.now()-window>=1000){window=Date.now();count=0}
   if(++count>120)return ws.close(1008);
   let msg;try{msg=JSON.parse(data)}catch{return error(ws,'Unrecognized request.')}
   message(ws,msg);
  });
  ws.on('close',()=>{
   if(!ws.seat)return;
   const {r,p}=ws.seat;if(p.ws!==ws)return;
   if(p===r.host)r.swapId=null;
   p.ws=null;p.ready=p.again=false;p.until=Date.now()+r.rules.reconnect*1000;
   checkStart(r);
  });
 });
 const heartbeat=setInterval(()=>{for(const ws of sockets.clients){if(!ws.alive)ws.terminate();else{ws.alive=false;ws.ping()}}},5000);
 const clock=setInterval(()=>{
  const now=Date.now();
  for(const r of rooms.values()){
   for(const p of [...r.seats])if(p&&!p.retired&&!p.ws&&p.until<=now)detach(r,p);
   if(!rooms.has(r.code))continue;
   if(r.phase==='countdown'){
    const seconds=Math.ceil((r.begin-now)/1000);
    if(seconds<=0&&r.seats.every(p=>p?.ready&&p.ws)){
     r.match=duel(r.seats,r.rules);r.perf={frames:0,bytes:0,steps:0,ms:0,max:0};r.phase='fight';r.round++;r.frame=now;inform(r);
    }else if(seconds!==r.count){r.count=seconds;inform(r)}
   }
   if(r.phase==='fight'){
    const m=r.match,until=Math.floor((now-r.begin)/1000/RULES.tick);
    while(!m.result&&m.tick<until){
     const start=performance.now();stepDuel(m);
     const ms=performance.now()-start;r.perf.ms+=ms;r.perf.steps++;r.perf.max=Math.max(r.perf.max,ms);
    }
    if(m.result)complete(r);
    else if(now>=r.frame){broadcast(r);r.frame+=1000/r.rules.hz;if(r.frame<now)r.frame=now+1000/r.rules.hz}
   }else if(now-r.idle>(r.phase==='results'?180000:1800000)){
    rooms.delete(r.code);
    for(const p of r.seats)if(p?.ws){p.ws.seat=null;error(p.ws,'Room expired. Create a new room.',true)}
   }
  }
 },1000/60);
 function stop(){
  clearInterval(clock);clearInterval(heartbeat);
  for(const ws of sockets.clients)ws.terminate();
  sockets.close();server.closeAllConnections();server.close();
 }
 return {server,rooms,stop,ips};
}
module.exports={createServer};
if(require.main===module){
 const {server,ips,stop}=createServer();
 process.once('SIGTERM',stop);
 process.once('SIGINT',stop);
 server.on('error',e=>{console.error(e.code==='EADDRINUSE'?'Port busy. Close the other server or change PORT.':e.message);process.exit(1)});
 server.listen(Number(process.env.PORT||3000),'0.0.0.0',()=>{
  const port=server.address().port;
  console.log(`Battle Forge 1v1 + 2v2 • HTTP and WebSocket ready · ${MATCH_PROTOCOL}\nLocal    http://localhost:${port}`);
  for(const ip of ips)console.log(`LAN      http://${ip}:${port}`);
  if(!ips.length)console.log('No LAN address found. Connect to Wi-Fi and restart for mobile invitations.');
  console.log('Use the Wi-Fi address on all devices. Ctrl+C to stop.');
 });
}


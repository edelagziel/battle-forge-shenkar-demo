
'use strict';
const MP={picks:[],size:1,mode:'classic',room:null,ws:null,seat:null,errors:0,latency:0,frequency:0,seq:0,queue:[],link:'',retry:0,last:0,dev:false};
const sessionKey='forgeRoom-v1';
function stash(key,value){
 try{if(value===undefined)return sessionStorage.getItem(key);if(value===null)sessionStorage.removeItem(key);else sessionStorage.setItem(key,value)}catch{}
}
const clean=s=>String(s||'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const modeName=id=>id==='competitive'?'Open (All Unlocked)':'Classic (Personal)';
const shortMode=id=>id==='competitive'?'Open':'Personal';
const versionError='Game version mismatch. Update all game files, restart the host server and reload every device.';
const pendingPlay=id=>MP.queue.some(a=>a.op==='play'&&a.cardId===id);
const mpTime=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
const currentSeat=()=>MP.room?.players[MP.seat.i];
const opponent=()=>MP.room?.players[1-MP.seat.i];
const online=()=>MP.ws?.readyState===1;

const isSquad=()=>MP.seat?.size===2;
const teamOf=i=>Math.floor(i/MP.seat.size);
const teamLabel=i=>i?'Red Team':'Blue Team';
const position=i=>`${teamLabel(teamOf(i))} · P${i+1}`;
const formatLabel=(size,mode)=>`${size}v${size} · ${modeName(mode)}`;
function multiplayer(){
 if(MP.room&&MP.seat)return roomLobby();
 const team=MP.size===2;
 return `<div class="online duel formats">
 <div class="between"><h2>Multiplayer</h2>${btn('mpName',clean(stash('forgeName')||'Set name')+' ✎','soft')}</div>
 <div class="actions">${[[1,'Duel'],[2,'Team Battle']].map(([n,label])=>`<button class="format" data-act="mpFormat ${n}" aria-pressed="${MP.size===n}"><b>${n}v${n}</b> ${label}</button>`).join('')}</div>
 ${arena().replace(/<circle cx="101"[\s\S]*?<\/svg>/,`${(team?[96,139,233,276]:[116,256]).map((x,i)=>`<g transform="translate(${x} 115)" fill="${['#1d4ed8','#0796aa','#dc2626','#ea6109'][team?i:2*i]}" stroke="#fff" stroke-width="2"><path d="M-17 21v-5a17 13 0 0 1 34 0v5z"/><circle cy="-6" r="11"/></g>`).join('')}</svg><strong>VS</strong>`)}
 <div class="heading">Private room · ${formatLabel(MP.size,MP.mode)}</div>
 ${[['classic','♜','Your owned cards, recipes, materials and skill upgrades. Default.'],['competitive','♛','All 40 cards and 8 materials temporarily unlocked. No permanent skill bonuses.']].map(([k,icon,desc])=>`<button class="choice" data-act="mpMode ${k}" aria-pressed="${MP.mode===k}"><i>${icon}</i><span>${modeName(k)}<small>${desc}</small></span><b>${MP.mode===k?'✓':'○'}</b></button>`).join('')}
 <div class="actions">${btn('mpCreate','Create Room','launch')}${btn('mpJoin','Join Room','soft big')}</div>
 <div class="soon">${lockMark} Ranked · Leaderboards · Seasons<br>Coming Soon</div>
 </div>`;
}

function teamLobby(valid){
 const r=MP.room,me=MP.seat.i,host=r.host===me,starting=r.phase==='countdown';
 const picking=host&&!!r.swapId,picks=MP.picks,fullPair=picks.length===2;
 function seat(i){
  const p=r.players[i],selected=picking&&picks.includes(i);
  if(!p&&!picking)return `<div class="vacancy"><span>P${i+1} · Invite a friend</span>${r.swapId?'':btn('mpMove '+me+'-'+i,'Move here','soft')}</div>`;
  const icons=p?.build.deck.map(k=>`<i class="r-${rarityOf(k)}">${CARDS[k].icon}</i>`).join('');
  const mats=p?.build.kit.map(k=>`<i style="background:${MAT[k].color}">${symbol(k)}</i>`).join('');
  const status=p?(!p.connected?'○ Reconnecting':p.ready?'● Online · Ready ✓':'● Online · Not ready'):'Empty seat';
  const preview=p?`<span class="teamIcons">${icons||'Select cards'}</span><span class="teamIcons kitIcons">${mats||'Select materials'}</span>`:'';
  const label=picking?`<span class="pickMark">${selected?'✓ Selected '+(picks.indexOf(i)+1):p?'Select player':'Move here'}</span>`:'';
  const disabled=picking&&!p&&!picks.length;
  return `<button data-act="${picking?'mpSelect':'mpSlot'} ${i}" class="teamSlot ${!picking&&i===me?'mine':''} ${p?.connected&&p.ready?'ready':''} ${selected?'picked':''}"
   ${picking?`aria-pressed="${selected}"`:''} ${disabled?'disabled':''}>
   <span class="seatName">${i===r.host?'♛ ':''}P${i+1} ${clean(p?.name)}${i===me?' (you)':''}</span>
   <small>${status}</small>${picking?label:preview}</button>`;
 }
 const pair=fullPair?picks.map(i=>`P${i+1} ${clean(r.players[i]?.name||'Empty')}`).join(' ⇄ '):'';
 const controls=picking?`<div class="teamFooter">
  <div class="swapPrompt" aria-live="polite">${pair||(picks.length?'Select a second player or an empty seat':'Select two players to swap')}</div>
  <div class="actions">${btn('mpSwapCancel','Cancel','soft')}${btn('mpSwapConfirm',fullPair&&!r.players[picks[1]]?'Confirm Move':'Confirm Swap','launch',!fullPair)}</div>
  <div class="seatHint">Only moved players need to ready up again.</div></div>`
 :`${host?btn('mpSwap','<span aria-hidden="true">⇄</span> Swap Players','swapButton'):''}
 <div class="seatHint">${r.swapId?'Host is arranging teams. ':''}Tap a player to inspect their loadout.</div>
 ${!valid?'<div class="kitWarning">Choose 1–4 starting cards and four materials.</div>':''}
 <div class="teamFooter"><div class="actions">${btn('mpEdit deck','Edit deck','soft')}${btn('mpEdit kit','Edit materials','soft')}</div>
 <div class="actions">${btn('mpLeave','Leave','soft')}${btn('mpReady',starting?'Cancel · '+r.seconds:currentSeat().ready?'Unready':'Ready','launch',!valid)}</div></div>`;
 return `<div class="online duel teamLobby ${picking?'picking':''}">
 <div class="between"><div><div class="heading">${formatLabel(2,MP.seat.mode)}${MP.seat.test?' · Test':''}</div>
 <b class="roomCode">${MP.seat.code}</b> <span>${r.players.filter(p=>p?.connected).length}/4</span></div>${btn('mpCopy','Copy invitation','soft')}</div>
 ${[0,1].map(t=>`<section class="teamBlock t${t}"><div>${teamLabel(t)}${teamOf(me)===t?' · You':''}</div><div class="teamRow">${seat(2*t)}${seat(2*t+1)}</div></section>`).join('')}
 ${controls}
 ${starting?`<div class="count" aria-live="polite">${r.seconds||1}</div>`:''}</div>`;
}
function selectSwapSeat(i){
 const r=MP.room,picks=MP.picks;
 if(!r.swapId||r.host!==MP.seat.i||(!r.players[i]&&!picks.length))return;
 if(picks.includes(i))MP.picks=picks.filter(j=>j!==i&&r.players[j]);
 else picks[Math.min(1,picks.length)]=i;
 menu();
}
function viewSlot(i){
 const p=MP.room.players[i];if(!p)return closePanel();
 MP.inspectSeat=i;
 dialog('mpSlot',clean(p.name),`<b>${position(i)}</b>${miniBuild(p.build)}`);
}
function squadResult(){
 const {result:r,players}=MP.room,i=MP.seat.i;
 const title=r.winner<0?'Draw':r.winner===teamOf(i)?'Victory':'Defeat';
 const reason={time:'Time limit',surrender:'Team surrendered',forfeit:'Team left',castle:'Castle destroyed'}[r.reason];
 const full=players.every(p=>p?.connected),votes=players.filter(p=>p?.again).length;
 dialog('mpResults',title,`${mute(`${formatLabel(2,MP.seat.mode)} · ${mpTime(r.seconds)} · ${reason}`)}
 ${r.castles.map(([hp,max],t)=>`<section class="teamBlock t${t}"><div class="between">${teamLabel(t)} <span>♜ ${hp} / ${max}</span></div>
 ${r.stats.map((s,j)=>t===s.team?`<div class="contribution"><b>${clean(r.names[j])}${i===j?' · You':''}</b>
 <div>${s.manual} manual · ${s.quick} quick · ${s.played} played · ${s.summoned} units</div>
 <div>${s.damage} damage · ${s.healed} healed · ${s.kills} kills · ${s.siege} siege</div></div>`:'').join('')}</section>`).join('')}
 ${mute(full?'Rematch opens loadouts for all four players.':'Return to lobby to invite missing players.')}
 ${btn('mpAgain',(currentSeat().again?'Cancel vote':'Rematch')+' · '+votes+'/4','primary big',!full)}
 ${btn('mpLobby','Return to Lobby')}${btn('mpLeave','Return to Multiplayer')}`,null)
}
function teamDebug(data){
 if(!data?.roster)return '';
 const p=data.perf;
 return `<div class="tile"><b>Test room · ${p.steps} ticks</b>${data.roster.map(q=>`<div>${position(q.owner)} · ${q.gold} Gold · ${q.crafted}/${q.used} crafted/used · ack ${q.ack}${q.out?' · out':''}</div>`).join('')}
 ${mute(`Mean ${(p.ms/(p.steps||1)).toFixed(3)} ms · peak ${p.max.toFixed(2)} ms · ${Math.round(p.bytes/(p.frames||1))} bytes/frame`)}
 ${mute('Unit → player/team · '+data.lane.map(([uid,i,t])=>`${uid} → P${i+1}/${t?'R':'B'}`).join(' · '))}</div>`;
}
function teamHUD(){
 const names=MP.room?.players;
 if(!names)return;
 const me=MP.seat.i,foe=teamOf(me)?0:2;
 const parts=[[me^1,70,'#095769'],[foe,208,'#9f1239'],[foe+1,337,'#9a3412']];
 ctx.font='bold 13px system-ui';
 for(const [j,x,c] of parts){
  const p=names[j];
  ctx.fillStyle=c;
  ctx.fillText((p.out?'× ':p.connected?'● ':'○ ')+p.name,x,19,119);
 }
}

function miniBuild(b){
 return `<div class="miniBuild">${Array.from({length:4},(_,i)=>{
  const id=b.deck[i];return id?`<div class="r-${rarityOf(id)}">${glyph(CARDS[id])}<span>${CARDS[id].name}</span></div>`:'<div>–</div>';
 }).join('')}</div><div class="miniBuild sets">${Array.from({length:4},(_,i)=>{
  const m=MAT[b.kit[i]];return m?`<b style="background:${m.color}">${symbol(m.id)}${m.name}</b>`:'<b>–</b>'
 }).join('')}</div>`;
}
function roomLobby(){
 const r=MP.room,me=currentSeat(),valid=validBuild(MP.seat.progress,me.build);
 if(isSquad())return teamLobby(valid);
 return `<div class="online duel">
 <div class="between"><div><div class="heading">${r.phase==='countdown'?'Starting':modeName(MP.seat.mode)+' Battle'}</div><b class="roomCode">${MP.seat.code}</b></div>${btn('mpCopy','Copy invitation','soft')}</div>
 ${r.players.map((p,i)=>p?`<div class="tile seat">
 <div class="between"><span><small>Player ${i+1} ${i===MP.seat.i?'· You':''}</small><b>${clean(p.name)}</b></span>
 <span class="${p.ready?'good':'mute'}">${p.connected?'● Connected':'○ Reconnecting'}<b>${p.ready?'Ready ✓':'Not ready'}</b></span></div>
 ${miniBuild(p.build)}</div>`:`<div class="seat waitSeat">Player ${i+1} · Waiting for a friend…</div>`).join('')}
 <div class="actions">${btn('mpEdit deck','Edit deck','soft')}${btn('mpEdit kit','Edit materials','soft')}</div>
 ${!valid?'<div class="kitWarning">Choose 1–4 starting cards and four different materials.</div>':''}
 <div class="actions">${btn('mpLeave','Leave','soft')}${btn('mpReady',r.phase==='countdown'?'Cancel · '+r.seconds:me.ready?'Unready':'Ready','launch',!valid)}</div>
 ${r.phase==='countdown'?`<div class="count" aria-live="polite">${r.seconds||1}</div>`:''}</div>`;
}
function editor(key){
 MP.edit=key;const a=currentSeat().build[key],cards=key==='deck',p=MP.seat.progress;
 const tile=id=>{
  const c=CARDS[id],m=MAT[id],j=a.indexOf(id);
  return btn('mpPick '+id,`${cards?`${glyph(c)}<b>${c.name}</b><small>${GOLD[id]-((p.up.discount||0)*SKILLS.discount[4])} Gold · ${COOLDOWN[id]}s CD · ${tierName(c.recipeVisibility)}</small>`:`<span class="swatch" style="background:${m.color}">${symbol(id)}</span>${m.name}`}<em>${j<0?'':j+1}</em>`,`${cards?'r-'+rarityOf(id):''} ${j>=0?'chosen':''}`,j<0&&a.length>=4)
 };
 const scroll=panel==='mpEdit'?$('box').scrollTop:0;
 dialog('mpEdit',cards?'Starting Deck':'Materials',`<div class="between"><b>${a.length} / 4 selected</b><small>Tap again to remove</small></div>
 <div class="mpList">${(cards?p.pool:p.mats).map(tile).join('')}</div>${btn('close','Done','primary')}`);
 $('box').scrollTop=scroll;
}
function matchResult(){
 if(isSquad())return squadResult();
 const {result:r,players}=MP.room,i=MP.seat.i;
 const title=r.winner<0?'Draw':r.winner===i?'Victory':'Defeat';
 const reason={time:'Time limit',surrender:'Surrender',forfeit:'Disconnect or departure',castle:'Castle destroyed'}[r.reason];
 dialog('mpResults',title,`${mute(modeName(MP.seat.mode)+' Battle · '+mpTime(r.seconds)+' · '+reason)}
 ${r.stats.map((s,k)=>`<div class="tile"><b>${clean(r.names[k])}${k===i?' · You':''}</b><div class="between">Castle <b>${s.hp} / ${s.max} HP</b></div>${mute(`${s.crafted} crafted · ${s.played} deployed · ${s.quick} quick`)}</div>`).join('')}
 ${mute(!opponent()?.connected?'Opponent disconnected':opponent()?.again?'Opponent wants a rematch':'Private match · No rewards')}
 ${btn('mpAgain',currentSeat().again?'Waiting · Cancel rematch':'Rematch','primary big',!opponent()?.connected)}
 ${btn('mpLobby','Return to Lobby')}${btn('mpLeave','Return to Multiplayer')}`,null)
}
function mpDiagnostics(){
 if(!DEVELOPMENT)return;
 const data=MP.debug;
 
 dialog('mpDebug','Multiplayer tests',`
 ${mute('Private room · No combat cheats. Test disconnect closes your connection and retries automatically.')}
 <div class="tile"><b>${MP.seat?MP.seat.code+' · '+formatLabel(MP.seat.size,MP.seat.mode):'No live session'}</b>
 <span>${MP.latency} ms · ${MP.frequency} updates/s · ${MP.errors} corrections</span>
 ${data?mute(`${data.phase} · ${data.players} connected · round ${data.round} · target ${data.rate} Hz`)+(data.hp?`<span>Tick ${data.tick} · ${data.units} units · ack ${data.ack}</span>${mute('HP '+data.hp.map(Math.ceil).join(' / ')+' · Your Gold '+Math.floor(data.ownGold))}`:''):''}</div>
 <div class="tile"><b>1v1 starting balance</b>${['classic','competitive'].map((k,i)=>`${modeName(k)} · ${RULES.hp+(i?0:(save.up.castle||0)*SKILLS.castle[4])} HP · ${RULES.start+(i?0:(save.up.start||0)*SKILLS.start[4])} Gold · ${competitive.rate+(i?0:(save.up.income||0)*SKILLS.income[4])}/s`).join('<br>')}${mute('2v2 · '+(RULES.hp*TEAM.castleScale)+' base HP + average Classic castle upgrades. Same individual economy.')}</div>
 ${teamDebug(data)}${MP.seat?btn('mpDrop','Test disconnect')+btn('mpRefresh','Refresh'):`<div class="actions">${btn('mpTest classic','Test Classic')}${btn('mpTest competitive','Test Competitive')}</div><div class="actions">${btn('mpTeamTest classic','2v2 Classic')}${btn('mpTeamTest competitive','2v2 Competitive')}</div>`}`,MP.seat?'close':'dev');
 if(MP.seat&&!MP.inspectPending){MP.inspectPending=true;sendMP({type:'inspect'})}
}
function sendMP(data){if(!online())return false;MP.ws.send(JSON.stringify(data));return true}
function setHome(){
 tab='battle';mode='Multiplayer';menu(true)
}
function cleanupMP(message=''){
 clearTimeout(MP.pending);clearTimeout(MP.timer);clearInterval(MP.watch);
 const ws=MP.ws;MP.ws=null;ws?.close();
 stash(sessionKey,null);cancelDrag();G=null;closePanel();
 Object.assign(MP,{room:null,seat:null,retry:0,queue:[],debug:null,inspectPending:false});
 document.body.classList.remove('inRoom');$('b-title').nextElementSibling.textContent='Ⅱ Pause';
 setHome();if(message)dialog('mpError','Multiplayer',mute(message));
}
function connectMP(payload){
 if(location.protocol==='file:')return cleanupMP('Start the Battle Forge server and open its HTTP address to play with a friend.');
 clearTimeout(MP.pending);clearInterval(MP.watch);
 const prior=MP.ws;MP.ws=null;prior?.close();
 const ws=MP.ws=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/play');
 MP.pending=setTimeout(()=>{if(ws===MP.ws)ws.close()},4500);
 ws.onopen=()=>{
  if(ws!==MP.ws)return;
  sendMP({...payload,rulesVersion:MATCH_PROTOCOL});MP.seen=Date.now();
  MP.watch=setInterval(()=>{if(Date.now()-MP.seen>9000){ws.close();disconnected(ws)}else sendMP({type:'ping',at:Date.now()})},2000);
 };
 ws.onmessage=e=>{
  if(ws!==MP.ws)return;
  MP.seen=Date.now();receiveMP(JSON.parse(e.data));
 };
 ws.onclose=()=>disconnected(ws);
 ws.onerror=()=>{};
}
function disconnected(ws){
 if(ws!==MP.ws)return;
 MP.ws=null;clearTimeout(MP.pending);clearInterval(MP.watch);cancelDrag();
 MP.inspectPending=false;
 if(!MP.retry&&!MP.seat)return cleanupMP('Cannot reach the server. Check Wi-Fi and make sure the host is running.');
 if(!MP.retry)MP.retry=Date.now()+MP.seat.rules.reconnect*1000;
 const token=stash(sessionKey);
 if(!token||Date.now()>MP.retry)return cleanupMP('Connection lost. Return to Multiplayer to start again.');
 dialog('mpLost','Connection lost',`Reconnecting… ${Math.ceil((MP.retry-Date.now())/1000)}s${mute('The server clock keeps running.')}${btn('mpLeave','Return to Multiplayer')}`,null);
 MP.timer=setTimeout(()=>connectMP({type:'resume',...JSON.parse(token)}),900);
}
function joinMP(payload){
 if(MP.seat||G)return;
 closePanel();setHome();
 dialog('mpConnecting','Connecting…',btn('mpLeave','Cancel'),null);
 connectMP({...payload,name:stash('forgeName'),progress:{pool:save.owned.filter(x=>save.recipes.includes(x)),mats:save.mats,up:save.up},build:{deck:deck(),kit:save.loadout}});
}
function receiveMP(d){
 if(d.type==='pong'){MP.latency=Date.now()-d.at;return}
 if(d.type==='error'){if(!MP.seat||d.expired)cleanupMP(d.msg);else toast(d.msg);return}
 if(d.type==='seat'){
  if(d.rulesVersion!==MATCH_PROTOCOL)return cleanupMP(versionError);
  clearTimeout(MP.pending);MP.seat=d;MP.retry=0;MP.queue=[];MP.room=null;
  stash(sessionKey,JSON.stringify({code:d.code,token:d.token}));history.replaceState(null,'',location.pathname);
  document.body.classList.add('inRoom');closePanel();return;
 }
 if(d.type==='debug'){MP.debug=d;if(panel==='mpDebug')mpDiagnostics();MP.inspectPending=false;return}
 if(d.type==='reject'){MP.errors++;toast(d.reason||'Action unavailable · synced with server',true);return}
 if(d.type==='room'){
  const prev=MP.room;MP.room=d;MP.seat.i=d.i;MP.mode=MP.seat.mode;MP.size=MP.seat.size;
  if(!d.swapId||prev?.swapId!==d.swapId)MP.picks=[];
  if(panel==='mpSlot'){
   const j=MP.inspectSeat;
   if(d.phase==='fight'||prev?.swapId&&!d.swapId||!d.players[j]||prev?.players[j]?.name!==d.players[j].name)closePanel();
   else viewSlot(j);
  }
  if(d.phase==='fight'){
   if(prev?.phase!=='fight')openDuel();
   if(isSquad()){
    const absent=d.players.filter(p=>!p.connected||p.out).map(p=>p.name+(p.out?' left':' offline'));
    if(absent.length)toast(absent.join(' · '),true);
    else if(prev?.players.some(p=>p&&!p.connected))toast('All players connected',true);
    if(currentSeat().out&&panel!=='mpOut')dialog('mpOut','You surrendered',mute('Your teammate can continue. Stay for results or leave the room.')+btn('mpLeave','Return to Multiplayer'),null);
   }else if(!opponent()?.connected)toast('Opponent disconnected · clock running');
   return;
  }
  if(G?.pvp){if(d.phase==='results')globalThis.AV?.finish(d.result.winner===teamOf(MP.seat.i),d.result.reason==='castle',d.result.castles);cancelDrag();G=null;closePanel()}
  if(d.phase==='results'){matchResult();return}
  if(['mpResults','mpConnecting','mpLost'].includes(panel)||(d.phase==='countdown'&&panel!=='mpSlot'))closePanel();
  tab='battle';mode='Multiplayer';menu(!prev||prev.phase==='results');
  if(panel==='mpEdit')editor(MP.edit);
 }
 if(d.type==='frame'&&d.round===MP.room?.round&&G?.pvp)frameMP(d);
}

function openDuel(){
 cancelDrag();closePanel();initSound();
 const {progress,i}=MP.seat;
 G=null;G=createBattle(1);
 Object.assign(G,{pvp:true,pool:progress.pool,up:progress.up,loadout:currentSeat().build.kit,pin:null,quickEnabled:true,profile:competitive,waiting:true,hand:[null,null,null,null]});
 G.bonus=mods();G.gold=0;MP.queue=[];MP.seq=0;MP.tick=-1;MP.last=0;MP.debug=null;MP.errors=0;
 $('b-title').nextElementSibling.textContent='☰ Menu';mountField();
}
function mpTitle(){
 const rules=MP.seat.rules,remaining=Math.ceil((G.ot?rules.overtime+rules.normal:rules.normal)-G.t);
 if(isSquad())return (G.ot?'OT +'+rules.extra+' · ':'')+mpTime(Math.max(0,remaining))+' · 2v2 '+shortMode(MP.seat.mode);
 return (G.ot?'OT ':'')+mpTime(Math.max(0,remaining))+' · '+shortMode(MP.seat.mode)+' · '+(opponent()?.name||'Opponent')+(opponent()?.connected?'':' · Offline')
}
function battleMenu(){
 dialog('mpMenu','Match live',`${mute('Combat continues while this menu is open.')}
 ${btn('close','Resume','primary')}${btn('book','Recipes')}${AV.controls()}${btn('mpDebug','Developer tools')}${btn('mpSurrender','Surrender','danger')}`);
}
// Separate overlapping markers in the portrait view only. No movement or targeting uses these offsets.
function spreadMarkers(units,prev){
 const placed=[];
 for(const u of [...units].sort((a,b)=>a.uid-b.uid)){
  const y=u.y,min=LANE[0],max=LANE[1],near=placed.filter(p=>Math.abs(p.target-u.target)<27);
  let best=Infinity,dest=y;
  if(near.length){
   for(let h=min;h<=max;h+=4){
    let score=Math.abs(y-h)*.08+Math.abs((prev.get(u.uid)?.y??y)-h)*.2;
    for(const p of near){
     const dist=Math.hypot(u.target-p.target,h-p.y);
     score+=Math.max(0,u.d.r+p.d.r+2-dist)**2;
    }
    if(score<best){best=score;dest=h}
   }
  }
  u.y=dest;placed.push(u);
 }
}
function frameMP(d){
 if(!d.self?.cooldowns||typeof d.self.cooldowns!=='object'||Array.isArray(d.self.cooldowns))return cleanupMP(versionError);
 if(d.tick<MP.tick||d.batch!=null&&d.batch<=(G.lastBatch||0))return;
 if(d.batch!=null)G.lastBatch=d.batch;
 const me=MP.seat.i,i=teamOf(me),other=1-i,now=performance.now(),mirror=x=>i?W-x:x;
 const yy=y=>y>=183?183+(y-183)*(LANE[1]-183)/87:y;
 if(MP.last)MP.frequency=Math.round(1000/Math.max(1,now-MP.last));MP.last=now;MP.tick=d.tick;
 if(G.waiting){
  G.resumed=d.t>=1;G.waiting=false;MP.seq=d.self.ack;
  if(d.t<1){banner('Battle!',1);tone(760)}
 }
 if(!G.ot&&d.ot){banner('Overtime! +'+MP.seat.rules.extra+' Gold/s',2.3);tone(650)}
 MP.queue=MP.queue.filter(a=>a.seq>d.self.ack);
 const prev=new Map(G.units.map(u=>[u.uid,u]));
 Object.assign(G,d.self,{pHp:d.hp[i][0],pMax:d.hp[i][1],eHp:d.hp[other][0],eMax:d.hp[other][1],t:d.t,ot:d.ot});
 G.metrics.elapsed=d.t;
 for(const a of MP.queue)predict(a,true);
 G.units=d.units.map(([uid,side,type,x,y,hp,max,f,owner])=>{
  const last=prev.get(uid),target=mirror(x),start=last?.x??target;
  const ally=side===(i?'E':'P');
  const tint=isSquad()?(ally?(owner===me?'#2250c3':'#008898'):(owner%2?'#cb5507':'#c81e40')):null;
  return {uid,type,owner,tint,side:side===(i?'E':'P')?'P':'E',d:U[type],x:start,start,target,y:yy(y),hp,max,freeze:f&1,fire:f&2,slow:f&4,rage:f&8,curse:f&16,blizzard:f&32,protected:f&64};
 });
 if(isSquad())spreadMarkers(G.units,prev);
 G.zones=d.zones.map(z=>({...z,x:mirror(z.x)}));
 for(const f of d.fx){
  for(const k of ['x','x1','x2','home'])if(k in f)f[k]=mirror(f[k]);
  for(const k of ['y','y1','y2'])if(k in f)f[k]=yy(f[k]);
  G.fx.push(f);
 }
 updateUI();
}
function interpolate(now,dt){
 const p=Math.min(1,(now-MP.last)*MP.seat.rules.hz/1000);
 for(const u of G.units)u.x=u.start+(u.target-u.start)*p;
 G.fx=G.fx.filter(f=>(f.t-=dt)>0);
 if(G.banner&&(G.banner.t-=dt)<=0)G.banner=null;
}
function predict(a,replay=false){
 if(a.op==='place')return place(a.k,a.to,a.from);
 if(a.op==='remove')removeCell(a.to);
 if(a.op==='clear'){clearTable();G.pin=null}
 if(a.op==='quick'){
  if(replay){
   // Reapply an unacknowledged fill only to a still eligible empty board.
   if(G.table.some(Boolean)||!G.recent.some(r=>r.id===a.k&&r.ready))return false;
   G.table=shape(a.k);G.quick=a.k;G.auto=G.table.map(Boolean);G.pin=null
  }
  else return quickCraft(a.k)
 }
 return true;
}
function mpInput(op,k,to,from=null){
 if(op==='quick'){
  const reason=!online()?'Connection lost · waiting to reconnect':
   G.waiting||MP.room?.phase!=='fight'?'Waiting for the battle to sync':
   currentSeat()?.out?'You have left this battle':
   MP.queue.some(q=>q.op==='craft')?'Waiting for the previous craft to finish':'';
  if(reason){toast(reason,true);return false}
 }
 if(!online()||G.waiting||MP.room?.phase!=='fight'||currentSeat().out)return false;
 if(op==='play'){
  const slot=G.hand[k];if(!slot)return false;
  const left=cooldownRemaining(slot.id);
  if(left>1e-8){toast(`${CARDS[slot.id].name} ready in ${Math.ceil(left)}s`,true);return false}
  if(pendingPlay(slot.id))return false;
 }
 const a={type:'act',seq:MP.seq+1,round:MP.room.round,op,k,to,from};
 if(MP.queue.some(q=>q.op==='craft'||(op==='play'&&q.op==='play'&&q.k===k)))return false;
 if(!predict(a))return false;
 if(op==='craft')G.pin=null;
 // Keep local pending identity stable across slot changes; do not send extra fields.
 MP.seq++;MP.queue.push(op==='play'?{...a,cardId:G.hand[k].id}:a);sendMP(a);updateUI();return true;
}
async function copyInvite(){
 const link=MP.seat.invite;
 if(!link)return toast('Connect the host to Wi-Fi and restart. Share the room code locally.');
 try{await navigator.clipboard.writeText(link);toast('Invitation copied')}catch{
  dialog('mpInvite','Share invitation',`<input id="mpLink" readonly value="${clean(link)}">${mute('Select and copy the link to invite a friend.')}`);
  const el=$('mpLink');el.select();try{if(document.execCommand('copy')){closePanel();toast('Invitation copied')}}catch{}
 }
}
function mpAction(a,k){
 if(!DEVELOPMENT&&['mpTest','mpTeamTest','mpRefresh','mpDebug','mpDrop'].includes(a))return true;
 if(G?.pvp){
  if(a==='pause'||a==='help'){battleMenu();return true}
  if(['unit','income','play','clear','quick','craft'].includes(a)){mpInput(a,a==='play'?Number(k):k);return true}
  if(!['pin','book','close'].includes(a)&&!a.startsWith('mp'))return true;
 }
 if(!a.startsWith('mp'))return false;
 switch(a){
  case 'mpName':dialog('mpName','Player name',`<input id="mpName" maxlength="16" placeholder="Your name" value="${clean(stash('forgeName'))}">${btn('mpSave','Save','primary')}`);break;
  case 'mpSave':stash('forgeName',$('mpName').value.trim());closePanel();menu();break;
  case 'mpFormat':MP.size=Number(k);menu();break;
  case 'mpSlot':viewSlot(Number(k));break;
  case 'mpSwap':sendMP({type:'swapBegin'});break;
  case 'mpSelect':selectSwapSeat(Number(k));break;
  case 'mpSwapCancel':sendMP({type:'swapCancel',swapId:MP.room.swapId});break;
  case 'mpSwapConfirm':{
   const [from,to]=MP.picks;
   if(MP.room.swapId&&MP.picks.length===2)sendMP({type:MP.room.players[to]?'swap':'placePlayer',from,to,swapId:MP.room.swapId});
   break;
  }
  case 'mpMove':{
   const [from,to]=k.split('-').map(Number);closePanel();sendMP({type:'move',from,to});break;
  }
  case 'mpMode':MP.mode=k;menu();break;
  case 'mpCreate':case 'mpTest':case 'mpTeamTest':
   joinMP({type:'create',mode:k||MP.mode,size:a==='mpCreate'?MP.size:a==='mpTest'?1:2,test:a!=='mpCreate'});break;
  case 'mpJoin':dialog('mpJoin','Join Room',`<input id="mpCode" autocomplete="off" autocapitalize="characters" maxlength="5" placeholder="Room code">${mute('The host chooses the rules.')}${btn('mpEnter','Join Room','primary big')}`);$('mpCode').focus();break;
  case 'mpEnter':joinMP({type:'join',code:$('mpCode').value});break;
  case 'mpLeave':sendMP({type:'leave'});cleanupMP();break;
  case 'mpCopy':copyInvite();break;
  case 'mpReady':sendMP({type:'ready',position:MP.seat.i,value:!currentSeat().ready});break;
  case 'mpEdit':sendMP({type:'edit'});editor(k);break;
  case 'mpPick':{
   const build=currentSeat().build,a=build[MP.edit],index=a.indexOf(k);
   if(index>=0)a.splice(index,1);else if(a.length<4)a.push(k);
   sendMP({type:'edit',build});editor(MP.edit);break
  }
  case 'mpSurrender':dialog('mpGiveUp','Surrender?',`${isSquad()?mute('You will stop playing this round. Your teammate can keep fighting.'):''}${btn('mpConfirm',isSquad()?'Surrender my seat':'Surrender match','danger')}${btn('close','Keep playing')}`,null);break;
  case 'mpConfirm':sendMP({type:'surrender',round:MP.room.round});break;
  case 'mpAgain':sendMP({type:'rematch',value:!currentSeat().again});break;
  case 'mpLobby':sendMP({type:'lobby'});break;
  case 'mpRefresh':case 'mpDebug':mpDiagnostics();break;
  case 'mpDrop':MP.ws?.close();break;
 }
 return true
}
function initMP(){
 const code=new URLSearchParams(location.search).get('room'),resume=stash(sessionKey);
 if(resume){
  const data=JSON.parse(resume);
  if(!code||code.toUpperCase()===data.code){
   MP.retry=Date.now()+8000;setHome();dialog('mpLost','Reconnecting…',btn('mpLeave','Cancel'),null);
   connectMP({type:'resume',...data});return
  }
 }
 if(code)joinMP({type:'join',code});
}


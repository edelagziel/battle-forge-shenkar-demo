'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {WebSocket}=require('ws');
const {createServer}=require('../server');
test('production cloud origin, static allowlist and disabled diagnostics',async()=>{
 const saved={NODE_ENV:process.env.NODE_ENV,PUBLIC_ORIGIN:process.env.PUBLIC_ORIGIN,RENDER_EXTERNAL_URL:process.env.RENDER_EXTERNAL_URL};
 process.env.NODE_ENV='production';process.env.PUBLIC_ORIGIN='https://battle-forge.example';delete process.env.RENDER_EXTERNAL_URL;
 const host=createServer();
 try{
  await new Promise(r=>host.server.listen(0,'127.0.0.1',r));
  const origin='http://127.0.0.1:'+host.server.address().port;
  assert.equal((await fetch(origin+'/healthz')).status,200);
  assert.match(await (await fetch(origin+'/runtime-config.js')).text(),/BF_DEVELOPMENT=false/);
  for(const path of ['/server.js','/.env','/.git/config','/tests/cloud.test.js','/package.json','/debug.log'])assert.equal((await fetch(origin+path)).status,404,path);
  assert.equal((await fetch(origin+'/',{method:'POST'})).status,405);
  const bad=new WebSocket(origin.replace('http:','ws:')+'/play',{origin:'https://attacker.example'});
  assert.equal(await new Promise((resolve,reject)=>{bad.on('close',resolve);bad.on('error',reject)}),1008);
  const ws=new WebSocket(origin.replace('http:','ws:')+'/play',{origin:'https://battle-forge.example'});
  const messages=[];ws.on('message',d=>messages.push(JSON.parse(d)));
  const next=async type=>{const until=Date.now()+3000;while(Date.now()<until){const m=messages.find(m=>m.type===type);if(m)return m;await new Promise(r=>setTimeout(r,10))}throw Error('Missing '+type)};
  await new Promise((resolve,reject)=>{ws.on('open',resolve);ws.on('error',reject)});
  ws.send(JSON.stringify({type:'create',mode:'competitive',test:true,build:{deck:['knight'],kit:['W','S','I','X']}}));
  const seat=await next('seat');assert.equal(seat.test,false);assert.equal(new URL(seat.invite).origin,'https://battle-forge.example');
  ws.send(JSON.stringify({type:'inspect'}));assert.equal((await next('error')).msg,'Unavailable.');assert(!messages.some(m=>m.type==='debug'));
  ws.close();
 }finally{
  host.stop();for(const [key,value] of Object.entries(saved))if(value===undefined)delete process.env[key];else process.env[key]=value;
 }
});

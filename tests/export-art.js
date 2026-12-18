// Offline portable exports for artists. Runtime uses vector sources + the local score.
'use strict';
const fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright');
const {bank,synth,score}=require('../assets/audio/forge').ForgeBank;
const base=path.resolve(__dirname,'../assets/exports');fs.mkdirSync(base,{recursive:true});
for(const k of Object.keys(bank)){
 const pcm=synth(k),wav=Buffer.alloc(44+pcm.length*2);
 wav.write('RIFF');wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8);wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);
 wav.writeUInt32LE(24000,24);wav.writeUInt32LE(48000,28);wav.writeUInt16LE(2,32);wav.writeUInt16LE(16,34);wav.write('data',36);wav.writeUInt32LE(pcm.length*2,40);
 pcm.forEach((x,i)=>wav.writeInt16LE(Math.round(32767*x),44+i*2));
 fs.writeFileSync(path.join(base,k+'.wav'),wav)
}
fs.writeFileSync(path.join(base,'score.json'),JSON.stringify(score,null,2));
(async()=>{
 const browser=await chromium.launch();
 try{
  const p=await browser.newPage();await p.goto(require('node:url').pathToFileURL(path.resolve(__dirname,'../index.html')).href);
  const png=(name,url)=>fs.writeFileSync(path.join(base,name+'.png'),Buffer.from(url.split(',')[1],'base64'));
  const names=await p.evaluate(()=>Object.keys(Company.designs));
  for(const name of names){
   png(name,await p.evaluate(id=>{
    const image=document.createElement('canvas');image.width=1024;image.height=128*6;
    const c=image.getContext('2d');
    ['idle','walk','attack','shoot','cast','hit'].forEach((pose,row)=>{
     for(let i=0;i<[3,8,6,6,6,1][row];i++)c.drawImage(Company.sprite(id,'#2876ff',pose,i,''),128*i,128*row)
    });
    return image.toDataURL()
   },name))
  }
  for(const theme of ['green','fire','ice','ruins','gem'])png(theme+'-landscape',await p.evaluate(t=>{
   const canvas=document.createElement('canvas');canvas.width=800;canvas.height=832;
   const c=canvas.getContext('2d');c.scale(2,2);Kingdoms.background(c,t,416,0,0);return canvas.toDataURL()
  },theme));
  for(const i of [0,1])png('castle-'+i,await p.evaluate(i=>Kingdoms.towers[i].toDataURL(),i));
  console.log('Exported',names.length,'character atlases, five worlds, two castles and',Object.keys(bank).length,'WAVs')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

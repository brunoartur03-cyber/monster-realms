'use strict';
// Convert only recognized static, base64 media into content-addressed local
// files. Runtime SVG/canvas fallback images remain inline. Never modify source.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const MIME=Object.freeze({'image/webp':'webp','image/jpeg':'jpg','image/png':'png','video/mp4':'mp4'});
function extractAssets(html,out){
 const folder=path.join(out,'assets');fs.mkdirSync(folder,{recursive:true});
 const assets=new Map();let total=0;
 const result=html.replace(/data:(image\/webp|image\/jpeg|image\/png|video\/mp4);base64,([A-Za-z0-9+/=]+)/g,(_,mime,base64)=>{
  const bytes=Buffer.from(base64,'base64'),sha=crypto.createHash('sha256').update(bytes).digest('hex');
  const name=sha+'.'+MIME[mime];
  if(!assets.has(name)){fs.writeFileSync(path.join(folder,name),bytes);assets.set(name,bytes.length);total+=bytes.length}
  return '/assets/'+name;
 });
 return {html:result,files:assets.size,bytes:total};
}
function quality(accept,name){
 for(const token of String(accept||'').split(',')){
  const [encoding,...params]=token.trim().toLowerCase().split(';');
  if(encoding!==name)continue;
  const q=params.map(p=>p.trim()).find(p=>p.startsWith('q='));
  if(!q)return 1;
  const n=Number(q.slice(2));return Number.isFinite(n)&&n>=0&&n<=1?n:0;
 }
 return 0;
}
function parseRange(value,size){
 if(!value)return null;
 const m=/^bytes=(\d*)-(\d*)$/.exec(value);
 if(!m||(!m[1]&&!m[2]))return false;
 let start=m[1]?Number(m[1]):Math.max(0,size-Number(m[2])),end=m[1]&&m[2]?Math.min(Number(m[2]),size-1):size-1;
 if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start<0||start>=size||end<start)return false;
 return {start,end};
}
module.exports={extractAssets,quality,parseRange};

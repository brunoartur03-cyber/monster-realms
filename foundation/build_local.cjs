#!/usr/bin/env node
'use strict';
// Independent LOCAL fallback. Never deploy to the official game's origin.
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
function makeLocal(html){
  function once(old,replacement){
    const a=html.indexOf(old);
    if(a<0||html.indexOf(old,a+old.length)>=0)throw Error("Expected exactly one marker: "+old.slice(0,100));
    html=html.slice(0,a)+replacement+html.slice(a+old.length);
  }
  const legacy=/const SB=\{url:'https:\/\/[a-z0-9]+\.supabase\.co',key:'[^']+'\};/g;
  const config=html.match(legacy);
  if(!config||config.length!==1)throw Error("Unexpected backend configuration");
  once(config[0],"const SB={url:'https://offline.invalid',key:''};");
  once("<head>",`<head>\n<meta http-equiv="Content-Security-Policy" content="default-src 'self' data: blob:; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' data: blob:; font-src 'self' data:; connect-src 'none'; worker-src 'none'; frame-src 'none'; object-src 'none'; form-action 'none'; base-uri 'none'">`);
  once("<title>Monster Realms</title>","<title>Monster Realms — Local</title>");
  once("if('serviceWorker' in navigator&&/^https?:$/.test(location.protocol))addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));","/* Local edition: no service worker registration. */");
  once("const accWeb=()=>/^https?:$/.test(location.protocol);","const accWeb=()=>false;");
  once("async function accBoot(){","async function accBoot(){return; /* local edition */ ");
  once("async function accAuto(){","async function accAuto(){return; /* local edition */ ");
  once("async function accAct(k){","async function accAct(k){ACC.m='Edição local: login e nuvem indisponíveis.';return render(); ");
  once("function accHtml(){","function accHtml(){return '<div class=\"mt-c\"><div class=\"mt-i\"><b>Modo local independente</b><small>Sem login, nuvem, chat ou ranking online. O progresso fica neste navegador. Use a função de exportar o progresso nas configurações.</small></div></div>'; ");
  for(const marker of ["async function accFetch(path,opt,noAuth){","async function sbReq(path,opt){","async function rpc(fn,args,anon){","async function netJoin(name,meta,on){"]){
    once(marker,marker+"throw new Error('Modo local: servidor desativado.'); ");
  }
  const versions=html.match(/const MR_VER='[^']+';/g);
  if(!versions||versions.length!==1)throw Error("Unexpected version marker");
  once(versions[0],versions[0].replace(/';$/,"-local';"));
  if(/https:\/\/[a-z0-9]+\.supabase\.co/i.test(html))throw Error("Remaining Supabase URL");
  return html;
}

function validate(html){
  let count=0;
  for(const m of html.matchAll(/<script>([\s\S]*?)<\/script>/gi)){
    new vm.Script(m[1],{filename:'inline-script-'+(++count)+'.js'});
  }
  if(!count)throw Error('No inline scripts found');
  return count;
}
function main(){
  const root=path.resolve(__dirname,'..');
  const target=path.resolve(process.argv[2]||path.join(root,'dist-local'));
  const source=fs.readFileSync(path.join(root,'index.html'),'utf8');
  const result=makeLocal(source);
  const count=validate(result);
  if(process.argv[2]==='--check'){console.log('OK: '+count+' inline scripts parsed; old backend absent; network disabled.');return;}
  if(fs.existsSync(target))throw Error('Output directory already exists: '+target);
  const assets=['icon-192.png','apple-touch-icon.png','manifest.webmanifest'];
  for(const f of assets)if(!fs.existsSync(path.join(root,f)))throw Error('Missing asset '+f);
  fs.mkdirSync(target,{recursive:true});
  fs.writeFileSync(path.join(target,'index.html'),result,'utf8');
  for(const f of assets)fs.copyFileSync(path.join(root,f),path.join(target,f));
  if(fs.existsSync(path.join(root,'icon-512.png')))fs.copyFileSync(path.join(root,'icon-512.png'),path.join(target,'icon-512.png'));
  const manifest=JSON.parse(fs.readFileSync(path.join(target,'manifest.webmanifest'),'utf8'));
  manifest.name='Monster Realms Local';manifest.short_name='MR Local';
  fs.writeFileSync(path.join(target,'manifest.webmanifest'),JSON.stringify(manifest,null,2));
  console.log('Local build generated: '+target+'; '+count+' inline scripts parsed. Not deployed.');
}
module.exports={makeLocal,validate};
if(require.main===module)main();

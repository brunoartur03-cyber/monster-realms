'use strict';

// The namespace is immutable for the lifetime of the page. Switching accounts requires reload.
function makeStorage(disk, session){
 const authKey='mr_beta_auth_v2';
 let uid='guest';
 try{const a=JSON.parse(session.getItem(authKey)||'null');if(a&&a.u&&/^[0-9a-f-]{36}$/i.test(a.u.id))uid=a.u.id.toLowerCase()}catch(e){}
 const prefix='mr_beta_v2:'+uid+':';
 const keys=()=>{const out=[];for(let i=0;i<disk.length;i++){const k=disk.key(i);if(k&&k.startsWith(prefix))out.push(k.slice(prefix.length))}return out};
 return Object.freeze({owner:uid,get length(){return keys().length},key(i){return keys()[i]??null},
 getItem(k){return k==='mr_auth'?session.getItem(authKey):disk.getItem(prefix+k)},
 setItem(k,v){if(k==='mr_auth')session.setItem(authKey,v);else disk.setItem(prefix+k,v)},
 removeItem(k){if(k==='mr_auth')session.removeItem(authKey);else disk.removeItem(prefix+k)}
 });
}
function configure(html,url,key,origin){
 if(!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(url)||url.includes('ftzlgvnrymvvynlgmooi'))throw Error('Use a different Supabase project');
 if(!/^sb_publishable_[A-Za-z0-9_-]+$/.test(key))throw Error('Only public publishable keys');
 if(!/^(https:\/\/[a-z0-9.-]+(?::[0-9]+)?|http:\/\/(?:127\.0\.0\.1|localhost):[0-9]+)$/i.test(origin)||/\.github\.io(?::\d+)?$/i.test(origin))throw Error('Dedicated origin required');
 const once=(old,replacement)=>{const n=html.indexOf(old);if(n<0||html.indexOf(old,n+old.length)>=0)throw Error('Unexpected marker: '+old.slice(0,100));html=html.slice(0,n)+replacement+html.slice(n+old.length)};
 const configs=html.match(/const SB=\{url:'https:\/\/[a-z0-9]+\.supabase\.co',key:'[^']+'\};/g);
 if(!configs||configs.length!==1)throw Error('Unexpected original backend');
 once(configs[0],`const SB=${JSON.stringify({url,key})};if(location.origin!==${JSON.stringify(origin)})throw new Error('Wrong beta origin');`);
 once('<title>Monster Realms</title>','<title>Monster Realms — Foundation Rebuild</title>');
 once("if('serviceWorker' in navigator&&/^https?:$/.test(location.protocol))addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));","/* No service worker until offline cache isolation is audited. */");
 once("const ACC={at:'',rt:'',exp:0,u:null,su:'',cl:null,busy:false,m:''};","const ACC={at:'',rt:'',exp:0,u:null,su:'',cl:null,busy:false,m:'',rev:0,saving:false};");
 once("exp:ACC.exp,u:ACC.u,su:ACC.su}","exp:ACC.exp,u:ACC.u,su:ACC.su,rev:ACC.rev}");
 once("if(d)Object.assign(ACC,d)","if(d){Object.assign(ACC,d);if(!Number.isSafeInteger(ACC.rev)||ACC.rev<0){ACC.rev=0;ACC.su=''}}");
 once("ACC.su='';ACC.cl=null;try{localStorage.removeItem('mr_auth')}","ACC.su='';ACC.cl=null;ACC.rev=0;try{localStorage.removeItem('mr_auth')}");
 // Never upload an old snapshot if browser storage rejects a fresh profile write.
 once("function pfSave(){try{localStorage.setItem(PFK,JSON.stringify(PF));if(localStorage.getItem(PFK)===null)STORE_OK=false}catch(e){STORE_OK=false}}",
 "function pfSave(){try{const value=JSON.stringify(PF);localStorage.setItem(PFK,value);if(localStorage.getItem(PFK)!==value)throw new Error('Storage verification failed');return true}catch(e){STORE_OK=false;return false}}");
 const snapStart=html.indexOf('function accSnap(){'),snapEnd=html.indexOf('function accErr(e){',snapStart);
 if(snapStart<0||snapEnd<0||html.indexOf('function accSnap(){',snapStart+1)>=0)throw Error('Unexpected cloud adapter block');
 html=html.slice(0,snapStart)+String.raw`
function mrSafeKey(k){return k==='mr_pf1'||k==='mr_cam2'||/^mr_deck3_[A-Za-z0-9_-]{1,50}$/.test(k)}
function accSnap(){
 const ls={};
 for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k&&mrSafeKey(k))ls[k]=localStorage.getItem(k)}
 return {mr:1,ls}
}
async function mrCloud(fn,args){return accFetch('/rest/v1/rpc/'+fn,{method:'POST',body:JSON.stringify(args||{})})}
async function accGet(){return await mrCloud('mr_load_progress',{})}
async function accPut(){
 if(!ACC.u||ACC.saving)throw new Error('Save ocupado');
 if(!Number.isSafeInteger(ACC.rev)||ACC.rev<0)throw new Error('Revisão inválida');
 ACC.saving=true;const uid=ACC.u.id,expected=ACC.rev;
 try{
  if(pfSave()!==true){const e=new Error('Não foi possível salvar neste aparelho. Nenhum progresso foi enviado à nuvem.');e.code='local_save';throw e}const r=await mrCloud('mr_save_progress',{p_data:accSnap(),p_expected:expected});
  if(!ACC.u||ACC.u.id!==uid)throw new Error('Conta alterada');
  if(r&&r.conflict){
   ACC.su='';accStore();
   const row=await accGet();
   if(!ACC.u||ACC.u.id!==uid)throw new Error('Conta alterada');
   ACC.cl=row?{t:row.updated_at,d:row.data,rev:row.revision}:null;
   const e=new Error('Outro aparelho salvou primeiro. Escolha qual progresso manter.');e.code='conflict';throw e;
  }
  if(!r||r.ok!==true||!Number.isSafeInteger(r.revision)||r.revision<1||r.revision<expected||r.revision-expected>1)throw new Error('Resposta inválida do servidor');
  ACC.rev=r.revision;ACC.su=uid;ACC.cl=null;accStore();
 }finally{ACC.saving=false}
}
function accApply(d,rev){
 if(!ACC.u||!d||d.mr!==1||!d.ls||Array.isArray(d.ls)||typeof d.ls!=='object'||!Number.isSafeInteger(rev)||rev<1)throw new Error('Save inválido');
 const keys=Object.keys(d.ls);
 if(Object.keys(d).some(k=>k!=='mr'&&k!=='ls')||keys.some(k=>!mrSafeKey(k)||typeof d.ls[k]!=='string'))throw new Error('Save contém dados não permitidos');
 const backup=accSnap().ls;
 // Suspend autosave before changing any local data. A failed restore must never
 // turn a partial local snapshot into the next cloud revision.
 ACC.su='';accStore();
 const matches=expected=>{
  const actual=accSnap().ls;
  return Object.keys(actual).length===Object.keys(expected).length&&Object.keys(expected).every(k=>actual[k]===expected[k]);
 };
 const replace=expected=>{
  // Write changed/new values before removing stale keys, minimizing the
  // destructive part of a restore when storage is blocked or out of quota.
  for(const k of Object.keys(expected))if(localStorage.getItem(k)!==expected[k])localStorage.setItem(k,expected[k]);
  for(const k of Object.keys(accSnap().ls))if(!Object.prototype.hasOwnProperty.call(expected,k))localStorage.removeItem(k);
  if(!matches(expected))throw new Error('Storage verification failed during restore');
 };
 try{replace(d.ls)}
 catch(e){
  let recovered=false;
  try{replace(backup);recovered=true}catch(x){}
  ACC.su='';accStore();
  throw new Error(recovered?'Não foi possível restaurar o armazenamento local. Progresso anterior preservado; salvamento automático pausado.':'Falha ao restaurar e verificar o progresso anterior. Não salve na nuvem; reabra o progresso da conta.');
 }
 ACC.rev=rev;ACC.su=ACC.u.id;ACC.cl=null;accStore();location.reload();
}

function mrHistoryOwner(uid){if(!ACC.u||ACC.u.id!==uid||MRStorage.owner!==uid)throw new Error('Conta alterada')}
async function mrHistoryRestore(revision,expected){
 if(!ACC.u||ACC.saving)throw new Error('Salvamento ocupado');
 const uid=ACC.u.id;mrHistoryOwner(uid);
 if(!Number.isSafeInteger(revision)||!Number.isSafeInteger(expected)||revision<1||revision>=expected)throw new Error('Revisão inválida');
 ACC.saving=true;
 try{
  if(!await accTok())throw new Error('Entre novamente');
  mrHistoryOwner(uid);
  const row=await mrCloud('mr_progress_version',{p_revision:revision});mrHistoryOwner(uid);
  if(!row||row.revision!==revision)throw new Error('Versão indisponível');
  const d=row.data;
  if(!d||d.mr!==1||!d.ls||Array.isArray(d.ls)||typeof d.ls!=='object'||Object.keys(d).some(k=>k!=='mr'&&k!=='ls')||Object.keys(d.ls).some(k=>!mrSafeKey(k)||typeof d.ls[k]!=='string'))throw new Error('Versão inválida');
  ACC.su='';accStore();
  const result=await mrCloud('mr_save_progress',{p_data:d,p_expected:expected});mrHistoryOwner(uid);
  if(result&&result.conflict)throw new Error('Outro aparelho alterou o progresso. Reabra o histórico.');
  if(!result||result.ok!==true||!Number.isSafeInteger(result.revision)||result.revision<expected||result.revision>expected+1)throw new Error('Resposta inválida');
  accApply(d,result.revision);
 }finally{ACC.saving=false}
}
async function mrHistoryOpen(){
 if(ACC.busy||ACC.saving||!ACC.u)return;
 const uid=ACC.u.id;ACC.busy=true;let dialog;
 try{
  mrHistoryOwner(uid);if(!await accTok())throw new Error('Entre novamente');mrHistoryOwner(uid);
  const current=await accGet();mrHistoryOwner(uid);
  const history=await mrCloud('mr_progress_history',{});mrHistoryOwner(uid);
  if(!current||!Number.isSafeInteger(current.revision)||current.revision<1||!Array.isArray(history))throw new Error('Não há progresso na nuvem');
  const entries=history.filter(h=>h&&Number.isSafeInteger(h.revision)&&h.revision>0&&h.revision<current.revision).sort((a,b)=>b.revision-a.revision).slice(0,19);
  dialog=document.createElement('dialog');if(typeof dialog.showModal!=='function')throw new Error('Atualize o navegador');
  dialog.setAttribute('aria-label','Histórico de progresso');
  dialog.style.cssText='box-sizing:border-box;width:min(92vw,420px);max-height:80vh;overflow:auto;background:#19152a;color:#f5efff;border:2px solid #b99955;border-radius:16px;padding:20px;font:15px/1.5 system-ui,sans-serif';
  const add=(tag,t)=>{const e=document.createElement(tag);e.textContent=t;dialog.appendChild(e);return e};
  add('h2','Histórico de progresso');
  add('p','Versão atual: '+current.revision+'. Recuperar substitui o progresso deste aparelho e salva a versão escolhida na nuvem.');
  const status=add('p',entries.length?'Escolha um salvamento anterior.':'Ainda não há versões anteriores.');status.setAttribute('role','status');
  const select=add('select','');select.setAttribute('aria-label','Versão anterior');select.style.cssText='width:100%;padding:12px;margin:8px 0;font:inherit';
  for(const h of entries){const o=document.createElement('option');o.value=String(h.revision);const date=new Date(h.updated_at);o.textContent='Versão '+h.revision+' · '+(Number.isFinite(date.getTime())?date.toLocaleString('pt-BR'):'Data indisponível');select.appendChild(o)}
  select.disabled=!entries.length;
  const restore=add('button','Recuperar versão');restore.className='mb';restore.type='button';restore.disabled=!entries.length;
  const close=add('button','Fechar');close.className='mb alt';close.type='button';close.style.marginLeft='8px';
  let restoring=false;
  close.addEventListener('click',()=>dialog.close());
  dialog.addEventListener('cancel',e=>{if(restoring)e.preventDefault()});
  dialog.addEventListener('close',()=>{dialog.remove();ACC.busy=false;render()},{once:true});
  restore.addEventListener('click',async()=>{
   if(restoring||!confirm('Recuperar a versão '+select.value+'? O progresso local atual será substituído.'))return;
   restoring=true;restore.disabled=true;close.disabled=true;select.disabled=true;status.textContent='Recuperando...';
   try{await mrHistoryRestore(Number(select.value),current.revision);status.textContent='Recuperado. Reiniciando...'}
   catch(e){status.textContent='Falha: '+(e.message||'Erro')+'. Confira seu progresso antes de salvar novamente.';restoring=false;close.disabled=false}
  });
  document.body.appendChild(dialog);dialog.showModal();
 }catch(e){if(dialog)dialog.remove();ACC.busy=false;ACC.m='Histórico: '+(e.message||'Erro');render()}
}
`+html.slice(snapEnd);
 once("function accErr(e){","function accErr(e){if(e&&(e.code==='conflict'||e.code==='local_save'))return e.message; ");
 once(" const row=await accGet();if(!row){await accPut();ACC.m='Conta conectada! Seu progresso agora fica salvo na nuvem.'}\n else{ACC.cl={t:row.updated_at,d:row.data};ACC.m='Esta conta já tem progresso salvo. Escolha qual quer usar.'}}",
 " ACC.rev=0;ACC.su='';ACC.cl=null;accStore();const row=await accGet();if(!row){ACC.m='Conta conectada. Nenhum progresso foi enviado. Confira o progresso local antes de tocar em Salvar agora.'}\n else{ACC.cl={t:row.updated_at,d:row.data,rev:row.revision};ACC.m='Esta conta já tem progresso salvo. Escolha qual quer usar.'}}");
 once("if(ACC.u){const ok=await accTok();if(!ok&&!ACC.u)render()}}","if(ACC.u){const ok=await accTok();if(ok){try{const u=await accFetch('/auth/v1/user');if(!u||u.id!==ACC.u.id){accClear();ACC.m='Entre novamente.';render()}}catch(e){ACC.su='';accStore()}}else if(!ACC.u)render()}}");
 once("async function accAuto(){try{if(ACC.u&&ACC.su===ACC.u.id&&await accTok())await accPut()}catch(e){}}","async function accAuto(){try{if(ACC.u&&!ACC.saving&&ACC.su===ACC.u.id&&await accTok())await accPut()}catch(e){ACC.m='Salvamento automático: '+accErr(e)}}");
 once("const d=ACC.cl.d;ACC.busy=false;return accApply(d)","const d=ACC.cl.d,rev=ACC.cl.rev;ACC.busy=false;return accApply(d,rev)");
 once("if(k==='accKeep'){await accPut();","if(k==='accKeep'){if(ACC.cl)ACC.rev=ACC.cl.rev;await accPut();");
 once("return accApply(row.data)","return accApply(row.data,row.revision)");
 once("async function accAct(k){if(ACC.busy)return;","async function accAct(k){if(k==='accHistory')return mrHistoryOpen();if(ACC.busy)return;");
 // A player must be able to leave the account even while a cloud conflict is unresolved.
 once("if(ACC.cl)h+=`<div class=\"nickrow\"><button class=\"mb\" data-k=\"accUse\"","if(ACC.cl)h+=`<div class=\"nickrow\"><button class=\"mb alt\" data-k=\"accOut\" \${ACC.busy?'disabled':''}>Sair</button></div><div class=\"nickrow\"><button class=\"mb\" data-k=\"accUse\"");
 once("function accHtml(){const esc=","function accHtml(){return accHtmlBase()+(ACC.u?'<div class=\"nickrow\"><button class=\"mb alt\" data-k=\"accHistory\" '+(ACC.busy?'disabled':'')+'>Histórico de progresso</button></div>':'')}function accHtmlBase(){const esc=");
 once("Escolha abaixo qual progresso usar","Confira a conta e o progresso antes de salvar. O progresso local pode ser de outra pessoa neste aparelho.");
 once("async function rpc(fn,args,anon){","async function rpc(fn,args,anon){if(!['mr_me','mr_friends_list','mr_profile','mr_friend_add','mr_friend_add_id','mr_friend_answer'].includes(fn)){const e=new Error('Função indisponível neste beta até validação de segurança.');e.code='disabled';throw e} ");
 once("function rkMsgErr(e){","function rkMsgErr(e){if(e&&e.code==='disabled')return e.message; ");
 once("function soErr(e){","function soErr(e){if(e&&e.code==='disabled')return e.message; ");
 once("async function netJoin(name,meta,on){","async function netJoin(name,meta,on){throw new Error('Multiplayer indisponível neste beta'); ");
 once("async function sbReq(path,opt){","async function sbReq(path,opt){throw new Error('API legada desativada'); ");

 // Never let a newly authenticated account use the old page's in-memory PF/decks.
 once("ACC.at=q.get('access_token');","ACC.u=null;ACC.rev=0;ACC.cl=null;ACC.at=q.get('access_token');");
 once("accStore();\n if(!PF.nick&&ACC.u.name)","accStore();if(MRStorage.owner!==ACC.u.id){location.reload();return}\n if(!PF.nick&&ACC.u.name)");
 once("if(ok){try{const u=await accFetch('/auth/v1/user');if(!u||u.id!==ACC.u.id){accClear();ACC.m='Entre novamente.';render()}}catch(e){ACC.su='';accStore()}}else if(!ACC.u)render()}}","if(ok){try{const u=await accFetch('/auth/v1/user');if(!u||u.id!==ACC.u.id||MRStorage.owner!==u.id){accClear();return}if(ACC.rev===0){const row=await accGet();if(row)ACC.cl={t:row.updated_at,d:row.data,rev:row.revision};ACC.m=row?'Escolha o progresso desta conta.':'Conta conectada. Confira seu progresso antes de salvar.';render()}}catch(e){ACC.su='';accStore()}}else if(!ACC.u)render()}}");
 once("if(!ACC.u||ACC.saving)throw new Error('Save ocupado');","if(!ACC.u||ACC.saving)throw new Error('Save ocupado');if(MRStorage.owner!==ACC.u.id)throw new Error('Conta local diferente');");
 once("if(!ACC.u||!d||d.mr!==1","if(!ACC.u||MRStorage.owner!==ACC.u.id||!d||d.mr!==1");
 once("ACC.rev=0;try{localStorage.removeItem('mr_auth')}catch(e){}}","ACC.rev=0;try{localStorage.removeItem('mr_auth')}catch(e){}location.reload()}");
 once("ACC.m='Você saiu da conta. O progresso continua neste aparelho.';return render()","return");
 once("Confira a conta e o progresso antes de salvar. O progresso local pode ser de outra pessoa neste aparelho.","Progresso local separado por conta. Confira antes de salvar.");
 // Rewrite only inline scripts; bootstrap before any local reads.
 html=html.replace(/<script>([\s\S]*?)<\/script>/gi,(_,code)=>'<script>'+code.replace(/\blocalStorage\b/g,'MRStorage')+'</script>');
 const boot='<script>const MRStorage=('+makeStorage.toString()+')(window.localStorage,window.sessionStorage);</script>';
 html=html.replace(/<script>/i,boot+'<script>');
 // The cinematic is optional. Provide a real user-operated escape hatch and a
 // bounded fallback even when a browser cannot decode or start the video.
 html=require('./battle.cjs').patchBattle(html);
 const introGuard=String.raw`<script>(function(){
 function init(){
  const overlay=document.getElementById('intro'),video=document.getElementById('ivid');
  if(!overlay||!video)return;
  const skip=document.createElement('button');skip.type='button';skip.textContent='Pular abertura';skip.setAttribute('aria-label','Pular abertura');
  skip.style.cssText='position:absolute;right:16px;bottom:max(16px,env(safe-area-inset-bottom));z-index:2147483647;padding:12px 20px;border:1px solid #fff;border-radius:12px;background:#19152a;color:#fff;font:16px system-ui;cursor:pointer';
  const dismiss=()=>{if(!document.querySelector('#app')?.childElementCount)return;try{video.pause()}catch(e){}overlay.style.setProperty('display','none','important')};
  skip.addEventListener('click',e=>{e.stopPropagation();dismiss()});
  overlay.appendChild(skip);
  video.addEventListener('error',dismiss,{once:true});
  if(video.error)dismiss();
  setTimeout(dismiss,12000);
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
 })();</script>`;
 once('</body>',introGuard+'</body>');
 if(/ftzlgvnrymvvynlgmooi\.supabase\.co/.test(html))throw Error('Legacy host remaining');
 return html;
}
function validate(html){
 let count=0;
 for(const m of html.matchAll(/<script>([\s\S]*?)<\/script>/gi)){
  new Function(m[1]);count++;
 }
 if(!count)throw Error('No scripts found');return count;
}
function main(){const fs=require('node:fs'),path=require('node:path');const [url,key,origin,out]=process.argv.slice(2);if(!url||!key||!origin||!out)throw Error('Usage: node build.cjs URL PUBLISHABLE_KEY ORIGIN OUTPUT');const root=path.resolve(__dirname,'../..');const target=path.resolve(out);if(fs.existsSync(target))throw Error('Output must not exist');const html=configure(fs.readFileSync(path.join(root,'index.html'),'utf8'),url,key,origin);const count=validate(html);const assets=['icon-192.png','apple-touch-icon.png','manifest.webmanifest'];for(const f of assets)if(!fs.existsSync(path.join(root,f)))throw Error('Missing '+f);fs.mkdirSync(target,{recursive:true});fs.writeFileSync(path.join(target,'index.html'),html);for(const f of assets)fs.copyFileSync(path.join(root,f),path.join(target,f));if(fs.existsSync(path.join(root,'icon-512.png')))fs.copyFileSync(path.join(root,'icon-512.png'),path.join(target,'icon-512.png'));const manifest=JSON.parse(fs.readFileSync(path.join(target,'manifest.webmanifest'),'utf8'));manifest.name='Monster Realms Foundation Rebuild';manifest.short_name='MR Rebuild';fs.writeFileSync(path.join(target,'manifest.webmanifest'),JSON.stringify(manifest,null,2));console.log('Build completed; '+count+' scripts parsed. NOT deployed.');}
module.exports={configure,validate,makeStorage};if(require.main===module)main();

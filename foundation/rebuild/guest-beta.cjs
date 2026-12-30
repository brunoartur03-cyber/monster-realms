'use strict';
// Guest-only distribution of the validated Performance Engine. No cloud calls,
// OAuth redirects, production endpoints, or production storage namespaces.
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib');
const {configure,validate}=require('./build.cjs');
const root=path.resolve(__dirname,'../..');
const stagingURL='https://disabledbeta.supabase.co',stagingKey='sb_publishable_disabled',stagingOrigin='https://guest-preview.invalid';
const label='Monster Realms — Beta 22.0 (convidado)';
const notice='Beta 22 · Progresso local. Para jogar com um amigo, use Duelo → VS por código. Login, nuvem e ranking estão desativados.';
function guestHTML(raw,{experience=true,tower=true,progression=true,refinement=true,collection=true,visuals=true,campaign=true}={}){
 let html=configure(raw,stagingURL,stagingKey,stagingOrigin);
 const once=(a,b)=>{const i=html.indexOf(a);if(i<0||html.indexOf(a,i+a.length)>=0)throw Error('Marcador do beta mudou: '+a.slice(0,90));html=html.slice(0,i)+b+html.slice(i+a.length)};
 const replaceRange=(a,b,value)=>{const start=html.indexOf(a),end=html.indexOf(b,start+a.length);if(start<0||end<0||html.indexOf(a,start+a.length)>=0)throw Error('Bloco do beta mudou: '+a);html=html.slice(0,start)+value+html.slice(end)};
 const cfg='const SB='+JSON.stringify({url:stagingURL,key:stagingKey})+';if(location.origin!=='+JSON.stringify(stagingOrigin)+")throw new Error('Wrong beta origin');";
 once(cfg,"const SB=Object.freeze({url:'',key:''}); /* Guest-only: no backend */");
 // Preserve Beta 12 namespace so existing local progress survives the update.
 // A dedicated anonymous storage namespace, regardless of session state.
 once("const authKey='mr_beta_auth_v2';","const authKey='mr_guest_beta_disabled_auth';");
 once("try{const a=JSON.parse(session.getItem(authKey)||'null');if(a&&a.u&&/^[0-9a-f-]{36}$/i.test(a.u.id))uid=a.u.id.toLowerCase()}catch(e){}","/* Every preview player is a local guest. */");
 once("const prefix='mr_beta_v2:'+uid+':';","const prefix='mr_guest_beta12:'+uid+':';");
 once('const accWeb=()=>/^https?:$/.test(location.protocol);','const accWeb=()=>false;');
 once('async function accFetch(path,opt,noAuth){','async function accFetch(path,opt,noAuth){throw Error("Nuvem desativada neste beta");');
 replaceRange('async function accBoot(){','accBoot();',`
async function accBoot(){
 try{if(/access_token|refresh_token|error_description/.test(location.hash))history.replaceState(null,'',location.pathname+location.search)}catch(e){}
}
async function accAuto(){}
async function accAct(){ACC.m=${JSON.stringify(notice)};render()}
function accHtml(){return '<div class="mt-c"><div class="mt-i"><b>Modo convidado · Beta 22.0</b><small>Progresso salvo apenas neste navegador. Use a exportação de save se quiser guardar uma cópia. Login e nuvem estão desativados.</small></div></div>'}
`);
 once('async function rpc(fn,args,anon){','async function rpc(fn,args,anon){throw Error("Serviços online desativados neste beta");');
 replaceRange('function netLib(){','function bcJoin(', "function netLib(){return Promise.reject(Error('Multiplayer desativado neste beta'))}\n");
 // The original account invitation is not applicable. A simple guest onboarding
 // keeps nickname editing but does not advertise or invoke external login.
 replaceRange(' function main(d){const first=!seen();',' function show(){',` function main(d){
 d.innerHTML='<div class="askp"><div class="askt">Monster Realms · Beta 21</div><div class="asks">Teste as batalhas em modo convidado. O progresso fica somente neste navegador.</div><label class="askl">Seu nick</label><input id="asknick" maxlength="14" placeholder="Seu nick"><button class="askg" data-a="n">Começar a testar</button></div>';
 d.querySelector('#asknick').value=PF.nick||'';
 d.querySelector('[data-a=n]').onclick=()=>{saveNick(d);mark();close(d)};
 }
`);
 once("if(back||ACC.u||(typeof G!=='undefined'&&G&&G.online))return;","if(seen()||back||ACC.u||(typeof G!=='undefined'&&G&&G.online))return;");
 once("setTimeout(()=>{if(!ACC.u)show()},400)","setTimeout(()=>{if(!ACC.u&&!seen()&&typeof scr!=='undefined'&&scr!=='game')show()},400)");
 // Keep guest profile controls accurate when the whole page is reachable.
 once('<button class="rk2-btn sm alt" data-k="rank">🏆 Ver ranking</button>', '');
 once('Entre com sua conta Google para salvar o progresso, ter ID de jogador e aparecer no ranking.</span><button class="rk2-btn" data-k="cfg">⚙️ Entrar com Google</button>', 'Seu progresso fica neste navegador. Login e ranking online estão desativados nesta beta.</span>');
 once("${d.online?'Online agora':'Offline'} · ID <b style=\"color:#ffe9a8\">#${d.code}</b>", 'Modo convidado');
 once('<title>Monster Realms — Foundation Rebuild</title>','<title>'+label+'</title>');
 once('</body>',`<script>(function(){
 const before=act;
 act=function(k,i){
  if(/^(rank|rk[csqt p]|onl.*|acc.*|soc|soroom|fradd|frid|frok|frno|frrm|csend)$/.test(k)){
   alert(${JSON.stringify(notice)});return;
  }
  return before.apply(this,arguments);
 };
})();</script></body>`.replace('rk[csqt p]','rk[csqtp]'));
 for(const forbidden of ['ftzlgvnrymvvynlgmooi','disabledbeta.supabase.co','guest-preview.invalid','sb_publishable_disabled','https://cdn.jsdelivr.net/npm/@supabase'])if(html.includes(forbidden))throw Error('Referência externa não permitida: '+forbidden);
 if(experience){html=require('./experience.cjs').patchExperience(html);html=require('./polish14.cjs').patchPolish(html,{tower});if(progression){html=require('./progression15.cjs').patchProgression(html);if(refinement){html=require('./refinement151.cjs').patchRefinement(html);if(collection){html=require('./collection16.cjs').patchCollection(html);html=require('./responsive16.cjs').patchResponsive(html);if(visuals)html=require('./visual161.cjs').patchVisual(html);if(campaign){html=require('./campaign17.cjs').patchCampaign(html);if(visuals)html=require('./ascension.cjs').patchAscension(html);}}}}}validate(html);return html;
}
function createGuestDist(raw,out,assets=root,options){
 const source=guestHTML(raw,options);
 const {html,files,bytes}=require('./assets161.cjs').extractAssets(source,out);
 fs.mkdirSync(out,{recursive:true});
 fs.writeFileSync(path.join(out,'index.html'),html,'utf8');
 fs.writeFileSync(path.join(out,'index.html.gz'),zlib.gzipSync(html,{level:6}));
 fs.writeFileSync(path.join(out,'index.html.br'),zlib.brotliCompressSync(html,{params:{[zlib.constants.BROTLI_PARAM_QUALITY]:5}}));
 for(const f of ['icon-192.png','icon-512.png','apple-touch-icon.png'])if(fs.existsSync(path.join(assets,f)))fs.copyFileSync(path.join(assets,f),path.join(out,f));
 const manifest={name:label,short_name:'MR Beta 22.0',start_url:'/',scope:'/',display:'standalone',background_color:'#120c28',theme_color:'#120c28',icons:[192,512].filter(n=>fs.existsSync(path.join(out,'icon-'+n+'.png'))).map(n=>({src:'/icon-'+n+'.png',sizes:n+'x'+n,type:'image/png'}))};
 fs.writeFileSync(path.join(out,'manifest.webmanifest'),JSON.stringify(manifest));
 fs.writeFileSync(path.join(out,'privacidade.html'),'<!doctype html><html lang="pt-BR"><meta charset="utf-8"><title>Privacidade — Monster Realms Beta 22</title><body><h1>Privacidade do beta</h1><p>O progresso e o nick ficam no navegador. No VS por código, o servidor processa apenas a sala, o elemento e as jogadas na memória temporária do serviço beta. As salas expiram em até 45 minutos. Não envie seu código a desconhecidos. Não há login, conta, sincronização de progresso ou partidas online neste ambiente. O provedor de hospedagem pode processar metadados técnicos das requisições para entregar o site.</p><p><a href="/">Voltar ao jogo</a></p></body></html>');
 console.log('Guest beta built; HTML bytes:',Buffer.byteLength(html),'(gzip:',fs.statSync(path.join(out,'index.html.gz')).size,', br:',fs.statSync(path.join(out,'index.html.br')).size,') · media:',files,'files /',bytes,'bytes');
}
if(require.main===module)createGuestDist(fs.readFileSync(path.join(root,'index.html'),'utf8'),path.join(root,'guest-dist'));
module.exports={guestHTML,createGuestDist,notice};

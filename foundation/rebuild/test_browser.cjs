'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium,webkit,devices}=require('playwright');
const {configure}=require('./build.cjs');
const root=path.resolve(__dirname,'../..');
const raw=fs.readFileSync(path.join(root,'index.html'),'utf8');
const backend='https://examplebeta.supabase.co';
const ids={A:'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',B:'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'};
const mime={'icon-192.png':'image/png','apple-touch-icon.png':'image/png','icon-512.png':'image/png','manifest.webmanifest':'application/manifest+json'};
const clone=v=>JSON.parse(JSON.stringify(v));
const date=()=>new Date().toISOString();
async function main(){
 let html,playtestHtml,origin;
 const server=http.createServer((req,res)=>{
  const pathname=new URL(req.url,'http://localhost').pathname;
  if(pathname==='/'||pathname==='/playtest'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});res.end(pathname==='/playtest'?playtestHtml:html);return}
  const name=pathname.slice(1);
  if(Object.hasOwn(mime,name)&&fs.existsSync(path.join(root,name))){res.writeHead(200,{'Content-Type':mime[name]});fs.createReadStream(path.join(root,name)).pipe(res);return}
  res.writeHead(404);res.end();
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 try{
  origin='http://127.0.0.1:'+server.address().port;
  html=configure(raw,backend,'sb_publishable_test',origin);
  // Only the isolated playtest route skips animation delays, not game rules.
  const delay='const sleep=ms=>new Promise(r=>{';assert.equal(html.split(delay).length,2);
  playtestHtml=html.replace(delay,'const sleep=ms=>Promise.resolve();const mrOriginalSleep=ms=>new Promise(r=>{');
  const chosen=process.argv[2];
  for(const [name,engine,options] of [
   ['chromium',chromium,{viewport:{width:1280,height:800}}],
   ['webkit',webkit,devices['iPhone 13']]
  ]){
   if(chosen&&chosen!==name)continue;
   await run(name,engine,options,origin);
  }
 }finally{await new Promise(resolve=>server.close(resolve))}
}
async function run(name,engine,options,origin){
 const browser=await engine.launch({headless:true,...(name==='chromium'?{args:['--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader']}:{})});
 try{
  const context=await browser.newContext({...options,serviceWorkers:'block'});
  const page=await context.newPage();page.setDefaultTimeout(20000);page.setDefaultNavigationTimeout(45000);
  const cloud=new Map(),history=new Map(),calls=[],errors=[];let dropNextSaveResponse=false;
  page.on('pageerror',e=>errors.push(e.message));
  await context.route('**/*',async route=>{
   const req=route.request(),url=new URL(req.url());
   if(url.origin===origin)return route.continue();
   if(url.origin!==backend)return route.abort();
   const headers={'access-control-allow-origin':origin,'access-control-allow-headers':'authorization, apikey, content-type, prefer','access-control-allow-methods':'GET, POST, OPTIONS'};
   if(req.method()==='OPTIONS')return route.fulfill({status:204,headers,body:''});
   const user=(req.headers().authorization||'').replace('Bearer fake-','');
   const body=req.postData()?JSON.parse(req.postData()):{};
   const p=url.pathname;
   calls.push({user,p,body});
   let result=null,status=200;
   if(!ids[user]){status=401;result={message:'invalid test token'}}
   else if(p==='/auth/v1/user')result={id:ids[user],email:user+'@example.invalid',user_metadata:{full_name:'Teste '+user}};
   else if(p==='/auth/v1/logout')result={};
   else if(p.endsWith('/mr_load_progress'))result=cloud.get(user)||null;
   else if(p.endsWith('/mr_save_progress')){
    const old=cloud.get(user),revision=old?.revision||0;
    if(old&&JSON.stringify(old.data)===JSON.stringify(body.p_data)&&[revision,revision-1].includes(body.p_expected))result={ok:true,revision,updated_at:old.updated_at};
    else if(body.p_expected!==revision)result={ok:false,conflict:true,revision};
    else{
     if(old){const h=history.get(user)||[];h.push(clone(old));history.set(user,h)}
     const row={revision:revision+1,data:clone(body.p_data),updated_at:date()};
     cloud.set(user,row);result={ok:true,revision:row.revision,updated_at:row.updated_at};
     if(dropNextSaveResponse){dropNextSaveResponse=false;return route.abort('failed')}
    }
   }else if(p.endsWith('/mr_progress_history'))result=(history.get(user)||[]).map(({revision,updated_at})=>({revision,updated_at}));
   else if(p.endsWith('/mr_progress_version'))result=(history.get(user)||[]).find(x=>x.revision===body.p_revision)||null;
   else if(p.endsWith('/mr_me'))result={id:ids[user],nick:'Teste '+user,code:'TEST'+user};
   else if(p.endsWith('/mr_friends_list'))result={list:[],me:{id:ids[user],nick:'Teste '+user}};
   else {status=404;result={message:'not implemented by mock'}}
   return route.fulfill({status,headers,contentType:'application/json',body:JSON.stringify(result)});
  });
  const ready=async()=>{
   await page.waitForFunction(()=>typeof ACC!=='undefined'&&typeof MRStorage!=='undefined'&&document.readyState==='complete'&&!!document.querySelector('#app')?.childElementCount);
   const intro=page.locator('#intro');
   if(await intro.isVisible()){
    const skip=page.getByRole('button',{name:'Pular abertura'});
    await skip.click();
    await intro.waitFor({state:'hidden'});
   }
  };
  const settings=async()=>{await page.evaluate(()=>{scr='cfg';render()});await page.locator('#app').getByText('Configurações',{exact:true}).waitFor({state:'visible'})};
  const state=()=>page.evaluate(()=>({owner:MRStorage.owner,nick:PF.nick||'',rev:ACC.rev,uid:ACC.u?.id||null,su:ACC.su,conflict:ACC.cl?.rev||null}));
  const click=async k=>page.locator('button[data-k="'+k+'"]').click();
  const saves=()=>calls.filter(x=>x.p.endsWith('/mr_save_progress'));
  const login=async user=>{
   await page.goto(origin+'/?login='+user+'#access_token=fake-'+user+'&refresh_token=fake-refresh&expires_in=3600');
   await page.waitForFunction(id=>typeof MRStorage!=='undefined'&&typeof ACC!=='undefined'&&MRStorage.owner===id&&ACC.u?.id===id&&document.readyState==='complete',ids[user]);
   await page.waitForFunction(()=>typeof ACC!=='undefined'&&/Conta conectada|Escolha o progresso/.test(ACC.m));
   await ready();
  };
  await page.goto(origin);await ready();
  assert.equal((await state()).owner,'guest');
  await page.evaluate(()=>{PF.nick='Convidado';if(!pfSave())throw Error('guest write failed')});
  await page.reload();await ready();assert.equal((await state()).nick,'Convidado');
  // Use the real settings button and reload to check local persistence.
  await settings();
  const difficulty=page.locator('button[data-k="mrDifficulty"]');
  assert.equal((await difficulty.textContent()).trim(),'Normal');
  await difficulty.click();assert.equal((await difficulty.textContent()).trim(),'Veterano');
  await page.reload();await ready();await settings();
  assert.equal((await difficulty.textContent()).trim(),'Veterano');
  await difficulty.click();assert.equal((await difficulty.textContent()).trim(),'Aprendiz');
  await difficulty.click();assert.equal((await difficulty.textContent()).trim(),'Normal');
  // Actual catalog, settings persistence and free-solo isolation.
  const style=page.locator('button[data-k="mrStyle"]');
  assert.equal((await style.textContent()).trim(),'Aleatório');
  await style.click();assert.equal((await style.textContent()).trim(),'Agressivo');
  await page.reload();await ready();await settings();
  assert.equal((await style.textContent()).trim(),'Agressivo');
  const decks=await page.evaluate(()=>{
   const all=Object.keys(MR_GUARDIANS).map(k=>{
    const deck=mrDeckFor(k,DPRE,C,CHS),counts={};deck.forEach(id=>counts[id]=(counts[id]||0)+1);
    return deck.length===30&&Object.keys(counts).every(id=>C[id]&&DPRE[CHS[k].el][id]&&counts[id]<=3);
   });
   init(false);const solo=G.mrStyle==='aggro'&&OPP==='f'&&G.p[1].tot===30;
   const shown=tossHtml().includes('Agressivo');
   init(true);const tutorial=G.mrStyle===null;
   scr='cfg';render();return {all:all.every(Boolean),solo,shown,tutorial};
  });
  assert.deepEqual(decks,{all:true,solo:true,shown:true,tutorial:true});
  await page.evaluate(()=>{PF.aiStyle='random';pfSave();render()});

  // Exercise the real attack calculation and rendered feedback in solo only.
  const feedback=await page.evaluate(()=>{
   PF.efx=1;init(false);G.toss=null;busy=false;G.tc=5;G.t=0;
   const m=mk('cin'),t=mk('gla');m.sleep=false;t.sleep=false;t.hp=100;t.mh=100;
   G.p[0].f=[m];G.p[1].f=[t];render();
   const expected=Math.max(1,Math.floor(atk(m)*mult(C[m.id].e,C[t.id].e))-guard(t));
   attack(0,m,{s:1,m:t});render();
   const panel=document.getElementById('mrBattleCue'),visible=!!panel,actual=G.mrFeedback?.detail||'';
   const width=panel?.getBoundingClientRect().width||0,stageWidth=document.querySelector('.bd.map .sw').getBoundingClientRect().width;
   const layer=document.querySelector('.mr-cinematics'),attackFx=!!layer?.querySelector('[data-kind="attack"]'),damageFx=!!layer?.querySelector('[data-kind="damage"]'),
    noninteractive=layer&&getComputedStyle(layer).pointerEvents==='none';
   G.mrCine=[];heal({s:1,m:t},2);render();
   const healFx=!!document.querySelector('.mr-cinematics [data-kind="heal"]');
   G.mrCine=[];const p=G.p[0];p.hp=HPMAX-5;p.ess=8;p.hand.push('luz');cast(0,p.hand.length-1,{s:0,m:null});render();
   const spellFx=!!document.querySelector('.mr-cinematics [data-kind="spell"]');
   G.mrCine=[];p.ess=8;p.hand.push('fag');summon(0,p.hand.length-1,false);render();
   const summonFx=!!document.querySelector('.mr-cinematics [data-kind="summon"]');
   G.mrCine=[];t.def=true;t.hp=0;clean();render();
   const fallFx=!!document.querySelector('.mr-cinematics [data-kind="fall"]');
   PF.efx=0;render();const hidden=!document.getElementById('mrBattleCue')&&!document.querySelector('.mr-cinematics');PF.efx=1;
   init(true);const isolated=!document.getElementById('mrBattleCue')&&!document.querySelector('.mr-cinematics')&&!G.mrCine;
   scr='lobby';render();return {expected,actual,visible,fits:width<=stageWidth,hidden,isolated,attackFx,damageFx,noninteractive,healFx,spellFx,summonFx,fallFx};
  });
  assert.equal(feedback.visible,true);assert.ok(feedback.actual.includes('−'+feedback.expected+' HP'));
  assert.equal(feedback.fits,true);assert.equal(feedback.hidden,true);assert.equal(feedback.isolated,true);
  for(const key of ['attackFx','damageFx','noninteractive','healFx','spellFx','summonFx','fallFx'])assert.equal(feedback[key],true,key);
  await page.emulateMedia({reducedMotion:'reduce'});
  const reduced=await page.evaluate(()=>{
   init(false);G.toss=null;busy=false;G.tc=5;mrCineEvent('skill',0,null,'F');render();
   const absent=!G.mrCine&&!document.querySelector('.mr-cinematics');scr='lobby';render();return absent;
  });
  assert.equal(reduced,true);await page.emulateMedia({reducedMotion:'no-preference'});

  // Exercise five arena palettes, skin preservation, reactive light and mobile quality.
  const arena=await page.evaluate(()=>{
   const saved={arn:ARN,gq:PF.gq,efx:PF.efx,rsk:PF.rsk};
   try{
    PF.efx=1;PF.gq=2;PF.rsk={...(PF.rsk||{}),campo:null};init(false);G.toss=null;busy=false;G.tc=5;
    const themes=[0,1,2,3,4].map(i=>{ARN=i;render();return document.querySelector('#stage>.mr-arena-ambience')?.dataset.theme});
    mrCineEvent('spell',0,null,'I');render();
    const reaction=!!document.querySelector('.mr-arena-reaction'),noninteractive=getComputedStyle(document.querySelector('.mr-arena-ambience')).pointerEvents==='none';
    const k=Object.keys(SKFIELD).find(k=>SKFIELD[k]&&RSK.campo[k]);if(k==null)throw Error('No existing field skin');
    PF.rsk.campo=k;PF.gq=0;render();
    const skin=duelBg().includes(bu(SKFIELD[k]));
    const staticMode=!mrArenaMotion(G)&&!document.querySelector('.mr-arena-reaction')&&!!document.querySelector('.mr-arena-ambience');
    const cap=mrArenaDensity({gq:3},400);
    PF.efx=0;render();const disabled=!document.querySelector('.mr-arena-ambience');
    return {themes,reaction,noninteractive,skin,staticMode,cap,disabled};
   }finally{ARN=saved.arn;PF.gq=saved.gq;PF.efx=saved.efx;PF.rsk=saved.rsk;scr='lobby';render()}
  });
  assert.deepEqual(arena.themes,['fire','ice','storm','abyss','light']);
  for(const k of ['reaction','noninteractive','skin','staticMode','disabled'])assert.equal(arena[k],true,k);
  assert.equal(arena.cap,.62);
  await page.emulateMedia({reducedMotion:'reduce'});
  const arenaReduced=await page.evaluate(()=>{
   const old=PF.gq;PF.gq=3;init(false);G.toss=null;busy=false;G.tc=5;render();
   return {static:!mrArenaMotion(G),noReaction:!document.querySelector('.mr-arena-reaction'),old};
  });
  assert.equal(arenaReduced.static,true);assert.equal(arenaReduced.noReaction,true);
  await page.waitForFunction(()=>!document.getElementById('ffx'));
  await page.evaluate(old=>{PF.gq=old;scr='lobby';render()},arenaReduced.old);
  await page.emulateMedia({reducedMotion:'no-preference'});
  // Real game engine: start the AI turn, reject a repeated request, then
  // restart before its initial delay completes. The replacement must not gain
  // energy, cards or an extra turn from the abandoned match.
  const battle=await page.evaluate(async()=>{
   init(true);const abandoned=G;
   const first=endTurn(),turnAfterFirst=G.tc;
   await endTurn();const duplicateRejected=G.tc===turnAfterFirst;
   init(true);const fresh=G,before=[G.tc,G.t,G.p[0].ess,G.p[1].hand.length,busy];
   await first;
   const after=[G.tc,G.t,G.p[0].ess,G.p[1].hand.length,busy];
   const same=G===fresh&&G!==abandoned;
   G.guide=null;scr='lobby';render();
   return {duplicateRejected,same,before,after};
  });
  assert.equal(battle.duplicateRejected,true);assert.equal(battle.same,true);assert.deepEqual(battle.after,battle.before);
  // Actual browser: the coin animation must not advance while paused.
  const pausedToss=await page.evaluate(async()=>{
   init(true);G.guide=null;G.toss={st:'call',caller:0,call:'cara',res:null,win:null};
   const flip=tossFlip();togglePause();
   await new Promise(resolve=>setTimeout(resolve,1900));
   const paused=G.toss.st;togglePause();await flip;
   const resumed=G.toss.st;scr='lobby';render();return {paused,resumed};
  });
  assert.deepEqual(pausedToss,{paused:'flip',resumed:'res'});
  // Invalid reward requests must not change the local economy.
  const claims=await page.evaluate(()=>{
   scr='lvl';PF.cx=PF.cx||{};PF.cx[CHR]=lvNeed(1,0);PF.wx=lvNeed(1,1);
   PF.lcl={};PF.wl={};const before=PF.c;
   for(const level of [0,1,-1,2.5,NaN,999]){metaAct('lclaim',level);metaAct('wclaim',level)}
   const invalid=PF.c-before;metaAct('lclaim',2);metaAct('wclaim',2);
   const valid=PF.c-before;metaAct('lclaim',2);metaAct('wclaim',2);
   const repeated=PF.c-before;const expected=cRew(2).coins+wRew(2).coins+wRew(2).bonus;
   scr='lobby';render();return {invalid,valid,repeated,expected};
  });
  assert.equal(claims.invalid,0);assert.equal(claims.valid,claims.expected);assert.equal(claims.repeated,claims.expected);
  await login('A');assert.notEqual((await state()).nick,'Convidado');assert.equal(saves().length,0);
  await settings();await page.evaluate(()=>{PF.nick='Jogador A'});
  dropNextSaveResponse=true;
  await click('accPut');await page.waitForFunction(()=>!ACC.busy&&ACC.rev===0);
  assert.equal(cloud.get('A').revision,1,'server committed despite the lost response');
  await click('accPut');await page.waitForFunction(()=>ACC.rev===1&&!ACC.busy);
  assert.equal(saves().length,2);assert.equal(cloud.get('A').revision,1);assert.equal((history.get('A')||[]).length,0);
  assert.equal(JSON.parse(cloud.get('A').data.ls.mr_pf1).nick,'Jogador A');
  assert.equal(cloud.get('A').data.ls.mr_auth,undefined);
  // Force the real browser Storage API to reject a write. No stale upload is permitted.
  await page.evaluate(()=>{window.__mrSet=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k.endsWith(':mr_pf1'))throw new DOMException('test quota','QuotaExceededError');return window.__mrSet.call(this,k,v)};PF.nick='SemEspaco'});
  await click('accPut');await page.waitForFunction(()=>!ACC.busy&&ACC.m.includes('Nenhum progresso foi enviado'));
  assert.equal(saves().length,2);assert.equal(cloud.get('A').revision,1);
  await page.evaluate(()=>{Storage.prototype.setItem=window.__mrSet;delete window.__mrSet;PF.nick='Local Novo';pfSave()});
  // Another device commits revision 2. Our stale write cannot overwrite it.
  const previous=clone(cloud.get('A'));history.set('A',[previous]);
  const remote=clone(previous);remote.revision=2;remote.updated_at=date();
  const profile=JSON.parse(remote.data.ls.mr_pf1);profile.nick='Nuvem Nova';remote.data.ls.mr_pf1=JSON.stringify(profile);
  cloud.set('A',remote);
  await click('accPut');await page.waitForFunction(()=>!ACC.busy&&ACC.cl?.rev===2);
  assert.equal((await state()).nick,'Local Novo');assert.equal((await state()).su,'');
  assert.equal(cloud.get('A').revision,2);
  await page.locator('button[data-k="accOut"]').waitFor({state:'visible'});
  await click('accUse');await page.waitForFunction(()=>typeof ACC!=='undefined'&&ACC.rev===2&&typeof PF!=='undefined'&&PF.nick==='Nuvem Nova'&&document.readyState==='complete');
  await ready();await settings();await click('accHistory');await page.getByRole('dialog',{name:'Histórico de progresso'}).waitFor({state:'visible'});
  await page.getByLabel('Versão anterior').selectOption('1');
  page.once('dialog',d=>d.accept());await page.getByRole('button',{name:'Recuperar versão'}).click();
  await page.waitForFunction(()=>typeof ACC!=='undefined'&&ACC.rev===3&&typeof PF!=='undefined'&&PF.nick==='Jogador A'&&document.readyState==='complete');
  assert.equal(cloud.get('A').revision,3);
  await ready();await settings();await click('accOut');
  await page.waitForFunction(()=>typeof MRStorage!=='undefined'&&MRStorage.owner==='guest'&&typeof PF!=='undefined'&&PF.nick==='Convidado'&&document.readyState==='complete');
  await login('B');assert.notEqual((await state()).nick,'Jogador A');assert.equal(cloud.has('B'),false);
  await settings();await page.evaluate(()=>{PF.nick='Jogador B'});await click('accPut');
  await page.waitForFunction(()=>ACC.rev===1&&!ACC.busy);
  assert.equal(JSON.parse(cloud.get('B').data.ls.mr_pf1).nick,'Jogador B');
  assert.equal(JSON.parse(cloud.get('A').data.ls.mr_pf1).nick,'Jogador A');

  // Full automated matches on the real engine with seeded draws and legal actions.
  // Use the guest profile and a separate test-only route; no cloud writes.
  await settings();await click('accOut');
  await page.waitForFunction(()=>typeof MRStorage!=='undefined'&&MRStorage.owner==='guest'&&document.readyState==='complete');
  await page.goto(origin+'/playtest');await ready();assert.equal((await state()).owner,'guest');const playtestSaves=saves().length;
  // Run the actual game logic, omitting UI repaint and artificial animation waits
  // during simulation. Restore the normal renderer to check the final result UI.
  const results=await page.evaluate(async()=>{
   const check=(ok,msg)=>{if(!ok)throw Error(msg+' ['+PF.aiDifficulty+' turn '+(G?.tc||0)+']')};
   const originalRender=render,random=Math.random,rows=[];
   PF.efx=0;PF.gq=0;PF.vm=0;PF.vs=0;SM=2;TOW.on=false;RANK=null;
   const xp=()=>({guardian:(PF.cx||{})[CHR]||0,world:PF.wx||0});
   const stats=()=>({coins:PF.c,play:PF.st.play||0,win:PF.st.win||0,...xp()});
   const invariants=()=>{
    for(const p of G.p){
     check(Number.isFinite(p.hp)&&Number.isFinite(p.ess)&&p.ess>=0,'invalid HP/essence');
     check(p.f.length<=4&&p.hand.length<=8,'field/hand limit');
     check(p.f.every(m=>C[m.id]&&Number.isFinite(m.hp)&&m.hp>0),'invalid field monster');
     check(p.hand.every(id=>!!C[id])&&p.deck.every(id=>!!C[id]),'invalid card');
    }
   };
   try{
    render=()=>{};
    for(const [difficulty,style,seed] of [['easy','aggro',11],['easy','control',53],['normal','balanced',29],['normal','elemental',71],['hard','guardian',37],['hard','boss',91]]){
     let n=seed;Math.random=()=>{n=(1664525*n+1013904223)>>>0;return n/4294967296};
     PF.aiDifficulty=difficulty;PF.aiStyle=style;
     const before=stats(),c=lvInfo(before.guardian,CHR_MAX,0),w=lvInfo(before.world,WORLD_MAX,1);
     init(false);check(G.mrDifficulty===difficulty,'wrong difficulty');
     // The human side calls the coin; actual tossFlip/tossGo determine the starter.
     G.toss.caller=0;G.toss.call='cara';await tossFlip();check(G.toss.st==='res','coin not resolved');await tossGo();
     const first=G.tc;let cycles=0,played=0,attacks=0;
     while(!G.over&&cycles++<120){
      check(G.t===0&&!busy&&!G.toss,'player turn not restored');invariants();
      const p=G.p[0],e=G.p[1];
      // Play legal affordable monsters/spells; targeted spells use vt().
      for(let k=0;k<8&&!G.over;k++){
       const choices=p.hand.map((id,i)=>({id,i,c:C[id]})).filter(x=>x.c.c<=p.ess&&(x.c.t==='m'?p.f.length<4:!need(x.id)||vt(0,x.id).length>0));
       if(!choices.length)break;
       choices.sort((a,b)=>(b.c.t==='m'?10+b.c.a+b.c.h*.2:b.c.c)-(a.c.t==='m'?10+a.c.a+a.c.h*.2:a.c.c));
       const x=choices[0];
       if(x.c.t==='m')summon(0,x.i,false);
       else{
        const targets=need(x.id)?vt(0,x.id):[];
        const target=targets.find(t=>t.s===1&&t.m)||targets.find(t=>t.s===0&&t.m&&t.m.hp<t.m.mh)||targets[0]||null;
        cast(0,x.i,target);
       }
       played++;invariants();
      }
      if(!G.over&&e.f.length>=2&&AU[0][0]<2){useAb();invariants()}
      for(const m of [...p.f]){
       if(G.over)break;
       if(!p.f.includes(m)||!ready(m)||m.stuck||m.def)continue;
       const target=e.f.filter(t=>!t.veil).sort((a,b)=>a.hp-b.hp)[0];
       if(!target&&!canHitG(0))continue;
       attack(0,m,{s:1,m:target||null});attacks++;invariants();
      }
      if(!G.over){const tc=G.tc;await endTurn();check(G.tc>tc,'turn did not advance')}
     }
     check(['win','lose'].includes(G.over),'duel did not finish');
     check(G.mrStatsDone&&G.mrResult&&played>0,'result not settled or no cards played');
     const after=stats(),won=G.over==='win',pct=won?{easy:20,normal:25,hard:35}[difficulty]:10,coins=won?{easy:8,normal:10,hard:15}[difficulty]:0;
     const gx=Math.max(1,Math.round((c.need||lvNeed(c.L,0))*pct/100)),wx=Math.max(1,Math.round((w.need||lvNeed(w.L,1))*pct/100));
     check(after.coins-before.coins===coins&&after.play-before.play===1&&after.win-before.win===(won?1:0),'wrong settlement');
     check(after.guardian-before.guardian===gx&&after.world-before.world===wx,'incorrect XP');
     check(G.mrResult.guardianXp===gx&&G.mrResult.worldXp===wx&&G.mrResult.turns===G.tc,'wrong debrief');
     const stored=JSON.parse(MRStorage.getItem(PFK));
     check(!!stored,'missing namespaced progress');
     check(stored.c===after.coins&&stored.cx[CHR]===after.guardian&&stored.wx===after.world&&stored.st.play===after.play,'progress not saved');
     const ending=G.over;endStats();clean();check(JSON.stringify(stats())===JSON.stringify(after)&&G.over===ending,'repeated settlement');
     rows.push({difficulty,style,seed,result:ending,turns:G.tc,first,played,attacks,coins,gx,wx});
    }
   }finally{Math.random=random;render=originalRender}
   render();return rows;
  });
  assert.equal(results.length,6);assert.ok(results.every(r=>r.turns>0&&r.played>0));
  await page.getByText(/Guardião: \+\d+ XP · Mundo: \+\d+ XP · Turnos: \d+/).waitFor({state:'visible'});
  // Actual generated card and guardian tooltip show the match-local numbers.
  const balanced=await page.evaluate(()=>{
   const difficulty=G.mrDifficulty,chr=CHR;const duel=mrBalanceCard('nr4').g;
   const card=cardH('nr4',null,'','').includes('GD 2');
   CHR='r';const oldToss=G.toss;G.toss={st:'call',caller:0};const tip=tossHtml().includes('Carapaça: 1 ativação por turno.');G.toss=oldToss;CHR=chr;
   G.mrDifficulty=null;const base=mrBalanceCard('nr4').g;G.mrDifficulty=difficulty;
   return {duel,card,tip,base,unchanged:C.nr4.g};
  });
  assert.deepEqual(balanced,{duel:2,card:true,tip:true,base:4,unchanged:4});
  console.log(name+' full seeded matches: '+JSON.stringify(results));
  const endProfile=()=>page.evaluate(()=>({coins:PF.c,cx:PF.cx,wx:PF.wx,play:PF.st.play,win:PF.st.win||0}));
  const beforeReload=await endProfile();await page.reload();await ready();assert.deepEqual(await endProfile(),beforeReload,'guest playtest rewards must survive reload');
  assert.equal(saves().length,playtestSaves,'guest playtest must not write cloud progress');
  assert.deepEqual(errors,[],'Unhandled browser errors in '+name);
  console.log(name+': guest persistence, OAuth callback (mock), explicit save, storage failure, conflict, history restore, logout and account isolation passed');
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});

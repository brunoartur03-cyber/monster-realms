'use strict';
const {waitGuestView}=require('./wait_guest_view.cjs');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {createGuestDist}=require('./guest-beta.cjs'),{createServer}=require('./guest-server.cjs');
async function main(){
 const raw=fs.readFileSync(path.join(__dirname,'../../index.html'),'utf8');
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'mrguestbrowser12-'));
 let server,browser;
 try{
  createGuestDist(raw,dir);server=createServer(dir);await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const origin='http://127.0.0.1:'+server.address().port;
  browser=await chromium.launch({headless:true,args:['--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const context=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true,serviceWorkers:'block'});
  const page=await context.newPage(),errors=[],external=[];
  page.on('pageerror',e=>errors.push(e.message));
  await context.route('**/*',r=>{const url=new URL(r.request().url());if(url.origin===origin)return r.continue();external.push(url.origin);return r.abort()});
  await page.goto(origin,{waitUntil:'load',timeout:60000});
  await waitGuestView(page,()=>typeof mrPerfHub!=='undefined'&&document.querySelector('#app')?.childElementCount,45000);
  await page.getByRole('button',{name:'Começar a testar'}).click({timeout:10000});
  const progression=await page.evaluate(()=>{
   const ratios=Object.values(DPRE).map(d=>Object.entries(d).reduce((a,[id,n])=>{a[C[id].t==='m'?0:1]+=n;return a},[0,0]));
   PF.tutd=1;PF.gq=1;PF.c=300;const id='cin';scr='shop';render();
   const bought=mr15Buy(id),duplicate=mr15Buy(id),coins=PF.c;
   PF.cx=PF.cx||{};PF.cx[CHR]=Array.from({length:4},(_,i)=>lvNeed(i+1,0)).reduce((a,b)=>a+b,0);
   const tier=mr15Tier(),reward=mr15Reward(5);scr='lvl';metaAct('lclaim',5);const rewardGranted=!!PF.own[reward];
   G={p:[newPl(['cin']),newPl(['gla'])],t:0,tc:1,mrTower:true,mrDifficulty:'normal',over:false};scr='game';G.p[0].hand=['cin'];G.p[0].ess=8;G.p[0].max=8;
   const eligible=mr15Enabled();const base=mk(id).hp;SM=2;PF.efx=0;summon(0,0,false);const hp=G.p[0].f[0].mh;G.mrTower=false;const solo=mr15Enabled();scr='lobby';render();
   return {ratios,bought,duplicate,coins,tier,rewardGranted,eligible,hp,base,solo,adv:mult('F','I'),weak:mult('I','F')};
  });
  assert.ok(progression.ratios.every(x=>x[0]===20&&x[1]===10));assert.equal(progression.bought,true);assert.equal(progression.duplicate,false);assert.equal(progression.coins,200);assert.equal(progression.tier,1);assert.equal(progression.rewardGranted,true);assert.equal(progression.eligible,true);assert.equal(progression.hp,progression.base+2);assert.equal(progression.solo,false);assert.equal(progression.adv,1.05);assert.equal(progression.weak,1);
  const calibration=await page.evaluate(()=>{
   G={p:[newPl(['cin']),newPl(['gla'])],t:0,tc:4,over:false};scr='game';
   const a=mk('cin'),b=mk('gla');G.p[0].f=[a];G.p[1].f=[b];
   G.p[0].mrElementCharge=19;
   const preview=mr151CombatDamage(a,b),afterPreview=G.p[0].mrElementCharge;
   const committed=mr151CombatDamage(a,b,true),afterCommit=G.p[0].mrElementCharge;
   const weak=mr151CombatDamage(b,a,true);
   const effective=mrBalanceCard('mr15f');
   return {preview,afterPreview,committed,afterCommit,expected:Math.max(1,atk(a)+Math.floor((atk(a)+19)/20)-guard(b)),weak,weakExpected:Math.max(1,atk(b)-guard(a)),rare:[effective.a,effective.g,effective.h]};
  });
  assert.equal(calibration.afterPreview,19);assert.equal(calibration.preview,calibration.expected);
  assert.equal(calibration.committed,calibration.preview);assert.notEqual(calibration.afterCommit,19);
  assert.equal(calibration.weak,calibration.weakExpected);assert.deepEqual(calibration.rare,[5,2,7]);
  const eligibility=await page.evaluate(()=>{
   const id=dks().find(id=>C[id].t==='m'&&DK[id]>=1),spell=dks().find(id=>C[id].t==='s'&&(DK[id]||0)<3);
   DK[id]--;DK[spell]=(DK[spell]||0)+1;const previous=JSON.stringify(DK);
   init(false);const blocked=scr==='deck',unchanged=JSON.stringify(DK)===previous;
   const fixed=recommendDeck(C,DK,dks(),DPRE[DEL]);const valid=legalDeck(C,fixed,dks());
   return {blocked,unchanged,valid};
  });
  assert.deepEqual(eligibility,{blocked:true,unchanged:true,valid:true});
  await page.getByRole('button',{name:'Ajustar para 20 / 10'}).click();
  assert.equal(await page.evaluate(()=>legalDeck(C,DK,dks())),true);
  assert.equal(await page.evaluate(()=>legalDeck(C,JSON.parse(MRStorage.getItem('mr_deck3_'+DEL)),dks())),true);
  const data=await page.evaluate(async()=>{
   PF.tutd=1;PF.gq=1;PF.gqa=0;PF.efx=1;SM=2;
   const guest=MRStorage.owner==='guest'&&!ACC.u&&!accWeb();
   let denied=false;try{await accFetch('/auth/v1/user')}catch(e){denied=true}
   let rpcDenied=false;try{await rpc('mr_me',{},true)}catch(e){rpcDenied=true}
   await accAuto();PF.nick='TesteBeta';const saved=pfSave();
   const isolated=Array.from({length:localStorage.length},(_,i)=>localStorage.key(i)).some(k=>k.startsWith('mr_guest_beta12:guest:'));
   init(false);G.toss=null;G.t=0;G.tc=5;busy=false;G.p[0].f=[mk('cin')];G.p[1].f=[mk('gla')];render();
   return {guest,denied,rpcDenied,saved,isolated};
  });
  assert.deepEqual(data,{guest:true,denied:true,rpcDenied:true,saved:true,isolated:true});
  await waitGuestView(page,()=>TH?.objs?.length===2&&document.querySelector('#stage')?.isConnected,30000);
  const battle=await page.evaluate(()=>({cards:G.p[0].f.length+G.p[1].f.length,turn:G.tc,quality:mrPerfQuality(),mode:G.mrDifficulty}));
  assert.equal(battle.cards,2);assert.equal(battle.turn,5);assert.equal(battle.quality,1);assert.ok(battle.mode);
  await page.locator('.mr14-inspect-toggle').click();
  await page.locator('.mr14-list button').first().click();
  await page.getByRole('dialog').waitFor();
  await page.locator('.mr14-dialog img').evaluate(img=>img.decode());
  await page.getByRole('button',{name:'Fechar detalhes'}).click();
  await page.locator('.mr14-inspect-toggle').click();
  const tower=await page.evaluate(()=>{TOW.on=true;TOW.f=2;TOW.p=1;init(false);return {tower:G.mrTower,dif:G.dif,hands:G.p.map(p=>p.hand.length),difficulty:G.mrDifficulty}});
  assert.equal(tower.tower,true);assert.deepEqual(tower.hands,[5,5]);
  assert.deepEqual([tower.dif.e,tower.dif.a,tower.dif.d],[0,0,0]);assert.equal(tower.difficulty,'normal');
  await page.reload({waitUntil:'load',timeout:60000});
  await waitGuestView(page,()=>typeof PF!=='undefined'&&PF.nick==='TesteBeta'&&document.querySelector('#app')?.childElementCount);
  assert.equal(await page.evaluate(()=>MRStorage.owner),'guest');assert.equal(await page.evaluate(()=>mr15Upgrade('cin')),1);
  assert.deepEqual(external,[]);assert.deepEqual(errors,[]);
  console.log('Guest beta mobile Chromium: PASS — real game, isolated local save, CSP and no external requests.');
  await context.close();
 }finally{if(browser)await browser.close();if(server)await new Promise(r=>server.close(r));fs.rmSync(dir,{recursive:true,force:true})}
}
main().catch(e=>{console.error(e);process.exitCode=1});


'use strict';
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
  await page.waitForFunction(()=>typeof mrPerfHub!=='undefined'&&document.querySelector('#app')?.childElementCount,{},{timeout:45000});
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
  await page.waitForFunction(()=>TH?.objs?.length===2&&document.querySelector('#stage')?.isConnected,{},{timeout:30000});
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
  await page.waitForFunction(()=>typeof PF!=='undefined'&&PF.nick==='TesteBeta'&&document.querySelector('#app')?.childElementCount);
  assert.equal(await page.evaluate(()=>MRStorage.owner),'guest');
  assert.deepEqual(external,[]);assert.deepEqual(errors,[]);
  console.log('Guest beta mobile Chromium: PASS — real game, isolated local save, CSP and no external requests.');
  await context.close();
 }finally{if(browser)await browser.close();if(server)await new Promise(r=>server.close(r));fs.rmSync(dir,{recursive:true,force:true})}
}
main().catch(e=>{console.error(e);process.exitCode=1});


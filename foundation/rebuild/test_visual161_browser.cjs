'use strict';
const {waitGuestView}=require('./wait_guest_view.cjs');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const {chromium}=require('playwright'),{createGuestDist}=require('./guest-beta.cjs'),{createServer}=require('./guest-server.cjs');
async function main(){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'mr161-'));let server,browser;
 try{
  createGuestDist(fs.readFileSync(path.join(__dirname,'../../index.html'),'utf8'),dir);
  server=createServer(dir);await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
  browser=await chromium.launch({headless:true,args:['--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const context=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true,serviceWorkers:'block'});
  const page=await context.newPage(),errors=[],outside=[],initial=[],failed=[];
  let startup=true;
  page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(startup)initial.push({url:r.url(),size:Number(r.headers()['content-length']||0),code:r.status()});if(r.status()>=400)failed.push(r.url()+' '+r.status())});
  await context.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():(outside.push(r.request().url()),r.abort()));
  await page.goto(origin,{waitUntil:'load',timeout:60000});await waitGuestView(page,()=>document.querySelector('#app')?.childElementCount);
  await page.waitForLoadState('networkidle');startup=false;
  assert.ok(!initial.some(r=>r.url.endsWith('.mp4')),'opening movie must not download automatically');
  assert.equal(await page.locator('#intro').count(),0);const transfer=initial.reduce((s,r)=>s+r.size,0);
  assert.ok(transfer<5_000_000,'initial transfer '+transfer);
  console.log('VISUAL161 FIRST LOAD '+JSON.stringify({transfer,requests:initial.length,document:initial.find(r=>r.url===origin+'/')?.size}));
  await page.getByRole('button',{name:'Começar a testar'}).click({timeout:10000});
  await page.evaluate(()=>{PF.tutd=1;SM=2;scr='lobby';render()});
  assert.equal(await page.locator('[data-k="soc"]').count(),0);
  const online=page.locator('.lrank');if(await online.count())assert.equal(await online.isEnabled(),false);
  await page.evaluate(()=>{scr='cfg';render()});await page.getByRole('button',{name:'Assistir'}).click();
  await page.getByRole('dialog',{name:'Abertura do Monster Realms'}).waitFor();
  await page.getByRole('button',{name:'Fechar abertura'}).click();assert.equal(await page.locator('#intro').count(),0);
  // Decode every new asset through the actual HTTP server, not only JSON headers.
  const art=await page.evaluate(async()=>{const ids=Object.keys(MR161_SPELL_ART);const results=await Promise.all(ids.map(async id=>{const img=new Image();img.src=mr14ArtURL(id);await img.decode();return [img.naturalWidth,img.naturalHeight]}));return {count:ids.length,min:Math.min(...results.flat())}});
  assert.equal(art.count,56);assert.ok(art.min>=300);
  const fallback=await page.evaluate(()=>{const a=SPR.cin,b=SPV.cin;try{SPR.cin={u:'data:,',r:1,h:2.6};SPV.cin={f:{u:'data:,',r:1},b:{u:MR161_SPELL_ART.mr16fchm,r:1}};const found=mr161Sprite('cin','f'),g=buildSpr('cin');const finite=Number.isFinite(g.userData.H)&&Number.isFinite(g.userData.dh);mrPerfDispose([g]);delete TXV['cin|f'];return {fallback:found.u===SPV.cin.b.u,finite}}finally{SPR.cin=a;SPV.cin=b}});
  assert.deepEqual(fallback,{fallback:true,finite:true});
  const shapes=await page.evaluate(()=>Object.keys(MR16_CATALOG.cards).filter(id=>C[id].t==='m').map(id=>{const g=buildX(id);let count=0;g.traverse(o=>{if(o.isMesh)count++});const kind=g.userData.mr161Model;mrPerfDispose([g]);return {id,kind,count}}));
  assert.equal(new Set(shapes.map(x=>x.kind)).size,16);assert.ok(shapes.every(x=>x.count>=10&&x.count<=100));
  await page.evaluate(()=>{PF.gq=1;PF.gqa=0;PF.efx=0;DEL='F';DK=loadDeck();init(false);G.toss=null;G.t=0;G.tc=5;busy=false;G.p[0].f=[mk('mr16fm0'),mk('mr16fm1')];G.p[1].f=[mk('mr16im0'),mk('mr16im1')];render()});
  await waitGuestView(page,()=>TH?.objs?.filter(g=>g.userData.mr161Model).length===4,30000);
  const models=await page.evaluate(()=>({count:TH.objs.length,kinds:TH.objs.map(g=>g.userData.mr161Model),calls:TH.r.info.render.calls}));
  assert.equal(models.count,4);assert.ok(models.calls>0);
  const champions=await page.evaluate(()=>KEYS.map(key=>{
   const g=buildX(ascBook[key][4].id);g.userData.anim(2,.8);g.updateMatrixWorld(true);
   let meshes=0,faces=0;
   g.traverse(o=>{if(!o.matrixWorld.elements.every(Number.isFinite))throw Error('invalid pose');
    if(o.isMesh){meshes++;faces+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3}});
   const kind=g.userData.mr161Model;mrPerfDispose([g]);return {kind,meshes,faces}
  }));
  assert.equal(new Set(champions.map(o=>o.kind)).size,11);
  assert.ok(champions.every(o=>o.meshes<110&&o.faces<12000));
  await page.evaluate(()=>{G.mrCampaign=campaignStage(2);G.p[1].hp=20;clean();render()});
  assert.equal(await page.evaluate(()=>TH.gd[1].userData.titan19?.userData.mr161Model),'dragon');
  assert.equal(await page.locator('.t19-weather').count(),0);
  await page.evaluate(()=>{scr='lobby';render()});assert.equal(await page.evaluate(()=>TH.objs.length),0);
  assert.equal(await page.evaluate(()=>!!TH.gd[1].userData.titan19),false);
  assert.deepEqual(outside,[]);assert.deepEqual(errors,[]);assert.deepEqual(failed,[]);
  console.log('VISUAL161 PASS: 56 decoded illustrations, 16 unique models, live WebGL battle, disposal, no initial video or external requests.');
  await context.close();
 }finally{if(browser)await browser.close();if(server)await new Promise(r=>server.close(r));fs.rmSync(dir,{recursive:true,force:true})}
}
main().catch(e=>{console.error(e);process.exitCode=1});

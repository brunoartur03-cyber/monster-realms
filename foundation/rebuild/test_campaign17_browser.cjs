'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const {chromium}=require('playwright'),{createGuestDist}=require('./guest-beta.cjs'),{createServer}=require('./guest-server.cjs');
async function main(){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'mr17-'));let server,browser;
 try{
  createGuestDist(fs.readFileSync(path.join(__dirname,'../../index.html'),'utf8'),dir);
  server=createServer(dir);await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
  browser=await chromium.launch({headless:true,args:['--disable-gpu']});const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true});
  const page=await context.newPage(),errors=[],outside=[];
  page.on('pageerror',e=>errors.push(e.message));await context.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():(outside.push(r.request().url()),r.abort()));
  await page.goto(origin,{waitUntil:'load',timeout:60000});
  await page.getByRole('button',{name:'Começar a testar'}).click({timeout:10000});
  await page.getByRole("button",{name:"Pular tutorial"}).click();
  await page.evaluate(()=>{PF.tutd=1;PF.c=300;PF.own={};PF.tp=4;PF.gq=0;SM=2;DEL='F';DK=loadDeck();pfSave();scr='lobby';render()});
  await page.getByRole('button',{name:/Campanha 0\/24/}).click();
  assert.equal(await page.locator('.mr17-realm').count(),8);
  const landscapes=await page.evaluate(async()=>Promise.all(Object.values(MR17_REALM_ART).map(async url=>{const img=new Image();img.src=url;await img.decode();return [img.naturalWidth,img.naturalHeight]})));
  assert.equal(landscapes.length,8);assert.ok(landscapes.every(([w,h])=>w>=240&&h>=150));
  assert.equal(await page.locator('[data-k="mr17start"]:enabled').count(),1);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
  // Direct navigation to a locked stage is rejected.
  await page.evaluate(()=>act('mr17start',8));assert.equal(await page.evaluate(()=>scr),'campaign');
  const start=async i=>{await page.locator('[data-k="mr17start"][data-i="'+i+'"]').click();await page.waitForFunction(()=>scr==='game'&&!!G.mrCampaign);};
  const result=async won=>{await page.evaluate(w=>{G.toss=null;G.t=0;G.tc=5;busy=false;G.p[0].f=[];G.p[1].f=[];G.p[0].hp=40;G.p[1].hp=40;hit({s:w?1:0,m:null},40);clean();render()},won);await page.locator('.ov').waitFor()};
  const state=()=>page.evaluate(()=>({frontier:mr17Progress().frontier,coins:PF.c,tower:PF.tp,own:PF.own,claims:mr17Progress().claims}));
  await start(0);
  assert.deepEqual(await page.evaluate(()=>({i:G.mrCampaign.index,d:G.mrDifficulty,h:G.p.map(p=>p.hp),max:G.p.map(p=>p.max),deck:G.p.map(p=>p.deck.length+p.hand.length),tower:G.mrTower})),{i:0,d:'easy',h:[40,40],max:[0,0],deck:[30,30],tower:false});
  await result(true);assert.equal((await state()).frontier,1);assert.equal((await state()).coins,320);
  await page.evaluate(()=>endStats());assert.equal((await state()).coins,320);
  await page.getByRole('button',{name:'Voltar à campanha'}).click();
  await page.locator('[data-k="mr17claim"][data-i="0"]').click();assert.equal((await state()).coins,355);assert.equal((await state()).claims.first,1);
  await start(0);await result(true);assert.equal((await state()).coins,360);assert.equal((await state()).frontier,1);
  await page.getByRole('button',{name:'Voltar à campanha'}).click();
  await start(1);await result(false);assert.equal((await state()).coins,360);assert.equal((await state()).frontier,1);
  await page.getByRole('button',{name:'Tentar novamente'}).click();await result(true);
  assert.equal((await state()).frontier,2);assert.equal((await state()).coins,390);
  await page.getByRole('button',{name:'Próximo duelo'}).click();await page.waitForFunction(()=>G.mrCampaign.index===2);
  const boss=await page.evaluate(()=>({difficulty:G.mrDifficulty,deck:[...G.p[1].hand,...G.p[1].deck],hp:G.p[1].hp,mon:[...G.p[1].hand,...G.p[1].deck].filter(id=>C[id].t==='m').length}));
  assert.equal(boss.difficulty,'hard');assert.equal(boss.hp,40);assert.equal(boss.mon,20);assert.ok(boss.deck.includes('mr16fm1'));
  await result(true);assert.equal((await state()).frontier,3);assert.equal((await state()).own.mr16fm0,1);assert.equal((await state()).coins,445);assert.equal((await state()).tower,4);
  await page.getByRole('button',{name:'Voltar à campanha'}).click();
  // Failure to persist a claim restores coins and claim state.
  assert.equal(await page.evaluate(()=>{const orig=pfSave;try{pfSave=()=>false;mr17Claim(1);return PF.c===445&&!mr17Progress().claims.realm}finally{pfSave=orig}}),true);
  await page.locator('[data-k="mr17claim"][data-i="1"]').click();assert.equal((await state()).coins,515);
  await page.reload({waitUntil:'load',timeout:60000});await page.waitForFunction(()=>PF.camp17?.frontier===3);
  assert.equal((await state()).coins,515);assert.equal((await state()).claims.realm,1);assert.equal((await state()).tower,4);
  await page.setViewportSize({width:1440,height:900});await page.getByRole('button',{name:/Campanha 3\/24/}).click();assert.equal(await page.locator('[data-k="mr17start"]:enabled').count(),4);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
  assert.deepEqual(errors,[]);assert.deepEqual(outside,[]);
  await require("./test_ascension_browser.cjs").checkAscension(await browser.newPage({viewport:{width:390,height:844},hasTouch:true}),origin);
  console.log('CAMPAIGN17 PASS: mobile + desktop, locked stage, actual battle settlement, replay, loss, boss, one-time claim, failed save rollback, reload and original tower preservation.');
 }finally{if(browser)await browser.close();if(server)await new Promise(r=>server.close(r));fs.rmSync(dir,{recursive:true,force:true})}
}
main().catch(e=>{console.error(e);process.exitCode=1});

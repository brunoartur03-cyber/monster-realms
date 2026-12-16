'use strict';
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const {guestHTML}=require('./guest-beta.cjs'),{csp}=require('./guest-server.cjs');
const pw=require('playwright'),engine=process.argv[2]||'chromium';
const raw=fs.readFileSync(path.join(__dirname,'../../index.html'),'utf8');
async function main(){
 const versions={before:guestHTML(raw,{experience:false}),after:guestHTML(raw)};let version='before';
 const server=http.createServer((req,res)=>{if(req.url!=='/'){res.writeHead(404);return res.end()}res.writeHead(200,{'content-type':'text/html; charset=utf-8','content-security-policy':csp,'cache-control':'no-store'});res.end(versions[version])});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;let browser;
 try{
  browser=await pw[engine].launch({headless:true,...(engine==='chromium'?{args:['--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader'],...(process.env.MR_CHROMIUM?{executablePath:process.env.MR_CHROMIUM}:{})}:{})});
  for(const [name,viewport] of [['desktop',{width:1280,height:800}],['mobile',{width:390,height:844}],['tablet',{width:820,height:1180}]]){
   const ctx=await browser.newContext({viewport,deviceScaleFactor:1,hasTouch:name!=='desktop',...(engine!=='firefox'?{isMobile:name==='mobile'}:{}),serviceWorkers:'block',reducedMotion:'reduce'}),page=await ctx.newPage(),errors=[],external=[];
   page.on('pageerror',e=>errors.push(e.message));await ctx.route('**/*',r=>{if(new URL(r.request().url()).origin===origin)return r.continue();external.push(r.request().url().split('?')[0]);return r.abort()});
   const setup=async()=>{await page.goto(origin,{waitUntil:'load',timeout:90000});await page.waitForFunction(()=>typeof mrPerfHub!=='undefined'&&document.querySelector('#app')?.childElementCount,null,{timeout:60000});await page.evaluate(()=>{MRStorage.setItem('acc_ask','1');document.getElementById('intro')?.remove();document.getElementById('askacc')?.remove();PF.tutd=1;PF.gq=1;PF.gqa=0;PF.efx=1;SM=2;init(false);G.toss=null;G.t=0;G.tc=5;G.dl=Date.now()+600000;busy=false;G.p[0].f=[mk('cin')];G.p[1].f=[mk('gla')];G.p[0].f[0].sleep=false;G.p[1].f[0].sleep=false;render()});};
   const benchmark=()=>page.evaluate(async()=>{const start=performance.now();for(let i=0;i<8;i++)render();const renderMs=(performance.now()-start)/8;const gaps=[];await new Promise(resolve=>{let prev=performance.now();function step(t){gaps.push(t-prev);prev=t;if(gaps.length<24)requestAnimationFrame(step);else resolve()}requestAnimationFrame(step)});gaps.sort((a,b)=>a-b);return {renderMs:Number(renderMs.toFixed(2)),frameP50:Number(gaps[12].toFixed(2)),frameP95:Number(gaps[22].toFixed(2)),heap:performance.memory?.usedJSHeapSize||null,webgl:!!TH}});
   version='before';await setup();await page.evaluate(()=>{PF.nick='PersistBeta12';pfSave();saveDeck()});const before=await benchmark();
   version='after';await setup();assert.equal(await page.evaluate(()=>PF.nick),'PersistBeta12');const after=await benchmark();
   console.log(JSON.stringify({engine,name,before,after,htmlBytesBefore:Buffer.byteLength(versions.before),htmlBytesAfter:Buffer.byteLength(versions.after)}));
   await page.evaluate(()=>{scr='deck';render()});await page.locator('#mr13DeckSummary').waitFor();
   assert.ok(await page.locator('#mr13DeckSummary').innerText().then(t=>t.includes('custo médio')));
   const id=await page.locator('#dcol .dtile').first().getAttribute('data-card');const card=await page.evaluate(id=>({name:C[id].n,cost:C[id].c}),id);
   await page.locator('.dsearch').fill(card.name);assert.ok(await page.locator('#dcol .dtile:visible').count()>=1);await page.getByLabel('Ordenar',{exact:true}).selectOption('name');
   await page.locator('.dsearch').fill('zzzznaoexiste');assert.equal(await page.locator('#dcol .dtile:visible').count(),0);await page.locator('.dsearch').fill('');
   await page.getByLabel('Custo',{exact:true}).selectOption(card.cost>=4?'4+':String(card.cost));assert.ok(await page.locator('#dcol .dtile:visible').count()>0);
   const initial=await page.evaluate(()=>total());const remove=page.locator('.dtile.deck').first(),removed=await remove.getAttribute('data-card');await remove.click({force:true});assert.equal(await page.evaluate(()=>total()),initial-1);await page.evaluate(()=>{scr='deck';render()});assert.equal(await page.evaluate(()=>total()),initial-1);await page.getByLabel('Custo',{exact:true}).selectOption('all');
   const add=page.locator('#dcol .dtile[data-card="'+removed+'"]');await add.scrollIntoViewIfNeeded();await add.click();assert.equal(await page.evaluate(()=>total()),initial);
   await page.evaluate(()=>{init(false);G.toss=null;G.t=0;G.tc=5;G.dl=Date.now()+600000;busy=false;G.p[0].f=[mk('cin')];G.p[1].f=[mk('gla')];G.p[0].f[0].sleep=false;G.p[0].f[0].acted=false;G.p[0].f[0].def=false;G.p[0].ess=6;render()});
   if(await page.locator('.mr13-toggle').isEnabled())await page.locator('.mr13-toggle').click({force:true});
   await page.locator('.mr13-field').waitFor();assert.equal(await page.evaluate(()=>mrPerfActive()),false);const originalHP=await page.evaluate(()=>G.p[1].f[0].hp);await page.locator('.mr13-field [data-k="own"]').click({force:true});await page.locator('.mr13-field [data-k="en"]').click({force:true});assert.ok(await page.evaluate(n=>!G.p[1].f[0]||G.p[1].f[0].hp<n,originalHP));
   const ai=await page.evaluate(async()=>{G.p[1].hand=['chm','gla'];G.p[1].ess=4;await endTurn();return {turn:G.t,over:!!G.over,busy:busy,ess:G.p[1].ess,field:G.p[1].f.length,recovery:!!G.mr13Recovery}});assert.ok(ai.over||ai.turn===0);assert.equal(ai.busy,false);assert.equal(ai.recovery,false);assert.ok(ai.ess>=0&&ai.field<=4);
   await page.evaluate(()=>{scr='cfg';render()});assert.equal(await page.evaluate(()=>MRStorage.owner),'guest');assert.equal(await page.evaluate(()=>PF.nick),'PersistBeta12');assert.equal(await page.evaluate(()=>typeof mr13Noise!=='undefined'),true);
   assert.deepEqual(external,[]);assert.deepEqual(errors,[]);console.log(engine+' '+name+': PASS — real browser deck controls, tactical attack, save continuity, CSP');await ctx.close();
  }
 }finally{if(browser)await browser.close();await new Promise(r=>server.close(r))}
}
main().catch(e=>{console.error(e);process.exitCode=1});

'use strict';
const {waitGuestView}=require('./wait_guest_view.cjs');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const {chromium,firefox,webkit}=require('playwright');
const {createGuestDist}=require('./guest-beta.cjs'),{createServer}=require('./guest-server.cjs');
async function main(){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'mr16responsive-'));let server,browser;
 try{
  createGuestDist(fs.readFileSync(path.join(__dirname,'../../index.html'),'utf8'),dir);
  server=createServer(dir);await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
  for(const [engine,launcher,viewports] of [['Chromium',chromium,[[390,844],[320,568],[844,390],[768,1024],[1366,768]]],['Firefox',firefox,[[1366,768]]],['WebKit',webkit,[[390,844]]]]){
   browser=await launcher.launch(engine==='Chromium'?{headless:true,args:['--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader']}:{headless:true});
   const context=await browser.newContext({viewport:{width:viewports[0][0],height:viewports[0][1]},serviceWorkers:'block'});
   const page=await context.newPage(),errors=[],external=[];
   page.on('pageerror',e=>errors.push(e.message));
   await context.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():(external.push(r.request().url()),r.abort()));
   await page.goto(origin,{waitUntil:'load',timeout:60000});
   await waitGuestView(page,()=>typeof MR16_CATALOG!=='undefined'&&typeof mr16Fields==='function'&&document.querySelector('#app')?.childElementCount);
   // Keep the emulated device size when the host supports fullscreen.
   await page.evaluate(()=>{PF.fs=0});
   await page.getByRole('button',{name:'Começar a testar'}).click({timeout:10000});
   if(engine==="Chromium")await require("./test_tutorial21_browser.cjs")(page);
   const expected=await page.evaluate(()=>{
    PF.fs=0;PF.tutd=1;PF.efx=0;PF.gq=0;SM=2;DEL='F';DK=loadDeck();init(false);G.toss=null;G.t=0;G.tc=5;busy=false;
    G.p[0].hand=['mr16fchm','mr16fm0','mr16fward'];G.p[0].ess=8;G.p[0].max=8;
    const a=mk('mr16fm1'),b=mk('gla');a.hp=4;a.ab=2;a.gb=1;a.def=true;a.sleep=false;b.sleep=false;
    G.p[0].f=[a];G.p[1].f=[b];render();
    return {hp:a.hp+'/'+a.mh,atk:String(atk(a)),guard:String(guard(a))};
   });
   for(const [width,height] of viewports){
    await page.setViewportSize({width,height});
    const bounds=await page.evaluate(()=>{const app=document.querySelector('#app'),board=document.querySelector('.mr16-board'),hand=board.querySelector('.hand'),f=board.querySelector('.mr16-ally'),button=board.querySelector('.sb [data-k="end"]');return {width:innerWidth,body:document.body.getBoundingClientRect().width,app:app.getBoundingClientRect().width,board:board.clientWidth,scroll:document.documentElement.scrollWidth,handWidth:hand.clientWidth,cards:f.querySelectorAll('button.mr16-field-card').length,asc:f.querySelectorAll('button.asc-bar').length,end:button.getBoundingClientRect().width}});
    assert.ok(Math.abs(bounds.body-width)<=2,engine+' body '+JSON.stringify(bounds));
    assert.ok(bounds.scroll<=width+2,engine+' horizontal overflow '+JSON.stringify(bounds));
    assert.ok(bounds.app>=Math.min(width-12,1100),engine+' app width '+JSON.stringify(bounds));
    assert.equal(bounds.cards,1);assert.equal(bounds.asc,1);assert.ok(bounds.handWidth>180&&bounds.end>=30,engine+' controls '+JSON.stringify(bounds));
    await page.locator('.mr16-ally .mr16-field-card').first().click();
    await page.getByRole('dialog').waitFor();
    assert.equal(await page.locator('.mr16-stat.hp b').innerText(),expected.hp);
    assert.equal(await page.locator('.mr16-stat.atk b').innerText(),expected.atk);
    assert.equal(await page.locator('.mr16-stat.guard b').innerText(),expected.guard);
    assert.ok(await page.locator('.mr14-dialog img').evaluate(async img=>{await img.decode();return img.naturalWidth>250}));
    const dialog=await page.locator('.mr14-dialog').boundingBox();assert.ok(dialog.width<=width&&dialog.height<=height);
    await page.getByRole('button',{name:'Fechar detalhes'}).click();
    console.log('RESPONSIVE PASS '+engine+' '+width+'x'+height+' body '+bounds.body+' app '+bounds.app);
   }
   // Simulate a notch and a home indicator even on headless desktop engines.
   const previous=page.viewportSize();
   for(const [width,height,top,bottom,side] of [[393,852,55,34,0],[320,568,20,0,0],[390,715,47,34,0],[852,393,0,21,50]]){
    await page.setViewportSize({width,height});
    const dims=await page.evaluate(([top,bottom,side])=>{
     const root=document.documentElement;
     root.style.paddingTop=top+'px';root.style.paddingBottom=bottom+'px';
     for(const [name,n] of Object.entries({top,bottom,side}))root.style.setProperty('--mr-'+name,n+'px');
     G.p[0].hand=['mr16fchm','mr16fm0','mr16fward','mr16fm1','mr16frai','mr16fluz'];
     G.mrHand19=null;render();
     const board=document.querySelector('.mr16-board'),hand=board.querySelector('.hand');
     const rect=el=>el.getBoundingClientRect(),h=rect(hand);
     const visible=Array.from(hand.querySelectorAll('.fc')).filter(el=>{
      const r=rect(el),stats=rect(el.querySelector('.st'));
      return r.left>=h.left-1&&r.right<=h.right+1&&stats.bottom<=h.bottom+1&&stats.bottom<=innerHeight-bottom;
     }).length;
     return {visible,root:root.scrollHeight,overflow:board.scrollHeight-board.clientHeight,
      safe:rect(board).top>=top&&rect(board).left>=side&&rect(board).right<=innerWidth-side};
    },[top,bottom,side]);
    assert.ok(dims.safe&&dims.visible===4&&dims.root<=height+1&&dims.overflow<=1,engine+' '+width+' '+JSON.stringify(dims));
    if(width<height){
     // Even with auto-fullscreen enabled, the pager must leave the viewport alone.
     await page.evaluate(()=>{PF.fs=1});
     const nav=page.locator('.mr-hand-nav');
     await nav.locator('button[aria-label="Próximas cartas"]').click({timeout:10000});
     assert.equal(await page.locator('.mr-hand-nav b').textContent(),'3–6/6');
     await page.evaluate(async()=>{render();await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())))});
     const restored=await nav.evaluate(el=>({label:el.querySelector('b').textContent,disabled:el.querySelector('button').disabled,width:el.offsetWidth}));
     assert.equal(restored.label,'3–6/6',engine+' restore '+JSON.stringify(restored));
     assert.ok(!restored.disabled&&restored.width>0,engine+' nav '+JSON.stringify(restored));
     assert.ok(await page.locator('.hand .fc').last().evaluate(el=>el.getBoundingClientRect().right<=el.closest('.hand').getBoundingClientRect().right+1));
     await nav.locator('button[aria-label="Cartas anteriores"]').click({timeout:10000});
     assert.equal(await page.locator('.mr-hand-nav b').textContent(),'1–4/6');
     assert.equal(await page.evaluate(()=>{PF.fs=0;return !!document.fullscreenElement}),false);
     assert.equal(await page.evaluate(()=>G.p[0].ess),8);
    }
    console.log('SAFE AREA PASS '+engine+' '+width+'x'+height);
   }
   await page.setViewportSize(previous);
   await page.evaluate(()=>{
    for(const prop of ['padding-top','padding-bottom','--mr-top','--mr-bottom','--mr-side'])document.documentElement.style.removeProperty(prop);
    G.p[0].hand.length=3;render();
   });
   // Click hand card: inspection is the default; it cannot spend essence.
   await page.locator('.hand .fc[data-k="h"]').first().click();
   await page.getByRole('dialog').waitFor();
   assert.match(await page.getByRole('dialog').innerText(),/Projétil de Fogo/);
   assert.equal(await page.evaluate(()=>G.p[0].ess),8);
   await page.getByRole('button',{name:'Jogar carta'}).click();
   assert.equal(await page.evaluate(()=>pend?.id),'mr16fchm');
   await page.locator('.mr16-enemy .mr16-field-card').first().click();
   await page.getByRole('button',{name:'Escolher como alvo'}).click();
   assert.equal(await page.evaluate(()=>G.p[0].hand.includes('mr16fchm')),false);
   assert.equal(await page.evaluate(()=>G.p[0].ess),7);
   if(engine==='Chromium'){
    // Verify live stats update without closing/reopening the modal.
    await page.locator('.mr16-ally .mr16-field-card').click();await page.getByRole('dialog').waitFor();
    await page.evaluate(()=>{G.p[0].f[0].hp=3;G.p[0].f[0].ab=4;render()});
    assert.equal(await page.locator('.mr16-stat.hp b').innerText(),'3/5');
    assert.equal(await page.locator('.mr16-stat.atk b').innerText(),'7');
    await page.getByRole('button',{name:'Fechar detalhes'}).click();
    // Exact spell equivalence and new spell effect semantics using actual rules.
    const effects=await page.evaluate(()=>{
     const result={};const setup=id=>{G={p:[newPl(['cin','gla']),newPl(['cin'])],over:false,t:0,tc:5,mrDifficulty:'normal'};scr='game';G.p[0].hand=[id];G.p[0].ess=8;G.p[0].f=[mk('mr16fm1')];G.p[1].f=[mk('mr16im1')];G.p[0].f[0].hp=3;return [G.p[0].f[0],G.p[1].f[0]]};
     for(const el of Object.keys(MR16_CATALOG.free)){const id=MR16_CATALOG.free[el].chm;const [,b]=setup(id);cast(0,0,{s:1,m:b});result[el]=b.hp}
     let [a,b]=setup('mr16fward');cast(0,0,{s:0,m:a});result.ward=[a.hp,a.gb];
     [a,b]=setup('mr16fspark');cast(0,0,{s:1,m:b});result.spark=[b.hp,G.p[0].hand.length];
     [a,b]=setup('mr16frally');const ally=mk('mr16fm1');ally.hp=4;G.p[0].f.push(ally);cast(0,0,null);result.rally=[a.hp,a.ab,ally.hp,ally.ab||0];
     return result;
    });assert.ok(Object.values(effects).slice(0,8).every(x=>x===3));assert.deepEqual(effects.ward,[4,1]);assert.deepEqual(effects.spark,[4,1]);assert.deepEqual(effects.rally,[4,1,5,0]);
    // Buy through the actual shop UI; confirm funds, availability and persistence.
    await page.evaluate(()=>{scr='shop';PF.c=500;DEL='F';DK=loadDeck();render()});
    await page.getByLabel('Pesquisar cartas na loja').fill('Raposa das Brasas');
    await page.getByRole('button',{name:'Detalhes de Raposa das Brasas'}).click();
    await page.getByRole('dialog').getByRole('button',{name:/Comprar/}).click();
    assert.deepEqual(await page.evaluate(()=>({owned:PF.own.mr16fm0,coins:PF.c,available:dks().includes('mr16fm0'),other:dks().includes('mr16im0')})),{owned:1,coins:380,available:true,other:false});
    await page.evaluate(()=>{scr='deck';render()});
    await page.locator('.dtile.col[data-card="mr16fm0"]').click();await page.getByRole('dialog').waitFor();
    assert.match(await page.getByRole('dialog').innerText(),/Raposa das Brasas/);await page.getByRole('button',{name:'Fechar detalhes'}).click();
    await page.reload({waitUntil:'load',timeout:60000});await waitGuestView(page,()=>PF?.own?.mr16fm0===1);
    assert.equal(await page.evaluate(()=>PF.c),380);
    await require("./test_arena20_browser.cjs")(page);
    await require("./test_duel21_browser.cjs")(page);
   }
   assert.deepEqual(external,[],engine+' external requests');assert.deepEqual(errors,[],engine+' page errors');
   await require("./test_shop21_browser.cjs")(browser,origin,engine);
   if(engine==="Chromium")await require("./test_academy22_browser.cjs")(browser,origin);
   await context.close();await browser.close();browser=null;
  }
 }finally{if(browser)await browser.close();if(server)await new Promise(r=>server.close(r));fs.rmSync(dir,{recursive:true,force:true})}
}
main().catch(e=>{console.error(e);process.exitCode=1});

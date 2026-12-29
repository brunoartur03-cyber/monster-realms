'use strict';
const assert=require('node:assert/strict');
const {waitGuestView}=require('./wait_guest_view.cjs');
module.exports=async function shop21(browser,origin,engine){
 const context=await browser.newContext({viewport:{width:393,height:685},hasTouch:true,serviceWorkers:'block'});
 try{
  const page=await context.newPage(),errors=[];
  page.setDefaultTimeout(12000);page.on('pageerror',e=>errors.push(e.message));
  await context.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
  await page.goto(origin,{waitUntil:'load',timeout:60000});
  const tap=name=>page.getByRole('button',{name,exact:true}).tap();
  await page.evaluate(()=>{PF.fs=0;SM=2});
  await tap('Começar a testar');await tap('Pular tutorial');
  // The old install prompt was inserted after 700 ms and covered this shortcut.
  await page.waitForTimeout(800);await tap('Abrir Loja');
  const list=page.locator('.shop21-list');
  const pos=()=>list.evaluate(n=>Math.round(n.scrollTop));
  const all=await page.evaluate(async()=>{
   const ids=Object.keys(C).filter(id=>C[id].t==='m'),urls=ids.map(mr14ArtURL);
   const missing=[];
   for(let i=0;i<ids.length;i+=10)await Promise.all(ids.slice(i,i+10).map(async id=>{
    const img=new Image();img.src=mr14ArtURL(id);
    try{await img.decode();if(!img.naturalWidth||!img.src.startsWith(location.origin+'/assets/'))missing.push(id)}catch{missing.push(id)}
   }));
   return {n:ids.length,unique:new Set(urls).size,missing}
  });
  assert.ok(all.n>=119);assert.deepEqual(all.missing,[]);assert.equal(all.unique,all.n);
  await page.getByLabel('Filtrar elemento',{exact:true}).selectOption('N');
  assert.equal(await page.locator('.mr16-store-preview').count(),6);
  await tap('Detalhes de Mensageiro Astral');
  assert.ok(await page.getByRole('dialog').locator('img').first().evaluate(async n=>{await n.decode();return n.naturalWidth>=350}));
  await tap('Fechar detalhes');
  await list.evaluate(n=>{n.scrollTop=n.scrollHeight});
  const cards=await pos();assert.ok(cards>0);
  await tap('💰 Tesouros');assert.equal(await pos(),0);
  const h=await page.locator('header').boundingBox();
  const fits=()=>list.evaluate(n=>n.scrollWidth<=n.clientWidth+1&&n.getBoundingClientRect().bottom<=innerHeight+1&&n.clientHeight>110);
  assert.ok(await fits());
  assert.equal(await page.locator('.shp-it').count(),await page.evaluate(()=>shopItems().filter(x=>['fld','skn','rsk'].includes(x.t)).length));
  if(engine==='Chromium'){
   const client=await context.newCDPSession(page);
   for(let y=540;y>=180;y-=30)await client.send('Input.dispatchTouchEvent',{type:y===540?'touchStart':'touchMove',touchPoints:[{x:96,y}]});
   await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   await waitGuestView(page,()=>document.querySelector('.shop21-list').scrollTop>90,4000);
   await client.detach();
  }
  await tap('Baralhos');
  await waitGuestView(page,()=>document.querySelector('.shop21-list').scrollTop>600,4000);
  assert.deepEqual(await page.locator('header').boundingBox(),h);
  const end=page.locator('.shp-it button').last();
  await end.scrollIntoViewIfNeeded();
  const bottom=await pos(),button=await end.boundingBox();
  assert.ok(button.y+button.height<=686&&button.y>h.y+h.height-1);
  await tap('🃏 Cartas');assert.ok(Math.abs(await pos()-cards)<=2);
  await tap('💰 Tesouros');assert.ok(Math.abs(await pos()-bottom)<=2);
  await tap('Campos');assert.ok(await pos()>0);
  await tap('Auras');assert.ok(await pos()<15);
  // Only this temporary, isolated profile spends its initial guest coins.
  await tap('Comprar Aura Dourada por 270 moedas');
  assert.deepEqual(await page.evaluate(()=>[PF.c,PF.skn.gold,PF.eq[CHR]]),[30,1,'gold']);
  await tap('Desequipar Aura Dourada');await tap('Equipar Aura Dourada');
  assert.equal(await page.evaluate(()=>PF.c),30);
  for(const [width,height] of [[320,568],[844,390],[768,1024],[1366,768]]){
   await page.setViewportSize({width,height});assert.ok(await fits(),engine+' '+width);
   await tap('Baralhos');await end.scrollIntoViewIfNeeded();
   const rect=await end.boundingBox();assert.ok(rect.y+rect.height<=height+1&&rect.x+rect.width<=width+1);
  }
  await tap('Voltar ao lobby');await page.locator('.asc-dock').waitFor();assert.deepEqual(errors,[]);
  await require("./test_navigation212_browser.cjs")(page,engine);assert.deepEqual(errors,[]);
  console.log('SHOP21 PASS',engine,all.n,'images, mobile navigation, last item, balances and equipment')
 }finally{await context.close()}
};

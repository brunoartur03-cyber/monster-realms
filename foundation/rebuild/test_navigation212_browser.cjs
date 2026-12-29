'use strict';
const assert=require('node:assert/strict');
const {setTimeout:delay}=require('node:timers/promises');
module.exports=async function navigation(page,engine){
 const client=engine==='Chromium'?await page.context().newCDPSession(page):null;
 const open=async view=>page.evaluate(v=>{scr=v;render()},view);
 const state=loc=>loc.evaluate(n=>[n.scrollTop,n.scrollHeight-n.clientHeight,getComputedStyle(n).overflowY]);
 async function swipe(loc,reverse=false){
  const [before,max,overflow]=await state(loc);
  assert.ok(max>40&&/auto|scroll/.test(overflow),engine+' scroll container '+JSON.stringify([before,max,overflow]));
  if(client){
   const rect=await loc.boundingBox();
   const y=rect.y+rect.height*(reverse ? .23 : .77);
   for(let i=0;i<=12;i++){
    await client.send('Input.dispatchTouchEvent',{type:i?'touchMove':'touchStart',touchPoints:[{x:131,y:y+(reverse?1:-1)*i*20}]});
    await delay(16)
   }
   await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   await delay(350)
  }else await loc.evaluate((n,dir)=>{n.scrollTop+=dir*220},reverse?-1:1);
  const [after]=await state(loc);
  assert.ok((reverse?before-after:after-before)>30,engine+' '+loc+' '+before+' to '+after)
 }
 await page.setViewportSize({width:393,height:685});
 await page.locator('.lhud .lav').tap();
 const profile=page.locator('#app>.shp');
 await profile.locator('[data-k=chr]').waitFor();
 await swipe(profile);await swipe(profile,true);
 await profile.locator('[data-k=chr]').tap();
 const menu=page.locator('#app>.menu'),confirm=page.locator('.selection-controls [data-k=home]');
 const initial=await page.evaluate(()=>[CHR,DEL]);
 await page.evaluate(()=>{PF.fs=1});
 await swipe(menu);
 assert.deepEqual(await page.evaluate(()=>[CHR,DEL]),initial);
 assert.equal(await page.evaluate(()=>{PF.fs=0;return !!document.fullscreenElement}),false);
 const pinned=await confirm.boundingBox();
 await swipe(menu,true);
 assert.deepEqual(await confirm.boundingBox(),pinned);
 await menu.evaluate(n=>{n.scrollTop=n.scrollHeight});
 const offset=(await state(menu))[0];
 await menu.locator('.chc').last().tap();
 assert.ok(await page.evaluate(()=>CHR===KEYS[KEYS.length-1]));
 assert.ok(Math.abs((await state(menu))[0]-offset)<45);
 await page.locator('.selection-controls .alt').tap();
 assert.ok((await state(menu))[0]<2);
 await page.locator('.selection-controls .alt').tap();
 assert.ok((await state(menu))[0]>200);
 await confirm.tap();await page.locator('.asc-dock').waitFor();
 for(const [screen,selector] of [['field','.menu.fld'],['deck','#app.mr13-deck-screen'],['cfg','.mt'],['mis','.mt'],['tower','.mt'],['campaign','.mt']]){
  await open(screen);const list=page.locator(selector).first();
  if(screen==='deck')assert.equal(await page.locator('.dgrid').first().evaluate(n=>n.scrollHeight>n.clientHeight+2),false);
  await swipe(list);
  assert.ok(await page.evaluate(v=>scr===v&&!document.querySelector('.mr14-dialog'),screen),screen+' changed during swipe');
 }
 for(const [width,height] of [[320,568],[844,390],[768,1024],[1366,768]]){
  await page.setViewportSize({width,height});
  for(const screen of ['chr','field']){
   await open(screen);
   const fits=await page.evaluate(()=>{
    const n=document.querySelector('#app>.menu'),button=document.querySelector('.selection-controls button:last-child');
    n.scrollTop=n.scrollHeight;
    const rect=button.getBoundingClientRect(),last=n.lastElementChild.getBoundingClientRect();
    return rect.bottom<=innerHeight+1&&last.bottom<=rect.top+1&&rect.width>40&&n.scrollWidth<=n.clientWidth+1
   });
   assert.ok(fits,engine+' '+screen+' '+width)
  }
 }
 await client?.detach();
 console.log('NAVIGATION PASS',engine,client?'single contact, both directions':'scroll containers and taps','profile, guardian, field, deck, settings, missions, tower and campaign')
};

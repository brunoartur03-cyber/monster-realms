'use strict';
const assert=require('node:assert/strict');
module.exports=async function arena20(page){
 await page.setViewportSize({width:393,height:852});
 await page.evaluate(()=>{
  PF.fs=0;PF.efx=1;PF.gq=1;PF.gqa=0;PF.tutd=1;SM=2;DEL='F';DK=loadDeck();
  init(false);G.toss=null;G.t=0;G.tc=7;G.dl=Date.now()+90000;busy=false;
  G.p[0].hand=['mr16fchm','mr16fm0','mr16fward','mr16fm1','mr16frai','mr16fluz'];
  G.p[0].ess=8;G.p[0].max=8;
  for(const p of G.p)p.f=['mr16fm1','mr16fm0','mr16im1','mr16sm1'].map((id,i)=>Object.assign(mk(id),{sleep:i===3,def:i===2,acted:false}));
  render()
 });
 const unit=(side,n)=>page.locator('.immersive .mr16-field-card[data-side="'+side+'"][data-slot="'+n+'"]');
 const own=unit(0,0),enemy=unit(1,0),toggle=page.locator('.mr13-toggle');
 await own.waitFor({timeout:6000});
 assert.equal(await page.locator('.immersive .sw .mr16-field-card').count(),8);
 assert.equal(await page.locator('.mr16-board > .mr16-zone,.sw .mr16-field-card img,.sb [data-k="surr"]').count(),0);
 assert.equal(await page.locator('.mr16-ally .can-strike').count(),2);
 for(const [width,height] of [[320,568],[852,393],[1366,768],[393,852]]){
  await page.setViewportSize({width,height});
  const size=await page.evaluate(async()=>{
   render();await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r())));
   const rect=x=>x.getBoundingClientRect();
   const field=rect(document.querySelector('.sw')),buttons=[...document.querySelectorAll('.mr16-field-card')];
   const tags=buttons.map(b=>rect(b.querySelector('div')));
   return {
    reachable:buttons.every(b=>{const r=rect(b);return b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}),
    separate:tags.every((t,i)=>t.left>=field.left&&t.right<=field.right&&t.bottom<=field.bottom&&
     tags.every((u,j)=>i===j||t.right<=u.left||t.left>=u.right||t.top>=u.bottom||t.bottom<=u.top)),
    overflow:document.documentElement.scrollHeight-innerHeight,stage:field.height
   }
  });
  assert.ok(size.reachable&&size.separate&&size.overflow<=1&&size.stage>190,width+' '+JSON.stringify(size));
 }
 const center=async el=>{const r=await el.boundingBox();return {x:r.x+r.width/2,y:r.y+r.height/2}};
 const mouseDrag=async(from,to)=>{
  const a=await center(from),b=await center(to);
  await page.mouse.move(a.x,a.y);await page.mouse.down();await page.mouse.move(b.x,b.y,{steps:5});await page.mouse.up()
 };
 const stats=()=>page.evaluate(()=>[G.p[1].f[0]?.hp,G.p[1].hp,G.p[0].f[0].acted,G.p[0].ess]);
 const before=await stats();
 await mouseDrag(own,unit(0,1));assert.deepEqual(await stats(),before);
 await mouseDrag(own,page.locator('.pt.te'));assert.deepEqual(await stats(),before);
 assert.equal(await page.getByRole('dialog').count(),0);
 const client=await page.context().newCDPSession(page);
 const touch=(type,pt)=>client.send('Input.dispatchTouchEvent',{type,touchPoints:pt?[pt]:[]});
 const start=await center(own),end=await center(enemy);
 await touch('touchStart',start);await touch('touchMove',end);
 await page.locator('.mr20-line.locked').waitFor({state:'attached',timeout:3000});
 assert.match(await page.locator('.mr20-forecast').innerText(),/Dano previsto/);
 assert.deepEqual(await stats(),before);
 await touch('touchCancel');
 assert.equal(await page.locator('.mr20-line,.mr20-forecast').count(),0);
 assert.deepEqual(await stats(),before);
 await touch('touchStart',start);await touch('touchMove',end);await touch('touchEnd');
 const after=await stats();
 assert.ok(after[0]<before[0]&&after[2]&&after[3]===before[3],JSON.stringify({before,after}));
 assert.equal(await page.getByRole('dialog').count(),0);
 await client.detach();
 await page.evaluate(()=>{G.p[1].f=[];render()});
 await mouseDrag(unit(0,1),page.locator('.mr20-hero'));
 assert.ok((await stats())[1]<after[1]);
 await toggle.click();assert.equal(await page.locator('.mr13-tactical .mr16-ally .mr16-field-card img').count(),4);
 await toggle.click();await own.waitFor();
 await page.locator('[data-k="pause"]').click();await page.locator('.mr20-give').click();
 assert.equal(await page.evaluate(()=>!!G.over),false);
 await page.locator('[data-k="resume"]').click();
 assert.equal(await page.evaluate(()=>!!(PAUSE||G.over)),false);
 await page.locator('[data-k="pause"]').click();await page.locator('.mr20-give').click();await page.locator('.mr20-give.armed').click();
 assert.equal(await page.evaluate(()=>G.over),'lose');
 console.log('ARENA20 PASS · 8 units, pointer and touch, cancel, guardian, tactical and surrender')
}

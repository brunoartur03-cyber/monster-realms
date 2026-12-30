'use strict';
const assert=require('node:assert/strict'),{waitGuestView:wait}=require('./wait_guest_view.cjs');
module.exports=async function academy(browser,url){
 const errors=[],pages=[];
 async function open(){
  const p=await browser.newPage({viewport:{width:393,height:685},hasTouch:true,isMobile:true,serviceWorkers:'block'});
  pages.push(p);p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(10000);
  await p.goto(url,{timeout:60000});
  await p.evaluate(()=>{PF.fs=0;PF.efx=0;SM=2});
  await tap(p,'Começar a testar');await tap(p,'Pular tutorial');return p
 }
 const tap=(p,label)=>p.getByRole('button',{name:label,exact:true}).tap();
 const duel=p=>p.locator('.asc-dock [data-k=play]').tap();
 try{
  const p=await open();
  const before=await p.evaluate(()=>JSON.stringify([PF.st,PF.c,DK]));
  await duel(p);await tap(p,'Guia do lobby');
  for(let i=0;i<4;i++){
   const mark=await p.locator('.marker22').boundingBox();
   assert.ok(mark?.width>20&&mark.y>=0&&mark.y+mark.height<=686);
   await tap(p,i<3?'Próxima dica':'Concluir')
  }
  await duel(p);await tap(p,'Academia · 3 treinos');await p.locator('.d21-sheet .gold').tap();
  await p.locator('.coach22').tap();await p.locator('.d21-sheet .gold').tap();
  await wait(p,()=>!G.t&&G.p[0].f.length===1&&G.p[1].f.length===1);
  await p.locator('.coach22').tap();await tap(p,'Pular treinos');
  assert.equal(await p.evaluate(()=>JSON.stringify([PF.st,PF.c,DK])),before);
  const results=await p.evaluate(()=>{
   const rows=[];
   for(let n=1;n<=3;n++){
    lesson22(n);clearTimeout(aiTimer21);
    const same=G.p[0].hand.join()===G.p[1].hand.join()&&G.p[0].deck.join()===G.p[1].deck.join();
    const first=G.t;let moves=0;
    while(!G.over&&++moves<500){
     const x=G.t?teacher22():tip22();
     if(!step21(x,true))throw Error('illegal training move')
    }
    rows.push([first,same,G.over,moves])
   }
   scr='lobby';render();return rows
  });
  assert.deepEqual(results.map(r=>r.slice(0,2)),[[0,true],[1,true],[0,false]]);
  assert.ok(results.every(r=>['win','lose'].includes(r[2])&&r[3]<500));
  assert.equal(await p.evaluate(()=>JSON.stringify([PF.st,PF.c,DK])),before);
  await duel(p);await tap(p,'Duelo rápido · 20 cartas');
  assert.deepEqual(await p.evaluate(()=>G.p.map(x=>[x.hp,x.hand.length+x.deck.length])),[[12,20],[12,20]]);
  await tap(p,'Voltar ao menu');
  await p.locator('.asc-dock [data-k=shop]').tap();await p.locator('.res22 summary').tap();
  await p.locator('.res22 button').tap();assert.equal(await p.locator('.res22 div').evaluateAll(nodes=>nodes.reduce((sum,n)=>sum+parseInt(n.textContent),0)),10);
  await p.locator('.shop21 .rk2-back').tap();
  const q=await open();
  for(const page of pages){await duel(page);await tap(page,'VS por código · 2 jogadores')}
  await tap(p,'Criar sala');
  const code=await p.locator('.code22').textContent();
  await q.getByLabel('Código da sala').fill(code);await tap(q,'Entrar na sala');
  await Promise.all(pages.map(page=>tap(page,'Manter as cinco')));
  for(const page of pages){
   await wait(page,()=>G?.r21?.phase==='prep',15000);
   assert.equal(await page.evaluate(()=>G.p[1].hand.some(Boolean)),false)
  }
  const [a,b]=await p.evaluate(()=>G.t)?[q,p]:[p,q];
  await a.locator('.sb [data-k=ab]').tap();await wait(b,()=>!G.t&&G.p[0].hp===10);
  await b.locator('.sb [data-k=end]').tap();await wait(a,()=>!G.t&&G.r21.passes===1);
  await a.locator('.sb [data-k=end]').tap();await wait(b,()=>G.r21.phase==='fight');
  await b.locator('[data-k=pause]').first().tap();await tap(b,'Sair da sala');
  await wait(a,()=>G.over==='win');await tap(a,'Voltar ao lobby');
  assert.equal(await p.evaluate(()=>JSON.stringify([PF.st,PF.c,DK])),before);
  await require('./test_effects22_browser.cjs')(p);
  assert.deepEqual(errors,[]);console.log('ACADEMY22 PASS · 3 trials, tour, quick deck, reserves and two private seats',results)
 }finally{for(const page of pages)await page.context().close()}
};

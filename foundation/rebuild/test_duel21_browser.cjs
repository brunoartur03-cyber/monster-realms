'use strict';
const {waitGuestView}=require('./wait_guest_view.cjs');
const assert=require('node:assert/strict');
module.exports=async function duel21(page){
 await page.setViewportSize({width:393,height:852});
 await page.evaluate(()=>{
  PF.fs=0;PF.tutd=1;PF.efx=0;SM=2;TOW.on=false;DEL='F';DK=loadDeck();scr='lobby';render()
 });
 const click=selector=>page.locator(selector).first().click({timeout:6000});
 await click('.asc-dock [data-k=play]');await click('.d21-sheet .gold');
 assert.equal(await page.locator('.d21-hand button').count(),5);
 await page.evaluate(()=>{G.r21.first=0}); // Keep the AI from spending its first action before the resource checks.
 for(let i=0;i<4;i++)await page.locator('.d21-hand button').nth(i).click({timeout:5000});
 assert.equal(await page.locator('.d21-hand [aria-pressed=true]').count(),3);
 await click('.d21-sheet .gold');
 await waitGuestView(page,()=>G.r21.round===1&&!G.t);
 assert.deepEqual(await page.evaluate(()=>[G.p[0].hand.length,G.p[0].deck.length,G.p[0].ess,G.p[0].bank,G.p[1].max,G.p[0].hp,G.p[1].hp]),[5,25,2,0,2,16,16]);
 await click('.d21-info');await click('.d21-sheet button');
 await page.evaluate(()=>{
  G.p[0].hand[0]='mr16fm0';G.p[1].hand=[];G.p[1].f=[];G.r21.first=0;render()
 });
 await click('.hand [data-k=h][data-i="0"]');
 await page.getByRole('button',{name:'Jogar carta'}).click({timeout:5000});
 await click('[data-k=sumA]');
 await waitGuestView(page,()=>!G.t&&G.r21.passes===1);
 await click('.sb [data-k=end]');
 assert.deepEqual(await page.evaluate(()=>[G.r21.phase,G.p[0].f.length,legal21({k:'hit',a:0,b:-1})]),['fight',1,false]);
 const expected=await page.evaluate(()=>{
  const m=Object.assign(mk('mr16fm1'),{sleep:false,bt:G.tc}),n=Object.assign(mk('mr16im0'),{hp:1,sleep:false});
  G.p[0].f=[m];G.p[1].f=[n];G.p[1].bank=0;render();
  const v=forecast21(m,n);return [m.hp-v.counter,16-v.overflow,1,0]
 });
 const unit=s=>'.mr16-field-card[data-side="'+s+'"][data-slot="0"]';
 await click(unit(0));
 await page.getByRole('button',{name:'Selecionar monstro'}).click({timeout:5000});
 await click(unit(1));
 await page.getByRole('button',{name:'Atacar este monstro'}).click({timeout:5000});
 assert.deepEqual(await page.evaluate(()=>[G.p[0].f[0].hp,G.p[1].hp,G.p[0].used,G.p[1].f.length]),expected);
 await page.evaluate(()=>{
  clearTimeout(aiTimer21);G.t=1;G.p[0].bank=2;G.p[1].f=[Object.assign(mk('mr16im1'),{sleep:false})];
  step21({k:'hit',a:0,b:0});paint21()
 });
 assert.equal(await page.locator('.d21-sheet .reaction').count(),6);
 await click('.d21-sheet .reaction');
 assert.deepEqual(await page.evaluate(()=>[G.p[0].reactions,G.p[0].bank,G.r21.wait,G.p[1].used,options21(0,true).length]),[1,1,null,1,0]);
 for(const [width,height] of [[320,568],[852,393],[1366,768],[393,852]]){
  await page.setViewportSize({width,height});
  const layout=await page.evaluate(async()=>{
   render();await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
   const ok=sel=>{const b=document.querySelector(sel).getBoundingClientRect();return b.width>20&&b.y>=-1&&b.right<=innerWidth+1&&b.bottom<=innerHeight+1};
   return [ok('.d21-info'),ok('.sb [data-k=end]'),document.documentElement.scrollWidth<=innerWidth+1]
  });
  assert.ok(layout.every(Boolean),width+' '+JSON.stringify(layout))
 }
 assert.deepEqual(await page.evaluate(()=>{
  const r=G.r21,p=G.p[0];p.ess=5;G.t=0;
  step21({k:'pass'});step21({k:'pass'});
  const v=[r.phase,r.round,G.t,p.ess,p.bank,p.used,p.reacted,options21(0,true).includes(0)];
  G.t=0;p.ess=0;p.hand=['mr16fchm','mr16fm0'];
  v.push(legal21({k:'play',h:1}),cost21(p,C.mr16fchm));
  clearTimeout(aiTimer21);return v
 }),['prep',2,1,3,2,0,false,false,false,true]);
 // Exercise every reaction, including cancellation, overflow and an illegal replay.
 const cases=await page.evaluate(()=>{
  const p=G.p[0],e=G.p[1],r=G.r21;
  const fighter=id=>Object.assign(mk(id),{sleep:false,bt:G.tc-2});
  const result=[];
  for(let k=0;k<6;k++){
   Object.assign(p,{hp:16,bank:2,reactions:0,reacted:false,f:[fighter('mr16fm0')],hand:[]});
   Object.assign(e,{used:0,f:[fighter('mr16im1')]});
   const m=e.f[0],t=p.f[0];t.hp=1;m.hp=m.mh=12;
   G.t=1;r.phase='fight';
   const before=forecast21(m,t);
   if(!step21({k:'hit',a:0,b:0})||!r.wait||!strike21(k)||strike21(k)||e.used!==1||!m.acted||p.bank!==2-REACT21[k][1])throw Error('reaction '+k);
   const answers=[t.hp===1-Math.max(0,before.dmg-2),t.hp===1&&p.hp===16,m.hp===12-before.counter-2,t.hp===1&&m.hp===12,p.hand[0]===t.id&&!p.f.length,m.hp===12-before.counter-Math.ceil(before.dmg/2)];
   result.push(answers[k])
  }
  p.f=[fighter('mr16fm1')];p.used=2;
  result.push(!legal21({k:'hit',a:0,b:0}));
  e.f=Array.from({length:4},()=>fighter('mr16im1'));AU[0][0]=0;p.pulse=false;
  const before=e.f.map(x=>x.hp);
  result.push(step21({k:'pulse'})&&e.f.length===4&&e.f.every((x,i)=>x.hp===before[i]-3));
  return result
 });
 assert.deepEqual(cases,Array(8).fill(true));
 await page.evaluate(()=>{G.over='lose';scr='lobby';render()});
 await click('.asc-dock [data-k=play]');await page.getByRole('button',{name:'Clássico · Beta 20',exact:true}).click();
 assert.equal(await page.evaluate(()=>!!G.toss&&!G.r21),true);
 console.log('DUEL21 PASS · deck swap, phase, summon, attack, retaliation, reactions, reserve, classic');
};

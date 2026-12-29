'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright'),{createServer}=require('./guest-server.cjs');
async function checkAscension(p,origin){
 const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(8000);
 const snap=async n=>{if(process.env.MR_SHOTS)await p.screenshot({path:path.join(process.env.MR_SHOTS,n+'.png')})};
 const button=name=>p.getByRole('button',{name});
 await p.goto(origin,{timeout:60000});
 await button('Começar a testar').waitFor();await snap('hello');await button('Começar a testar').click();
 await button('Pular tutorial').click();
 await p.evaluate(()=>{PF.tutd=1;SM=2;PF.efx=1;PF.gq=0;PF.own={};PF.c=300;PF.camp17={frontier:3};CHR='f';DEL='F';DK=loadDeck();scr='lobby';render()});
 await p.locator('.asc-entry').click();await p.locator('.asc-gallery').waitFor();
 assert.equal(await p.locator('.asc-gallery img').count(),11);
 await p.evaluate(()=>Promise.all([...document.querySelectorAll('.asc-gallery img')].map(im=>im.decode())));
 await button(/Treino rápido/).click();await p.locator(".asc-bar").click();await p.locator(".asc-choice").first().click();assert.equal(await p.evaluate(()=>G.trial&&G.p[0].f[0].id==="ascf4"&&G.p[0].ess===2),true);await p.evaluate(()=>{surrender();surrender()});await button(/^Menu$/).click();await p.locator(".asc-entry").click();
 await snap('gallery');await button(/Drakhor, Rei/).click();await button(/Duelar com/).click();
 await p.evaluate(()=>{
  G.toss=null;G.t=0;G.tc=9;busy=false;G.p[0].ess=8;G.p[0].max=8;
  G.p[0].f=[Object.assign(mk('mr16fm1'),{sleep:false})];G.p[1].f=[mk('mr16fm0')];
  Object.assign(ascPlayer(0),{mon:3,spells:2});render()
 });
 await p.locator('.asc-bar').click();await snap('powers');await p.locator('.asc-choice').first().click();
 assert.deepEqual(await p.evaluate(()=>[G.p[0].f[1].id,G.p[0].ess,ascUse(0,4)]),['ascf4',2,false]);
 await p.waitForTimeout(550);await snap('summon');
 await p.locator('.asc-bar').click();await p.locator('.asc-choice').nth(1).click();
 assert.equal(await p.evaluate(()=>ascPlayer(0).trap),0);
 await p.evaluate(()=>{PF.efx=0;ascPlayer(1).trap=0;render()});
 await p.locator('.mr16-ally button.mr16-field-card').first().click();await button('Selecionar monstro').click();
 await p.locator('.mr16-enemy .mr16-field-card').click();await p.locator('.asc-preview').waitFor();
 const preview=await p.evaluate(()=>[ascPreview(sel,G.p[1].f[0]).th,ascPlayer(1).trap]);assert.equal(preview[1],0);
 await snap('prediction');await button('Atacar este monstro').click();
 assert.deepEqual(await p.evaluate(()=>[G.p[1].f[0].hp,ascPlayer(1).trap]),[preview[0],-1]);
 assert.equal(await p.evaluate(()=>{const p=G.p[0];p.ess=8;p.f[0].hp--;const a=p.f[0].hp;if(!ascUse(0,3))return false;
 G.tc++;ascTurn(1);G.tc++;ascTurn(0);if(p.f[0].hp!==a+1)return false;G.tc+=5;ascTurn(1);return !G.land&&!ascUse(0,3)}),true);
 const special=await p.evaluate(()=>{
  const a=G.p[0].f[0],b=G.p[1].f[0],q=G.p[1],old=q.hand.length;
  ascPlayer(1).trap=2;ascReact(0,a,{m:b},3,true);
  const drawn=q.hand.length-old;
  const hp=a.hp;ascPlayer(1).trap=1;ascReact(0,a,{m:b},3,true);
  const reflected=hp-a.hp;
  G.mrCampaign=campaignStage(2);AU[1][0]=1;
  const marked=ascMark(1,a);a.def=true;ascTurn(1);
  const protectedHp=a.hp;a.def=false;ascMark(1,a);ascTurn(1);
  return {drawn,reflected,marked,penalty:protectedHp-a.hp,cleared:!a.ember,unique:new Set(Object.values(ascBook).flat().map(c=>c.id)).size}
 });
 assert.deepEqual(special,{drawn:2,reflected:2,marked:true,penalty:2,cleared:true,unique:55});
 // Both seats pay the same amount. Verify real effects on multiple targets.
 for(const side of [0,1]){
  const stats=await p.evaluate(i=>{
   const a=G.p[i],b=G.p[1-i];G.t=i;G.mrCampaign=null;busy=false;
   a.ess=3;a.hp=HPMAX-4;a.hand=['jus'];a.f=[mk('mr16fm0')];b.f=[mk('mr16fm0'),mk('mr16fm1')];
   const hp=[...a.f,...b.f].map(m=>m.hp);
   cast(i,0,null);
   return [a.ess,HPMAX-a.hp,...[...a.f,...b.f].map((m,k)=>hp[k]-m.hp)];
  },side);
  assert.deepEqual(stats,[0,2,0,1,1]);
 }
 // Actual summon pipeline, both seats, cost, uniqueness and duration.
 const powers=await p.evaluate(()=>{
  const checked=[];
  for(const side of [0,1])for(const key of KEYS){
   G.quick=OPP=key;G.t=side;busy=false;G.toss=null;G.over=false;
   G.mrCampaign=G.land=PS=sel=pend=null;
   const a=G.p[side],b=G.p[1-side];
   a.rites={called:false,mon:3,spells:2,trap:-1};b.rites={trap:-1};
   const ally=Object.assign(mk('mr16fm1'),{sleep:false,hp:3});
   const foe=Object.assign(mk('mr16fm1'),{sleep:false,hp:3});
   a.f=[ally];b.f=[foe];a.hp=b.hp=20;a.ess=8;a.hand=[];a.deck=['mr16fm1','mr16fm0'];
   const attack=atk(ally),other=atk(foe);
   if(!ascUse(side,4)||a.ess!==2||a.f.length!==2)throw Error('summon '+key);
   const m=a.f[1];a.ess=8;
   if(!m.awakened||ascUse(side,4)||a.ess!==8)throw Error('repeated '+key);
   wakeResolve(side,m);
   const ok={m:ally.gb===1&&ally.veil===1,o:a.hand.length===1,f:b.hp===18,
    i:atk(foe)===other-1,h:a.hp===23,v:foe.hp===2,b:ally.gb===1&&m.gb===0,
    w:a.hp===21&&ally.hp===4,r:m.gb===2,z:atk(ally)===attack+1,l:a.hp===21&&b.hp===19};
   if(!ok[key])throw Error('power '+key+' side '+side);
   wakeExpire(1-side);
   if(atk(ally)!==attack||atk(foe)!==other-(key==='i'?1:0))throw Error('duration '+key);
   wakeExpire(side);
   if(atk(foe)!==other)throw Error('expiry '+key);
   checked.push(key);
  }
  delete G.quick;
  return checked;
 });
 assert.equal(powers.length,22);
 await p.evaluate(()=>{scr='shop';render()});
 await p.locator('.asc-shop').waitFor();await snap('shop');
 const profile=()=>p.evaluate(()=>JSON.stringify([PF.c,PF.st,PF.camp17,PF.own,DK]));
 const before=await profile();
 for(const card of ['Raposa das Brasas','Dragão de Basalto']){
  await button('Detalhes de '+card).click();await button(/Combinar no treino/).click();
 }
 assert.match(await p.locator('.asc-plan').innerText(),/300 moedas/);
 await button('Testar combinação').click();
 assert.equal(await p.evaluate(()=>['mr16fm0','mr16fm1'].every(id=>G.p[0].hand.includes(id))),true);
 await p.evaluate(()=>{G.toss=null;busy=false;G.t=0;surrender();surrender()});await button('Voltar à loja').click();
 assert.equal(await profile(),before);
 await button('Treinar grátis').click();
 assert.equal(await p.evaluate(()=>G.trial&&G.p[0].hand.length===5&&G.p[0].hand.every(id=>MR16_CATALOG.paid.includes(id))),true);
 await p.evaluate(()=>{G.toss=null;busy=false;G.t=0;surrender();surrender()});
 await button('Voltar à loja').click();assert.equal(await profile(),before);
 await button('Detalhes de Raposa das Brasas').click();await button('Testar grátis').click();
 assert.equal(await p.evaluate(()=>G.trial&&G.p[0].hand.includes('mr16fm0')),true);
 await p.evaluate(()=>{G.toss=null;busy=false;scr='shop';render()});
 assert.equal(await p.evaluate(()=>{const save=pfSave;try{pfSave=()=>false;return !ascForge('mr16fm0')&&ascShards()===6&&!PF.own.mr16fm0}finally{pfSave=save}}),true);
 await button('Detalhes de Raposa das Brasas').click();await button(/Forjar · 3/).click();
 assert.deepEqual(await p.evaluate(()=>[PF.c,ascShards(),PF.own.mr16fm0,ascForge('mr16fm0')]),[300,3,1,false]);
 await p.reload({timeout:60000});await p.waitForFunction(()=>typeof ascShards==='function'&&PF.own.mr16fm0===1);
 // No intermediate navigation or forced render on a returning guest.
 const entry=button(/Ascensão dos Guardiões/);
 await entry.waitFor({state:'visible'});assert.equal(await entry.count(),1);
 await entry.click();await p.locator('.asc-gallery').waitFor();
 await button(/^Fechar$/).click();await button('Próximo lugar').click();
 assert.equal(await entry.count(),1);
 const dock=p.locator('.asc-dock button');
 assert.equal(await dock.count(),5);
 for(const [width,height] of [[320,568],[568,320],[844,390],[768,1024],[1366,768],[390,844]]){
  await p.setViewportSize({width,height});
  const fits=await p.evaluate(()=>[...document.querySelectorAll('.asc-entry,.asc-dock button,.mr17-entry,.larr')].every(el=>{
   const r=el.getBoundingClientRect(),center=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
   return r.width>=40&&r.height>=39&&r.left>=0&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1&&el.contains(center)&&el.scrollHeight<=el.clientHeight+2;
  }));
  assert.ok(fits,'Lobby controls at '+width+'x'+height);
 }
 await button('Abrir Loja').click();assert.equal(await p.evaluate(()=>scr),'shop');
 assert.equal(await p.evaluate(()=>ascShards()),3);assert.deepEqual(errors,[]);
 await require('./test_titans19_browser.cjs').checkTitans(p);assert.deepEqual(errors,[]);
 console.log('ASCENSION PASS · gallery, summon, damage, terrain, loan, forge and rollback');
}
module.exports={checkAscension};
if(require.main===module)(async()=>{
 const dir=path.resolve(__dirname,'../../guest-dist');
 if(!fs.existsSync(path.join(dir,'index.html')))require('./guest-beta.cjs').createGuestDist(fs.readFileSync(path.resolve(__dirname,'../../index.html'),'utf8'),dir);
 const server=createServer(dir);await new Promise(r=>server.listen(0,'127.0.0.1',r));const b=await chromium.launch({headless:true,executablePath:process.env.MR_CHROMIUM});
 try{await checkAscension(await b.newPage({viewport:{width:390,height:844},hasTouch:true}),'http://127.0.0.1:'+server.address().port)}
 finally{await b.close();server.close()}
})().catch(e=>{console.error(e);process.exit(1)});

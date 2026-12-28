'use strict';
const assert=require('node:assert/strict');
async function checkTitans(p){
 await p.evaluate(()=>{PF.gq=1;PF.efx=1;CHR='f';scr='lobby';render()});
 await p.locator('.asc-entry').click();
 await p.locator('.t19-demo').click();
 assert.match(await p.locator('.t19-notice').innerText(),/Fúria vulcânica/);
 assert.equal(await p.locator('.t19-target').count(),1);
 assert.equal(await p.locator('.t19-weather').count(),1);
 const trial=await p.evaluate(()=>{
  const a=G.p[0],b=G.p[1],m=b.f[0];
  const before=JSON.stringify([PF.c,PF.chain19,PF.crystals19,PF.st,PF.camp17,DK]);
  const hand=a.hand.slice(0,4);
  cast(0,2,{m,s:1});cast(0,2,{m,s:1});const hp=a.hp;
  G.t=1;startTurn(1);const status=G.titan19.state;
  G.over='win';endStats();endStats();
  return {hand,status,damage:hp-a.hp,intact:before===JSON.stringify([PF.c,PF.chain19,PF.crystals19,PF.st,PF.camp17,DK])};
 });
 assert.deepEqual(trial,{hand:['mr16fm0','mr16fm1','mr16fchm','mr16frai'],status:'blocked',damage:0,intact:true});
 const tests=await p.evaluate(()=>{
  const ok=(v,why)=>{if(!v)throw Error(why)};
  PF.efx=0;busy=false;PAUSE=false;RANK=null;TOW.on=false;
  const setup=()=>{
   G={p:[newPl(['cin','cin','cin']),newPl(['cin','cin','cin'])],t:0,tc:6,mrDifficulty:'normal',over:false};
   G.p[0].hp=30;G.p[1].hp=20;
   G.p[0].f=[mk('mr16fm1'),mk('mr16fm0')];G.p[1].f=[mk('mr16fm1')];
   return G.p
  };
  for(let j=0;j<8;j++){
   const [a,b]=setup();G.mrCampaign=campaignStage(j*3+2);b.hp=21;clean();ok(!G.titan19,'early transformation');
   b.hp=20;clean();const phase=G.titan19;ok(phase.state==='rising','phase');
   titanTurn(1);ok(phase.state==='rising','missing response turn');
   titanTurn(0);ok(b.f[0].seal19,'missing target');b.f[0].hp=3;
   titanTurn(1);const state=JSON.stringify([a.hp,b.hp,b.hand.length,a.f.map(m=>[m.frozen,m.hp]),b.f[0].gb,b.f[0].hp]);
   const effects={F:a.hp===28,I:a.f[0].frozen===1,L:a.f[0].hp===4&&a.f[1].hp===2,S:a.hp===29&&b.hp===21,H:b.hp===23,T:b.f[0].gb===2,G:b.hp===21&&b.f[0].hp===4,A:b.hand.length===1};
   ok(effects[phase.stage.el],'wrong power '+phase.stage.el);
   clean();titanTurn(0);titanTurn(1);ok(phase.state==='spent'&&state===JSON.stringify([a.hp,b.hp,b.hand.length,a.f.map(m=>[m.frozen,m.hp]),b.f[0].gb,b.f[0].hp]),'double activation')
  }
  for(const side of [0,1])for(const smallFirst of [true,false]){
   const p=setup()[side];G.t=side;p.hp=25;p.ess=8;p.f=[];
   p.hand=smallFirst?['mr16fm0','mr16fm1','mr16fm0']:['mr16fm1','mr16fm0','mr16fm0'];
   summon(side,0,false);summon(side,0,false);
   ok(p.hp===(smallFirst?27:28)&&p.f.every(m=>m.gb===Number(smallFirst)),'combo order');
   summon(side,0,false);ok(p.hp===(smallFirst?29:30),'combo repeated');
   startTurn(side);ok(p.f.every(m=>m.gb===0),'defense not cleared')
  }
  PF.chain19=PF.crystals19=0;const initial=ascShards();
  for(let i=1;i<=3;i++){setup();G.over='win';endStats();endStats();ok(PF.chain19===i,'duplicate settlement')}
  ok(PF.crystals19===1&&ascShards()===initial+1,'shard');
  setup();G.mrCampaign=campaignStage(0);G.over='win';endStats();ok(PF.chain19===3,'campaign replay');
  setup();G.over='lose';endStats();ok(PF.chain19===0&&ascShards()===initial+1,'loss');
  const save=pfSave;
  try{pfSave=()=>false;PF.chain19=2;setup();G.over='win';endStats();ok(PF.chain19===2&&PF.crystals19===1&&G.titanSaveError,'rollback')}
  finally{pfSave=save}
  return true
 });
 assert.equal(tests,true);
 await p.reload({waitUntil:'load',timeout:60000});
 assert.deepEqual(await p.evaluate(()=>[PF.chain19,PF.crystals19]),[0,1]);
 console.log('TITANS 19 PASS · 8 transformations, interrupt, both pairing orders and seats, streak, reload, rollback');
}
module.exports={checkTitans};

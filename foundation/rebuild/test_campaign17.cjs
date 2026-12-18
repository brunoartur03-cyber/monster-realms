'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {REALMS,MISSIONS,normalizeCampaign,campaignStage,campaignReward,campaignClaim,campaignDeck}=require('./campaign17.cjs');
const {makeCatalog}=require('./collection16.cjs');
test('24 contiguous stages, eight distinct elemental bosses and legal tactics',()=>{
 assert.equal(REALMS.length,8);assert.equal(new Set(REALMS.map(x=>x[0])).size,8);
 assert.equal(campaignStage(-1),null);assert.equal(campaignStage(24),null);assert.equal(campaignStage('1'),null);
 for(let i=0;i<24;i++){const s=campaignStage(i);assert.equal(s.tier,i%3);assert.equal(s.realm,Math.floor(i/3));assert.equal(s.difficulty==='hard',i%3===2);assert.ok(s.coins>0&&s.xp>0)}
});
test('legacy/malformed save normalization preserves sequential progression',()=>{
 assert.deepEqual(normalizeCampaign(undefined),{v:1,frontier:0,claims:{}});
 assert.deepEqual(normalizeCampaign({frontier:1,claims:{first:1,master:1,other:1}}),{v:1,frontier:1,claims:{first:1}});
 assert.equal(normalizeCampaign({frontier:999}).frontier,24);assert.equal(normalizeCampaign({frontier:1.5}).frontier,0);
});
test('only legitimate current-stage wins advance; repeat and defeat cannot duplicate rewards',()=>{
 let p=normalizeCampaign(),coins=0,owned={};
 assert.equal(campaignReward(p,1,true,owned,'F').coins,0);
 for(let i=0;i<24;i++){
  const lose=campaignReward(p,i,false,owned,'F');assert.equal(lose.progress.frontier,i);assert.equal(lose.coins,0);assert.equal(lose.xp,0);
  const r=campaignReward(p,i,true,owned,'F');assert.equal(r.progress.frontier,i+1);assert.ok(r.first);coins+=r.coins;
  if(r.card){assert.equal(i%3,2);assert.ok(!owned[r.card]);owned[r.card]=1}
  const again=campaignReward(r.progress,i,true,owned,'F');assert.equal(again.progress.frontier,i+1);assert.equal(again.coins,5);assert.equal(again.card,null);assert.equal(again.first,false);p=r.progress;
 }
 assert.equal(Object.keys(owned).length,5);assert.ok(coins>1000);assert.equal(p.frontier,24);
});
test('milestone claims are gated, one-time, and independently earned',()=>{
 assert.equal(campaignClaim(undefined,'first'),null);assert.equal(campaignClaim({frontier:1},'master'),null);
 let p=normalizeCampaign({frontier:24});for(const [id] of MISSIONS){const r=campaignClaim(p,id);assert.ok(r.coins>0&&r.xp>0);assert.equal(campaignClaim(r.progress,id),null);p=r.progress}
 assert.equal(Object.keys(p.claims).length,MISSIONS.length);
});
test('boss and elite sidegrades preserve 20/10 ratio, copy limit, monster cost curve and elemental identity',()=>{
 const {cards,free}=makeCatalog();
 for(const [el] of REALMS){
  const preset={};[0,1,2,3,3,4,5,6].forEach((c,i)=>{const id=el+'starter'+i;cards[id]={e:el,t:'m',c};preset[id]=i<4?3:2});
  for(const [k,id] of Object.entries(free[el]))preset[id]=['chm','rai'].includes(k)?3:2;
  const curve=deck=>deck.reduce((r,id)=>(r[cards[id].c]=(r[cards[id].c]||0)+1,r),{});
  const baseline=Object.entries(preset).flatMap(([id,n])=>Array(n).fill(id));
  for(let tier=0;tier<3;tier++){const s={el,tier,style:'guardian'},d=campaignDeck(s,preset,cards);
   assert.equal(d.length,30);assert.equal(d.filter(id=>cards[id].t==='m').length,20);assert.ok(d.every(id=>cards[id].e===el));assert.ok(d.every(id=>d.filter(x=>x===id).length<=3));assert.deepEqual(curve(d.filter(id=>cards[id].t==='m')),curve(baseline.filter(id=>cards[id].t==='m')));assert.equal(d.reduce((n,id)=>n+cards[id].c,0),baseline.reduce((n,id)=>n+cards[id].c,0)+(tier===2?4:0));if(tier)assert.ok(d.includes('mr16'+el.toLowerCase()+'m0'));if(tier===2){for(const role of ['m0','m1','ward','spark','rally'])assert.equal(d.filter(id=>id==='mr16'+el.toLowerCase()+role).length,2);}
  }
 }
});

test('eight distinct compact WebP campaign landscapes',()=>{
 const assets=require('./campaign17-art.json'),seen=new Set();let bytes=0;
 for(const [el] of REALMS){const url=assets[el];assert.match(url,/^data:image\/webp;base64,/);const b=Buffer.from(url.split(',')[1],'base64');assert.equal(b.subarray(0,4).toString(),'RIFF');assert.equal(b.subarray(8,12).toString(),'WEBP');assert.ok(!seen.has(url));seen.add(url);bytes+=b.length;}
 assert.equal(seen.size,8);assert.ok(bytes<400000);
});

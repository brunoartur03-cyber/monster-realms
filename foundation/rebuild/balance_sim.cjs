'use strict';
// Reproducible, offline balance laboratory against the generated game's REAL engine.
// Neither the production game nor user saves are modified by the test.
const assert=require('node:assert/strict'),fs=require('node:fs'),http=require('node:http'),path=require('node:path');
const {chromium}=require('playwright'),{configure}=require('./build.cjs');
const root=path.resolve(__dirname,'../..');
async function simulation(options){
 const check=(ok,message)=>{if(!ok)throw Error(message+' | '+CHR+' vs '+OPP+' turn '+(G?.tc||0))};
 const rndOriginal=Math.random,renderOriginal=render,pfOriginal=pfSave,autoOriginal=accAuto;
 const balanceOriginal=typeof mrBalanceEnabled==='function'?mrBalanceEnabled:null;
 if(options.baseline&&balanceOriginal)mrBalanceEnabled=()=>false;
 const original={summon,cast,attack,sfxSummon,sfxSpell,sfxEnd,sfxCmd,sfxOuch,efxNote};
 let tracked=null,rows=[],cards={};
 const effective=id=>typeof mrBalanceCard==='function'?mrBalanceCard(id):C[id];
 const deck=g=>Object.entries(DPRE[CHS[g].el]).flatMap(([id,n])=>Array(n).fill(id));
 const seedRandom=s=>{let n=s>>>0;Math.random=()=>{n=(Math.imul(1664525,n)+1013904223)>>>0;return n/4294967296}};
 const logCard=(side,id,kind)=>{
  if(!tracked)return;
  const x=tracked[side][id]||(tracked[side][id]={played:0,attacks:0});x[kind]++;
 };
 // Intercept only bookkeeping and presentation; invoke the original rule functions.
 summon=function(i,h,d){logCard(i,G.p[i].hand[h],'played');return original.summon(i,h,d)};
 cast=function(i,h,t){logCard(i,G.p[i].hand[h],'played');return original.cast(i,h,t)};
 attack=function(i,m,t){logCard(i,m.id,'attacks');return original.attack(i,m,t)};
 render=()=>{};pfSave=()=>true;accAuto=()=>{};
 sfxSummon=sfxSpell=sfxEnd=sfxCmd=sfxOuch=efxNote=()=>{};
 PF.efx=0;PF.gq=0;PF.vm=0;PF.vs=0;PF.vib=0;SM=2;TOW.on=false;RANK=null;PAUSE=false;
 function invariant(){
  for(const p of G.p){
   check(Number.isFinite(p.hp)&&Number.isFinite(p.ess)&&p.ess>=0,'nonfinite health or essence');
   check(p.hand.length<=8&&p.f.length<=4,'hand or field overflow');
   check(p.hand.every(id=>C[id])&&p.deck.every(id=>C[id]),'invalid card');
   check(p.f.every(m=>C[m.id]&&Number.isFinite(m.hp)&&m.hp>0),'invalid living monster');
  }
 }
 // Independent deterministic policy, identical on both sides. It only
 // chooses legal actions; damage, spells, abilities, death, turns and
 // settlement all run through the actual game engine.
 function spell(i,id){
  const own=G.p[i],enemy=G.p[1-i],visible=enemy.f.filter(m=>!m.veil),target=vt(i,id);
  const opp=m=>({s:1-i,m}),ally=m=>({s:i,m});
  const best=(a,score)=>a.map(m=>({t:m,s:score(m)})).sort((a,b)=>b.s-a.s)[0];
  const hitScore=(m,d)=>Math.min(d,m.hp)*1.6+(d>=m.hp?7+atk(m)+(m.def?0:atk(m)):0);
  const dmg={chm:2,rai:3,gel:2,pil:4,dre:2}[id];
  if(dmg){
   const cand=target.map(t=>({t,s:t.m?hitScore(t.m,dmg):(enemy.hp<=dmg?10000:dmg*1.2)}));
   if(id==='gel')cand.forEach(x=>{if(x.t.m&&x.t.m.hp>dmg&&!x.t.m.frozen)x.s+=Math.min(4,atk(x.t.m))});
   if(id==='dre')cand.forEach(x=>x.s+=Math.min(2,HPMAX-own.hp));
   return cand.sort((a,b)=>b.s-a.s)[0]||null;
  }
  if(id==='ing')return {s:enemy.hp<=3?10000:3.6,t:null};
  if(id==='luz'){
   const x=best(target,t=>t.m?Math.min(4,t.m.mh-t.m.hp)*1.5:Math.min(4,HPMAX-own.hp)*1.2);
   return x&&x.s>=2?x:null;
  }
  if(id==='mur'||id==='veu'){
   if(!visible.length)return null;
   const x=best(target,t=>Math.max(0,atk(t.m))*0.7+(t.m.hp<=2?1:0)-(id==='mur'&&t.m.gb>=3||id==='veu'&&t.m.veil?8:0));
   return x&&x.s>1?x:null;
  }
  if(id==='fur'){const x=best(target,t=>atk(t.m)*.5+(!t.m.sleep&&!t.m.stuck&&!t.m.def?4:1));return x||null}
  if(id==='mal'){const x=best(target,t=>Math.min(atk(t.m),2)*2+(t.m.def?0:1));return x&&x.s>0?x:null}
  if(['des','tem','ecl','jus'].includes(id)){
   const d=id==='des'?1:2,s=enemy.f.reduce((n,m)=>n+hitScore(m,d),0)+(id==='jus'?Math.min(2,HPMAX-own.hp):0);
   return s>=2?{s,t:null}:null;
  }
  if(id==='nev'){const s=enemy.f.filter(m=>!m.frozen).reduce((n,m)=>n+Math.min(4,atk(m)),0);return s>=2?{s,t:null}:null}
  if(id==='uiv')return own.f.length>=2?{s:own.f.length*2,t:null}:null;
  if(id==='ben'){const s=own.f.reduce((n,m)=>n+Math.min(3,m.mh-m.hp),0)+Math.min(2,HPMAX-own.hp);return s>=3?{s:s*1.4,t:null}:null}
  if(['cha','sob','alb'].includes(id))return own.hand.length<=5&&own.deck.length>=2?{s:own.hand.length<=2?6:2.5,t:null}:null;
  return null;
 }
 function policy(i){
  const p=G.p[i],e=G.p[1-i],k=i?OPP:CHR;
  for(let actions=0;actions<14&&!G.over;actions++){
   const x=[];
   p.hand.forEach((id,h)=>{
    const c=effective(id);if(c.c>p.ess)return;
    if(c.t==='m'){
     if(p.f.length>=4)return;
     const s=3+c.a*1.2+c.h*.65+c.g*.4-c.c*.4+(c.sg||0)*1.8+(c.sd||0)*1.1+(c.sa||0)*e.f.length+(c.ab?.w==='sum'?1.3:0);
     x.push({id,h,s});
    }else{const v=spell(i,id);if(v)x.push({id,h,...v})}
   });
   x.sort((a,b)=>b.s-a.s);if(!x.length)break;
   const best=x[0],c=effective(best.id);
   if(c.t==='m')summon(i,best.h,c.g>=c.a+1||(p.hp<=5&&c.g>=c.a));
   else cast(i,best.h,best.t||null);
   invariant();
  }
  if(!G.over&&AU[i][0]<2){
   const vis=e.f.filter(m=>!m.veil),enemyThreat=vis.reduce((n,m)=>Math.max(n,atk(m)),0);
   const useful=({
    m:p.hp>4&&enemyThreat>=3,o:vis.some(m=>m.hp<=3)||e.hp<=2,f:e.f.length>=2||e.f.some(m=>m.hp<=2),
    i:e.f.length>=2,h:!!p.f.length&&!!vis.length,v:p.hp<=HPMAX-3&&!!vis.length,
    b:vis.length>=2&&p.deck.length>=1,w:!!vis.length||e.hp<=2,r:vis.length>=2||vis.some(m=>m.hp<=2),
    z:p.hp>2&&(e.hp<=4||p.hp>=12),l:!!vis.length||e.hp<=1
   })[k];
   if(useful){useAbX(i);invariant()}
  }
  const order=[...p.f].sort((a,b)=>atk(b)-atk(a));
  for(const m of order){
   if(G.over)break;
   if(!p.f.includes(m)||!ready(m)||m.stuck)continue;
   const movable=G.tc>=(m.bt||0)+2&&m.pmv!==G.tc;
   if(m.def&&!movable)continue;
   const choices=e.f.map(t=>{
    const d=Math.max(1,Math.floor(atk(m)*mult(C[m.id].e,C[t.id].e))-guard(t));
    const cd=mrAiCounterDamage(m,t,d>=t.hp);
    return {t:{s:1-i,m:t},s:mrHardAttackScore(m,t,d,cd,e)};
   });
   if(canHitG(i))choices.push({t:{s:1-i,m:null},s:mrHardAttackScore(m,null,atk(m),0,e)});
   choices.sort((a,b)=>b.s-a.s);const x=choices[0];
   if(!x||x.s<0){if(!m.def&&movable){m.def=true;m.pmv=G.tc;m.acted=true}continue}
   if(m.def){m.def=false;m.pmv=G.tc}
   attack(i,m,x.t);invariant();
  }
 }
 function addCardStats(decks,winner){
  for(let side=0;side<2;side++)for(const id of new Set(decks[side])){
   const c=cards[id]||(cards[id]={name:C[id].n,eligible:0,eligibleWins:0,gamesPlayed:0,winsPlayed:0,played:0,attacks:0});
   c.eligible++;if(side===winner)c.eligibleWins++;
   const t=tracked[side][id];if(t&&t.played){c.gamesPlayed++;if(side===winner)c.winsPlayed++;c.played+=t.played;c.attacks+=t.attacks}
  }
 }
 async function runMatch(a,b,seed,starter,difficulty,kind){
  seedRandom(seed);CHR=a;OPP=b;DEL=CHS[a].el;OEL=CHS[b].el;
  const decks=[deck(a),kind==='mirror'?deck(b):mrDeckFor(b,DPRE,C,CHS)];
  check(decks.every(d=>d.length===30&&d.every(id=>C[id])), 'bad deck');
  tracked=[{},{}];AU=[[0,0],[0,0]];scr='game';sel=pend=PS=null;busy=false;
  G={p:[newPl(decks[0]),newPl(decks[1])],t:starter,tc:0,over:false,dif:null,log:'',mrDifficulty:difficulty,mrStyle:MR_GUARDIANS[b]};
  draw(G.p[0],4);draw(G.p[1],5);
  const start=performance.now(),plays=PF.st.play||0,coins=PF.c;
  for(let t=0;t<120&&!G.over;t++){
   const i=(starter+t)%2;G.t=i;busy=false;startTurn(i);invariant();
   if(!G.over){
    if(kind==='live'&&i===1){busy=true;await aiPlay();busy=false}
    else policy(i);
    invariant();
   }
  }
  check(G.over==='win'||G.over==='lose','unresolved duel');
  check(G.mrStatsDone&&PF.st.play===plays+1,'not settled exactly once');
  const expected=G.over==='win'?({easy:8,normal:10,hard:15})[difficulty]:0;
  check(PF.c-coins===expected,'incorrect coins');
  const winner=G.over==='win'?0:1;
  if(kind==='mirror')addCardStats(decks,winner);
  const why=G.p[0].out||G.p[1].out?'deck':G.p[0].hp<=0||G.p[1].hp<=0?'hp':'other';
  rows.push({kind,a,b,seed,starter,difficulty,winner,turns:G.tc,why,ms:Math.round(performance.now()-start),abilities:AU.map(x=>x[0])});
 }
 try{
  const keys=[...KEYS];
  for(let i=0;i<keys.length;i++)for(let j=i+1;j<keys.length;j++)for(let k=0;k<options.seeds;k++){
   const seed=(options.seedOffset||0)+10000+i*1000+j*30+k,first=k%2;
   await runMatch(keys[i],keys[j],seed,first,'normal','mirror');
   await runMatch(keys[j],keys[i],seed,first,'normal','mirror');
  }
  for(const difficulty of ['easy','normal','hard'])for(let i=0;i<keys.length;i++)for(const gap of [1,3,5,7,9])for(let k=0;k<options.liveSeeds;k++){
   const j=(i+gap)%keys.length,seed=(options.seedOffset||0)+60000+i*1000+j*30+k;
   await runMatch(keys[i],keys[j],seed,k%2,difficulty,'live');
  }
  return {rows,cards,guardians:Object.fromEntries(keys.map(k=>[k,CHS[k].n]))};
 }finally{
  Math.random=rndOriginal;render=renderOriginal;pfSave=pfOriginal;accAuto=autoOriginal;if(balanceOriginal)mrBalanceEnabled=balanceOriginal;
  ({summon,cast,attack,sfxSummon,sfxSpell,sfxEnd,sfxCmd,sfxOuch,efxNote}=original);tracked=null;scr='lobby';
 }
}
function summarize(data){
 const mirror=data.rows.filter(r=>r.kind==='mirror'),live=data.rows.filter(r=>r.kind==='live');
 const guardians=Object.entries(data.guardians).map(([id,name])=>{
  const games=mirror.filter(r=>r.a===id||r.b===id),wins=games.filter(r=>(r.winner===0?r.a:r.b)===id).length;
  return {id,name,games:games.length,wins,rate:Math.round(1000*wins/games.length)/10};
 }).sort((a,b)=>b.rate-a.rate);
 const difficulty=['easy','normal','hard'].map(d=>{
  const games=live.filter(r=>r.difficulty===d),wins=games.filter(r=>r.winner===1).length;
  return {difficulty:d,games:games.length,aiWins:wins,aiRate:Math.round(1000*wins/games.length)/10,meanTurns:Math.round(10*games.reduce((n,r)=>n+r.turns,0)/games.length)/10};
 });
 const cardSignals=Object.entries(data.cards).filter(([id,c])=>c.gamesPlayed>=20).map(([id,c])=>({id,...c,rate:Math.round(1000*c.winsPlayed/c.gamesPlayed)/10,delta:Math.round(1000*(c.winsPlayed/c.gamesPlayed-c.eligibleWins/c.eligible))/10})).sort((a,b)=>b.delta-a.delta);
 const stats=(r)=>({matches:r.length,minTurns:Math.min(...r.map(m=>m.turns)),maxTurns:Math.max(...r.map(m=>m.turns)),meanTurns:Math.round(10*r.reduce((n,m)=>n+m.turns,0)/r.length)/10,firstWins:r.filter(m=>m.winner===m.starter).length,deckEnds:r.filter(m=>m.why==='deck').length,meanMs:Math.round(r.reduce((n,m)=>n+m.ms,0)/r.length)});
 return {guardians,difficulty,mirror:stats(mirror),live:stats(live),highestCardSignals:cardSignals.slice(0,10),lowestCardSignals:cardSignals.slice(-10).reverse()};
}
async function main(){
 let html,origin;
 const server=http.createServer((req,res)=>{if(new URL(req.url,'http://localhost').pathname==='/'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});res.end(html)}else{res.writeHead(404);res.end()}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 let browser;
 try{
  origin='http://127.0.0.1:'+server.address().port;
  html=configure(fs.readFileSync(path.join(root,'index.html'),'utf8'),'https://examplebeta.supabase.co','sb_publishable_test',origin);
  const marker='const sleep=ms=>new Promise(r=>{';assert.equal(html.split(marker).length,2);
  html=html.replace(marker,'const sleep=ms=>Promise.resolve();const mrOriginalSleep=ms=>new Promise(r=>{');
  browser=await chromium.launch({headless:true,...(process.env.MR_BROWSER_BIN?{executablePath:process.env.MR_BROWSER_BIN}:{}),args:['--no-sandbox','--disable-gpu']});
  const page=await browser.newPage({serviceWorkers:'block'});
  await page.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
  await page.goto(origin,{waitUntil:'load',timeout:60000});
  await page.waitForFunction(()=>typeof MRStorage!=='undefined'&&typeof useAbX==='function'&&typeof aiPlay==='function'&&typeof KEYS!=='undefined');
  const seeds=Number(process.env.MR_BALANCE_SEEDS||4),liveSeeds=Number(process.env.MR_BALANCE_LIVE_SEEDS||2);
  assert.ok(Number.isInteger(seeds)&&seeds>=1&&seeds<=20&&Number.isInteger(liveSeeds)&&liveSeeds>=1&&liveSeeds<=20);
  const seedOffset=Number(process.env.MR_BALANCE_SEED_OFFSET||0);
  assert.ok(Number.isSafeInteger(seedOffset)&&seedOffset>=0);
  const options={seeds,liveSeeds,seedOffset};
  const before=await page.evaluate(simulation,{...options,baseline:true});
  const after=await page.evaluate(simulation,options);
  const baseline=summarize(before),candidate=summarize(after);
  for(const summary of [baseline,candidate]){
   assert.equal(summary.mirror.matches,110*seeds);assert.equal(summary.live.matches,165*liveSeeds);
  }
  const spread=s=>s.guardians[0].rate-s.guardians.at(-1).rate;
  if(seeds>=4&&liveSeeds>=2){
   assert.ok(spread(candidate)<spread(baseline),'guardian spread should narrow');
   assert.ok(candidate.difficulty[1].aiRate>baseline.difficulty[1].aiRate,'Normal AI should improve');
   assert.ok(candidate.difficulty[2].aiRate>baseline.difficulty[2].aiRate,'Veteran AI should improve');
  }
  const output={baseline,candidate,baselineRows:before.rows,candidateRows:after.rows,baselineCards:before.cards,candidateCards:after.cards};
  if(process.env.MR_BALANCE_OUT)fs.writeFileSync(process.env.MR_BALANCE_OUT,JSON.stringify(output,null,2));
  console.log('BALANCE_SUMMARY '+JSON.stringify({baseline,candidate}));
 }finally{if(browser)await browser.close();await new Promise(r=>server.close(r))}
}
main().catch(e=>{console.error(e);process.exitCode=1});

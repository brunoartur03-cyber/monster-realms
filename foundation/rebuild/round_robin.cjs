'use strict';
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const {chromium}=require('playwright'),{guestHTML}=require('./guest-beta.cjs');
async function simulation(options){
 const check=(ok,message)=>{if(!ok)throw Error(message+' | '+CHR+' vs '+OPP+' turn '+(G?.tc||0))};
 const rndOriginal=Math.random,renderOriginal=render,pfOriginal=pfSave,autoOriginal=accAuto;
 const balanceOriginal=typeof mrBalanceEnabled==='function'?mrBalanceEnabled:null;
 
 const original={summon,cast,attack,sfxSummon,sfxSpell,sfxEnd,sfxCmd,sfxOuch,efxNote};
 let filled=-1,tracked=null,rows=[],cards={};
 const effective=id=>typeof mrBalanceCard==='function'?mrBalanceCard(id):C[id];
 const role=id=>typeof mr16Spell==='function'?mr16Spell(id):id;
 const deck=g=>Object.entries(DPRE[CHS[g].el]).flatMap(([id,n])=>Array(n).fill(id));
 const seedRandom=s=>{let n=s>>>0;Math.random=()=>{n=(Math.imul(1664525,n)+1013904223)>>>0;return n/4294967296}};
 const logCard=(side,id,kind)=>{
  if(!tracked)return;
  const x=tracked[side][id]||(tracked[side][id]={played:0,attacks:0});x[kind]++;
 };
 // Intercept only bookkeeping and presentation; invoke the original rule functions.
 summon=function(i,h,d){logCard(i,G.p[i].hand[h],'played');const res=original.summon(i,h,d);if(options.comparison&&filled<0&&G.p[i].f.length===4)filled=i;return res};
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
  const own=G.p[i],enemy=G.p[1-i],visible=enemy.f.filter(m=>!m.veil),target=vt(i,id);id=role(id);
  const opp=m=>({s:1-i,m}),ally=m=>({s:i,m});
  const best=(a,score)=>a.map(m=>({t:m,s:score(m)})).sort((a,b)=>b.s-a.s)[0];
  const hitScore=(m,d)=>Math.min(d,m.hp)*1.6+(d>=m.hp?7+atk(m)+(m.def?0:atk(m)):0);
  if(id==='mr16ward'){const x=best(target,t=>Math.min(1,t.m.mh-t.m.hp)*1.6+(visible.length&&t.m.gb<2?1:0));return x&&x.s>=2?x:null}
  if(id==='mr16spark'){const x=best(target,t=>hitScore(t.m,1)+(t.m.hp>1&&own.hand.length<=3?2:0));return x&&x.s>=2?x:null}
  if(id==='mr16rally'){const s=own.f.slice().sort((a,b)=>(b.mh-b.hp)-(a.mh-a.hp)).slice(0,2).reduce((n,m,i)=>n+(i===0?1.6:0)+Math.min(1,m.mh-m.hp)*1.5,0);return own.f.length>=2?{s,t:null}:null}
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
   const d=id==='des'?1:id==='jus'?(C.jus.areaDamage??2):2,s=enemy.f.reduce((n,m)=>n+hitScore(m,d),0)+(id==='jus'?Math.min(2,HPMAX-own.hp):0);
   return s>=2?{s,t:null}:null;
  }
  if(id==='nev'){const s=enemy.f.filter(m=>!m.frozen).reduce((n,m)=>n+Math.min(4,atk(m)),0);return s>=2?{s,t:null}:null}
  if(id==='uiv')return own.f.length>=2?{s:own.f.length*2,t:null}:null;
  if(id==='ben'){const s=own.f.reduce((n,m)=>n+Math.min(3,m.mh-m.hp),0)+Math.min(2,HPMAX-own.hp);return s>=3?{s:s*1.4,t:null}:null}
  if(['cha','sob','alb'].includes(id))return own.hand.length<=5&&own.deck.length>=2?{s:own.hand.length<=2?6:2.5,t:null}:null;
  return null;
 }
 function visibleForPulse(e){return e.hp<=2||e.f.some(m=>!m.veil&&m.hp<=2)}
 function policy(i){
  if(typeof ascAuto==="function")ascAuto(i);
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
   const useful=visibleForPulse(e);
   if(useful){useAbX(i);invariant()}
  }
  const order=[...p.f].sort((a,b)=>atk(b)-atk(a));
  for(const m of order){
   if(G.over)break;
   if(!p.f.includes(m)||!ready(m)||m.stuck)continue;
   if(m.ember&&!m.def&&G.tc>=(m.bt||0)+2&&m.pmv!==G.tc&&m.hp<=2){m.def=true;m.pmv=G.tc;continue}
   const movable=G.tc>=(m.bt||0)+2&&m.pmv!==G.tc;
   if(m.def&&!movable)continue;
   const choices=e.f.map(t=>{
    const d=typeof mr151CombatDamage==='function'?mr151CombatDamage(m,t):Math.max(1,Math.round(atk(m)*mult(C[m.id].e,C[t.id].e))-guard(t));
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
 async function runMatch(a,b,seed,starter,difficulty,kind,profile='starter',customSide=-1,stage=null){
  seedRandom(seed);CHR=a;OPP=b;DEL=CHS[a].el;OEL=CHS[b].el;
  const decks=[deck(a),stage?campaignDeck(stage,DPRE[OEL],C):deck(b)];
  if(customSide>=0){
   const d=decks[customSide],mons=d.filter(id=>C[id].t==='m'),spells=d.filter(id=>C[id].t==='s');
   const replace=(list,from,to)=>{const index=list.findIndex(id=>id===from||role(id)===from);if(index<0)throw Error('Missing fixture card '+from);list[index]=to};
   if(profile==='spell-heavy'){
    mons.splice(mons.findIndex(id=>C[id].c===6),1);mons.splice(mons.findIndex(id=>C[id].c===5),1);
    spells.push('gel','jus');
   }else if(profile==='monster-heavy'){
    spells.splice(spells.findIndex(id=>role(id)==='luz'),1);spells.splice(spells.findIndex(id=>role(id)==='cha'),1);
    mons.push(mons.find(id=>C[id].c===5),mons.find(id=>C[id].c===6));
   }else if(profile.startsWith('control-')){
    const parts=profile.split('-').slice(1);
    if(parts.includes('gel'))replace(spells,'chm','gel');
    if(parts.includes('nev'))replace(spells,'rai','nev');
    if(parts.includes('jus'))replace(spells,'chm','jus');
   }else if(profile==='control'){
    replace(spells,'chm','gel');replace(spells,'rai','nev');replace(spells,'chm','jus');
   }else if(profile==='rare'){
    for(const id of ['mr15a','mr15b','mr15c','mr15d','mr15e','mr15f']){
     const source=mons.find(m=>!m.startsWith('mr15')&&C[m].c===C[id].c);
     replace(mons,source,id);
    }
   }
   if(profile==='new-creatures'||profile==='new-mixed'){
    const el=ELEM(CHS[customSide?b:a].el).toLowerCase();
    for(const [id,cost] of [['mr16'+el+'m0',2],['mr16'+el+'m1',4]])for(let k=0;k<2;k++)replace(mons,mons.find(m=>!m.startsWith('mr16')&&C[m].c===cost),id);
   }
   if(['new-spells','new-mixed','ward-only','spark-only','rally-only'].includes(profile)){
    const el=ELEM(CHS[customSide?b:a].el).toLowerCase();
    for(const [old,id] of [['luz','mr16'+el+'ward'],['chm','mr16'+el+'spark'],['rai','mr16'+el+'rally']])if(!profile.endsWith('-only')||id.endsWith(profile.slice(0,-5)))for(let k=0;k<2;k++)replace(spells,old,id);
   }
   decks[customSide]=[...mons,...spells];
  }
  check(decks.every(d=>d.length===30&&d.every(id=>C[id]&&d.filter(x=>x===id).length<=3)), 'bad deck');
  filled=-1;tracked=[{},{}];AU=[[0,0],[0,0]];scr='game';sel=pend=PS=null;busy=false;
  G={p:[newPl(decks[0]),newPl(decks[1])],t:starter,tc:0,over:false,dif:options.tower==='legacy'?difOf(4,3):null,log:'',mrDifficulty:difficulty,mrStyle:MR_GUARDIANS[b]};
  if(kind==="live"){G.mrTower=true;G.dif=difOf(TOW.f,TOW.p)}
  if(stage){PF.camp17={v:1,frontier:stage.index,claims:{}};PF.own={};PF.cx[CHR]=0;PF.up15={};G.mrCampaign=stage;G.mrCampaignElement=ELEM(DEL);G.mrStyle=stage.style}
  draw(G.p[0],5);draw(G.p[1],5+(G.dif?.d||0));
  const start=performance.now(),plays=PF.st.play||0,coins=PF.c;
  let down=-1,actions=0;
  const mark=()=>{
   if(down>=0||G.over)return;
   const diff=G.p[0].f.length-G.p[1].f.length;
   if(Math.abs(diff)>=2)down=diff<0?0:1
  };
  if(options.combat21){
   if(options.quick){G.fast22=true;G.p=[a,b].map(k=>newPl(deck22(CHS[k].el)));for(const p of G.p)draw(p,5)}
   open21(starter,options.cap);
   swap21(0,mull21(0));swap21(1,mull21(1));round21();
   while(!G.over){
    check(++actions<600,'action limit');
    const move=choose21(G.t,options.style||'normal');
    if(G.r21.phase==='fight'&&G.r21.passes===1&&move.k==='pass')mark();check(step21(move,true),'invalid '+move.k);invariant()
   }
  }else for(let t=0;t<120&&!G.over;t++){
   const i=(starter+t)%2;G.t=i;busy=false;startTurn(i);invariant();
   if(!G.over){
    if((kind==='live'||kind==='campaign')&&i===1){busy=true;await aiPlay();busy=false}
    else policy(i);if(t%2===1)mark();
    invariant();
   }
  }
  check(G.over==='win'||G.over==='lose','unresolved duel');
  check(G.mrStatsDone&&PF.st.play===plays+1,'not settled exactly once');
  const expected=G.over==='win'?(kind==='live'?10:stage?stage.coins:({easy:8,normal:10,hard:15})[difficulty]):0;
  if(stage){check(G.mrCampaignSaved,'campaign save failed');check(PF.camp17.frontier===stage.index+Number(G.over==='win'),'incorrect campaign unlock');if(stage.tier===2&&G.over==='win')check(PF.own['mr16'+ELEM(DEL).toLowerCase()+'m0']===1,'missing boss reward')}
  check(PF.c-coins===expected,'incorrect coins');
  const winner=G.over==='win'?0:1;
  if(kind==='mirror')addCardStats(decks,winner);
  const why=G.p[0].out||G.p[1].out?'deck':G.p[0].hp<=0||G.p[1].hp<=0?'hp':'other';
  rows.push({kind,profile,customSide,a,b,down,filled,actions,rounds:options.combat21?G.r21.round:Math.ceil(G.tc/2),relation:a===b?'mirror':(ADV[ELEM(CHS[a].el)]||[]).includes(ELEM(CHS[b].el))?'advantage':(ADV[ELEM(CHS[b].el)]||[]).includes(ELEM(CHS[a].el))?'disadvantage':'neutral',seed,starter,difficulty,winner,turns:G.tc,why,ms:Math.round(performance.now()-start),abilities:AU.map(x=>x[0])});
 }
 try{
  const keys=[...KEYS];
  if(options.comparison){
   const keys8=Array.from(new Set(keys.map(k=>ELEM(CHS[k].el))));
   check(keys8.length===8,'eight realms');
   const keyFor=e=>keys.find(k=>ELEM(CHS[k].el)===e);
   for(const [i,el] of keys8.entries())for(const [j,foe] of keys8.entries()){
    const profile=options.profile||'starter';
    for(let k=0;k<options.seeds;k++){
     const seed=(Math.imul(k+1+(options.offset||0),2654435761)^Math.imul(i+1,1597334677)^Math.imul(j+1,2246822519))>>>0;
     for(const starter of [0,1])await runMatch(keyFor(el),keyFor(foe),seed,starter,'normal','mirror',profile,profile==='starter'?-1:k%2)
    }
   }
   return rows.map(r=>[ELEM(CHS[r.a].el),ELEM(CHS[r.b].el),r.starter,r.winner,r.rounds,r.down,r.relation,r.customSide,r.why,r.filled])
  }
  if(options.towerLab){
   for(const a of keys)for(const level of ['easy','normal','hard'])for(let i=0;i<keys.length;i++)for(let k=0;k<options.seeds;k++)for(let t=0;t<2;t++){
    const seed=(Math.imul(k+1,2654435761)^Math.imul(i+1,1597334677))>>>0;
    TOW={on:true,i:i*3,f:i,p:0,w:0,l:0,done:null,r:0};PF.cx={[a]:0};PF.up15={};
    await runMatch(a,keys[i],seed,t,level,'live');
   }
   return {rows};
  }
  const signature=d=>JSON.stringify(Object.entries(d).map(([id,n])=>{const c=C[id];return [c.t, c.t==='s'?role(id):null,c.c,c.a,c.g,c.h,c.ab||null,c.sd||0,c.sr||0,c.sh||0,c.sa||0,c.aa||0,n]}));
  if(typeof MR15_BASE!=='undefined'){
   const signatures=Object.values(DPRE).map(signature);
   if(new Set(signatures).size!==1)throw Error('Starter loadouts have unequal runtime mechanics');
  }
  for(let i=0;i<keys.length;i++)for(let j=i;j<keys.length;j++)for(let k=0;k<options.seeds;k++){
   const seed=(Math.imul(k+1,2654435761)^Math.imul(i+1,1597334677)^Math.imul(j+1,2246822519))>>>0;
   await runMatch(keys[i],keys[j],seed,0,'normal','mirror');
   await runMatch(keys[j],keys[i],seed,1,'normal','mirror');
   await runMatch(keys[i],keys[j],seed,1,'normal','mirror');
   await runMatch(keys[j],keys[i],seed,0,'normal','mirror');
  }
  const lab=['control-base','control-gel','control-nev','control-jus','control-gel-nev','control-gel-jus','control-nev-jus'];
  if(typeof MR15_BASE!=='undefined')for(const profile of (typeof MR16_CATALOG!=='undefined'?['control','rare','new-creatures','new-spells','new-mixed','ward-only','spark-only','rally-only',...(options.lab?lab:[])]:['control','rare']))for(let i=0;i<keys.length;i++)for(let k=0;k<options.seeds;k++){
   const seed=(Math.imul(k+1,2654435761)^Math.imul(i+1,1597334677))>>>0;
   const a=keys[i],b=keys[(i+k)%keys.length];
   await runMatch(a,b,seed,0,'normal','custom',profile,0);
   await runMatch(b,a,seed,1,'normal','custom',profile,1);
   await runMatch(a,b,seed,1,'normal','custom',profile,0);
   await runMatch(b,a,seed,0,'normal','custom',profile,1);
  }
  if(typeof campaignStage==='function')for(let index=0;index<24;index++)for(let i=0;i<keys.length;i++)for(let k=0;k<3;k++)for(let first=0;first<2;first++){
   const stage=campaignStage(index),seed=(Math.imul(index+1,2654435761)^Math.imul(i+1,1597334677)^Math.imul(k,2246822519))>>>0;
   await runMatch(keys[i],stage.guardian,seed,first,stage.difficulty,'campaign',String(index),-1,stage);
  }
  return {rows,cards,guardians:Object.fromEntries(keys.map(k=>[k,CHS[k].n]))};
 }finally{
  Math.random=rndOriginal;render=renderOriginal;pfSave=pfOriginal;accAuto=autoOriginal;if(balanceOriginal)mrBalanceEnabled=balanceOriginal;
  ({summon,cast,attack,sfxSummon,sfxSpell,sfxEnd,sfxCmd,sfxOuch,efxNote}=original);tracked=null;scr='lobby';
 }
}

async function main(){
 const raw=fs.readFileSync(path.join(__dirname,'../../index.html'),'utf8');
 let html=guestHTML(raw,{tower:true,progression:process.env.MR_BASELINE!=='1',refinement:process.env.MR_REFINEMENT!=='0',collection:process.env.MR_COLLECTION!=='0'});
 const marker='const sleep=ms=>new Promise(r=>{';
 assert.equal(html.split(marker).length,2);
 html=html.replace(marker,'const sleep=ms=>Promise.resolve();const mrOriginalSleep=ms=>new Promise(r=>{');
 const server=http.createServer((req,res)=>{res.writeHead(200,{'content-type':'text/html; charset=utf-8'});res.end(html)});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;let browser;
 try{
 browser=await chromium.launch({headless:true,executablePath:process.env.MR_CHROMIUM||undefined,args:['--no-sandbox','--disable-gpu']});
 const page=await browser.newPage();await page.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
 await page.goto(origin);await page.waitForFunction(()=>typeof mrBalanceEnabled==='function'&&typeof KEYS!=='undefined');
 const seeds=Number(process.env.MR_SEEDS||4);assert.ok(Number.isInteger(seeds)&&seeds>=1&&seeds<=50);
 const results=[await page.evaluate(simulation,{seeds,tower:'fair',towerLab:process.env.MR_TOWER_LAB==='1',lab:process.env.MR_CONTROL_LAB==='1'})];const result=results[0];
 if(process.env.MR_TOWER_LAB==='1'){
  for(const level of ['easy','normal','hard']){
   const rows=result.rows.filter(r=>r.difficulty===level),wins=rows.filter(r=>r.winner===0).length;
   console.log(level,rows.length,wins,(wins*100/rows.length).toFixed(2)+'%');
  }
  return;
 }
 const campaign=result.rows.filter(r=>r.kind==='campaign');const custom=result.rows.filter(r=>r.kind==='custom');result.rows=result.rows.filter(r=>r.kind==='mirror');
 const matrix={};for(const r of result.rows){const key=r.a+' / '+r.b;const v=matrix[key]||(matrix[key]={games:0,wins:0});v.games++;v.wins+=Number(r.winner===0)}
 const decks=Object.entries(result.guardians).map(([id,name])=>{const games=result.rows.filter(r=>r.a===id||r.b===id);return {id,name,games:games.length,wins:games.filter(r=>(r.winner===0?r.a:r.b)===id).length}}).map(x=>({...x,rate:Math.round(1000*x.wins/x.games)/10}));
 const first=result.rows.filter(r=>r.winner===r.starter).length;
 const comparison=results.map((r,i)=>({mode:'fair',matches:r.rows.length,firstRate:100*r.rows.filter(x=>x.winner===x.starter).length/r.rows.length,deckRates:Object.entries(r.guardians).map(([id,name])=>{const games=r.rows.filter(x=>x.a!==x.b&&(x.a===id||x.b===id));return {id,name,games:games.length,rate:100*games.filter(x=>(x.winner===0?x.a:x.b)===id).length/games.length}})}));
 const group=(rows,key)=>rows.reduce((o,r)=>((o[r[key]]??=[]).push(r),o),{});
 const customRates=Object.entries(group(custom,'profile')).map(([profile,rows])=>({profile,matches:rows.length,rate:100*rows.filter(r=>r.winner===r.customSide).length/rows.length}));
 const campaignRates=Object.entries(group(campaign,'difficulty')).map(([difficulty,rows])=>({difficulty,matches:rows.length,playerRate:100*rows.filter(r=>r.winner===0).length/rows.length}));
 const relations=Object.entries(group(result.rows,'relation')).map(([relation,rows])=>({relation,matches:rows.length,rate:100*rows.filter(r=>r.winner===0).length/rows.length}));
 console.log('ROUND_ROBIN '+JSON.stringify({relations,campaignRates,mode:process.env.MR_REFINEMENT==='0'?'15.0':process.env.MR_COLLECTION==='0'?'15.1':'19',comparison,seeds,matrix,customRates}));
 }finally{if(browser)await browser.close();await new Promise(r=>server.close(r))}
}
module.exports={simulation};
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1});

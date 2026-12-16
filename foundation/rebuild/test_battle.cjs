'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const {patchBattle}=require('./battle.cjs');
const raw=fs.readFileSync(path.resolve(__dirname,'../../index.html'),'utf8');
const html=patchBattle(raw);
const segment=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b,html.indexOf(a)+a.length));
function harness(){
 const timers=[],sleeps=[],starts=[],plays=[];
 const match=()=>({t:0,tc:1,over:false,p:[{f:[],hand:[]},{f:[],hand:[]}]});
 const ctx=vm.createContext({G:match(),scr:'game',busy:false,PS:null,sel:null,pend:null,PAUSE:false,
  Math,ready:m=>!m.sleep&&!m.acted,render(){},tone(){},setTimeout(fn){timers.push(fn)},sleep(){return new Promise(resolve=>sleeps.push(resolve))},
  C:{a:{e:'F'},b:{e:'I'}},atk:m=>m.a,guard:m=>m.g+(m.def?2:0),mult:()=>1});
 ctx.startTurn=i=>{starts.push([ctx.G,i]);ctx.G.tc++};
 ctx.aiPlay=async()=>{plays.push(ctx.G)};
 vm.runInContext(segment('function mrBattleCurrent(g)','function tossHtml(){')+segment('async function endTurn(){','function aiSpell(id){')+segment('function mrAiCounterDamage(','async function aiPlay(){'),ctx);
 return {ctx,timers,sleeps,starts,plays,match};
}
test('old AI delay cannot start actions or unlock a new match',async()=>{
 const h=harness(),g=h.ctx.G,p=h.ctx.endTurn();assert.equal(h.ctx.busy,true);assert.equal(g.t,1);
 h.ctx.G=h.match();h.ctx.busy=true;h.sleeps.shift()();await p;
 assert.equal(h.plays.length,0);assert.equal(h.ctx.G.tc,1);assert.equal(h.ctx.busy,true);
});
test('double end turn starts exactly one AI turn and returns once',async()=>{
 const h=harness(),g=h.ctx.G,p=h.ctx.endTurn();await h.ctx.endTurn();assert.equal(h.starts.length,1);
 h.sleeps.shift()();await p;assert.equal(h.plays.length,1);assert.deepEqual(h.starts.map(x=>x[1]),[1,0]);assert.equal(g.t,0);assert.equal(h.ctx.busy,false);
});
test('leaving the battle or ending it before the AI delay prevents actions',async()=>{
 for(const leave of [h=>h.ctx.scr='lobby',h=>h.ctx.G.over='lose']){
  const h=harness(),p=h.ctx.endTurn();leave(h);h.sleeps.shift()();await p;assert.equal(h.plays.length,0);assert.equal(h.starts.length,1);
 }
});
test('AI finishing after the match changes never advances replacement match',async()=>{
 const h=harness();let done,entered;const started=new Promise(r=>entered=r);h.ctx.aiPlay=()=>new Promise(r=>{done=r;entered()});const p=h.ctx.endTurn();h.sleeps.shift()();await started;
 assert.equal(typeof done,'function');h.ctx.G=h.match();h.ctx.busy=true;done();await p;assert.equal(h.ctx.G.tc,1);assert.equal(h.ctx.busy,true);
});
test('coin callbacks use pause-aware sleep and cannot modify replacement toss or resolve twice',async()=>{
 const h=harness();h.ctx.G.toss={st:'call',caller:1,call:null};
 const abandoned=h.ctx.tossAI();await h.ctx.tossAI();assert.equal(h.sleeps.length,1);
 const fresh=h.match();fresh.toss={st:'call',caller:1,call:null};h.ctx.G=fresh;
 h.sleeps.shift()();await abandoned;assert.equal(fresh.toss.call,null);
 fresh.toss.call='cara';const flip=h.ctx.tossFlip();await h.ctx.tossFlip();assert.equal(h.sleeps.length,1);
 h.ctx.G=h.match();h.ctx.G.toss={st:'flip',call:'cara'};h.sleeps.shift()();await flip;
 assert.equal(h.ctx.G.toss.st,'flip');
});
test('a completed result only credits coins, XP and statistics once',()=>{
 const h=harness(),ctx=h.ctx;
 ctx.G.over='win';ctx.RANK=null;ctx.TOW={on:false};ctx.PF={c:0};const stats=[],xp=[];
 ctx.inc=k=>stats.push(k);ctx.gainXP=n=>xp.push(n);ctx.pfSave=()=>{};ctx.accAuto=()=>{};
 vm.runInContext(segment('function endStats(){','function ovHtml(){'),ctx);
 ctx.endStats();ctx.endStats();
 assert.equal(ctx.PF.c,10);assert.deepEqual(stats,['play','win']);assert.deepEqual(xp,[25]);
 ctx.G=h.match();ctx.endStats();assert.equal(ctx.PF.c,10);
 ctx.G.over='lose';ctx.endStats();ctx.endStats();assert.deepEqual(stats,['play','win','play']);assert.deepEqual(xp,[25,10]);
});
test('level reward and surrender confirmation guards are installed',()=>{
 assert.ok(html.includes('!Number.isSafeInteger(L)||L<2||L>CHR_MAX'));
 assert.ok(html.includes('!Number.isSafeInteger(L)||L<2||L>WORLD_MAX'));
 assert.ok(html.includes('PS=sel=pend=null;busy=false;SURR_T=0;G.mrDifficulty='));
});
test('retaliation estimate matches attack rules',()=>{
 const h=harness(),m={id:'a',a:3,g:1,def:true},t={id:'b',a:5,g:1,def:false};
 assert.equal(h.ctx.mrAiCounterDamage(m,t,false),4);assert.equal(h.ctx.mrAiCounterDamage(m,t,true),0);
 t.def=true;assert.equal(h.ctx.mrAiCounterDamage(m,t,false),0);t.def=false;t.a=3;assert.equal(h.ctx.mrAiCounterDamage(m,t,false),0);
});
test('selection guards are installed in actual generated engine',()=>{
 assert.ok(html.includes('PS={h:i,id,g:G,turn:G.tc}'));assert.ok(html.includes('p.hand[h]!==choice.id'));
 assert.ok(html.includes('pend.g!==G||pend.turn!==G.tc'));assert.ok(html.includes('!p.f.includes(sel)||sel.hp<=0||!ready(sel)'));
});

test('difficulty defaults safely and easy varies only within eligible choices',()=>{
 const h=harness(),c=h.ctx,options=[{s:2},{s:9},{s:5},{s:-3}];
 assert.equal(c.mrDifficulty('invalid'),'normal');assert.equal(c.mrDifficultyLabel('hard'),'Veterano');
 assert.equal(c.mrChoose(options,'normal').s,9);assert.equal(c.mrChoose(options,'hard').s,9);
 assert.equal(c.mrChoose(options,'easy',()=>.99,true).s,2);
 assert.equal(c.mrChoose([{s:-2},{s:-3}],'easy',()=>.99,true).s,-2);
 assert.equal(c.mrChoose([],'hard'),null);
});
test('hard strategy values lethal spill and avoids unnecessary losses',()=>{
 const c=harness().ctx,m={a:4,hp:4},threat={a:6,hp:3,def:false},defender={a:6,hp:3,def:true};
 assert.equal(c.mrHardAttackScore(m,threat,3,0,{hp:6}),10000);
 assert.ok(c.mrHardAttackScore(m,defender,3,0,{hp:6})<10000);
 assert.ok(c.mrHardAttackScore(m,threat,1,5,{hp:20})<0);
 assert.equal(c.mrHardAttackScore(m,null,4,0,{hp:4}),10000);
});
test('hard spells choose legal lethal guardian or exposed monster targets',()=>{
 const c=harness().ctx,hidden={a:10,hp:1,veil:true},exposed={a:5,hp:2,def:false};
 const p={f:[]},e={hp:3,f:[hidden,exposed]};
 assert.equal(c.mrHardSpell('rai',false,p,e).t.m,null);
 assert.equal(c.mrHardSpell('gel',false,p,e).t.m,exposed);
 assert.equal(c.mrHardSpell('chm',false,p,{hp:20,f:[hidden]}),false);
 assert.equal(c.mrHardSummonDefense({g:2,a:3},{hp:6},{f:[exposed]}),true);
});
test('solo difficulty rewards are captured and paid once; other modes stay unchanged',()=>{
 const h=harness(),c=h.ctx;c.RANK=null;c.TOW={on:false};c.PF={c:0};const xp=[];
 c.inc=()=>{};c.gainXP=n=>xp.push(n);c.pfSave=()=>{};c.accAuto=()=>{};
 vm.runInContext(segment('function endStats(){','function ovHtml(){'),c);
 for(const [mode,coins,amount] of [['easy',8,20],['normal',10,25],['hard',15,35],[null,10,25]]){
  c.G=h.match();c.G.mrDifficulty=mode;c.G.over='win';const prev=c.PF.c;c.endStats();c.endStats();
  assert.equal(c.PF.c-prev,coins);assert.equal(xp.at(-1),amount);assert.equal(c.G.mrXp,amount);
 }
 c.G=h.match();c.G.mrDifficulty='hard';c.G.over='lose';const prev=c.PF.c;c.endStats();assert.equal(c.PF.c,prev);assert.equal(xp.at(-1),10);
});
test('difficulty control, mode isolation and feedback are integrated into generated game',()=>{
 assert.ok(html.includes('data-k="mrDifficulty"'));
 assert.ok(html.includes('(!gd&&!RANK&&!TOW.on)?mrDifficulty(PF.aiDifficulty):null'));
 assert.ok(html.includes('mrHardAttackScore(m,t,d,cd,e)'));
 assert.ok(html.includes('XP para o nível atual'));
});

test('archetypes default safely, avoid mirrors where possible, and keep boss opt-in',()=>{
 const c=harness().ctx;
 assert.equal(c.mrStyle('unknown'),'random');assert.equal(c.mrStyle('constructor'),'random');
 assert.equal(c.mrPickOpponent('aggro','r','m',()=>0),'f');
 assert.equal(c.mrPickOpponent('guardian','r','r',()=>0),'w');
 assert.equal(c.mrPickOpponent('random','z','m',()=>0),'f');
 assert.equal(c.mrPickOpponent('boss','r','m',()=>0),'z');
 assert.equal(c.mrStyleLabel('elemental'),'Elemental');
});
test('archetype decks are separate arrays with strict card and copy validation',()=>{
 const c=harness().ctx,ids=['cin','fag','pir','vor','chm','fur','ard','hel','tem','ing'];
 const base=Object.fromEntries(ids.map(id=>[id,3])),cards=Object.fromEntries(ids.map(id=>[id,{}]));
 const deck=c.mrDeckFor('f',{F:base},cards,{f:{el:'F'}});
 assert.equal(deck.length,30);assert.equal(new Set(deck).size,10);
 deck.pop();assert.equal(c.mrDeckFor('f',{F:base},cards,{f:{el:'F'}}).length,30);
 assert.throws(()=>c.mrDeckFor('f',{F:base},{},{f:{el:'F'}}),/Invalid AI deck card/);
 assert.throws(()=>c.mrDeckFor('r',{R:{a:30}},{a:{}},{r:{el:'R'}}),/Invalid AI deck size/);
});
test('styles bias only existing actions and do not change default strategy',()=>{
 const c=harness().ctx,m={t:'m',a:3,g:1,h:3,c:2},tank={t:'m',a:2,g:2,h:6,c:3},p={hp:25,f:[]};
 assert.equal(c.mrStyleScore(null,m,'x',p,p),0);
 assert.ok(c.mrStyleScore('aggro',m,'x',p,p)>c.mrStyleScore('aggro',tank,'x',p,p));
 assert.ok(c.mrStyleScore('guardian',tank,'x',p,p)>c.mrStyleScore('guardian',m,'x',p,p));
 assert.equal(c.mrStyleScore('control',{t:'s'},'gel',p,p),4);
 assert.equal(c.mrStyleDefense('guardian',tank,p,p,false),true);
 assert.equal(c.mrStyleDefense(null,tank,p,p,false),false);
});

test('feedback distinguishes elemental advantage and resistance without changing health',()=>{
 const h=harness(),c=h.ctx,g=c.G;g.mrDifficulty='normal';g.tc=3;c.C.a.n='Monstro A';c.C.b.n='Monstro B';
 const m={id:'a',hp:8},t={id:'b',hp:9};
 c.mult=()=>1.5;c.mrRecordAttack(0,m,{s:1,m:t},5);
 assert.equal(g.mrFeedback.detail,'−5 HP em Monstro B · Vantagem elemental');
 assert.equal(g.mrFeedback.turn,3);assert.equal(g.mrFeedback.kind,'attack');assert.equal(t.hp,9);
 c.mult=()=>.5;c.mrRecordAttack(1,t,{s:0,m},2);assert.match(g.mrFeedback.detail,/Resistência elemental/);
 c.mrRecordAttack(0,m,{s:1,m:null},3);assert.match(g.mrFeedback.detail,/Ataque direto/);
 const old=g.mrFeedback;g.online=true;c.mrRememberAction(0,'spell','F','Teste','Efeito');assert.equal(g.mrFeedback,old);
 g.online=false;g.guide={};c.mrRecordAttack(0,m,{s:1,m:null},3);assert.equal(g.mrFeedback,old);
 c.G=h.match();c.mrRecordAttack(0,m,{s:1,m:null},3);assert.equal(c.G.mrFeedback,undefined);
});
test('veteran attack order prioritizes legal lethal pressure without modifying the field',()=>{
 const c=harness().ctx;const weak={id:'a',hp:4,a:2,g:0},lethal={id:'b',hp:5,a:5,g:1},sleeping={id:'b',hp:5,a:10,g:1,sleep:true};
 const p={f:[weak,sleeping,lethal]},e={hp:4,f:[]},g={mrDifficulty:'hard',tc:4};
 assert.equal(c.mrAttackOrder(p,e,g)[0],lethal);assert.equal(p.f[0],weak);
 assert.equal(c.mrAttackOrder(p,e,{...g,mrDifficulty:'normal'})[0],weak);
 assert.equal(c.mrAttackOrder(p,e,{...g,guide:{}})[0],weak);
});
test('effects and attack ordering are integrated into the actual generated game',()=>{
 assert.ok(html.includes('mrRecordAttack(i,m,t,d);hit(t,d)'));
 assert.ok(html.includes('mrRememberAction(i,"spell"'));
 assert.ok(html.includes('mrRememberAction(i,"summon"'));
 assert.ok(html.includes('mrPaintBattle();return r'));
 assert.ok(html.includes('prefers-reduced-motion:reduce){.mr-cue{animation:none}}'));
 assert.ok(html.includes('if(G===match&&TH===scene&&scr==="game"&&!G.over)'));
});

test('cinematic queue is bounded, expires, and never changes HP or match state',()=>{
 const h=harness(),c=h.ctx,g=c.G;g.mrDifficulty='normal';g.tc=5;c.PF={efx:1,gq:0};
 const m={id:'a',hp:8,mh:10},target={id:'b',hp:9,mh:10};g.p[0].f=[m];g.p[1].f=[target];
 for(let i=0;i<12;i++)c.mrCineEvent('attack',1,target,'F',0,{s:0,m},'leap',100+i);
 assert.equal(g.mrCine.length,4);assert.equal(g.mrCine[0].at,108);assert.equal(g.mrCine[3].style,'slash');
 assert.equal(g.mrCine[3].point.slot,0);assert.equal(g.mrCine[3].from.s,0);
 assert.equal(c.mrCineQueue(g,1000).length,0);
 assert.equal(m.hp,8);assert.equal(target.hp,9);assert.equal(g.tc,5);
 c.PF.gq=2;for(let i=0;i<12;i++)c.mrCineEvent('spell',1,target,'I',0,null,null,100+i);
 assert.equal(g.mrCine.length,8);
 c.mrCineEvent('fall',1,{id:'a'},'N',0,null,null,112);assert.equal(g.mrCine.length,8);
 assert.equal(g.mrCine.at(-1).kind,'spell');
 c.G=h.match();c.G.mrDifficulty='normal';assert.equal(c.G.mrCine,undefined);
});
test('effects honor accessibility, pause and mode isolation; hit/heal numbers reflect actual HP',()=>{
 const h=harness(),c=h.ctx,g=c.G;g.mrDifficulty='normal';c.PF={efx:1,gq:2};c.HPMAX=30;
 const m={id:'a',hp:3,mh:10};g.p[0].f=[m];
 c.mrCineDelta({s:0,m},7,'damage');assert.equal(g.mrCine.at(-1).amount,3);
 c.mrCineDelta({s:0,m},20,'heal');assert.equal(g.mrCine.at(-1).amount,7);
 c.mrCineDelta({s:0,m},0,'damage');assert.equal(g.mrCine.at(-1).kind,'status');
 assert.equal(m.hp,3);
 const before=g.mrCine;c.PF.efx=0;c.mrCineEvent('summon',0,m,'F');assert.equal(g.mrCine,before);
 c.PF.efx=1;c.matchMedia=()=>({matches:true});c.mrCineEvent('summon',0,m,'F');assert.equal(g.mrCine,before);
 c.matchMedia=()=>({matches:false});c.PAUSE=true;c.mrCineEvent('summon',0,m,'F');assert.equal(g.mrCine,before);
 c.PAUSE=false;g.online=true;c.mrCineEvent('summon',0,m,'F');assert.equal(g.mrCine,before);
 g.online=false;g.guide={};c.mrCineEvent('summon',0,m,'F');assert.equal(g.mrCine,before);
});
test('visual events connect to the actual damage, cast, summon, skill and defeat boundaries',()=>{
 assert.ok(html.includes('function hit(t,n){mrCineDelta(t,n,"damage");vib(35)'));
 assert.ok(html.includes('function heal(t,n){mrCineDelta(t,n,"heal")'));
 assert.ok(html.includes('mrCineEvent("summon",i,p.f[p.f.length-1],C[id].e)'));
 assert.ok(html.includes('mrCineEvent("fall",s,m,C[m.id].e);m.dead=1'));
 assert.ok(html.includes("mrCineEvent('skill',i,m,c.e)"));
 assert.ok(html.includes('mrCineEvent("spell",t?t.s:i,t?t.m:null,C[id].e)'));
 assert.ok(html.includes('mrCineRender();mrPaintBattle();return r'));
 assert.ok(html.includes('.mr-cinematics{display:none!important}'));
});

test('arena palettes preserve selected themes and equipped skin variants',()=>{
 const c=harness().ctx;
 assert.deepEqual([0,1,2,3,4].map(i=>c.mrArenaProfile(i,null).kind),['fire','ice','storm','abyss','light']);
 assert.equal(c.mrArenaProfile(0,'Floresta').kind,'forest');
 assert.equal(c.mrArenaProfile(3,'Aurora Carmesim').kind,'blood');
 assert.equal(c.mrArenaProfile(1,'constructor').kind,'ice');
 c.PF={rsk:{campo:0}};c.SKFIELD=['owned-art'];c.RSK={campo:[['Aurora']]};
 const skin=c.mrArenaSkin();assert.equal(skin.src,'owned-art');assert.equal(skin.name,'Aurora');
 c.PF.rsk.campo=999;assert.equal(c.mrArenaSkin(),null);
});
test('arena motion, particle budget and lighting are adaptive and bounded',()=>{
 const h=harness(),c=h.ctx,g=c.G;g.mrDifficulty='normal';c.PF={gq:2,efx:1};c.mrPerfQuality=()=>c.PF.gq;
 assert.equal(c.mrArenaMotion(g),true);
 assert.equal(c.mrArenaDensity({gq:0},1200),0);
 assert.equal(c.mrArenaDensity({gq:1},1200),.45);
 assert.equal(c.mrArenaDensity({gq:3},400),.62);
 assert.equal(c.mrArenaDensity({gq:3},1200),1);
 const pt={s:1,slot:0,x:-4,z:-3};g.mrCine=[{kind:'spell',point:pt,element:'I',at:100}];
 const active=c.mrArenaReaction(g,480);assert.equal(active.point,pt);assert.equal(active.color,'#9deaff');
 assert.equal(c.mrArenaReaction(g,900),null);
 assert.ok(c.mrArenaLight(g,0,480,true)>.72&&c.mrArenaLight(g,0,480,true)<1.2);
 assert.equal(c.mrArenaLight(g,0,480,false),.7);
 c.PF.gq=0;assert.equal(c.mrArenaMotion(g),false);
 c.PF.gq=3;c.PF.efx=0;assert.equal(c.mrArenaMotion(g),false);
 c.PF.efx=1;c.matchMedia=()=>({matches:true});assert.equal(c.mrArenaMotion(g),false);
 c.matchMedia=()=>({matches:false});c.PAUSE=true;assert.equal(c.mrArenaMotion(g),false);
 c.PAUSE=false;g.online=true;assert.equal(c.mrArenaMotion(g),false);assert.equal(c.mrArenaReaction(g,480),null);
});
test('camera preserves target, interpolates, and resets when a duel changes',()=>{
 const h=harness(),c=h.ctx,g=c.G;g.mrDifficulty='normal';
 let pos,look;const T={cam:{position:{set:(...p)=>{pos=p}},lookAt:(...p)=>{look=p}}};
 c.mrArenaCamera(T,g,[0,10,12],[0,0,0],.016,true);assert.deepEqual(pos,[0,10,12]);
 const target=[10,10,12];c.mrArenaCamera(T,g,target,[1,0,0],.016,true);
 assert.ok(pos[0]>0&&pos[0]<10);assert.ok(look[0]>0&&look[0]<1);assert.deepEqual(target,[10,10,12]);
 const next=h.match();next.mrDifficulty='normal';c.mrArenaCamera(T,next,target,[1,0,0],.016,true);assert.deepEqual(pos,target);
 c.mrArenaCamera(T,next,[0,17,6],[0,0,0],.016,false);assert.deepEqual(pos,[0,17,6]);assert.equal(T.mrArenaView,null);
});
test('arena integration preserves base art and caps the original ambient renderer',()=>{
 assert.ok(html.includes('return skinFieldBg()||o()'));
 assert.ok(html.includes('mrArenaPaint();mrCineRender();mrPaintBattle();return r'));
 assert.ok(html.includes('mrArenaSolo(G)&&!mrArenaMotion(G)'));
 assert.ok(html.includes('FX.parts.length>N)FX.parts.length=N'));
 assert.ok(html.includes('mrArenaCamera(T,G,'));
 assert.ok(html.includes('T.pt.visible=motion'));
});

test('solo summon defers settlement until all effects resolve and latches the outcome',()=>{
 const h=harness(),ctx=h.ctx;ctx.NOB=0;
 let settlements=0,sounds=0;ctx.endStats=()=>settlements++;ctx.sfxEnd=()=>sounds++;
 vm.runInContext(segment('function clean(deferResult=false){','function startTurn(i){'),ctx);
 const g=ctx.G;g.mrDifficulty='normal';g.p[0].hp=1;g.p[1].hp=0;
 ctx.clean(true);assert.equal(g.over,false);assert.equal(settlements,0);assert.equal(sounds,0);
 // Second phase can exhaust the summoner: preserve the established tie rule.
 g.p[0].hp=0;ctx.clean();assert.equal(g.over,'lose');assert.equal(settlements,1);assert.equal(sounds,1);
 g.p[0].hp=5;ctx.clean();assert.equal(g.over,'lose');assert.equal(settlements,1);assert.equal(sounds,1);
 const other=h.match();ctx.G=other;other.p[0].hp=5;other.p[1].hp=0;
 ctx.clean(true);assert.equal(other.over,'win','non-solo settlement remains unchanged');
});
test('solo result captures actual character and world XP once and keeps payout rules',()=>{
 for(const [difficulty,won,coins,pct] of [['easy',true,8,20],['normal',true,10,25],['hard',true,15,35],['hard',false,0,10]]){
  const h=harness(),c=h.ctx,g=c.G;g.mrDifficulty=difficulty;g.over=won?'win':'lose';g.tc=7;
  c.RANK=null;c.TOW={on:false};c.CHR='a';c.PF={c:3,cx:{a:11},wx:22};c.inc=()=>{};c.pfSave=()=>{};c.accAuto=()=>{};
  c.gainXP=n=>{assert.equal(n,pct);c.PF.cx.a+=2*n;c.PF.wx+=3*n};
  vm.runInContext(segment('function endStats(){','function ovHtml(){'),c);
  c.endStats();c.endStats();assert.equal(c.PF.c,3+coins);assert.equal(g.mrXp,pct);
  assert.equal(g.mrResult.guardianXp,2*pct);assert.equal(g.mrResult.worldXp,3*pct);assert.equal(g.mrResult.turns,7);
  assert.ok(c.mrSoloDebrief(g).includes('Guardião: +'+2*pct+' XP'));g.online=true;assert.equal(c.mrSoloDebrief(g),'');
 }
 assert.ok(html.includes("fxRun(i,p.f[p.f.length-1],'sum');clean(true);"));
});

test('experimental card values apply only to free solo and never mutate base definitions',()=>{
 const h=harness(),c=h.ctx,g=c.G;const rock={a:1,g:4,h:5,t:'m',e:'T'};c.C.nr4=rock;
 assert.equal(c.mrBalanceStat('nr4','g'),4);g.mrDifficulty='normal';
 assert.equal(c.mrBalanceStat('nr4','g'),2);assert.equal(c.mrBalanceCard('nr4').h,4);
 assert.equal(rock.g,4);assert.equal(rock.h,5);
 for(const mode of ['online','guide']){g[mode]=true;assert.equal(c.mrBalanceCard('nr4'),rock);delete g[mode]}
 c.scr='lobby';assert.equal(c.mrBalanceCard('nr4'),rock);
 assert.ok(html.includes('function cardH(id,m,cls,at){const c=mrBalanceCard(id)'));
 assert.ok(html.includes('const id=G.p[0].hand[PS.h],c=mrBalanceCard(id)'));
 assert.ok(html.includes('<b>Sorteio</b>${mrBalanceMatchNotice(G)}'));
});
test('normal/veteran AI uses the existing limited skill only when useful',()=>{
 const h=harness(),c=h.ctx,g=c.G;g.mrDifficulty='normal';c.OPP='l';c.AU=[[0,0],[0,0]];g.p[1].hp=20;g.p[0].hp=9;
 g.p[0].f=[{id:'a',a:3,hp:3}];assert.equal(c.mrAiSkillWanted(g),false);
 g.mrDifficulty='hard';assert.equal(c.mrAiSkillWanted(g),true);
 c.AU[1][0]=2;assert.equal(c.mrAiSkillWanted(g),false);c.AU[1][0]=0;
 g.mrDifficulty='easy';assert.equal(c.mrAiSkillWanted(g),false);g.mrDifficulty='hard';g.online=true;
 assert.equal(c.mrAiSkillWanted(g),false);
 assert.ok(html.includes('useAbX(1,true)'));
});
test('veteran spell planner avoids redundant defense and freeze, preserves legal targets',()=>{
 const c=harness().ctx;c.HPMAX=40;const p={hp:25,f:[]},e={hp:25,f:[{id:'a',a:4,hp:5,frozen:1}]};
 const own={id:'b',a:3,hp:3,mh:5,gb:3,veil:1};p.f=[own];c.vt=()=>[{s:1,m:own}];
 assert.equal(c.mrBalanceHardSpell('mur',{s:1,t:{s:1,m:own}},p,e),false);
 assert.equal(c.mrBalanceHardSpell('veu',{s:1,t:{s:1,m:own}},p,e),false);
 assert.equal(c.mrBalanceHardSpell('nev',{s:5},p,e),false);
 own.gb=0;assert.equal(c.mrBalanceHardSpell('mur',false,p,e).t.m,own);
});
test('solo fast action selection preserves the first highest score and does not alter candidates',()=>{
 const c=harness().ctx;c.G.mrDifficulty='hard';const x=[{id:'a',s:3},{id:'b',s:9},{id:'c',s:9}];
 assert.equal(c.mrChoose(x,'hard'),x[1]);assert.equal(c.mrChoose(x,'normal'),x[1]);assert.equal(c.mrChoose([],'hard'),null);
 assert.deepEqual(x.map(t=>t.id),['a','b','c']);
});
test('solo returned and revived monsters respect hand cap and cannot duplicate into graveyard',()=>{
 const h=harness(),c=h.ctx,g=c.G;c.NOB=0;c.PF={efx:0};c.abDeath=()=>{};c.endStats=()=>{};c.sfxEnd=()=>{};c.fxRun=()=>{};
 c.C.rt={e:'F',ab:{w:'die',f:[['returnHand',0]]}};c.C.rv={e:'F',ab:{w:'die',f:[['revive',3]]}};
 c.mk=id=>({id,hp:5,mh:5,def:true,a:1});c.efxNote=()=>{};g.mrDifficulty='normal';g.p[0].hp=g.p[1].hp=40;
 vm.runInContext(segment('function clean(deferResult=false){','function startTurn(i){')+segment('fxRun=function(i,m,w,src){','</script>'),c);
 const p=g.p[0];const dead=id=>({id,hp:0,mh:5,def:true,a:1});
 p.hand=Array(7).fill('a');p.f=[dead('rt')];c.clean();assert.equal(p.hand.length,8);assert.equal((p.gy||[]).length,0);
 p.f=[dead('rt')];c.clean();assert.equal(p.hand.length,8);assert.deepEqual(Array.from(p.gy),['rt']);
 p.f=[dead('rv')];c.clean();assert.equal(p.f.length,1);assert.equal(p.f[0].hp,3);assert.deepEqual(Array.from(p.gy),['rt']);
 p.f[0].hp=0;c.clean();assert.equal(p.f.length,0);assert.deepEqual(Array.from(p.gy),['rt','rv']);
});
test('solo Dorvan death trigger is bounded per turn; the non-solo passive stays unchanged',()=>{
 const h=harness(),c=h.ctx,g=c.G;g.mrDifficulty='normal';c.CHR='r';c.OPP='m';c.strongest=a=>a[0];c.inc=()=>{};c.hit=(t,n)=>{t.m.hp-=n};
 const m={hp:10};g.p[1].f=[m];
 vm.runInContext(segment('function abDeath(s,m){','function useAb(){'),c);
 c.abDeath(0,{});c.abDeath(0,{});assert.equal(m.hp,9);
 g.tc++;c.abDeath(0,{});assert.equal(m.hp,8);g.mrDifficulty=null;
 c.abDeath(0,{});c.abDeath(0,{});assert.equal(m.hp,6);
});

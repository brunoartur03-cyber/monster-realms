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
  Math,render(){},tone(){},setTimeout(fn){timers.push(fn)},sleep(){return new Promise(resolve=>sleeps.push(resolve))},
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
 assert.ok(html.includes('PS=sel=pend=null;busy=false;SURR_T=0;if(gd)'));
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

'use strict';
// Apply narrowly scoped fixes to the offline engine of the generated independent beta.
// Fail the build rather than silently patch a different upstream game revision.
function patchBattle(html){
 const once=(a,b)=>{const i=html.indexOf(a);if(i<0||html.indexOf(a,i+a.length)>=0)throw Error('Battle marker changed: '+a.slice(0,100));html=html.slice(0,i)+b+html.slice(i+a.length)};
 const section=(start,end,replacement)=>{const i=html.indexOf(start),j=html.indexOf(end,i+start.length);if(i<0||j<0||html.indexOf(start,i+start.length)>=0)throw Error('Battle section changed: '+start);html=html.slice(0,i)+replacement+'\n'+html.slice(j)};
 section('function tossAI(){','function tossHtml(){',String.raw`
function mrBattleCurrent(g){return !!g&&G===g&&scr==='game'&&!g.over}
function mrAiCurrent(g,turn){return mrBattleCurrent(g)&&g.t===1&&g.tc===turn}
function mrTossCurrent(g,t,phase){return mrBattleCurrent(g)&&g.toss===t&&t.st===phase}
// Solo difficulty is captured at match creation; tower, tutorial and ranked
// modes retain their existing rules and rewards.
function mrDifficulty(value){return ['easy','normal','hard'].includes(value)?value:'normal'}
function mrDifficultyLabel(value){return {easy:'Aprendiz',normal:'Normal',hard:'Veterano'}[mrDifficulty(value)]}
function mrChoose(options,mode,rng=Math.random,positive=false){
 const sorted=[...options].sort((a,b)=>b.s-a.s);if(!sorted.length)return null;
 if(mode!=='easy'||(positive&&sorted[0].s<0))return sorted[0];
 const pool=sorted.filter(x=>!positive||x.s>=0).slice(0,3);
 return pool[Math.min(pool.length-1,Math.max(0,Math.floor(rng()*pool.length)))];
}
function mrSoloReward(g,won){
 if(!won)return {coins:0,xp:10};
 return g.mrDifficulty==='hard'?{coins:15,xp:35}:g.mrDifficulty==='easy'?{coins:8,xp:20}:{coins:10,xp:25};
}
function mrHardAttackScore(m,t,d,cd,enemy){
 if(!t)return enemy.hp<=d?10000:d*1.2;
 const killed=d>=t.hp,spill=killed&&!t.def?atk(t):0;
 if(spill>0&&enemy.hp<=spill)return 10000;
 const threat=atk(t),lost=cd>=m.hp;
 return Math.min(d,t.hp)+(killed?12+threat+spill:0)-cd*.7-(lost?14+atk(m):0)+(killed?0:Math.min(threat,5)*.3);
}
function mrHardSummonDefense(card,own,enemy){
 const pressure=enemy.f.reduce((n,m)=>n+(m.hp>0&&!m.def?atk(m):0),0);
 return card.g>card.a||(own.hp<=pressure+5&&card.g+2>=card.a);
}
function mrHardSpell(id,base,p,e){
 const lethal={chm:2,rai:3,ing:3}[id];
 if(lethal&&e.hp<=lethal)return {s:10000,t:id==='ing'?undefined:{s:0,m:null}};
 if(id==='chm'||id==='rai'||id==='pil'||id==='gel'||id==='dre'){
  const dmg={chm:2,rai:3,pil:4,gel:2,dre:2}[id];
  const targets=e.f.filter(m=>m.hp>0&&!m.veil&&m.hp<=dmg);
  const t=targets.sort((a,b)=>((b.def?0:atk(b))+atk(b))-((a.def?0:atk(a))+atk(a)))[0];
  if(t)return {s:12+atk(t)+(t.def?0:atk(t))+(id==='dre'?2:0)+(t.def||e.hp>atk(t)?0:10000),t:{s:0,m:t}};
 }
 return base;
}
async function tossAI(){
 const g=G,t=g&&g.toss;if(!t||!mrTossCurrent(g,t,'call')||t.caller!==1||t.call||t.waiting)return;
 t.waiting=true;await sleep(1000);if(!mrTossCurrent(g,t,'call')||t.call)return;
 t.call=Math.random()<.5?'cara':'coroa';render();
 await sleep(900);if(mrTossCurrent(g,t,'call'))return tossFlip()
}
async function tossFlip(){
 const g=G,t=g&&g.toss;if(!t||!mrTossCurrent(g,t,'call')||!['cara','coroa'].includes(t.call))return;
 t.st='flip';render();await sleep(1700);if(!mrTossCurrent(g,t,'flip'))return;
 t.res=Math.random()<.5?'cara':'coroa';t.win=t.call===t.res?t.caller:1-t.caller;t.st='res';render()
}
function tossGo(){
 const g=G,t=g&&g.toss;if(!t||!mrTossCurrent(g,t,'res')||![0,1].includes(t.win))return;
 g.toss=null;if(t.win===0){busy=false;g.t=0;startTurn(0);if(!g.over)g.log='Você começa!';render()}else return aiFirst()
}
async function mrRunAiTurn(g){
 const turn=g.tc;
 try{
  if(mrAiCurrent(g,turn)){await sleep(700);if(mrAiCurrent(g,turn))await aiPlay()}
  if(mrAiCurrent(g,turn)){g.t=0;startTurn(0);if(!g.over)g.log='Sua vez!'}
 }finally{
  // Never unlock or repaint a replacement match or another turn.
  if(G===g&&scr==='game'&&(g.tc===turn||(g.t===0&&g.tc===turn+1))){busy=false;render()}
 }
}
async function aiFirst(){
 const g=G;if(!mrBattleCurrent(g)||g.t!==0||g.toss)return;
 busy=true;PS=sel=pend=null;g.t=1;startTurn(1);if(!g.over)g.log='Adversário começa!';render();return mrRunAiTurn(g)
}
`);
 section('async function endTurn(){','function aiSpell(id){',String.raw`
async function endTurn(){
 const g=G;if(!mrBattleCurrent(g)||g.t!==0||busy||g.toss||PAUSE)return;
 tone(400,300,.15,'triangle',.12);PS=sel=pend=null;busy=true;g.t=1;startTurn(1);
 if(!g.over)g.log='Vez do adversário...';render();return mrRunAiTurn(g)
}
`);
 once('const p=G.p[1],e=G.p[0],g0=G;let again=true;','const g0=G,turn=g0.tc,p=g0.p[1],e=g0.p[0];let again=true;');
 once('while(again&&!G.over&&G===g0)','while(again&&mrAiCurrent(g0,turn))');
 once('if(G.over||G!==g0)break;if(m.hp<=0','if(!mrAiCurrent(g0,turn))break;if(m.hp<=0');
 once('const cd=k?0:Math.max(1,Math.floor(atk(t)*mult(B.e,A.e))-guard(m));','const cd=mrAiCounterDamage(m,t,k);');
 once('async function aiPlay(){',String.raw`// Match attack()'s existing retaliation rule, including the loss of defense guard
// when the attacker changes to attack position. This changes AI choices, not card stats.
function mrAiCounterDamage(m,t,killed){
 if(killed||t.def||atk(t)<=atk(m))return 0;
 return Math.max(1,Math.floor(atk(t)*mult(C[t.id].e,C[m.id].e))-(guard(m)-(m.def?2:0)))
}
async function aiPlay(){`);
 once('sel=pend=null;busy=false;if(gd){','PS=sel=pend=null;busy=false;SURR_T=0;G.mrDifficulty=(!gd&&!RANK&&!TOW.on)?mrDifficulty(PF.aiDifficulty):null;if(gd){');
 once("if(k==='tossC'||k==='tossK'){const T=G.toss;if(!T||T.st!=='call'||T.caller!==0)return true;","if(k==='tossC'||k==='tossK'){const T=G&&G.toss;if(!T||!mrTossCurrent(G,T,'call')||T.caller!==0||T.call)return true;");
 once("if(k==='sumA'||k==='sumD'){if(PS==null)return true;const h=PS.h;PS=null;const p=G.p[0];if(!p.hand[h]){render();return true}","if(k==='sumA'||k==='sumD'){if(PS==null)return true;const choice=PS;PS=null;if(!mrBattleCurrent(choice.g)||G.t!==0||busy||G.toss||G.tc!==choice.turn){render();return true}const h=choice.h,p=G.p[0],card=C[p.hand[h]];if(p.hand[h]!==choice.id||!card||card.t!=='m'||p.ess<card.c){render();return true}");
 once("PS={h:i};return say('Escolha a posição de '+c.n+'.')","PS={h:i,id,g:G,turn:G.tc};return say('Escolha a posição de '+c.n+'.')");
 once("if(k==='h'){pend=null;sel=null;const id=p.hand[i],c=C[id];","if(k==='h'){PS=pend=null;sel=null;const id=p.hand[i],c=C[id];if(!c)return;");
 once("pend={h:i};return say('Escolha o alvo de '+c.n+'.')","pend={h:i,id,g:G,turn:G.tc};return say('Escolha o alvo de '+c.n+'.')");
 once("if(k==='own')t={s:0,m:p.f[i]};","if((k==='own'&&!p.f[i])||(k==='en'&&!q.f[i]))return;if(k==='own')t={s:0,m:p.f[i]};");
 once("if(pend){const id=p.hand[pend.h],hi=pend.h;if(!vt(0,id).some(x=>x.s===t.s&&x.m===t.m))","if(pend){const id=p.hand[pend.h],hi=pend.h;if(pend.g!==G||pend.turn!==G.tc||id!==pend.id||!C[id]||p.ess<C[id].c){pend=null;return say('Carta indisponível.')}if(!t||!vt(0,id).some(x=>x.s===t.s&&x.m===t.m))");
 once("if(sel.stuck)return say('Congelado: só pode defender.');","if(!p.f.includes(sel)||sel.hp<=0||!ready(sel)){sel=null;return say('Esse monstro não pode agir agora.')}if(sel.stuck)return say('Congelado: só pode defender.');");
 // The original AI uses the same legal actions in every difficulty. Hard mode
 // values threats, lethal damage, guardian protection and survival more highly.
 once("if(c.t==='m'){if(p.f.length<4)o.push({i,s:c.c+c.a/2+(c.pa?1:0)})}else{const r=aiSpell(id);if(r)o.push({i,s:r.s,t:r.t})}});","if(c.t==='m'){if(p.f.length<4)o.push({i,s:c.c+c.a/2+(c.pa?1:0)})}else{const base=aiSpell(id),r=g0.mrDifficulty==='hard'?mrHardSpell(id,base,p,e):base;if(r)o.push({i,s:r.s,t:r.t})}});");
 once("if(o.length){o.sort((a,b)=>b.s-a.s);const x=o[0],id=p.hand[x.i];","if(o.length){const x=mrChoose(o,g0.mrDifficulty),id=p.hand[x.i];");
 once("if(C[id].t==='m')summon(1,x.i,C[id].g>C[id].a);else cast(1,x.i,x.t||null);","if(C[id].t==='m')summon(1,x.i,g0.mrDifficulty==='hard'?mrHardSummonDefense(C[id],p,e):C[id].g>C[id].a);else cast(1,x.i,x.t||null);");
 once("s:(k?10:0)+d-(cd>=m.hp?8:0)-cd*.3","s:g0.mrDifficulty==='hard'?mrHardAttackScore(m,t,d,cd,e):(k?10:0)+d-(cd>=m.hp?8:0)-cd*.3");
 once("s:atk(m)*1.2+(e.hp<=atk(m)?30:0)","s:g0.mrDifficulty==='hard'?mrHardAttackScore(m,null,atk(m),0,e):atk(m)*1.2+(e.hp<=atk(m)?30:0)");
 once("o.sort((a,b)=>b.s-a.s);\n if(!o.length||o[0].s<0)","const choice=mrChoose(o,g0.mrDifficulty,Math.random,true);\n if(!choice||choice.s<0)");
 once("attack(1,m,o[0].t);G.log='Adversário atacou com '+A.n+'.'","attack(1,m,choice.t);G.log='Adversário atacou com '+A.n+'.'");
 once("function metaAct(k,i){if(cfgAct(k))return true;","function metaAct(k,i){if(k==='mrDifficulty'&&scr==='cfg'){const modes=['easy','normal','hard'];PF.aiDifficulty=modes[(modes.indexOf(mrDifficulty(PF.aiDifficulty))+1)%modes.length];pfSave();render();return true}if(cfgAct(k))return true;");
 once("${accHtml()}<div class=\"mt-c\"><div class=\"mt-i\"><b>Nick</b>","${accHtml()}<div class=\"mt-c\"><div class=\"mt-i\"><b>Dificuldade do duelo solo</b><small>Aprendiz, Normal ou Veterano · afeta apenas duelos livres contra a IA</small></div><button class=\"mb\" data-k=\"mrDifficulty\">${mrDifficultyLabel(PF.aiDifficulty)}</button></div><div class=\"mt-c\"><div class=\"mt-i\"><b>Nick</b>");
 once("g.log='Você começa!';render()","g.log='Você começa!'+(g.mrDifficulty?' · '+mrDifficultyLabel(g.mrDifficulty):'');render()");
 once("G.rw=w?10:0;gainXP(w?25:10);","const reward=mrSoloReward(G,w);G.rw=reward.coins;G.mrXp=reward.xp;gainXP(reward.xp);");
 once("return `<h2>${h1}</h2>${sc}${rw}${btn}`","return `<h2>${h1}</h2>${sc}${rw}${G.mrDifficulty?'<p>Duelo '+mrDifficultyLabel(G.mrDifficulty)+' · +'+G.mrXp+'% XP para o nível atual</p>':''}${btn}`");
 // Settlement must be idempotent even if a second end-of-match callback runs.
 once("function endStats(){const w=G.over==='win';","function endStats(){if(!G||!['win','lose'].includes(G.over)||G.mrStatsDone)return;G.mrStatsDone=true;const w=G.over==='win';");
 // Level 1 is the starting level, not a reward; reject non-integer or invalid requests.
 once("if(PF.lcl[key]||L>cl.L)","if(!Number.isSafeInteger(L)||L<2||L>CHR_MAX||PF.lcl[key]||L>cl.L)");
 once("if(PF.wl[L]||L>wl.L)","if(!Number.isSafeInteger(L)||L<2||L>WORLD_MAX||PF.wl[L]||L>wl.L)");
 return html;
}
module.exports={patchBattle};

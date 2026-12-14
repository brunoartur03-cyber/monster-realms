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
 once('sel=pend=null;busy=false;if(gd){','PS=sel=pend=null;busy=false;SURR_T=0;if(gd){');
 once("if(k==='tossC'||k==='tossK'){const T=G.toss;if(!T||T.st!=='call'||T.caller!==0)return true;","if(k==='tossC'||k==='tossK'){const T=G&&G.toss;if(!T||!mrTossCurrent(G,T,'call')||T.caller!==0||T.call)return true;");
 once("if(k==='sumA'||k==='sumD'){if(PS==null)return true;const h=PS.h;PS=null;const p=G.p[0];if(!p.hand[h]){render();return true}","if(k==='sumA'||k==='sumD'){if(PS==null)return true;const choice=PS;PS=null;if(!mrBattleCurrent(choice.g)||G.t!==0||busy||G.toss||G.tc!==choice.turn){render();return true}const h=choice.h,p=G.p[0],card=C[p.hand[h]];if(p.hand[h]!==choice.id||!card||card.t!=='m'||p.ess<card.c){render();return true}");
 once("PS={h:i};return say('Escolha a posição de '+c.n+'.')","PS={h:i,id,g:G,turn:G.tc};return say('Escolha a posição de '+c.n+'.')");
 once("if(k==='h'){pend=null;sel=null;const id=p.hand[i],c=C[id];","if(k==='h'){PS=pend=null;sel=null;const id=p.hand[i],c=C[id];if(!c)return;");
 once("pend={h:i};return say('Escolha o alvo de '+c.n+'.')","pend={h:i,id,g:G,turn:G.tc};return say('Escolha o alvo de '+c.n+'.')");
 once("if(k==='own')t={s:0,m:p.f[i]};","if((k==='own'&&!p.f[i])||(k==='en'&&!q.f[i]))return;if(k==='own')t={s:0,m:p.f[i]};");
 once("if(pend){const id=p.hand[pend.h],hi=pend.h;if(!vt(0,id).some(x=>x.s===t.s&&x.m===t.m))","if(pend){const id=p.hand[pend.h],hi=pend.h;if(pend.g!==G||pend.turn!==G.tc||id!==pend.id||!C[id]||p.ess<C[id].c){pend=null;return say('Carta indisponível.')}if(!t||!vt(0,id).some(x=>x.s===t.s&&x.m===t.m))");
 once("if(sel.stuck)return say('Congelado: só pode defender.');","if(!p.f.includes(sel)||sel.hp<=0||!ready(sel)){sel=null;return say('Esse monstro não pode agir agora.')}if(sel.stuck)return say('Congelado: só pode defender.');");
 // Settlement must be idempotent even if a second end-of-match callback runs.
 once("function endStats(){const w=G.over==='win';","function endStats(){if(!G||!['win','lose'].includes(G.over)||G.mrStatsDone)return;G.mrStatsDone=true;const w=G.over==='win';");
 // Level 1 is the starting level, not a reward; reject non-integer or invalid requests.
 once("if(PF.lcl[key]||L>cl.L)","if(!Number.isSafeInteger(L)||L<2||L>CHR_MAX||PF.lcl[key]||L>cl.L)");
 once("if(PF.wl[L]||L>wl.L)","if(!Number.isSafeInteger(L)||L<2||L>WORLD_MAX||PF.wl[L]||L>wl.L)");
 return html;
}
module.exports={patchBattle};

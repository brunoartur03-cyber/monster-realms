'use strict';

// Pure helpers shared by runtime and regression tests.
function elementalStep(attack, favorable, remainder=0){
 const charge=favorable?Math.max(0,attack)+remainder:remainder;
 return {bonus:favorable?Math.floor(charge/10):0,remainder:favorable?charge%10:remainder};
}
function recommendDeck(cards,deck,available,preset){
 const result={};
 const ids=[...new Set(available)].filter(id=>cards[id]);
 for(const kind of ['m','s']){
  const limit=kind==='m'?20:10;
  const group=ids.filter(id=>cards[id].t===kind);
  // Keep the maximum number of cards already selected; prefer starter
  // cards when trimming excess or filling vacancies.
  group.sort((a,b)=>Number(!!preset[b])-Number(!!preset[a])||cards[a].c-cards[b].c||a.localeCompare(b));
  let left=limit;
  for(const id of group){const copies=Math.min(left,3,Math.max(0,Math.floor(Number(deck[id])||0)));result[id]=copies;left-=copies;}
  for(const id of group){const copies=Math.min(left,3-result[id],Math.max(0,(preset[id]||0)-result[id]));result[id]+=copies;left-=copies;}
  for(const id of group){const copies=Math.min(left,3-result[id]);result[id]+=copies;left-=copies;}
  if(left)return null;
 }
 return result;
}
function duelOutcome(players,turn){
 const lost=players.map(p=>p.hp<=0||!!p.out);
 if(lost[0]&&lost[1])return turn===0?'lose':'win';
 return lost[0]?'lose':lost[1]?'win':null;
}
function legalDeck(cards,deck,available){
 const ids=[...new Set(available)];
 let monsters=0,spells=0;
 for(const id of ids){const n=deck[id]||0;if(!Number.isInteger(n)||n<0||n>3||!cards[id])return false;if(cards[id].t==='m')monsters+=n;else if(cards[id].t==='s')spells+=n;else if(n)return false;}
 return monsters===20&&spells===10;
}
function patchRefinement(html){
 const once=(a,b)=>{const i=html.indexOf(a);if(i<0||html.indexOf(a,i+a.length)>=0)throw Error('15.1 marker changed: '+a.slice(0,90));html=html.slice(0,i)+b+html.slice(i+a.length)};
 once("const mult=(a,d)=>{a=ELEM(a);d=ELEM(d);if(a==='N'||d==='N'||a===d)return 1;const w=(ADV[a]||[]).includes(d),l=(ADV[d]||[]).includes(a);return w?1.15:l?1/1.15:1};",
 "const mult=(a,d)=>{a=ELEM(a);d=ELEM(d);if(a==='N'||d==='N'||a===d)return 1;return (ADV[a]||[]).includes(d)?1.1:1};");
 once('function mr15Stats(c,id){',`
${elementalStep.toString()}
${recommendDeck.toString()}
${legalDeck.toString()}
${duelOutcome.toString()}
function mr151CombatDamage(m,t,commit=false,guardReduction=0){
 const a=atk(m),favorable=mult(C[m.id].e,C[t.id].e)>1;
 const p=G.p.find(p=>p.f.includes(m));
 const step=elementalStep(a,favorable,p?.mrElementCharge||0);
 if(commit&&p)p.mrElementCharge=step.remainder;
 return Math.max(1,a+step.bonus-(guard(t)-guardReduction));
}
function mr15Stats(c,id){`);
 once('Math.max(1,Math.round(atk(m)*mult(A.e,C[t.m.id].e))-guard(t.m))','mr151CombatDamage(m,t.m,true)');
 once('Math.max(1,Math.round(atk(t.m)*mult(B.e,A.e))-guard(m))','mr151CombatDamage(t.m,m,true)');
 once('Math.max(1,Math.round(atk(m)*mult(A.e,B.e))-guard(t))','mr151CombatDamage(m,t)');
 once('Math.max(1,Math.round(atk(t)*mult(C[t.id].e,C[m.id].e))-(guard(m)-(m.def?2:0)))','mr151CombatDamage(t,m,false,m.def?2:0)');
 once("if(p.rv&&p.deck.length===0)p.out=1","");
 once("if(G.p[0].hp<=0||G.p[0].out)G.over='lose';else if(G.p[1].hp<=0||G.p[1].out)G.over='win';","G.over=duelOutcome(G.p,G.t)||G.over;");
 // Existing rare cards retain their unique abilities while paying a stat
 // cost for powerful effects; neutral rewards do not exceed starter roles.
 once('if(MR15_BASE[id])return MR15_BASE[id];',`if(MR15_BASE[id])return MR15_BASE[id];
 const rare={mr15a:[1,0,3],mr15b:[1,0,4],mr15c:[2,1,5],mr15d:[3,1,6],mr15e:[4,2,6],mr15f:[5,2,7],
 mag:[1,0,3],ign:[4,1,6],sol:[2,1,5],vel:[1,0,3],nox:[3,1,5],oby:[4,2,6]}[id];
 if(rare)return {a:rare[0],g:rare[1],h:rare[2]};`);
 once("return pool.find(id=>!PF.own?.[id])||null;","return pool.find(id=>C[id].e==='N'&&!PF.own?.[id])||pool.find(id=>!PF.own?.[id])||null;");
 once('function init(gd){mr15GuideCards(!!gd);','function init(gd){if(!gd&&!legalDeck(C,DK,dks())){TOW.on=false;scr="deck";msg="Para duelar, selecione exatamente 20 monstros e 10 magias. Use o botão de ajuste ou personalize a composição.";render();return}mr15GuideCards(!!gd);');
 once("summary.appendChild(meta);",`summary.appendChild(meta);
 const advice=document.createElement('p');advice.className='mr151-advice';
 const mon=dks().reduce((n,id)=>n+(C[id].t==='m'?(DK[id]||0):0),0),spells=dks().reduce((n,id)=>n+(C[id].t==='s'?(DK[id]||0):0),0);
 advice.textContent=mon===20&&spells===10?'Composição válida para duelos: 20 monstros / 10 magias.':'Para duelar: 20 monstros / 10 magias. Seu baralho continua salvo e editável.';
 summary.appendChild(advice);
 if(mon!==20||spells!==10){const b=document.createElement('button');b.type='button';b.className='mb';b.textContent='Ajustar para 20 / 10';b.onclick=()=>{const next=recommendDeck(C,DK,dks(),DPRE[DEL]);if(!next)return;DK=next;saveDeck();render()};summary.appendChild(b)}
 `);
 once('🔥 Fogo vence ❄️ Gelo e 🌿 Floresta · ❄️ Gelo vence ⚡ Raio · ⚡ Raio vence 🌑 Sombra (Trevas) · 🌑 Sombra vence ✨ Luz · ✨ <b>Luz é o ponto fraco das Trevas</b> e também vence 🔥 Fogo · 💧 <b>Água é o ponto fraco do Fogo</b> e vence 🪨 Terra · 🪨 Terra vence 🌿 Floresta · 🌿 Floresta vence 💧 Água. Luz e Sombra são fortes uma contra a outra. Atacar com vantagem causa <b>50% a mais</b> de dano; em desvantagem, causa <b>25% a menos</b>.',
 '🔥 Fogo → ❄️ Gelo → ⚡ Raio → 🌑 Sombra → ✨ Luz → 🪨 Terra → 🌿 Floresta → 💧 Água → 🔥 Fogo. Cada elemento vence o seguinte. Ataques favoráveis acumulam <b>10% do ataque</b>: a cada 10 pontos acumulados, causa-se 1 de dano adicional. Não há penalidade no ataque do elemento mais fraco. Cartas neutras e ataques diretos ao Guardião não recebem bônus. Se os dois Guardiões perderem simultaneamente, vence quem estava defendendo (fora do próprio turno).');
 once('</head>','<style>.mr151-advice{font-size:12px;color:#d5c6eb;margin:6px 0}</style></head>');
 return html;
}
module.exports={patchRefinement,elementalStep,recommendDeck,legalDeck,duelOutcome};

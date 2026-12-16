'use strict';
// Apply narrowly scoped fixes to the offline engine of the generated independent beta.
// Fail the build rather than silently patch a different upstream game revision.
function patchBattle(html){
 const once=(a,b)=>{const i=html.indexOf(a);if(i<0||html.indexOf(a,i+a.length)>=0)throw Error('Battle marker changed: '+a.slice(0,100));html=html.slice(0,i)+b+html.slice(i+a.length)};
 const section=(start,end,replacement)=>{const i=html.indexOf(start),j=html.indexOf(end,i+start.length);if(i<0||j<0||html.indexOf(start,i+start.length)>=0)throw Error('Battle section changed: '+start);html=html.slice(0,i)+replacement+'\n'+html.slice(j)};
 section('function tossAI(){','function tossHtml(){',String.raw`

function mrBattleCurrent(g){return !!g&&G===g&&scr==='game'&&!g.over}
// Presentation is local to free solo; it never changes hit points or the save format.
function mrFeedbackEnabled(g){return !!g&&!!g.mrDifficulty&&!g.online&&!g.guide}
function mrRememberAction(i,kind,element,title,detail){
 if(!mrFeedbackEnabled(G)||scr!=='game')return;
 G.mrFeedback={turn:G.tc,side:i,kind,element,title,detail};
}
function mrElementLabel(value){return value>1?'Vantagem elemental':value<1?'Resistência elemental':'Neutro'}
function mrRecordAttack(i,m,t,d){
 if(!mrFeedbackEnabled(G))return;
 const a=C[m.id],b=t.m&&C[t.m.id];
 const relation=b?mrElementLabel(mult(a.e,b.e)):'Ataque direto';
 const target=b?b.n:'Guardião';
 mrRememberAction(i,'attack',a.e,a.n,'−'+d+' HP em '+target+' · '+relation);
}
function mrPaintBattle(){
 const g=G,fx=g&&g.mrFeedback;
 if(!mrFeedbackEnabled(g)||!fx||fx.turn!==g.tc||g.toss||g.over||PF.efx===0)return;
 const stage=document.querySelector('.bd.map .sw');if(!stage)return;
 const panel=document.createElement('div');panel.id='mrBattleCue';panel.className='mr-cue mr-'+fx.kind;
 panel.setAttribute('role','status');panel.style.setProperty('--mr-cue-color',({F:'#ff955f',I:'#9aebff',L:'#ffe278',S:'#c6a1ff',H:'#fff0ad',G:'#a4e78c',A:'#8ccaff',T:'#8cf1dc',N:'#c8d3e4'})[fx.element]||'#c8d3e4');
 const label=document.createElement('small'),name=document.createElement('strong'),detail=document.createElement('span');
 label.textContent=(fx.side===0?'Você':'Adversário')+' · '+({attack:'Ataque',spell:'Magia',summon:'Invocação',turn:'Turno'})[fx.kind];
 name.textContent=fx.title;detail.textContent=fx.detail;panel.append(label,name,detail);stage.appendChild(panel);
}
// Veteran acts with the highest immediate threat first; the existing AI still
// recomputes legal targets and scores after every attack.
function mrAttackPriority(m,enemy,g){
 if(!m||m.hp<=0||!ready(m)||m.stuck||(m.def&&(g.tc<(m.bt||0)+2||m.pmv===g.tc)))return -1e9;
 const a=C[m.id];
 if(!enemy.f.length)return mrHardAttackScore(m,null,atk(m),0,enemy);
 let best=-1e9;
 for(const t of enemy.f){if(t.hp<=0)continue;
  const d=Math.max(1,Math.floor(atk(m)*mult(a.e,C[t.id].e))-guard(t));
  const score=mrHardAttackScore(m,t,d,mrAiCounterDamage(m,t,d>=t.hp),enemy);
  best=Math.max(best,score);
 }
 return best;
}
function mrAttackOrder(p,e,g){
 const order=[...p.f];
 if(mrFeedbackEnabled(g)&&g.mrDifficulty==='hard')order.sort((a,b)=>mrAttackPriority(b,e,g)-mrAttackPriority(a,e,g));
 return order;
}
function mrAiCurrent(g,turn){return mrBattleCurrent(g)&&g.t===1&&g.tc===turn}
function mrTossCurrent(g,t,phase){return mrBattleCurrent(g)&&g.toss===t&&t.st===phase}
// Solo difficulty is captured at match creation; tower, tutorial and ranked
// modes retain their existing rules and rewards.
// Archetypes select a guardian and a legal 30-card deck; no stats or rewards change.
const MR_STYLES={random:'Aleatório',aggro:'Agressivo',guardian:'Guardião',control:'Controle',elemental:'Elemental',balanced:'Equilibrado',boss:'Chefe'};
const MR_GUARDIANS={f:'aggro',r:'guardian',w:'guardian',i:'control',o:'control',v:'control',l:'elemental',b:'elemental',m:'balanced',h:'balanced',z:'boss'};
function mrStyle(value){return Object.prototype.hasOwnProperty.call(MR_STYLES,value)?value:'random'}
function mrStyleLabel(value){return MR_STYLES[mrStyle(value)]}
function mrPickOpponent(mode,fallback,self,rng=Math.random){
 mode=mrStyle(mode);
 const all=Object.keys(MR_GUARDIANS).filter(k=>mode==='random'?MR_GUARDIANS[k]!=='boss':MR_GUARDIANS[k]===mode);
 const other=all.filter(k=>k!==self),pool=other.length?other:all;
 return mode==='random'&&pool.includes(fallback)?fallback:pool[Math.min(pool.length-1,Math.max(0,Math.floor(rng()*pool.length)))];
}
function mrDeckFor(guardian,presets,cards,characters){
 const el=characters[guardian].el,base=presets[el];
 // Curated variations use only cards from the guardian's original preset.
 const variants={
  f:['cin','fag','pir','vor','chm','fur','ard','hel','tem','ing'],
  i:['gla','flo','fil','ger','mur','alf','cri','urs','nev','gel'],
  o:['som','esp','vul','ban','dre','mal','umb','gol','veu','ecl'],
  l:['cen','ele','tro','ful','rai','sob','vol','cob','des','pil'],
  h:['lum','pas','aur','sac','luz','alb','anj','hal','rad','jus'],
  m:['som','esp','vul','ban','dre','mal','umb','gol','cei','lic']
 };
 const ids=variants[guardian];
 const deck=ids?ids.flatMap(id=>[id,id,id]):Object.keys(base).flatMap(id=>Array(base[id]).fill(id));
 const counts={};
 for(const id of deck){if(!cards[id]||!base[id])throw Error('Invalid AI deck card: '+id);counts[id]=(counts[id]||0)+1}
 if(deck.length!==30||Object.values(counts).some(n=>n>3))throw Error('Invalid AI deck size');
 return deck;
}
function mrStyleScore(style,card,id,own,enemy){
 if(!style)return 0;
 if(card.t==='m'){
  if(style==='aggro')return card.a*.55+(card.c<=2?2:0);
  if(style==='guardian')return card.g*.7+card.h*.25;
  if(style==='control')return card.sf||card.sfa||card.sd||card.sa||card.ab?.f?.some(x=>['freeze','freezeAll','pois','dmgMon'].includes(x[0]))?2:0;
  if(style==='elemental')return (card.pa||card.sb||card.ab?.f?.some(x=>['buff','guardAll'].includes(x[0]))?2:0);
  if(style==='boss')return card.a*.5+card.h*.2;
  return 0;
 }
 if(style==='aggro')return ['chm','rai','ing','fur'].includes(id)?3:0;
 if(style==='guardian')return ['mur','luz','veu','ben'].includes(id)?4:0;
 if(style==='control')return ['gel','nev','mal','dre','pil','ecl','des','tem'].includes(id)?4:0;
 if(style==='elemental')return ['uiv','fur','sob','cha'].includes(id)?2:0;
 if(style==='boss')return ['chm','tem','ing'].includes(id)?2:0;
 return 0;
}
function mrStyleDefense(style,card,own,enemy,hard){
 const base=hard?mrHardSummonDefense(card,own,enemy):card.g>card.a;
 if(style==='guardian'&&card.g>=card.a&&card.g>0)return true;
 if(style==='aggro'&&card.a>=card.g&&own.hp>8)return false;
 return base;
}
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
 once("o.sort((a,b)=>b.s-a.s);\nif(!o.length||o[0].s<0)","const choice=mrChoose(o,g0.mrDifficulty,Math.random,true);\nif(!choice||choice.s<0)");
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

 // Strategic Decks 6: free solo only; existing ranked/tower/tutorial/online rules stay intact.
 once("OPP=(RANK&&RANK.chr)?RANK.chr:metaOpp();OEL=CHS[OPP].el;","const mrSolo=!gd&&!RANK&&!TOW.on;OPP=(RANK&&RANK.chr)?RANK.chr:metaOpp();if(mrSolo)OPP=mrPickOpponent(PF.aiStyle,OPP,CHR);OEL=CHS[OPP].el;");
 once("RANK?newPl(RANK.deck):newPl()],t:0","RANK?newPl(RANK.deck):newPl(mrSolo?mrDeckFor(OPP,DPRE,C,CHS):null)],t:0");
 once("G.mrDifficulty=(!gd&&!RANK&&!TOW.on)?mrDifficulty(PF.aiDifficulty):null;if(gd){","G.mrDifficulty=(!gd&&!RANK&&!TOW.on)?mrDifficulty(PF.aiDifficulty):null;G.mrStyle=mrSolo?MR_GUARDIANS[OPP]:null;if(gd){");
 once("s:c.c+c.a/2+(c.pa?1:0)","s:c.c+c.a/2+(c.pa?1:0)+mrStyleScore(g0.mrStyle,c,id,p,e)");
 once("if(r)o.push({i,s:r.s,t:r.t})","if(r)o.push({i,s:r.s>=10000?r.s:r.s+mrStyleScore(g0.mrStyle,c,id,p,e),t:r.t})");
 once("g0.mrDifficulty==='hard'?mrHardSummonDefense(C[id],p,e):C[id].g>C[id].a","mrStyleDefense(g0.mrStyle,C[id],p,e,g0.mrDifficulty==='hard')");
 once("function metaAct(k,i){if(k==='mrDifficulty'","function metaAct(k,i){if(k==='mrStyle'&&scr==='cfg'){const modes=Object.keys(MR_STYLES);PF.aiStyle=modes[(modes.indexOf(mrStyle(PF.aiStyle))+1)%modes.length];pfSave();render();return true}if(k==='mrDifficulty'");
 once('data-k="mrDifficulty">${mrDifficultyLabel(PF.aiDifficulty)}</button></div>','data-k="mrDifficulty">${mrDifficultyLabel(PF.aiDifficulty)}</button></div><div class="mt-c"><div class="mt-i"><b>Estilo do adversário</b><small>Escolha um arquétipo para o duelo livre. Chefe é opcional.</small></div><button class="mb" data-k="mrStyle">${mrStyleLabel(PF.aiStyle)}</button></div>');
 once('<b>Sorteio</b><p>${T.caller','<b>Sorteio</b>${G.mrStyle?\'<p>Adversário: \'+CHS[OPP].n+\' · \'+mrStyleLabel(G.mrStyle)+\' · \'+mrDifficultyLabel(G.mrDifficulty)+\'</p>\':\'\'}<p>${T.caller');


 // Battle Feedback 7: display only direct damage already computed by the rules.
 once('const d=t.m?Math.max(1,Math.floor(atk(m)*mult(A.e,C[t.m.id].e))-guard(t.m)):atk(m);hit(t,d);','const d=t.m?Math.max(1,Math.floor(atk(m)*mult(A.e,C[t.m.id].e))-guard(t.m)):atk(m);mrRecordAttack(i,m,t,d);hit(t,d);');
 once('function summon(i,h,dfn){const p=G.p[i],id=p.hand.splice(h,1)[0];','function summon(i,h,dfn){const p=G.p[i],id=p.hand.splice(h,1)[0];mrRememberAction(i,"summon",C[id].e,C[id].n,dfn?"Posição defensiva":"Posição ofensiva");');
 once('function cast(i,h,t){const p=G.p[i],id=p.hand.splice(h,1)[0];','function cast(i,h,t){const p=G.p[i],id=p.hand.splice(h,1)[0];mrRememberAction(i,"spell",C[id].e,C[id].n,"Efeito de magia");');
 once('function startTurn(i){G.tc=(G.tc||0)+1;','function startTurn(i){G.tc=(G.tc||0)+1;mrRememberAction(i,"turn",null,i===0?"Sua vez":"Vez do adversário",i===0?"Prepare suas cartas":"Aguarde as ações da IA");');
 once('function renderBoard(){return renderMap2()}','function renderBoard(){const r=renderMap2();mrPaintBattle();return r}');
 once('for(const m of [...p.f]){if(!mrAiCurrent(g0,turn))break;if(m.hp<=0','for(const m of mrAttackOrder(p,e,g0)){if(!mrAiCurrent(g0,turn))break;if(!p.f.includes(m)||m.hp<=0');
 // The delayed generic projectile preparation must not appear in another duel.
 once('setTimeout(()=>burst(sx,sz,ELC.S,1),380);P(.42,.5)','const match=G,scene=TH;setTimeout(()=>{if(G===match&&TH===scene&&scr==="game"&&!G.over)burst(sx,sz,ELC[e]||ELC.S,1)},380);P(.42,.5)');
 once('</head>', '<style>'+
 '.bd.map .sw{position:relative}'+
 '.mr-cue{position:absolute;z-index:8;left:50%;top:6px;transform:translateX(-50%);width:max-content;max-width:calc(100% - 24px);box-sizing:border-box;padding:6px 12px;text-align:center;pointer-events:none;color:#f8faff;background:linear-gradient(135deg,#101626ee,#080d1bee);border:1px solid var(--mr-cue-color);border-radius:11px;box-shadow:0 4px 16px #0008;font:600 12px/1.25 system-ui,sans-serif;animation:mrCueIn .2s ease-out}'+
 '.mr-cue small,.mr-cue strong,.mr-cue span{display:block;overflow-wrap:anywhere}.mr-cue small{font-size:10px;color:var(--mr-cue-color);text-transform:uppercase;letter-spacing:.08em}.mr-cue strong{font-size:14px}.mr-cue span{font-size:11px;font-weight:500;color:#dce6f9}'+
 '.mr-cue.mr-attack{border-left-width:4px}.mr-cue.mr-spell{box-shadow:0 0 14px var(--mr-cue-color),0 4px 16px #0008}.mr-cue.mr-summon{border-radius:18px}.mr-cue.mr-turn{border-color:#9eafc8;box-shadow:none}'+
 '@keyframes mrCueIn{from{opacity:0;transform:translate(-50%,-4px)}to{opacity:1;transform:translate(-50%,0)}}'+
 '@media(max-width:500px){.mr-cue{top:4px;padding:4px 8px;max-width:calc(100% - 18px)}.mr-cue strong{font-size:12px}.mr-cue span{font-size:10px}}@media(prefers-reduced-motion:reduce){.mr-cue{animation:none}}'+
 '</style></head>');

 return html;
}
module.exports={patchBattle};

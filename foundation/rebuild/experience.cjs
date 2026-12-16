'use strict';
// Guest beta only. Fail closed when the audited legacy integration markers change.
function normalize(value){return String(value??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()}
function deckFacts(cards,counts,ids){
 const curve={},total=ids.reduce((n,id)=>n+(counts[id]||0),0);let monsters=0,cheap=0,cost=0;
 for(const id of ids){const c=cards[id],n=counts[id]||0;if(!c||!n)continue;curve[c.c]=(curve[c.c]||0)+n;cost+=c.c*n;if(c.t==='m'){monsters+=n;if(c.c<=2)cheap+=n}}
 return {curve,total,monsters,cheap,average:total?cost/total:0};
}
function deckTips(cards,counts,ids){
 const usable=ids.filter(id=>cards[id]&&(counts[id]||0)>0),f=deckFacts(cards,counts,ids),tips=[];
 if(f.cheap<6)tips.push('Poucos monstros de custo 1–2. Considere opções de início para construir presença.');
 if(f.monsters<15)tips.push('Muitos feitiços: considere mais monstros para sustentar o campo.');
 const pairs=[['fur','uiv','Aumente o ataque antes de atacar; os bônus se acumulam.'],['gel','nev','Congele ameaças antes de avançar e proteja sua linha.'],['luz','mur','Cura e guarda ajudam a manter um monstro importante em campo.'],['chm','rai','Combine dano dirigido para remover uma ameaça ou finalizar o Guardião.'],['sob','cha','Compra adicional aumenta opções; evite usar com a mão cheia.'],['dre','mal','Drene vida e reduza o ataque das ameaças para controlar o duelo.']];
 for(const [a,b,tip] of pairs)if(usable.includes(a)&&usable.includes(b))tips.push(cards[a].n+' + '+cards[b].n+': '+tip);
 if(!tips.length)tips.push('Boa variedade inicial. Adapte a curva e a proporção de feitiços ao estilo do Guardião.');
 return tips.slice(0,4);
}
function aiPick(options,mode,rng=Math.random,positive=false){
 const legal=options.filter(x=>Number.isFinite(x.s));if(!legal.length)return null;
 const sorted=legal.slice().sort((a,b)=>b.s-a.s),best=sorted[0];
 if(best.s>=10000||mode==='hard'||(positive&&best.s<0))return best;
 const gap=mode==='easy'?5:1.25,pool=sorted.filter(x=>best.s-x.s<=gap&&(!positive||x.s>=0)).slice(0,mode==='easy'?3:2);
 return pool[Math.max(0,Math.min(pool.length-1,Math.floor(rng()*pool.length)))]||best;
}
function patchExperience(html){
 const once=(a,b)=>{const i=html.indexOf(a);if(i<0||html.indexOf(a,i+a.length)>=0)throw Error('Experience marker changed: '+a.slice(0,100));html=html.slice(0,i)+b+html.slice(i+a.length)};
 const section=(a,b,s)=>{const i=html.indexOf(a),j=html.indexOf(b,i+a.length);if(i<0||j<0||html.indexOf(a,i+a.length)>=0)throw Error('Experience section changed: '+a);html=html.slice(0,i)+s+'\n'+html.slice(j)};
 // AI estimates public board information only. No changes to cards, resources or the reward model.
 once('async function aiPlay(){',String.raw`
const mr13AiPick=${aiPick.toString()};
function mr13MonsterScore(g,c,p,e){
 const pressure=e.f.filter(m=>m.hp>0&&!m.def).reduce((n,m)=>n+atk(m),0),empty=4-p.f.length;
 const early=g.tc<=4,urgent=p.hp<=pressure+5,style=g.mrStyle;
 let s=mrBalanceHardMonster(c,e)+mrStyleScore(style,c,'',p,e);
 if(early&&empty>=3)s+=c.c<=2?3:0;
 if(urgent)s+=c.g*.6+c.h*.35;
 if(style==='aggro')s+=c.a*.35;
 if(style==='guardian')s+=c.g*.4;
 // Preserve room for a useful follow-up on Veteran, not for imaginary draws.
 if(g.mrDifficulty==='hard'&&empty===1&&p.hand.some(id=>C[id]?.t==='m'&&C[id].c<=p.ess&&C[id].a>c.a+2))s-=2;
 return s;
}
function mr13Spell(id,base,p,e,g){
 const r=g.mrDifficulty==='hard'?mrBalanceHardSpell(id,base,p,e):base;
 if(!r)return false;
 const targets=vt(1,id);
 if(targets.length&&!targets.some(t=>t.s===r.t?.s&&t.m===r.t?.m))return false;
 if(r.s>=10000)return r;
 if(id==='gel'&&r.t?.m?.frozen&&r.t.m.hp>2){const t=targets.find(t=>!t.m?.frozen);return t?{t,s:r.s}:false}
 if(id==='nev'&&e.f.every(m=>m.frozen))return false;
 if(id==='veu'&&r.t?.m?.veil)return false;
 if(['cha','sob','alb'].includes(id)&&(!p.deck.length||p.hand.length>=(id==='alb'?8:7)))return false;
 if(id==='mal'&&r.t?.m&&atk(r.t.m)<=1)return false;
 return {...r,s:r.s+mrStyleScore(g.mrStyle,C[id],id,p,e)};
}
async function aiPlay(){`);
 once("let again=true;\nwhile(again&&mrAiCurrent(g0,turn))", "let again=true,actions=0;const enhanced=mrBalanceEnabled(g0);\nwhile(again&&mrAiCurrent(g0,turn)&&(!enhanced||++actions<=24))");
 once("s:(mrBalanceEnabled(g0)&&g0.mrDifficulty==='hard'?mrBalanceHardMonster(c,e):c.c+c.a/2+(c.pa?1:0))+mrStyleScore(g0.mrStyle,c,id,p,e)","s:enhanced&&g0.mrDifficulty!=='easy'?mr13MonsterScore(g0,c,p,e):c.c+c.a/2+(c.pa?1:0)+mrStyleScore(g0.mrStyle,c,id,p,e)");
 once("const base=aiSpell(id),r=g0.mrDifficulty==='hard'?(mrBalanceEnabled(g0)?mrBalanceHardSpell(id,base,p,e):mrHardSpell(id,base,p,e)):base;if(r)o.push({i,s:r.s>=10000?r.s:r.s+mrStyleScore(g0.mrStyle,c,id,p,e),t:r.t})", "const base=aiSpell(id),r=enhanced?mr13Spell(id,base,p,e,g0):g0.mrDifficulty==='hard'?mrHardSpell(id,base,p,e):base;if(r)o.push({i,s:enhanced?r.s:r.s>=10000?r.s:r.s+mrStyleScore(g0.mrStyle,c,id,p,e),t:r.t})");
 once('const x=mrChoose(o,g0.mrDifficulty),id=p.hand[x.i];','const x=enhanced?mr13AiPick(o,g0.mrDifficulty):mrChoose(o,g0.mrDifficulty),id=p.hand[x.i];');
 once('const choice=mrChoose(o,g0.mrDifficulty,Math.random,true);','const choice=enhanced?mr13AiPick(o,g0.mrDifficulty,Math.random,true):mrChoose(o,g0.mrDifficulty,Math.random,true);');
 once("await sleep(C[id].t==='m'?1600:800)","await sleep(enhanced?(C[id].t==='m'?850:550):(C[id].t==='m'?1600:800))");
 once('render();await sleep(1200)}}','render();await sleep(enhanced?700:1200)}}');
 once("function mrPerfActive(){return !document.hidden&&scr==='game'&&!!G&&!!document.getElementById('stage')}","function mrPerfActive(){return !document.hidden&&scr==='game'&&!!G&&!!document.getElementById('stage')&&!document.querySelector('.mr13-tactical')}");
 // One cached noise buffer instead of allocating and filling one on every sweep.
 section('function aSweep(d,f1,f2,v,ty,dl){','function a',String.raw`let mr13Noise=null;
function aSweep(d,f1,f2,v,ty,dl){if(SM===2||AV>=40)return;const a=ac();if(!a)return;
 d=Math.max(.03,Math.min(2,d));const t=a.currentTime+.02+(dl||0);
 if(!mr13Noise||mr13Noise.a!==a){const b=a.createBuffer(1,a.sampleRate*3,a.sampleRate),x=b.getChannelData(0);for(let i=0;i<x.length;i++)x[i]=Math.random()*2-1;mr13Noise={a,b}}
 const s=a.createBufferSource(),fl=a.createBiquadFilter(),g=a.createGain();s.buffer=mr13Noise.b;fl.type=ty||'bandpass';fl.Q.value=1.2;
 fl.frequency.setValueAtTime(f1,t);fl.frequency.exponentialRampToValueAtTime(f2,t+d);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v||.1,t+d*.3);g.gain.exponentialRampToValueAtTime(.001,t+d);
 s.connect(fl);fl.connect(g);g.connect(MB(a));AV++;s.onended=()=>{AV--;s.disconnect();fl.disconnect();g.disconnect()};s.start(t,Math.random()*(3-d),d);
}`);
 // Additional one-shot impact cue, bounded by the existing cinematic queue and audio voice budget.
 once('function mrCineEvent(kind,s,m,element,amount,source,style,now=Date.now()){','let mr13SoundAt=0,mr13CineTimer=0;\nfunction mrCineEvent(kind,s,m,element,amount,source,style,now=Date.now()){');
 once('g.mrCine=[...mrCineQueue(g,now),event].slice(-mrCineBudget());',`g.mrCine=[...mrCineQueue(g,now),event].slice(-mrCineBudget());if(SM!==2&&!document.hidden&&AV<36&&now-mr13SoundAt>100&&['damage','heal','fall','skill'].includes(kind)){mr13SoundAt=now;const f=kind==='heal'?620:kind==='fall'?95:kind==='skill'?440:145;tone(f,kind==='heal'?960:kind==='skill'?780:55,.16,'triangle',.065)}`);
 once('function mrCineRender(){','function mrCineRender(){clearTimeout(mr13CineTimer);');
 once('setTimeout(()=>layer.remove(),remaining+40);','mr13CineTimer=setTimeout(()=>layer.remove(),remaining+40);');
 once('layer.appendChild(item);remaining=',`if(mrPerfQuality()>=2&&['summon','spell','fall','attack'].includes(e.kind)){for(let p=0;p<5;p++){const spark=document.createElement('i');spark.className='mr13-spark';spark.style.setProperty('--mr13-angle',(p*72+e.point.slot*17)+'deg');item.appendChild(spark)}}layer.appendChild(item);remaining=`);
 // A real tactical view with direct controls for touch and non-WebGL fallback.
 once('const r=renderMap2();mrArenaPaint();mrCineRender();mrPaintBattle();return r','const r=renderMap2();mrArenaPaint();mrCineRender();mrPaintBattle();mr13BattlePanel();return r');
 once('function renderBoard(){',String.raw`
let mr13Tactical=false;
function mr13BattlePanel(){
 if(!mrFeedbackEnabled(G))return;
 const board=document.querySelector('.bd.map'),stage=board?.querySelector('.sw');if(!stage)return;
 const icon=board.querySelector('.rowa .ic');if(icon){const b=document.createElement('button');b.type='button';b.className='mr13-toggle';b.textContent=mr13Tactical?'3D':'Tático';b.disabled=!TH;b.setAttribute('aria-label',mr13Tactical?'Exibir campo 3D':'Exibir campo tático');b.onclick=()=>{mr13Tactical=!mr13Tactical;render()};icon.prepend(b)}
 const state=document.createElement('div');state.className='mr13-status';state.textContent=(G.t===0?'Sua vez':'Vez da IA')+' · '+mrStyleLabel(G.mrStyle)+' · '+mrDifficultyLabel(G.mrDifficulty);stage.appendChild(state);
 board.classList.toggle('mr13-tactical',mr13Tactical||!TH);if(!mr13Tactical&&TH)return;
 mrPerfHub.sync();if(TH)mrPerfRemoveBattle(TH);if(mrPerfFieldClear)mrPerfFieldClear();
 const panel=document.createElement('div');panel.className='mr13-field';panel.setAttribute('aria-label','Campo tático');
 for(const s of [1,0]){const row=document.createElement('div');row.className='mr13-field-row';const pl=G.p[s];for(let i=0;i<4;i++){const m=pl.f[i];const cell=document.createElement(m?'button':'span');cell.className='mr13-slot';if(m){cell.type='button';cell.dataset.k=s?'en':'own';cell.dataset.i=String(i);cell.style.setProperty('--slot-color',(EC[C[m.id].e]||EC.N)[0]);cell.textContent=C[m.id].n;const stats=document.createElement('small');stats.textContent='ATK '+atk(m)+' · GD '+guard(m)+' · HP '+m.hp+'/'+m.mh;cell.appendChild(stats);if(sel===m)cell.classList.add('selected');const status=document.createElement('small');status.textContent=m.stuck||m.frozen?'Congelado':m.def?'Defesa':ready(m)?'Pronto':'Aguardando';cell.appendChild(status)}else cell.textContent='—';row.appendChild(cell)}panel.appendChild(row)}
 stage.appendChild(panel);
}
function renderBoard(){`);
 // Keep a dedicated scroll surface on the deck screen: the legacy portrait shell clips overflow.
 once("function screen(){if(scr!=='game')mrPerfLeave();const A=document.getElementById('app');", "function screen(){if(scr!=='game')mrPerfLeave();const A=document.getElementById('app');const wasDeck=A.classList.contains('mr13-deck-screen');if(wasDeck&&scr==='deck')mr13DeckState.scroll=A.scrollTop;A.classList.toggle('mr13-deck-screen',scr==='deck');if(!wasDeck&&scr==='deck')mr13DeckState.scroll=0;");
 once('function renderBoard(){const r=renderMap2();',"function renderBoard(){document.getElementById('app')?.classList.remove('mr13-deck-screen');const r=renderMap2();");
 // Deck editor: keep canonical indexes and existing ownership/copy/size guards. No new save namespace.
 once('const ks=dks(),tot=total();','const ks=dks(),tot=total();');
 once('data-n="${n}" data-t="${c.t}" style="--ec:${ec}"','data-n="${n}" data-t="${c.t}" data-card="${k}" data-cost="${c.c}" data-element="${c.e}" style="--ec:${ec}"');
 once('<div class="dbuild">','<div id="mr13DeckSummary"></div><div class="dbuild">');
 once('<input class="dsearch" placeholder="Buscar carta" oninput="dFilter(this.value)">','<input class="dsearch" type="search" aria-label="Buscar carta ou habilidade" placeholder="Buscar carta ou habilidade" oninput="dFilter(this.value)">');
 once("${fbtn('a','Todas')}${fbtn('m','Monstros')}${fbtn('s','Feitiços')}</div>","${fbtn('a','Todas')}${fbtn('m','Monstros')}${fbtn('s','Feitiços')}</div><div id=\"mr13DeckFilters\"></div>");
 section('window.dFilter=function(q){','const ELC=',String.raw`
window.dFilter=function(q){mr13DeckState.q=String(q||'');mr13FilterCollection()};
mr13DeckUI();dFilter(mr13DeckState.q);A.scrollTop=mr13DeckState.scroll||0;}
const mr13Normalize=${normalize.toString()},mr13DeckFacts=${deckFacts.toString()},mr13DeckTips=${deckTips.toString().replace("deckFacts(","mr13DeckFacts(")};
const mr13DeckState={q:'',cost:'all',element:'all',order:'cost',owned:false,scroll:0};
function mr13FilterCollection(){
 const grid=document.querySelector('#dcol');if(!grid)return;
 const q=mr13Normalize(mr13DeckState.q.trim()),s=mr13DeckState,tiles=[...grid.querySelectorAll('.dtile')];let visible=0;
 tiles.sort((a,b)=>{const x=C[a.dataset.card],y=C[b.dataset.card];return s.order==='name'?x.n.localeCompare(y.n,'pt-BR'):s.order==='attack'?(y.a||0)-(x.a||0)||x.c-y.c:s.order==='health'?(y.h||0)-(x.h||0)||x.c-y.c:x.c-y.c||x.n.localeCompare(y.n,'pt-BR')});
 for(const tile of tiles){const c=C[tile.dataset.card],ok=(DFT==='a'||DFT===c.t)&&(s.cost==='all'||(s.cost==='4+'?c.c>=4:c.c===Number(s.cost)))&&(s.element==='all'||c.e===s.element)&&(!s.owned||DK[tile.dataset.card]>0)&&(!q||mr13Normalize(c.n+' '+(c.x||'')+' '+(c.ab?.n||'')).includes(q));tile.hidden=!ok;tile.style.display=ok?'':'none';visible+=Number(ok);grid.appendChild(tile)}
 const status=document.getElementById('mr13DeckCount');if(status)status.textContent=visible+' de '+tiles.length+' cartas disponíveis';
}
function mr13DeckUI(){
 const host=document.getElementById('mr13DeckFilters'),summary=document.getElementById('mr13DeckSummary');if(!host||!summary)return;
 const s=mr13DeckState,search=document.querySelector('.dsearch');if(s.element!=='all'&&!dks().some(k=>C[k].e===s.element))s.element='all';if(search)search.value=s.q;
 const add=(key,label,options)=>{const wrap=document.createElement('label');wrap.textContent=label;const sel=document.createElement('select');sel.setAttribute('aria-label',label);for(const [v,t] of options){const opt=document.createElement('option');opt.value=v;opt.textContent=t;sel.appendChild(opt)}sel.value=s[key];sel.onchange=()=>{s[key]=sel.value;mr13FilterCollection()};wrap.appendChild(sel);host.appendChild(wrap)};
 add('cost','Custo',[['all','Todos'],['0','0'],['1','1'],['2','2'],['3','3'],['4+','4 ou mais']]);add('element','Elemento',[['all','Todos'],...Array.from(new Set(dks().map(k=>C[k].e))).map(e=>[e,EN[e]||e])]);add('order','Ordenar',[['cost','Menor custo'],['name','Nome A–Z'],['attack','Maior ATK'],['health','Maior HP']]);
 const own=document.createElement('label'),check=document.createElement('input');check.type='checkbox';check.checked=s.owned;check.onchange=()=>{s.owned=check.checked;mr13FilterCollection()};own.className='mr13-own';own.append(check,document.createTextNode(' No baralho'));host.appendChild(own);
 const count=document.createElement('small');count.id='mr13DeckCount';count.setAttribute('role','status');host.appendChild(count);
 const f=mr13DeckFacts(C,DK,dks()),heading=document.createElement('strong');heading.textContent='Análise do baralho';summary.appendChild(heading);
 const meta=document.createElement('p');meta.textContent=f.monsters+' monstros · '+(f.total-f.monsters)+' feitiços · custo médio '+f.average.toFixed(1);summary.appendChild(meta);
 const bars=document.createElement('div');bars.className='mr13-curve';bars.setAttribute('aria-label','Distribuição de custos');for(const k of Object.keys(f.curve).sort((a,b)=>+a-+b)){const col=document.createElement('div'),b=document.createElement('i'),n=f.curve[k];b.style.height=(8+Math.round(n/Math.max(...Object.values(f.curve))*38))+'px';col.append(document.createTextNode(String(n)),b,document.createTextNode(k+' ⚡'));bars.appendChild(col)}summary.appendChild(bars);
 const tips=document.createElement('details'),title=document.createElement('summary');title.textContent='Sugestões estratégicas';tips.appendChild(title);for(const tip of mr13DeckTips(C,DK,dks())){const p=document.createElement('p');p.textContent=tip;tips.appendChild(p)}summary.appendChild(tips);
}
`);
 // Preserve valid complete saved decks when the user is still editing an incomplete draft.
 once("const saveDeck=()=>{try{MRStorage.setItem('mr_deck3_'+DEL,JSON.stringify(DK))}","const saveDeck=()=>{try{if(total()===DSZ)MRStorage.setItem('mr_deck3_'+DEL,JSON.stringify(DK))}");
 once('const tg=m?[m.sleep?',"const trigger=c.ab?.w?({sum:'Ao invocar',hit:'Ao atacar',hurt:'Ao receber dano',die:'Ao ser destruído',turn:'No turno',start:'No início do turno',aura:'Efeito contínuo'})[c.ab.w]:'';\n const tg=m?[m.sleep?");
 once("${st}<p>${c.x||''}</p>${tg?", "${st}${trigger?'<small>Ativação: '+trigger+'</small>':''}<p>${c.x||''}</p>${tg?");
 once('<button class="lhelp" data-k="rank" title="Ranqueada">🥇</button><button class="lhelp" data-k="onl" title="Duelo Online">⚔️</button>','<button class="lhelp" disabled title="Ranking indisponível neste beta" aria-label="Ranking indisponível">🥇</button><button class="lhelp" disabled title="Multiplayer indisponível neste beta" aria-label="Multiplayer indisponível">⚔️</button>');
 once('<button data-k="rank"><b>🏅</b>Rank</button></nav>','<button disabled title="Chegará no Beta 18"><b>🏅</b>Rank em breve</button></nav>');
 // Recovery: never leave the game stuck on a failed AI turn. Do not replay/award the duel.
 once("if(mrAiCurrent(g,turn)){g.t=0;startTurn(0);if(!g.over)g.log='Sua vez!'}\n }finally{", "if(mrAiCurrent(g,turn)){g.t=0;startTurn(0);if(!g.over)g.log='Sua vez!'}\n }catch(error){if(!g.mrDifficulty)throw error;if(mrAiCurrent(g,turn)){g.log='Falha no turno da IA. Volte ao menu para iniciar outro duelo.';g.mr13Recovery=true}console.error('MR beta AI turn',error)}finally{");
 once('const r=renderMap2();mrArenaPaint();mrCineRender();mrPaintBattle();mr13BattlePanel();return r','const r=renderMap2();mrArenaPaint();mrCineRender();mrPaintBattle();mr13BattlePanel();if(G.mr13Recovery){const b=document.createElement("button");b.className="mr13-recover";b.textContent="Voltar ao menu (sem recompensa)";b.onclick=()=>{scr="lobby";render()};document.querySelector(".bd.map")?.appendChild(b)}return r');
 once('</head>',`<style>
.bd.map .sw{border:1px solid #b69a6580;border-radius:14px;isolation:isolate;box-shadow:0 5px 18px #0008;background:#101321}.bd.map #stage{border-radius:inherit}.mr13-status{position:absolute;bottom:3px;left:50%;transform:translateX(-50%);padding:3px 10px;border-radius:5px;background:#100d1ce6;border:1px solid #c9a65c70;color:#ffe2a2;font:600 10px system-ui;white-space:nowrap;pointer-events:none;z-index:5}.bd.map .rowa,.bd.map .rowc{background:linear-gradient(105deg,#141527,#201630);border:1px solid #b29a5b55;border-radius:10px;padding:4px}.bd.map .fc{border-radius:9px;box-shadow:0 2px 6px #0009,inset 0 0 0 1px #fff2}.bd.map .fc:not(.dim) .cg{box-shadow:0 0 7px var(--ec)}.bd.map .fc .nm{font-weight:800}.bd.map .fc .st{background:#131320}
.mr13-toggle{font:700 10px system-ui!important;padding:5px!important;min-width:38px;background:#252039!important;color:#ffe3a0!important;border:1px solid #bba05e!important}.mr13-tactical #stage,.mr13-tactical #lbs{visibility:hidden}.mr13-field{position:absolute;inset:12% 3%;display:flex;flex-direction:column;justify-content:space-between;gap:12%;z-index:6}.mr13-field-row{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px}.mr13-slot{min-width:0;min-height:50px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;font:700 clamp(9px,1.5vw,13px) system-ui!important;padding:5px!important;border:1px solid var(--slot-color,#756b91);border-radius:7px;background:linear-gradient(145deg,#25273a,#10101e)!important;color:#fff!important;overflow-wrap:anywhere}.mr13-slot small{font:10px system-ui;color:#d9d5e5}.mr13-slot.selected{outline:2px solid #ffdd8b}.mr13-recover{position:absolute;z-index:30;top:42%;left:10%;width:80%}
.mr13-spark{position:absolute;width:4px;height:4px;border-radius:50%;background:var(--mr-fx-color);box-shadow:0 0 5px var(--mr-fx-color);transform:rotate(var(--mr13-angle));animation:mr13-spark .55s ease-out both;animation-delay:var(--mr-fx-age);pointer-events:none;will-change:transform,opacity}@keyframes mr13-spark{0%{opacity:0;transform:rotate(var(--mr13-angle)) translateX(2px)}25%{opacity:1}100%{opacity:0;transform:rotate(var(--mr13-angle)) translateX(42px)}}
#app.mr13-deck-screen{overflow-y:auto;overflow-x:hidden;min-height:0;overscroll-behavior:contain;touch-action:pan-y}#app.mr13-deck-screen>*{flex-shrink:0}#app.mr13-deck-screen .dgrid{overscroll-behavior:contain;touch-action:pan-y}#mr13DeckSummary{padding:10px;border-radius:10px;border:1px solid #d4b46a55;background:#17152b;color:#f5e6ba;margin:6px 0}#mr13DeckSummary p{font:12px/1.4 system-ui;margin:5px 0}.mr13-curve{display:flex;align-items:flex-end;gap:8px;padding:5px 0}.mr13-curve div{display:flex;flex-direction:column;align-items:center;gap:2px;font:10px system-ui;min-width:26px}.mr13-curve i{display:block;width:20px;border-radius:4px 4px 0 0;background:linear-gradient(#edc97b,#8659bd)}#mr13DeckSummary summary{cursor:pointer;font:700 12px system-ui;color:#e7d099}#mr13DeckFilters{display:flex;flex-wrap:wrap;align-items:end;gap:6px;margin:7px 0}#mr13DeckFilters label{display:flex;flex-direction:column;gap:3px;font:11px system-ui;color:#e6defe}#mr13DeckFilters label.mr13-own{flex-direction:row;align-items:center}#mr13DeckFilters select{max-width:125px;background:#17142b;color:#f6f0ff;border:1px solid #8876af;border-radius:6px;padding:6px;font-size:12px}#mr13DeckCount{width:100%;color:#d7c7e9}.dtile .dfx{display:block!important;white-space:normal!important;line-height:1.3}.dtile[hidden]{display:none!important}
@media(max-width:600px){.bd.map .rowa,.bd.map .rowc{padding:2px}.mr13-status{font-size:9px}.mr13-field{inset:7% 2%}.mr13-slot small{font-size:9px}#mr13DeckFilters select{max-width:110px}}@media(prefers-reduced-motion:reduce){.mr13-spark{display:none!important}}
</style></head>`);
 return html;
}
module.exports={patchExperience,normalize,deckFacts,deckTips,aiPick};

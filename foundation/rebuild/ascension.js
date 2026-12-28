// Side deck. Every guardian starts with the same costs, action limits and stats.
const ascNames=['Nyxar, Véu Estelar','Corvath, Último Presságio','Drakhor, Rei das Cinzas','Skadi, Presa Boreal','Auréon, Sol Nascente','Sythra, Olhar de Jade','Orun, Raiz dos Séculos','Nerys, Maré Abissal','Torg, Rocha Viva','Asha, Asa Solar','Voltir, Céu Partido'];
const ascLands=['Véu das Estrelas','Cripta Rubra','Caldeira de Cinzas','Lago de Cristal','Altar Solar','Jardim de Jade','Bosque das Almas','Recife Lunar','Vale de Âmbar','Ninho da Aurora','Cume da Tormenta'];
const ascTech=[
 ['Égide','O próximo ataque contra seu monstro causa 2 a menos.'],
 ['Espinhos','No próximo ataque contra seu monstro, o atacante sofre 2 de dano.'],
 ['Presságio','No próximo ataque contra seu monstro, compre até 2 cartas do baralho.'],
 ['Terreno','Por 3 rodadas, no início de cada turno, o jogador da vez cura 1 de cada monstro. Vale para ambos.'],
 ['Ancestral','']
];
const ascCosts=[1,2,1,2,6],ascKeys=KEYS;
const ascBook=Object.fromEntries(ascKeys.map((key,j)=>{
 const e=ELEM(CHS[key].el);
 const cards=ascTech.map(([role,x],k)=>({id:'asc'+key+k,n:k===4?ascNames[j]:k===3?ascLands[j]:role+' · '+ascNames[j].split(',')[0],t:k===4?'m':'s',e,c:ascCosts[k],x,asc:true,art:k===4?ascArts[j]:k===3?MR17_REALM_ART[e]:ascArts[12+k],...(k===4?{a:5,g:2,h:7,guardian:key,x:wakePowers[key].join(' · '),ic:'✦',mr16:1}:{})}));
 C[cards[4].id]=cards[4];
 return [key,cards]
}));
function ascOn(){return !!(G?.mrDifficulty&&!G.guide&&!G.online&&!RANK)}
function ascPlayer(i){const p=G.p[i];return p.rites??={mon:0,spells:0,trap:-1,prepared:false,land:false,called:false}}
function ascDeck(i){return ascBook[i?OPP:(G.quick||CHR)]}
function ascReason(i,k){
 const p=G.p[i],s=ascPlayer(i);
 if(k===4){
  if(s.called)return 'Já invocado';
  if(s.mon<3||s.spells<2)return Math.min(3,s.mon)+'/3 monstros · '+Math.min(2,s.spells)+'/2 magias';
  if(p.f.length>=4)return 'Campo cheio';
 }else if(k===3){
  if(s.land)return 'Já utilizado';
  if(G.land)return 'Terreno em jogo';
 }else if(s.prepared)return s.trap===k?'Preparada':'Reação já escolhida';
 if(p.ess<ascCosts[k])return 'Falta essência';
 return '';
}
function ascUse(i,k){
 if(!ascOn()||scr!=='game'||G.t!==i||G.over||G.toss||PAUSE||(!i&&(busy||PS||pend))||!Number.isInteger(k)||k<0||k>4||ascReason(i,k))return false;
 const s=ascPlayer(i),p=G.p[i],c=ascDeck(i)[k];
 if(!i)sel=null;
 if(k===4){
  s.called=true;
  // Only the ordinary summon path spends essence, creates the unit and fires triggers.
  summon(i,p.hand.push(c.id)-1,false);
 }else{
  p.ess-=c.c;
  if(k===3){s.land=true;G.land={i,until:G.tc+6};}
  else{s.prepared=true;s.trap=k}
  mrCineEvent('skill',i,null,c.e);
  if(PF.efx!==0)tone(240,740,.28,'triangle',.08);
 }
 G.log=(i?'Adversário · ':'Você · ')+c.n+(k===4?' · '+wakePowers[c.guardian][0]:'');
 return true
}
function ascAuto(i){
 if(!ascOn()||G.over)return;
 const p=G.p[i],s=ascPlayer(i),q=G.p[1-i];
 if(ascUse(i,4))return;
 if(p.f.length>=2&&p.f.filter(m=>m.hp<m.mh).length>q.f.filter(m=>m.hp<m.mh).length&&p.ess>=4)ascUse(i,3);
 if(s.prepared||!p.f.length||!q.f.length||p.ess<2)return;
 const choice=p.hand.length<2&&p.deck.length>=2?2:q.f.some(m=>m.hp<=2)&&p.ess>=3?1:0;
 ascUse(i,choice);
}
function ascTurn(i){
 wakeExpire(i);
 for(const m of G.p[i].f)if(m.rallyBonus){m.ab-=m.rallyBonus;delete m.rallyBonus}
 if(!ascOn())return;
 if(G.land&&G.tc>G.land.until)G.land=null;
 if(G.land)for(const m of G.p[i].f)if(m.hp>0&&m.hp<m.mh)heal({s:i,m},1);
 if(i===1)for(const m of G.p[0].f)if(m.ember){delete m.ember;if(!m.def)hit({s:0,m},2)}
}
function ascReact(i,m,t,d,commit){
 const k=t.m?G.p[1-i].rites?.trap:-1;
 if(!(k>=0))return d;
 if(commit){
  const p=G.p[1-i];p.rites.trap=-1;
  if(k===1)hit({s:i,m},2);
  if(k===2)draw(p,Math.min(2,p.deck.length,8-p.hand.length));
  G.riteEvent=ascDeck(1-i)[k].n;G.riteTurn=G.tc;
  mrCineEvent('skill',1-i,t.m,C[t.m.id].e);
 }
 return k===0?Math.max(0,d-2):d
}
function ascPreview(m,t){
 const dmg=ascReact(0,m,{m:t},mr151CombatDamage(m,t),false);
 const th=Math.max(0,t.hp-dmg),spike=G.p[1].rites?.trap===1?2:0;
 const counter=th&&!t.def&&atk(t)>atk(m)?mr151CombatDamage(t,m):0;
 const mh=Math.max(0,m.hp-counter-spike);
 return {dmg,th,counter,spike,mh,loss:!th&&!t.def?atk(t):0,self:!mh&&!m.def?atk(m):0}
}
function ascPredict(d){
 let b=d.status.parentElement.querySelector('.asc-preview');if(b)b.remove();
 const m=sel,t=d.m;
 if(d.context?.k!=='en'||!m||m.def||pend||d.action.hidden||G!==d.match||!G.p[1].f.includes(t))return;
 const v=ascPreview(m,t);
 b=document.createElement('div');b.className='asc-preview';
 b.innerHTML='<small>PREVISÃO DO GOLPE</small><strong>Alvo '+t.hp+' → '+(v.th||'derrotado')+' · Você '+m.hp+' → '+(v.mh||'derrotado')+'</strong>'+v.dmg+' de dano · '+v.counter+' de contra-ataque'+(v.spike?' · 2 de Espinhos':'')+(v.loss?' · Guardião rival −'+v.loss:'')+(v.self?' · Seu Guardião −'+v.self:'')+'<small>Antes de habilidades adicionais.</small>';
 d.status.after(b);
}
function ascMark(i,m){
 if(i!==1||G.mrCampaign?.index!==2||!m||m.ember||AU[i][0]!==1||m.def)return false;
 m.ember=true;return true;
}
function ascCleanup(){document.getElementById('asc-modal')?.remove()}
function ascField(b,m,side,info){
 if(C[m.id].asc)b.classList.add('asc-unit');
 if(m.ember)b.classList.add('asc-mark');
 const hp=document.createElement('i');hp.className='asc-health';hp.style.setProperty('--life',Math.max(0,100*m.hp/m.mh)+'%');b.append(hp);
 if(side&&sel&&!sel.def&&!sel.stuck&&ready(sel)&&!pend&&G.t===0&&!busy){
  const r=ascPreview(sel,m),d=document.createElement('span');d.className='asc-dmg';
  d.textContent=r.th?'−'+r.dmg:'☠';b.append(d)
 }
}
function ascBar(){
 const b=document.querySelector('.mr16-ally h3');if(!b||!ascOn())return;
 wakeArena(b.closest('.mr16-board'));
 const s=ascPlayer(0),q=ascPlayer(1),c=ascDeck(0)[4],readyNow=!ascReason(0,4);
 const bar=document.createElement('button');bar.className='asc-bar'+(readyNow?' asc-lit':'');bar.type='button';
 bar.innerHTML='<img alt="" src="'+c.art+'"><b>Ascensão</b><span>'+(s.called?'Invocado':readyNow?'Invocar':Math.min(s.mon,3)+'/3 ⚔ · '+Math.min(s.spells,2)+'/2 ✦')+'</span> ›';
 bar.onclick=e=>{e.stopPropagation();ascShow(false)};b.append(bar);
 const a=document.querySelector('.mr16-enemy h3');
 if(q.trap!==-1)a.append(' · '+ascTech[q.trap][0]);
 if(s.trap!==-1)b.firstChild.textContent=ascTech[s.trap][0]+' ativa';
 const mark=G.p[0].f.find(m=>m.ember);
 const note=mark?'🔥 Defenda '+C[mark.id].n+' ou sofra 2 de dano no fim do turno.':G.riteTurn===G.tc?'Reação · '+G.riteEvent:G.land?ascDeck(G.land.i)[3].n+' · Cura +1 · '+(G.land.until-G.tc)+' turnos restantes':G.trial?'Treino livre · sem custo ou recompensas':'';
 if(note){const el=document.createElement('span');el.className='asc-note';el.textContent=note;a.after(el)}
 const board=b.closest('.mr16-board');
 if(G.land)board.style.setProperty('--realm-bg','url('+ascDeck(G.land.i)[3].art+')');
 else if(G.mrCampaign)board.style.setProperty('--realm-bg','url('+MR17_REALM_ART[G.mrCampaign.el]+')');
 const insp=board.querySelector('.mr14-inspect-toggle');if(insp){insp.setAttribute('aria-label','Inspecionar cartas');insp.textContent='◎'}
}
function ascModal(title){
 ascCleanup();
 const d=document.createElement('dialog');d.id='asc-modal';
 d.innerHTML='<header><div><small>MONSTER REALMS　/　18</small><h2>'+title+'</h2></div><button aria-label="Fechar" class="asc-close">×</button></header>';
 d.querySelector('button').onclick=ascCleanup;
 d.onclick=e=>{if(e.target===d&&e.clientX<d.getBoundingClientRect().left)ascCleanup()};
 d.onclose=()=>d.remove();
 document.body.append(d);d.showModal();return d;
}
function ascShow(lobby,key=CHR){
 if(!lobby&&G?.quick)key=G.quick;
 if(lobby?scr!=='lobby':scr!=='game'||!ascOn())return;
 const d=ascModal(lobby?'Galeria ancestral':'Ascensão dos Guardiões'),list=ascBook[key],hero=list[4];
 const main=document.createElement('section');d.append(main);
 main.innerHTML='<article class="asc-banner" style="--aura:'+CHS[key].col+'"><img src="'+hero.art+'" alt=""><div><small>'+CHS[key].n+'　/　'+EN[hero.e]+'</small><h3>'+hero.n+'</h3><p>⚔ 5　 ◈ 2　 ♥ 7　 ·　 6 de essência</p><b>'+wakePowers[key][0]+'</b> · '+wakePowers[key][1]+'</div></article>';
 if(lobby){
  const gallery=document.createElement('div');gallery.className='asc-gallery';
  for(const k of ascKeys){
   const x=document.createElement('button');x.setAttribute('aria-label',ascBook[k][4].n);x.setAttribute('aria-pressed',String(k===key));
   x.innerHTML='<img src="'+ascBook[k][4].art+'" alt=""><span>'+ascBook[k][4].n.split(',')[0]+'</span>';
   x.onclick=()=>ascShow(true,k);gallery.append(x)
  }
  main.append(gallery);const quick=document.createElement('button');quick.className='asc-train';quick.textContent='Treino rápido · invocar '+hero.n.split(',')[0];quick.onclick=()=>ascQuick(key);main.append(quick);
  const p=document.createElement('p');p.textContent='O treino usa a criatura escolhida. No duelo, seu Guardião determina o Ancestral. Invoque 3 monstros e lance 2 magias para liberá-lo.';main.append(p);
  const go=document.createElement('button');go.className='asc-go';go.textContent='Duelar com '+CHS[CHR].n;go.onclick=()=>{ascCleanup();TOW.on=false;init(false)};main.append(go);
  return
 }
 const t=document.createElement('p');t.textContent='Você tem '+G.p[0].ess+' de essência. Escolha uma reação por duelo. O terreno e a invocação também só podem ser usados uma vez.';main.append(t);
 for(const k of [4,0,1,2,3]){
  const c=list[k],x=document.createElement('button'),reason=ascReason(0,k);
  x.className='asc-choice';x.disabled=!!reason||G.t!==0||busy||!!PS||!!pend||G.over||!!G.toss||PAUSE;
  x.innerHTML='<img src="'+c.art+'" alt=""><span><b>'+c.n+'</b>'+(k===4?'5 de ataque · 2 de defesa · 7 de vida':c.x)+'<small>'+(reason||(x.disabled?'Aguarde ou termine a jogada':k===4?'Invocar':k===3?'Ativar terreno':'Preparar reação'))+'</small></span><strong>◆ '+c.c+'</strong>';
  const match=G,turn=G.tc;
  x.onclick=()=>{if(match===G&&turn===G.tc&&ascUse(0,k)){ascCleanup();render()}};
  main.append(x)
 }
}
let ascLoan=null;
function ascDeal(){
 const p=G.p[0];G.trial=true;
 for(const id of ascLoan.ids.slice().reverse()){
  const n=p.deck.indexOf(id);if(n>=0)p.deck.push(p.deck.splice(n,1)[0])
 }
}
function ascTrial(ids){
 if(scr!=='shop'||!ids.length||ids.length>5||new Set(ids).size!==ids.length||TOW.on||RANK)return false;
 const deck=Object.entries(DPRE[DEL]).flatMap(([id,n])=>Array(n).fill(id));
 for(const id of ids){
  if(!shopItems().some(it=>it.t==='card'&&it.id===id))return false;
  const from=deck.findIndex(k=>!ids.includes(k)&&C[k].t===C[id].t&&C[k].c===C[id].c);
  const i=from>=0?from:deck.findIndex(k=>!ids.includes(k)&&C[k].t===C[id].t);
  if(i<0)return false;
  deck[i]=id
 }
 ascLoan={deck,ids};mr14Close();
 try{init(false);return true}finally{ascLoan=null}
}
function ascShards(){
 const used=Number.isSafeInteger(PF.shardSpent)?Math.max(0,PF.shardSpent):0;
 return Math.max(0,2*mr17Progress().frontier-used)
}
function ascForge(id){
 const item=shopItems().find(it=>it.t==='card'&&it.id===id);
 if(!item||scr!=='shop'||PF.own[id])return false;
 const cost=Math.ceil(item.p/40);if(cost>ascShards())return false;
 const ok=mr17Transaction(()=>{PF.shardSpent=2*mr17Progress().frontier-ascShards()+cost;PF.own[id]=1});
 mr14Close();msg=ok?'Forjada · '+C[id].n:'Não foi possível salvar a forja.';render();return ok
}
// Temporary wish list. Does not touch PF, DK, or the storage namespace.
const ascPlan=new Set();
function ascList(){
 const el=document.querySelector('.asc-plan');if(!el)return;
 const items=shopItems().filter(it=>it.t==='card'&&ascPlan.has(it.id));
 el.replaceChildren();el.hidden=!items.length;if(!items.length)return;
 const price=items.reduce((sum,it)=>sum+(PF.own[it.id]?0:it.p),0);
 const caption=document.createElement('b');caption.textContent='Treino personalizado · '+items.length+'/5';el.append(caption);
 const cost=document.createElement('div');cost.textContent='Compras avulsas · '+price+' moedas · '+(PF.c>=price?'Saldo suficiente':'Faltam '+(price-PF.c));el.append(cost);
 for(const it of items){
  const b=document.createElement('button');b.textContent=it.n+' ×';b.setAttribute('aria-label','Remover '+it.n+' do treino');b.onclick=()=>{ascPlan.delete(it.id);ascList()};el.append(b)
 }
 const test=document.createElement('button');test.textContent='Testar combinação';test.className='asc-play';test.onclick=()=>ascTrial(items.map(it=>it.id));el.append(test);
}
function ascShop(host){
 const box=document.createElement('div');box.className='asc-shop';host.append(box);
 const el=ELEM(DEL),ids=MR16_CATALOG.paid.filter(k=>C[k].e===el);
 box.innerHTML='<img src="'+ascArts[11]+'" alt=""><div><b>Forja · '+ascShards()+' fragmentos</b><br>+2 por nova fase vencida. Abra uma carta para forjar ou treinar. Treine com as 5 de '+EN[el]+' ou combine até 5 à escolha.</div><button>Treinar grátis</button>';
 box.querySelector('button').onclick=()=>ascTrial(ids);
 const list=document.createElement('section');list.className='asc-plan';host.append(list);ascList();
}
function ascDetail(id,m,ctx,visual,info,actions){
 const c=C[id],base=mrBalanceCard(id),tag=document.createElement('span');
 tag.className='asc-tag';tag.textContent=c.asc?'✦ ANCESTRAL':RAREIDS.includes(id)?'◆ RARA':c.t==='m'?'MONSTRO':'MAGIA';visual.append(tag);
 if(m){const detail=document.createElement('small');detail.className='asc-base';detail.textContent='Base　♥ '+base.h+'　⚔ '+base.a+'　◈ '+base.g+(m.ember?'　🔥 Marca da Brasa · defenda!':'');info.querySelector('.mr16-stats').after(detail)}
 if(ctx?.kind!=='shop')return;
 const item=shopItems().find(it=>it.t==='card'&&it.id===id);if(!item)return;
 const row=document.createElement('div');row.className='asc-tools';const trial=document.createElement('button');trial.textContent='Testar grátis';trial.onclick=()=>ascTrial([id]);row.append(trial);
 if(!PF.own[id]){const cost=Math.ceil(item.p/40),x=document.createElement('button');x.textContent='Forjar · '+cost+' fragmentos';x.disabled=cost>ascShards();x.onclick=()=>ascForge(id);row.append(x)}
 const add=document.createElement('button'),saved=ascPlan.has(id);
 add.className='asc-add';add.disabled=!saved&&ascPlan.size>=5;
 add.textContent=saved?'Remover do treino':add.disabled?'Treino completo (5/5)':'+ Combinar no treino · '+ascPlan.size+'/5';
 add.onclick=()=>{if(saved)ascPlan.delete(id);else if(ascPlan.size<5)ascPlan.add(id);mr14Close();ascList();document.querySelector('.asc-plan')?.scrollIntoView({block:'nearest'})};
 actions.before(row,add);
}
function ascQuick(key=G?.quick){
 if(!ascKeys.includes(key)||!(scr==='lobby'||scr==='game'&&G?.over&&G.quick))return;
 ascCleanup();TOW.on=false;RANK=null;
 const deck=Object.entries(DPRE[DEL]).flatMap(([id,n])=>Array(n).fill(id));
 ascLoan={deck,ids:[],quick:key};
 try{init(false)}finally{ascLoan=null}
}
function ascQuickStart(){
 G.quick=ascLoan.quick;G.tc=8;G.t=0;busy=false;
 G.p.forEach((p,i)=>{
  p.max=8;p.ess=8;p.hp=20;Object.assign(ascPlayer(i),{mon:3,spells:2})
 });
 startTurn(0);G.p[0].hp=20;
 G.log='Treino • toque em Ascensão para invocar '+ascNames[ascKeys.indexOf(G.quick)].split(',')[0]+'.';
 render();
}

'use strict';
// Rules are applied exclusively to the generated, isolated guest build.
function patchProgression(html){
 const once=(a,b)=>{const i=html.indexOf(a);if(i<0||html.indexOf(a,i+a.length)>=0)throw Error('Progression marker changed: '+a.slice(0,80));html=html.slice(0,i)+b+html.slice(i+a.length)};
 // For baseline starter decks, every element receives the same eight roles,
 // resource curve, and spell suite. Existing custom cards remain accessible.
 once('const RAREIDS=Object.keys(C)',`
const MR15_LEGACY=Object.fromEntries(Object.entries(DPRE).map(([e,d])=>[e,{...d}]));
Object.assign(C,{
 mr15a:{n:'Vigia das Ruínas',t:'m',e:'N',c:1,a:1,g:0,h:3,md:'gol',ic:'🛡️',x:'Ao invocar: compre 1 carta.',sr:1},
 mr15b:{n:'Mensageiro Astral',t:'m',e:'N',c:2,a:2,g:0,h:4,md:'pas',ic:'✨',x:'Ao invocar: cure 2 de vida do Guardião.',sh:2},
 mr15c:{n:'Sentinela Rúnica',t:'m',e:'N',c:3,a:3,g:1,h:5,md:'cin',ic:'🔮',x:'Ao invocar: 1 de dano ao inimigo mais fraco ou ao Guardião.',sd:1},
 mr15d:{n:'Titã da Fronteira',t:'m',e:'N',c:4,a:4,g:1,h:6,md:'gla',ic:'🪨',x:'Ao ser destruído: compre 1 carta.',dr:1},
 mr15e:{n:'Arauto do Crepúsculo',t:'m',e:'N',c:5,a:5,g:1,h:7,md:'umb',ic:'🌙',x:'Ao invocar: 1 de dano a todos os monstros inimigos.',sa:1},
 mr15f:{n:'Dragão do Horizonte',t:'m',e:'N',c:6,a:6,g:2,h:8,md:'vol',ic:'🐉',x:'Ao atacar: 1 de dano aos outros monstros inimigos.',aa:1}
});
const RAREIDS=Object.keys(C).filter(k=>!Object.values(MR15_LEGACY).some(o=>o[k]));
const MR15_ROLES=[
 [0,1,0,2,null,0,'Sem habilidade adicional.'],
 [1,1,0,3,'sr',1,'Ao invocar: compre 1 carta.'],
 [2,2,0,4,'sd',1,'Ao invocar: 1 de dano ao inimigo mais fraco ou ao Guardião.'],
 [3,3,1,5,null,0,'Sem habilidade adicional.'],
 [3,2,1,5,'sh',2,'Ao invocar: cure 2 de vida do Guardião.'],
 [4,4,1,6,null,0,'Sem habilidade adicional.'],
 [5,4,2,6,'sa',1,'Ao invocar: 1 de dano a todos os monstros inimigos.'],
 [6,5,2,7,'aa',1,'Ao atacar: 1 de dano aos outros monstros inimigos.']
];
const MR15_BASE={},MR15_OLD={},MR15_NEW={};
for(const [el,deck] of Object.entries(DPRE)){
 const mons=Object.keys(deck).filter(id=>C[id].t==='m').sort((a,b)=>C[a].c-C[b].c||a.localeCompare(b));
 if(mons.length!==8)throw Error('Baralho inicial inválido: '+el);
 const d={};mons.forEach((id,i)=>{
  const c=C[id],[cost,a,g,h,flag,n,desc]=MR15_ROLES[i];MR15_OLD[id]={...c};
  // Clear all gameplay modifiers from starter creatures, retaining art and identity.
  for(const k of ['ab','sd','sg','sh','sr','sf','sfa','sa','sb','pa','ah','ag','aa','dg','dd','dr','df','dh','rv','re','charge'])delete c[k];
  Object.assign(c,{c:cost,a,g,h,x:desc,e:ELEM(el)});if(flag)c[flag]=n;
  MR15_BASE[id]={a,g,h};MR15_NEW[id]={...c};d[id]=i<4?3:2;
 });
 DPRE[el]={...d,chm:3,rai:3,luz:2,cha:2};
}
Object.assign(ADV,{F:['I'],I:['L'],L:['S'],S:['H'],H:['T'],T:['G'],G:['A'],A:['F']});
const MR15_RARE_END=Object.keys(C)`);
 // The legacy ability catalog is initialized by a later script. Apply it to
 // the preserved tutorial definitions, not the calibrated starter creatures.
 once("for(const id in ABX){const c=C[id];if(!c)continue;","for(const id in ABX){const c=MR15_OLD[id]||C[id];if(!c)continue;");
 // Keep old deck-editor availability and the original rare-card catalog.
 once('const MR15_RARE_END=Object.keys(C).filter(k=>!Object.values(DPRE).some(o=>o[k]));','');
 once('DNK.some(e=>DPRE[e][k])','DNK.some(e=>DPRE[e][k]||MR15_LEGACY[e][k])');
 once("const mult=(a,d)=>{if(a==='N'||d==='N'||a===d)return 1;const w=(ADV[a]||[]).includes(d),l=(ADV[d]||[]).includes(a);return w?1.5:l?.75:1};","const mult=(a,d)=>{a=ELEM(a);d=ELEM(d);if(a==='N'||d==='N'||a===d)return 1;const w=(ADV[a]||[]).includes(d),l=(ADV[d]||[]).includes(a);return w?1.15:l?1/1.15:1};");
 html=html.replaceAll('Math.floor(atk(m)*mult(A.e,C[t.m.id].e))','Math.round(atk(m)*mult(A.e,C[t.m.id].e))');
 html=html.replaceAll('Math.floor(atk(t.m)*mult(B.e,A.e))','Math.round(atk(t.m)*mult(B.e,A.e))');
 html=html.replaceAll('Math.floor(atk(m)*mult(A.e,B.e))','Math.round(atk(m)*mult(A.e,B.e))');
 html=html.replaceAll('Math.floor(atk(t)*mult(C[t.id].e,C[m.id].e))','Math.round(atk(t)*mult(C[t.id].e,C[m.id].e))');
 // Use the same curve for both sides, giving specialist creatures some room for abilities.
 once('const c=C[id];return mrBalanceEnabled(G)?(MR_BALANCE_V11[id]?.[key]??c[key]):c[key]',`const c=C[id];return c.t==='m'&&(scr!=='game'||!G?.guide)?mr15Stats(c,id)[key]??c[key]:c[key]`);
 once('const c=C[id],adjust=mrBalanceEnabled(G)&&MR_BALANCE_V11[id];\n return adjust?{...c,...adjust}:c',`const c=C[id];return c.t==='m'&&(scr!=='game'||!G?.guide)?{...c,...mr15Stats(c,id)}:c`);
 // The guardian's special power is equal in the calibrated guest rules.
 once("function abSummon(i,id){if(!i)inc('summon');", "function abSummon(i,id){if(!i)inc('summon');if(!G.guide&&!G.online)return;");
 once('function abStart(i){','function abStart(i){if(!G.guide&&!G.online){heal({s:i,m:null},1);return}');
 once("function abDeath(s,m){if(s===1)inc('kill');","function abDeath(s,m){if(s===1)inc('kill');if(!G.guide&&!G.online)return;");
 once('let AU=[[0,0],[0,0]];',`const MR15_GUARD_OLD=Object.fromEntries(Object.entries(ABIL).map(([k,a])=>[k,{...a}]));for(const k of Object.keys(ABIL)){ABIL[k].p={n:'Renovação',d:'No início do turno, recupere 1 de vida do Guardião.'};ABIL[k].a={n:'Pulso Elemental',c:0,d:'Causa 2 de dano ao monstro inimigo mais forte ou ao Guardião se o campo estiver vazio. Duas vezes por partida.'}}
const MR15_GUARD_NEW=Object.fromEntries(Object.entries(ABIL).map(([k,a])=>[k,{...a}]));
let AU=[[0,0],[0,0]];`);
 once("AU[0][0]++;inc('ab');mrCineEvent","if(!G.guide&&!G.online)return mr15Ability(0);AU[0][0]++;inc('ab');mrCineEvent");
 once("if(AU[i][0]>=2)return say('Habilidade já usada 2 vezes nesta partida.');","if(AU[i][0]>=2)return say('Habilidade já usada 2 vezes nesta partida.');if(!G.guide&&!G.online)return mr15Ability(i);");
 once("switch(OPP){\n case 'm':return p.hp>5&&threat>=(hard?3:4);", "return vis.length?strongest(vis).hp<=2:e.hp<=2;\n switch(OPP){\n case 'm':return p.hp>5&&threat>=(hard?3:4);");
 once("function mrBalancePassiveText(k,base){","function mrBalancePassiveText(k,base){return base;"); 
 once("function mrBalanceMatchNotice(g){","function mrBalanceMatchNotice(g){return '';"); 
 // First-turn initiative compensation, using a smaller opening energy budget.
 once('p.max=Math.min(8+(i&&G.dif?G.dif.e:0),p.max+3);','p.max=Math.min(8+(i&&G.dif?G.dif.e:0),p.max+(G.guide?3:G.tc===1?1:G.tc===3?5:3));');
 once('p.ess=p.max;draw(p,1);','p.ess=p.max;draw(p,!G.guide&&G.tc===2?2:1);');
 once('function summon(i,h,dfn){',`
let mr15GuideOn=false;
function mr15GuideCards(on){if(mr15GuideOn===on)return;mr15GuideOn=on;for(const [id,card] of Object.entries(on?MR15_OLD:MR15_NEW))C[id]={...card};for(const k of Object.keys(ABIL))Object.assign(ABIL[k],on?MR15_GUARD_OLD[k]:MR15_GUARD_NEW[k])}
function mr15Ability(i){AU[i][0]++;if(!i)inc('ab');const m=strongest(G.p[1-i].f.filter(m=>!m.veil));mrCineEvent('skill',i,null,CHS[i?OPP:CHR].el);hit({s:1-i,m},2);clean();say('Pulso Elemental!')}
function mr15Stats(c,id){
 if(MR15_BASE[id])return MR15_BASE[id];
 const cost=Math.max(0,c.c),powerful=!!(c.pa||c.aa>=2||c.sa>=2||c.sfa||c.ab?.f?.some(([k,n])=>['freezeAll','dmgAll','execute','buffAll'].includes(k)));
 return {a:Math.max(1,cost-(powerful?1:0)),g:Math.min(2,Math.floor(cost/3)),h:Math.max(2,cost+2-(powerful?1:0))};
}
function mr15Enabled(){return scr==='game'&&!!G&&G.mrTower&&!G.online&&!G.guide&&!RANK}
function mr15Tier(){return Math.min(2,Math.floor(lvInfo((PF.cx||{})[CHR]||0,CHR_MAX,0).L/5))}
const MR15_DAMAGE=['chm','rai','gel','pil','dre'];
function mr15Available(id){return !!C[id]&&(C[id].t==='m'||MR15_DAMAGE.includes(id))&&(!!PF.own?.[id]||Object.values(MR15_LEGACY).some(d=>d[id])||Object.values(DPRE).some(d=>d[id]))}
function mr15Upgrade(id){return PF.up15?.[id]===1?1:0}
function mr15Buy(id){
 if(scr!=='shop'||!mr15Available(id)||mr15Upgrade(id)||!Number.isFinite(PF.c)||PF.c<100)return false;
 const prev=PF.up15,coins=PF.c;PF.up15={...(prev||{}),[id]:1};PF.c-=100;
 if(!pfSave()){PF.up15=prev;PF.c=coins;msg='Não foi possível salvar a compra.';render();return false}
 msg='Carta aprimorada para a Torre.';render();return true
}
function mr15Reward(L){
 if(L%5!==0)return null;
 const el=ELEM(CHS[CHR].el),pool=RAREIDS.filter(id=>C[id].e===el||C[id].e==='N');
 return pool.find(id=>!PF.own?.[id])||null;
}
let mr15Casting=null;
function summon(i,h,dfn){`);
 once('{const nm=p.f[p.f.length-1];','{const nm=p.f[p.f.length-1];if(i===0&&mr15Enabled()){const b=Math.min(2,mr15Upgrade(id)+(G.mr15First?0:mr15Tier()));G.mr15First=true;nm.hp+=b;nm.mh+=b;}');
 once('function cast(i,h,t){const p=G.p[i],id=p.hand.splice(h,1)[0];','function cast(i,h,t){const id=G.p[i].hand[h],prev=mr15Casting;mr15Casting=i===0&&mr15Enabled()&&MR15_DAMAGE.includes(id)&&mr15Upgrade(id)?{side:i,target:t,used:false}:null;try{return mr15CastCore(i,h,t)}finally{mr15Casting=prev}}\nfunction mr15CastCore(i,h,t){const p=G.p[i],id=p.hand.splice(h,1)[0];');
 once('function hit(t,n){','function hit(t,n){if(mr15Casting&&!mr15Casting.used&&t===mr15Casting.target&&t.s!==mr15Casting.side&&n>0){mr15Casting.used=true;n++;}');
 once("if(r.skin){grantSkin(r.skin.k,r.skin.i);t+=' · '+RSKN[r.skin.k]+': '+RSK[r.skin.k][r.skin.i][0]}","if(r.skin){grantSkin(r.skin.k,r.skin.i);t+=' · '+RSKN[r.skin.k]+': '+RSK[r.skin.k][r.skin.i][0]}const reward=mr15Reward(L);if(reward){PF.own=PF.own||{};PF.own[reward]=1;t+=' · Carta: '+C[reward].n}");
 once("function shopScreen(A){let h='',last='';","function shopScreen(A){queueMicrotask(mr15Shop);let h='',last='';");
 once("function missionScreen(A){",`
function mr15Shop(){
 if(scr!=='shop'||document.getElementById('mr15shop'))return;
 const host=document.createElement('section');host.id='mr15shop';host.className='mr15-shop';
 const title=document.createElement('h3');title.textContent='Aprimoramentos da Torre';host.appendChild(title);
 const p=document.createElement('p');p.textContent='Níveis 5 e 10 dão até +2 de vida ao primeiro monstro invocado. Aprimoramento permanente de +1 HP ou +1 de dano direto. Duelos livres continuam sem bônus.';host.appendChild(p);
 const filter=document.createElement('input');filter.type='search';filter.placeholder='Buscar carta para aprimorar';filter.setAttribute('aria-label','Buscar aprimoramentos');host.appendChild(filter);
 const list=document.createElement('div');host.appendChild(list);
 const ids=Object.keys(C).filter(mr15Available).sort((a,b)=>C[a].n.localeCompare(C[b].n));
 const paint=()=>{list.replaceChildren();for(const id of ids.filter(id=>C[id].n.toLowerCase().includes(filter.value.toLowerCase()))){
  const row=document.createElement('div'),info=document.createElement('span'),b=document.createElement('button');
  row.className='mt-c';info.textContent=C[id].n+' · '+(C[id].t==='m'?'+1 HP':'+1 dano');row.append(info);
  b.className='mb';b.textContent=mr15Upgrade(id)?'Aprimorada':'100 moedas';b.disabled=!!mr15Upgrade(id)||PF.c<100;b.onclick=()=>mr15Buy(id);row.appendChild(b);list.appendChild(row)
 }};
 filter.oninput=paint;paint();const mt=document.querySelector('#app .mt');if(mt)mt.insertBefore(host,mt.querySelector('h3')||null)
}
function missionScreen(A){`);
 once('Ganhe XP com duelos e missões:', 'Nos níveis 5, 10, 15, 20, 25 e 30, resgate uma carta rara disponível do Guardião (quando houver). Na Torre, níveis 5 e 10 reforçam a primeira invocação. Ganhe XP com duelos e missões:');
 once('const dTile=(k,i,mode)=>{const c=C[k],','const dTile=(k,i,mode)=>{const c=mrBalanceCard(k),');
 once('const x=C[a.dataset.card],y=C[b.dataset.card];','const x=mrBalanceCard(a.dataset.card),y=mrBalanceCard(b.dataset.card);');
 once("function init(gd){","function init(gd){mr15GuideCards(!!gd);");
 once("function screen(){if(scr!=='game')mrPerfLeave();","function screen(){if(scr!=='game'){mr15GuideCards(false);mrPerfLeave();}");
 // Same starting hand and baseline preset for solo opponents; keep custom decks unchanged.
 once("newPl(mrSolo?mrDeckFor(OPP,DPRE,C,CHS):null)","newPl(null)");
 once('draw(G.p[0],G.mrTower?5:4);draw(G.p[1],G.mrTower?5:5+(G.dif?G.dif.d:0));','draw(G.p[0],gd?4:5);draw(G.p[1],5);');
 once('const c=C[id];if(!c)return;\n mr14Close();','const c=mrBalanceCard(id);if(!c)return;\n mr14Close();');
 once('</head>','<style>\n.mr15-shop{background:#19152b;border:1px solid #59446c;padding:12px;border-radius:12px;margin:12px 0;color:#fff1cb}.mr15-shop input{box-sizing:border-box;width:100%;padding:10px;color:#fff;background:#111022;border:1px solid #695584;border-radius:8px}.mr15-shop .mt-c span{flex:1;min-width:0}\n</style></head>');
 return html;
}
module.exports={patchProgression};

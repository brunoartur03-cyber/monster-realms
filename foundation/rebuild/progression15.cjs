'use strict';
// Rules are applied exclusively to the generated, isolated guest build.
function patchProgression(html){
 const once=(a,b)=>{const i=html.indexOf(a);if(i<0||html.indexOf(a,i+a.length)>=0)throw Error('Progression marker changed: '+a.slice(0,80));html=html.slice(0,i)+b+html.slice(i+a.length)};
 // Existing starter cards stay available; trim one copy from four cards.
 once('const RAREIDS=Object.keys(C)',`
const MR15_EXTRA={V:['dre','ecl'],B:['des','luz'],W:['gel','luz'],R:['pil','luz'],M:['fur','ing']};
for(const [el,spells] of Object.entries(MR15_EXTRA)){
 const d=DPRE[el],m=Object.keys(d).filter(id=>C[id].t==='m').sort((a,b)=>C[b].c-C[a].c);
 for(const id of m.slice(0,4))d[id]--;
 d[spells[0]]=3;d[spells[1]]=1;
}
// Equal-size default decks and a reciprocal elemental advantage cycle.
Object.assign(ADV,{F:['I'],I:['L'],L:['S'],S:['H'],H:['T'],T:['G'],G:['A'],A:['F']});
const RAREIDS=Object.keys(C)`);
 once("const mult=(a,d)=>{if(a==='N'||d==='N'||a===d)return 1;const w=(ADV[a]||[]).includes(d),l=(ADV[d]||[]).includes(a);return w?1.5:l?.75:1};","const mult=(a,d)=>{a=ELEM(a);d=ELEM(d);if(a==='N'||d==='N'||a===d)return 1;const w=(ADV[a]||[]).includes(d),l=(ADV[d]||[]).includes(a);return w?1.25:l?.8:1};");
 // Use the same curve for both sides, giving specialist creatures some room for abilities.
 once('const c=C[id];return mrBalanceEnabled(G)?(MR_BALANCE_V11[id]?.[key]??c[key]):c[key]',`const c=C[id];return c.t==='m'&&(scr!=='game'||!G?.guide)?mr15Stats(c)[key]??c[key]:c[key]`);
 once('const c=C[id],adjust=mrBalanceEnabled(G)&&MR_BALANCE_V11[id];\n return adjust?{...c,...adjust}:c',`const c=C[id];return c.t==='m'&&(scr!=='game'||!G?.guide)?{...c,...mr15Stats(c)}:c`);
 once("if(k==='m')draw(G.p[s],1);","if(k==='m'&&mr15Once(s,'death'))draw(G.p[s],1);");
 once("if(k==='w'){const t=strongest(G.p[1-i].f.filter(m=>!m.veil));if(t)t.ab=(t.ab||0)-1}","if(k==='w'&&mr15Once(i,'summon')){const t=strongest(G.p[1-i].f.filter(m=>!m.veil));if(t)t.ab=(t.ab||0)-1}");
 once("if(k==='f')hit({s:1-i,m:null},1);","if(k==='f'&&mr15Once(i,'summon'))hit({s:1-i,m:null},1);");
 once("if(k==='z')G.p[i].f.forEach(m=>{if(m.hp>0)m.ab=(m.ab||0)+1})","if(k==='z'){const m=strongest(G.p[i].f.filter(m=>m.hp>0));if(m)m.ab=(m.ab||0)+1}");
 once('function summon(i,h,dfn){',`
function mr15Once(side,kind){if(G.guide||G.online)return true;const tags=G.mr15Tags||(G.mr15Tags={}),key=side+':'+kind;if(tags[key]===G.tc)return false;tags[key]=G.tc;return true}
function mr15Stats(c){
 const cost=Math.max(0,c.c),powerful=!!(c.pa||c.aa>=2||c.sa>=2||c.sfa||c.ab?.f?.some(([k,n])=>['freezeAll','dmgAll','execute','buffAll'].includes(k)));
 return {a:Math.max(1,cost-(powerful?1:0)),g:Math.min(2,Math.floor(cost/3)),h:Math.max(2,cost+2-(powerful?1:0))};
}
function mr15Enabled(){return scr==='game'&&!!G&&G.mrTower&&!G.online&&!G.guide&&!RANK}
function mr15Tier(){return Math.min(2,Math.floor(lvInfo((PF.cx||{})[CHR]||0,CHR_MAX,0).L/5))}
const MR15_DAMAGE=['chm','rai','gel','pil','dre'];
function mr15Available(id){return !!C[id]&&(C[id].t==='m'||MR15_DAMAGE.includes(id))&&(!!PF.own?.[id]||Object.values(DPRE).some(d=>d[id]))}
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
 once('Quando um monstro seu morre, você compra 1 carta.','Uma vez por turno, quando um monstro seu morre, você compra 1 carta.');
 once('Quando você invoca um monstro, causa 1 de dano ao Guardião inimigo.','Uma vez por turno, ao invocar um monstro, causa 1 de dano ao Guardião inimigo.');
 once('Quando você invoca um monstro, o monstro inimigo mais forte perde 1 de ATK.','Uma vez por turno, ao invocar, o monstro inimigo mais forte perde 1 de ATK.');
 // Same starting hand and baseline preset for solo opponents; keep custom decks unchanged.
 once("newPl(mrSolo?mrDeckFor(OPP,DPRE,C,CHS):null)","newPl(null)");
 once('draw(G.p[0],G.mrTower?5:4);draw(G.p[1],G.mrTower?5:5+(G.dif?G.dif.d:0));','draw(G.p[0],gd?4:5);draw(G.p[1],5);');
 once('const c=C[id];if(!c)return;\n mr14Close();','const c=mrBalanceCard(id);if(!c)return;\n mr14Close();');
 once('</head>','<style>\n.mr15-shop{background:#19152b;border:1px solid #59446c;padding:12px;border-radius:12px;margin:12px 0;color:#fff1cb}.mr15-shop input{box-sizing:border-box;width:100%;padding:10px;color:#fff;background:#111022;border:1px solid #695584;border-radius:8px}.mr15-shop .mt-c span{flex:1;min-width:0}\n</style></head>');
 return html;
}
module.exports={patchProgression};

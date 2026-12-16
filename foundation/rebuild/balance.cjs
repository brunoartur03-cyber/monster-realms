'use strict';
// Balance Engine 11: changes only the generated beta's free-solo rules.
function patchBalance(html){
 const once=(a,b)=>{const i=html.indexOf(a);if(i<0||html.indexOf(a,i+a.length)>=0)throw Error('Balance marker changed: '+a.slice(0,100));html=html.slice(0,i)+b+html.slice(i+a.length)};
 once('function mrSoloXp(){',`
const MR_BALANCE_V11=Object.freeze({
 nr1:{g:1},nr2:{g:1,h:3},nr4:{g:2,h:4},nr5:{g:2,h:6},nr7:{a:3},nr8:{g:3,h:6},
 tro:{a:2},cob:{h:3},spl:{a:4},
 gla:{h:4},flo:{h:3},fil:{h:3},alf:{a:4,h:5},cri:{h:6},urs:{a:4},
 pas:{h:3},sac:{a:3},aur:{h:4},rad:{h:4},nv1:{h:3},nv4:{h:4},nv6:{a:2,h:3}
});
function mrBalanceEnabled(g){return mrFeedbackEnabled(g)&&scr==='game'}
function mrBalanceStat(id,key){
 const c=C[id];return mrBalanceEnabled(G)?(MR_BALANCE_V11[id]?.[key]??c[key]):c[key]
}
function mrBalanceCard(id){
 const c=C[id],adjust=mrBalanceEnabled(G)&&MR_BALANCE_V11[id];
 return adjust?{...c,...adjust}:c
}
function mrBalancePassiveText(k,base){
 if(!mrBalanceEnabled(G))return base;
 if(k==='r')return 'Uma vez por turno, quando seu monstro morre, causa 1 de dano ao monstro inimigo vivo mais forte.';
 if(k==='o')return 'No início do turno, seus monstros ganham +2 de Guarda. Ao invocar, o monstro ganha +1 ATK e +1 Guarda.';
 if(k==='i')return 'Ao invocar um monstro, congela o inimigo mais forte que ainda não estiver congelado.';
 return base;
}
function mrBalanceMatchNotice(g){
 if(!mrBalanceEnabled(g))return '';
 const notes={r:'Carapaça: 1 ativação por turno.',o:'Sussurro: +2 GD no turno; +1 ATK e GD ao invocar.',i:'Frio: congela inimigo ainda não congelado.'};
 const a=notes[CHR],b=notes[OPP];
 const lines=[a?'Você: '+a:'',b?'IA: '+b:''].filter(Boolean);
 return lines.length?'<p class="mr-balance-note">'+lines.join(' · ')+'</p>':'';
}
function mrBalanceHardMonster(card,enemy){
 const f=card.ab?.w==='sum'?card.ab.f||[]:[];
 const burst=f.reduce((s,[op,n])=>s+(['dmgAll','freezeAll','poisAll','debuffAll'].includes(op)?enemy.f.length:0)+(['dmgG','dmgS','dmgW','charge','execute'].includes(op)?Math.max(1,n):0),0);
 return 3+card.a*1.2+card.h*.65+card.g*.4-card.c*.4+burst;
}
function mrBalanceHardSpell(id,base,p,e){
 const r=mrHardSpell(id,base,p,e),targets=vt(1,id);
 if(r?.s>=10000)return r;
 if(id==='luz'){
  const t=targets.map(t=>({t,s:(t.m?Math.min(4,t.m.mh-t.m.hp):Math.min(4,HPMAX-p.hp))*(t.m?1.5:1.2)})).sort((a,b)=>b.s-a.s)[0];
  return t&&t.s>=3?t:false;
 }
 if(id==='mur'||id==='veu'){
  if(!e.f.length)return false;
  const t=targets.filter(t=>id==='mur'?t.m.gb<3:!t.m.veil).map(t=>({t,s:1+Math.min(5,atk(t.m))*.75+(t.m.hp<=2?1:0)})).sort((a,b)=>b.s-a.s)[0];
  return t||false;
 }
 if(id==='nev'){
  const n=e.f.filter(m=>!m.frozen).reduce((s,m)=>s+Math.min(4,atk(m)),0);
  return n>=3?{s:n}:false;
 }
 if(['des','tem','ecl','jus'].includes(id)){
  const dmg=id==='des'?1:2;
  let s=e.f.reduce((n,m)=>n+Math.min(dmg,m.hp)+(m.hp<=dmg?(m.def?3:5+atk(m)):0),0);
  const spill=e.f.filter(m=>!m.def&&m.hp<=dmg).reduce((n,m)=>n+atk(m),0);
  if(spill>=e.hp)return {s:10000};
  if(id==='jus')s+=Math.min(2,HPMAX-p.hp);
  return s>=3?{s}:false;
 }
 return r;
}
function mrAiSkillWanted(g){
 if(!mrBalanceEnabled(g)||g.mrDifficulty==='easy'||g.over||AU[1][0]>=2)return false;
 const p=g.p[1],e=g.p[0],vis=e.f.filter(m=>m.hp>0&&!m.veil),threat=vis.reduce((v,m)=>Math.max(v,atk(m)),0),hard=g.mrDifficulty==='hard';
 const kill=vis.some(m=>m.hp<=2),many=vis.length>=2;
 switch(OPP){
 case 'm':return p.hp>5&&threat>=(hard?3:4);
 case 'o':return vis.some(m=>m.hp<=3)||e.hp<=2;
 case 'f':return many||(hard&&e.f.some(m=>m.hp<=2));
 case 'i':return e.f.length>=2&&(hard||e.f.some(m=>m.hp<=1));
 case 'h':return p.f.length>0&&(many||hard&&vis.length>0);
 case 'v':return p.hp<=HPMAX-3&&(hard||many);
 case 'b':return many&&p.deck.length>0;
 case 'w':return e.hp<=2||(hard?vis.length>0:many);
 case 'r':return many||(hard&&kill);
 case 'z':return p.hp>2&&(e.hp<=4||(hard&&e.hp<=10&&p.hp>=12));
 case 'l':return e.hp<=1||(hard?vis.length>0:many);
 default:return false;
 }
}
function mrBalanceCanReturn(m){
 const a=C[m.id]?.ab;
 return a?.w==='die'&&a.f.some(([k])=>k==='returnHand'||k==='revive')
}
function mrSoloXp(){`);
 // Effective stat lookups are match-local. Presets, collection and other modes
 // still reference the unchanged original C definitions.
 once('const guard=m=>C[m.id].g+m.gb','const guard=m=>mrBalanceStat(m.id,"g")+m.gb');
 once('const atk=m=>{const c=C[m.id];let a=c.a+(m.ab||0);','const atk=m=>{const c=C[m.id];let a=mrBalanceStat(m.id,"a")+(m.ab||0);');
 once('function mk(id){return{id,hp:C[id].h,mh:C[id].h,','function mk(id){const h=mrBalanceStat(id,"h");return{id,hp:h,mh:h,');
 once('function cardH(id,m,cls,at){const c=C[id],','function cardH(id,m,cls,at){const c=mrBalanceCard(id),');
 once('function mon(m,k,i){const c=C[m.id];','function mon(m,k,i){const c=mrBalanceCard(m.id);');
 once('const c=C[id];if(c.c>p.ess)return;\nif(c.t===\'m\'){if(p.f.length<4)o.push','const c=mrBalanceCard(id);if(c.c>p.ess)return;\nif(c.t===\'m\'){if(p.f.length<4)o.push');
 once('mrStyleDefense(g0.mrStyle,C[id],p,e,g0.mrDifficulty===\'hard\')','mrStyleDefense(g0.mrStyle,mrBalanceCard(id),p,e,g0.mrDifficulty===\'hard\')');
 once("s:c.c+c.a/2+(c.pa?1:0)+mrStyleScore(g0.mrStyle,c,id,p,e)","s:(mrBalanceEnabled(g0)&&g0.mrDifficulty==='hard'?mrBalanceHardMonster(c,e):c.c+c.a/2+(c.pa?1:0))+mrStyleScore(g0.mrStyle,c,id,p,e)");
 once("r=g0.mrDifficulty==='hard'?mrHardSpell(id,base,p,e):base","r=g0.mrDifficulty==='hard'?(mrBalanceEnabled(g0)?mrBalanceHardSpell(id,base,p,e):mrHardSpell(id,base,p,e)):base");
 // Normal and Veteran only need the highest-scoring legal option, not an
 // allocated/sorted copy of the entire list. Strict comparison preserves ties.
 once("function mrChoose(options,mode,rng=Math.random,positive=false){","function mrChoose(options,mode,rng=Math.random,positive=false){if(mrBalanceEnabled(G)&&mode!=='easy'){let best=null;for(const x of options)if(!best||x.s>best.s)best=x;return best}");
 // Morgus' signature passive is strengthened, without changing Kael's shared deck.
 once("if(k==='o')G.p[i].f.forEach(m=>{if(m.hp>0)m.gb+=1});","if(k==='o')G.p[i].f.forEach(m=>{if(m.hp>0)m.gb+=mrBalanceEnabled(G)?2:1});");
 once("function abSummon(i,id){if(!i)inc('summon');const k=i?OPP:CHR,e=C[id].e;","function abSummon(i,id){if(!i)inc('summon');const k=i?OPP:CHR,e=C[id].e;if(k==='o'&&mrBalanceEnabled(G)){const m=G.p[i].f[G.p[i].f.length-1];if(m){m.ab=(m.ab||0)+1;m.gb+=1}}");
 once("if(k==='r'){const t=strongest(G.p[1-s].f.filter(x=>!x.veil));if(t)hit({s:1-s,m:t},1)}","if(k==='r'){const t=strongest(G.p[1-s].f.filter(x=>!x.veil&&(!mrBalanceEnabled(G)||x.hp>0)));if(t){if(mrBalanceEnabled(G)){const turns=G.mrRockDeathTurn||(G.mrRockDeathTurn=[-1,-1]);if(turns[s]===G.tc)return;turns[s]=G.tc}hit({s:1-s,m:t},1)}}");
 // Avoid repeatedly freezing an already frozen target in the same turn.
 once("if(k==='i'){const t=strongest(G.p[1-i].f.filter(m=>!m.veil));if(t)t.frozen=1}","if(k==='i'){const t=strongest(G.p[1-i].f.filter(m=>!m.veil&&(!mrBalanceEnabled(G)||!m.frozen)));if(t)t.frozen=1}");
 // Use the existing active skill with its shared two-use cap, only in free solo.
 once("function useAbX(i){const k=i?OPP:CHR,A=ABIL[k].a,p=G.p[i];\nif(G.over||busy||G.t!==i)","function useAbX(i,mrAi=false){const k=i?OPP:CHR,A=ABIL[k].a,p=G.p[i];\nif(G.over||(busy&&!(mrAi&&i===1&&mrBalanceEnabled(G)&&mrAiCurrent(G,G.tc)))||G.t!==i)");
 once('for(const m of mrAttackOrder(p,e,g0)){','if(mrAiCurrent(g0,turn)&&mrAiSkillWanted(g0)){useAbX(1,true);if(mrAiCurrent(g0,turn))await sleep(650)}\nfor(const m of mrAttackOrder(p,e,g0)){');
 // A returning or revived card cannot also be added to the graveyard. The
 // normal death triggers still resolve; if recovery fails, the card goes to gy.
 once('(G.p[s].gy=G.p[s].gy||[]).push(m.id);if(!m.def)','const mrPending=mrBalanceEnabled(G)&&mrBalanceCanReturn(m);if(!mrPending)(G.p[s].gy=G.p[s].gy||[]).push(m.id);if(!m.def)');
 once("try{fxRun(s,m,'die')}catch(e){}const c=C[m.id]","try{fxRun(s,m,'die')}catch(e){}if(mrPending&&!m.mrRetained)(G.p[s].gy=G.p[s].gy||[]).push(m.id);const c=C[m.id]");
 once("case 'returnHand':if(p.hand.length<10)p.hand.push(m.id);break;","case 'returnHand':if(p.hand.length<(mrBalanceEnabled(G)?8:10)){p.hand.push(m.id);if(mrBalanceEnabled(G))m.mrRetained=true}break;");
 once("case 'revive':if(!m.rv){const r=mk(m.id);","case 'revive':if(!m.rv){if(mrBalanceEnabled(G))m.mrRetained=true;const r=mk(m.id);");
 // Show the effective stats consistently in the hand, summon picker and card tooltip.
 once("const id=G.p[0].hand[PS.h],c=C[id];","const id=G.p[0].hand[PS.h],c=mrBalanceCard(id);");
 once("function cardInfo(id,m){const c=C[id]","function cardInfo(id,m){const c=mrBalanceCard(id)");
 once("${A.p.d}</p>","${mrBalancePassiveText(ch,A.p.d)}</p>");
 once("${A.a.c?\x60 (custa ${A.a.c} ⚡ depois das 2 grátis)\x60:''}","${mrBalanceEnabled(G)?' (até 2 usos gratuitos por duelo)':A.a.c?\x60 (custa ${A.a.c} ⚡ depois das 2 grátis)\x60:''}");
 // The toss notice is accessible even without WebGL, long-press or hover.
 once('<b>Sorteio</b>${G.mrStyle?', '<b>Sorteio</b>${mrBalanceMatchNotice(G)}${G.mrStyle?');
 // The card library continues to show base stats; the duel displays adjusted values.
 once('Aprendiz, Normal ou Veterano · afeta apenas duelos livres contra a IA','Aprendiz, Normal ou Veterano · balanceamento experimental apenas em duelos livres contra a IA');
 return html;
}
module.exports={patchBalance};

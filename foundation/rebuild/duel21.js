// Shared by the browser, the AI and balance21. Never branch on human vs AI in the rules.
// Node receives a private environment per match. The guest build embeds
// the same function body in its existing game scope.
function duelCore22(env){
 const {G,AU,C,draw,shuffleA,ascTurn,clean,atk,guard,ready,canHitG,need,vt,attack,summon,cast,hit,mult}=env;
 // BEGIN_SHARED
const RULE21={cap:2,bank:2,lp:16,charge:20};
const REACT21=[
 ['Barreira',1,'Reduz o dano em 2.'],
 ['Proteção ancestral',2,'A criatura sobrevive ao golpe com pelo menos 1 de vida.'],
 ['Contra-ataque',2,'+2 de dano na retaliação.'],
 ['Interrupção',2,'Cancela o ataque e consome a ação do atacante.'],
 ['Retirada',1,'Volta à mão. Cancela o golpe.'],
 ['Reflexão',2,'Devolve metade do dano, arredondada para cima.']
];
function open21(first,cap=RULE21.cap){
 G.r21={lp:G.fast22?12:RULE21.lp,round:0,first,cap,phase:'swap',passes:0,seq:0,history:[],wait:null};
 G.tc=0;G.t=first;G.toss=null;
 for(const p of G.p)Object.assign(p,{hp:G.r21.lp,bank:0,used:0,reactions:0,swapped:false,reacted:false})
}
function mull21(i){
 const hand=G.p[i].hand;
 return hand.map((id,h)=>({h,c:C[id]})).filter(x=>x.c.c>3||x.c.t==='s'&&x.c.c>=2)
  .sort((a,b)=>b.c.c-a.c.c).slice(0,3).map(x=>x.h)
}
function swap21(i,slots){
 const p=G.p[i];
 if(!p||p.swapped||G.r21.phase!=='swap'||!Array.isArray(slots)||slots.length>3||p.deck.length<slots.length||new Set(slots).size!==slots.length||slots.some(h=>!Number.isInteger(h)||!p.hand[h]))return false;
 const old=slots.map(h=>p.hand[h]);
 for(const h of slots)p.hand[h]=p.deck.pop();
 if(old.length)p.deck=shuffleA(p.deck.concat(old));p.swapped=true;return true
}
function note21(text){
 const r=G.r21;G.log=text;
 r.history.unshift(r.round+' · '+text);r.history.length=Math.min(12,r.history.length)
}
function round21(){
 const r=G.r21;if(G.over||!G.p.every(p=>p.swapped))return;
 r.phase='prep';r.round++;r.passes=0;r.seq++;
 G.tc=r.round*2-1;G.t=r.first^(1-r.round%2);
 for(const p of G.p){
  p.bank=Math.min(RULE21.bank,p.ess);p.max=p.ess=Math.min(10,r.round+1);
  p.used=0;p.reacted=false;p.pulse=false;
  for(const m of p.f){m.sleep=false;m.acted=false;m.stuck=m.frozen>0;m.frozen=0;m.gb=0;m.veil=0}
 }
 for(const i of [G.t,1-G.t]){
  const p=G.p[i];if(r.round>1)draw(p,1);
  for(const m of p.f){
   if(m.pois&&m.hp>0){m.hp-=m.pois;if(--m.poisT<=0)m.pois=0}
   if(m.hp>0&&C[m.id].ab?.w==='turn')fxRun(i,m,'turn')
  }
  ascTurn(i)
 }
 note21('Preparação · '+(G.t?'Rival começa':'Você começa'));
 clean()
}
function can21(i,m){
 const p=G.p[i],r=G.r21;
 return !G.over&&G.t===i&&r.phase==='fight'&&!r.wait&&p.used<r.cap&&!!m&&p.f.includes(m)&&m.hp>0&&!m.def&&!m.stuck&&!m.frozen&&ready(m)&&
  (G.p[1-i].f.length>0||m.bt!==G.tc)
}
function cost21(p,c){return c.c<=p.ess+(c.t==='s'?p.bank:0)}
function legal21(x){
 const r=G.r21,i=G.t,p=G.p[i],e=G.p[1-i],m=p.f[x.a];
 if(G.over||r.phase==='swap'||r.wait)return false;
 switch(x.k){
 case 'pass':return true;
 case 'pulse':return AU[i][0]<2&&!p.pulse;
 case 'shift':return r.phase==='prep'&&!!m&&m.pmv!==G.tc&&m.bt!==G.tc;
 case 'hit':return can21(i,m)&&(x.b===-1?canHitG(i)&&m.bt!==G.tc:e.f[x.b]?.hp>0);
 case 'play':{
  const id=p.hand[x.h],c=C[id];if(!c||!cost21(p,c))return false;
  if(c.t==='m')return p.f.length<4&&r.phase==='prep';
  return !need(id)?!x.t:!!x.t&&vt(i,id).some(t=>t.s===x.t.s&&t.m===x.t.m)
 }
 default:return false
 }
}
function options21(i,t){
 const p=G.p[i];if(p.reacted||!p.bank)return [];
 return REACT21.map((_,k)=>k).filter(k=>!(p.reactions&(1<<k))&&REACT21[k][1]<=p.bank&&
  (t||![1,2,4].includes(k))&&(k!==4||p.hand.length<8))
}
function blocked22(power,shield,dst){
 // A reinforced guard can fully stop a blow. Ordinary armor retains chip damage.
 return Math.max(dst.def||dst.gb>0?0:1,power-Math.max(0,shield))
}
function forecast21(m,t,k=-1,commit=false){
 const elements=[];
 const damage=(src,dst)=>{
  const p=G.p[G.p[0].f.includes(src)?0:1];
  const a=atk(src),up=mult(C[src.id].e,C[dst.id].e)>1;
  const charge=(p.mrElementCharge||0)+(up?a:0);
  if(commit)p.mrElementCharge=charge%RULE21.charge;
  const shield=Math.max(0,guard(dst)-(G.r21.round>=7?1:0));
  const bonus=up?Math.floor(charge/RULE21.charge):0;
  if(up)elements.push({attacker:src===m,bonus,charge:charge%RULE21.charge});
  return blocked22(a,shield,dst)+bonus
 };
 const raw=t?damage(m,t):atk(m);
 let dmg=raw,counter=t?damage(t,m):0;
 if(k===0)dmg=Math.max(0,dmg-2);
 if(k===1)dmg=Math.min(dmg,t.hp-1);
 if(k===2)counter+=2;
 if(k===5)counter+=Math.ceil(dmg/2);
 if(k===3||k===4)dmg=counter=0;
 return {elements,dmg,counter,overflow:t?Math.max(0,dmg-t.hp):0,th:(t?t.hp:G.p[1-G.t].hp)-dmg,mh:m.hp-counter,spike:0,loss:t?Math.max(0,dmg-t.hp):0,self:0}
}
function answer21(m,t,i){
 const a=options21(i,t),f=forecast21(m,t);
 if(!a.length||i===1&&G.mrDifficulty==='easy'&&!G.room22&&(G.lesson22||G.r21.round<4))return -1;
 const has=k=>a.includes(k);
 if(!t){
  if(has(0)&&f.dmg<=2)return 0;
  if(has(3)&&f.dmg>=3)return 3;
  if(has(0))return 0;
  if(has(5)&&Math.ceil(f.dmg/2)>=m.hp)return 5;
  return -1
 }
 if(f.mh>0&&f.mh<=2&&has(2))return 2;
 if(f.th<=0){
  if(has(0)&&f.th>-2)return 0;
  if(has(1))return 1;
  if(has(4)&&t.hp<=2&&f.mh>0)return 4;
  if(has(3)&&f.mh>0&&atk(t)>=3)return 3
 }
 if(has(5)&&f.mh>0&&f.mh<=Math.ceil(f.dmg/2))return 5;
 return has(0)&&f.dmg>=2?0:-1
}
function strike21(k){
 const r=G.r21,i=G.t,w=r.wait,p=G.p[i],e=G.p[1-i];
 if(!w||G.over||w.m!==p.f[w.a]||w.target!==(w.b<0?null:e.f[w.b]))return false;
 const m=w.m,t=w.target;
 if(k!==-1&&!options21(1-i,t).includes(k))return false;
 r.wait=null;p.used++;m.acted=true;
 if(k>=0){e.reacted=true;e.bank-=REACT21[k][1];e.reactions|=1<<k}
 const name=C[m.id].n+' → '+(t?C[t.id].n:'Guardião');
 if(k===4){e.f.splice(w.b,1);e.hand.push(t.id)}
 if(k!==3&&k!==4){
  r.damage=forecast21(m,t,k,true);
  attack(i,m,{s:1-i,m:t});
  const elemental=r.damage.elements.map(e=>(e.attacker?'Golpe':'Revide')+' ✦ '+(e.bonus?'+1 · ':'')+e.charge+'/'+RULE21.charge).join(' · ');
  note21(name+' · −'+r.damage.dmg+' / retorno −'+r.damage.counter+(k<0?'':' · '+REACT21[k][0])+(elemental?' · '+elemental:''));
  r.damage=null
 }else note21(name+' · '+REACT21[k][0]);
 next21(false);return true
}
function next21(pass){
 const r=G.r21;r.seq++;r.passes=pass?r.passes+1:0;
 if(G.over)return;
 if(r.passes===2){
  r.passes=0;
  if(r.phase==='fight')return round21();
  r.phase='fight';G.t=r.first^(1-r.round%2);
  note21('Combate · '+(G.t?'Rival ataca primeiro':'Escolha um atacante'))
 }else G.t=1-G.t
}
function step21(x,auto=false){
 if(!legal21(x))return false;
 const r=G.r21,i=G.t,p=G.p[i],m=p.f[x.a],who=i?'Rival':'Você';
 switch(x.k){
 case 'hit':{
  const target=x.b<0?null:G.p[1-i].f[x.b];r.wait={...x,m,target};
  if(!auto&&(i===1||G.room22)&&options21(1-i,target).length)return true;
  return strike21(answer21(m,target,1-i))
 }
 case 'pass':note21(who+' passou.');break;
 case 'pulse':p.pulse=true;AU[i][0]++;if(!G.room22){if(!i)inc("ab");mrCineEvent("skill",i,null,CHS[i?OPP:CHR].el)}{
   const visible=G.p[1-i].f.filter(m=>!m.veil);
   if(visible.length>=2)for(const target of visible)hit({s:1-i,m:target},visible.length>=4?3:1);
   else hit({s:1-i,m:visible[0]||null},2)
  }clean();note21(who+' · Pulso Elemental');break;
 case 'shift':m.def=!m.def;m.pmv=G.tc;note21(C[m.id].n+(m.def?' · Defesa':' · Ataque'));break;
 case 'play':{
  const id=p.hand[x.h],c=C[id];
  if(c.t==='m')summon(i,x.h,!!x.def);
  else{const spent=Math.min(p.bank,c.c);p.bank-=spent;p.ess+=spent;cast(i,x.h,x.t||null)}
  note21(who+' · '+c.n+(c.t==='s'?' · '+c.x:''));break
 }}
 next21(x.k==='pass');return true
}
// Only public enemy state and the acting hand inform this policy.
function choose21(i,style='normal'){
 const r=G.r21,p=G.p[i],e=G.p[1-i],prep=r.phase==='prep';
 const rush=style==='aggressive',control=style==='control',easy=style==='easy',hard=style==='hard';
 let best={k:'pass'},score=0;
 function bid(s,x){
  if(s<=0)return;
  s+=Math.random()*(easy?6:.35);
  if(s>score){score=s;best=x}
 }
 function damage(t,n){
  if(!t)return e.hp<=n?500:n*(rush?2:1.18);
  return Math.min(n,t.hp)*1.4+(t.hp<=n?6+atk(t):0)+(control?1:0)
 }
 if(easy&&r.phase==='fight'&&p.used>=1&&r.round<=5)return best;
 if(!p.pulse&&AU[i][0]<2&&(!easy||r.round>=5)){
  const t=strongest(e.f.filter(m=>!m.veil));
  if(e.f.length>=4||e.f.length<=2&&t&&t.hp<=2||!t&&(e.hp<=2||r.round>=6)||r.round>8)bid(!t&&e.hp<=2?500:8,{k:'pulse'})
 }
 for(let h=0;h<p.hand.length;h++){
  const id=p.hand[h],c=C[id];if(!cost21(p,c))continue;
  if(c.t==='m'){
   if(!prep||p.f.length>=4)continue;
   const b=mrBalanceCard(id);
   if(easy&&p.f.length>=2&&r.round<=4)continue;
   bid(3+b.a*1.15+b.h*.6+b.g*.65-c.c*.35+(b.sd||0)+(b.sg||0)+(b.ab?1:0),{k:'play',h,def:p.f.length>=2&&b.g>=2&&control});continue
  }
  if(easy&&r.round<3)continue;
  const role=mr16Spell(id),dmg={chm:2,rai:3,gel:2,pil:4,dre:2,mr16spark:1}[role];
  if(need(id)){
   for(const t of vt(i,id)){
    const m=t.m;
    let s=0;
    if(dmg)s=damage(m,dmg)+(m&&role==='gel'&&!m.frozen?2:0);
    else if(role==='luz')s=Math.min(4,m?m.mh-m.hp:G.r21.lp-p.hp)*(m?1.6:1.25);
    else if(role==='mr16ward')s=m.hp<m.mh?3:0;
    else if(role==='fur')s=ready(m)&&!m.def?5:1;
    else if(role==='mal')s=atk(m)>=2?4:0;
    else if(role==='mur'||role==='veu')s=e.f.length&&m.gb<2&&!m.veil?3:0;
    bid(s,{k:'play',h,t})
   }
  }else{
   let s=0;
   if(['des','tem','ecl','jus'].includes(role))s=e.f.reduce((v,m)=>v+damage(m,role==='des'?1:role==='jus'?C.jus.areaDamage:2),0);
   else if(['sob','cha','alb'].includes(role))s=p.hand.length<=5&&p.deck.length>=2?(p.hand.length<=3?8:3):0;
   else if(role==='nev')s=e.f.filter(m=>!m.frozen&&!m.acted).length*3;
   else if(role==='ing')s=damage(null,3);
   else if(role==='uiv'||role==='mr16rally')s=p.f.length*2;
   else if(role==='ben')s=Math.min(3,r.lp-p.hp)+p.f.reduce((v,m)=>v+Math.min(m.mh-m.hp,3),0);
   bid(s,{k:'play',h})
  }
 }
 for(let a=0;a<p.f.length;a++){
  const m=p.f[a];
  if(prep&&m.def&&m.bt!==G.tc&&m.pmv!==G.tc&&!m.stuck&&(!e.f.length||p.f.length<3)){bid(4,{k:'shift',a});continue}
  if(!can21(i,m))continue;
  if(easy&&e.f.length&&r.round===1)continue;
  if(!e.f.length){bid(e.hp<=atk(m)?800:6+atk(m)*1.5,{k:'hit',a,b:-1});continue}
  for(let b=0;b<e.f.length;b++){
   const t=e.f[b],f=forecast21(m,t);
   const risk=hard&&e.bank&&!e.reacted&&f.th<=0&&f.th>-2?2:0;
   bid(damage(t,f.dmg)+(f.th<=0&&!t.acted?3:0)-(f.mh<=0?atk(m)+3:Math.min(f.counter,m.hp)*.7)-risk,{k:'hit',a,b})
  }
 }
 return best
}

 // END_SHARED
 return {open21,step21,swap21,round21,strike21,options21}
}
module.exports=duelCore22;

var starting21=false,aiTimer21;
function panel21(title,eyebrow,host=document.body){
 const cover=document.createElement('div');cover.className='d21-shade';
 const dialog=document.createElement('section');dialog.className='d21-sheet';dialog.setAttribute('role','dialog');dialog.setAttribute('aria-modal','true');dialog.setAttribute('aria-label',title);
 const part=(tag,text,cls='')=>{const n=document.createElement(tag);n.className=cls;n.textContent=text;dialog.append(n);return n};
 const btn=(label,fn,cls='')=>{const b=part('button',label,cls);b.type='button';b.onclick=e=>{e.stopPropagation();if(cover.isConnected)fn(b)};return b};
 part('small',eyebrow);part('h2',title);
 cover.append(dialog);host.append(cover);return {part,btn,cover,dialog}
}
function start21(){
 TOW.on=false;starting21=true;
 try{init(false)}finally{starting21=false}
}
function mode21(){
 if(document.querySelector('.d21-shade'))return;
 const {part,btn,cover,dialog}=panel21('Duelo dos Reinos','BETA 22   /   ESCOLHA O MODO');
 const art=part('div','','d21-art');
 art.style.backgroundImage='linear-gradient(90deg,#080e21cf,transparent),url('+MR17_REALM_ART[ELEM(DEL)]+')';
 art.textContent=EN[ELEM(DEL)]+' · '+mrDifficultyLabel(mrDifficulty(PF.aiDifficulty));
 part('p','Rápido usa uma formação de 20 cartas e 12 LP. Rodadas usa seu baralho completo de 30 e 16 LP.');
 btn('Duelo rápido · 20 cartas',()=>{cover.remove();go22({mine:DEL,opp:CHS[metaOpp()].el})},'fast22');
 btn('VS por código · 2 jogadores',()=>{cover.remove();versus22()});
 btn('Academia · 3 treinos',()=>{cover.remove();school22()});
 btn('Guia do lobby',()=>{cover.remove();tour22()},'quiet');
 part('p','Prepare seu campo, depois lute. Dois passes seguidos encerram cada fase. Cada lado pode atacar duas vezes por rodada. Troque até três cartas antes de começar.');
 btn('Jogar com rodadas',()=>{cover.remove();start21()},'gold');dialog.querySelector('button').focus({preventScroll:true});
 btn('Clássico · Beta 20',()=>{cover.remove();TOW.on=false;init(false)});
 btn('Voltar',()=>cover.remove(),'quiet');
 dialog.onkeydown=e=>{if(e.key==='Escape')cover.remove()}
}
function begin21(){
 if(G.room22)return applyRoom22(launch22.room);
 if(G.lesson22){
  open21(G.lesson22===2?1:0);busy=false;
  swap21(0,[]);swap21(1,[]);round21();render();return
 }
 open21(Math.random()<.5?0:1);
 swap21(1,mull21(1));busy=false;
 G.r21.swap=new Set();G.log='Escolha sua mão inicial.';render()
}
function hand21(board){
 const r=G.r21,take=r.swap;
 const {part,btn,dialog}=panel21('Sua mão inicial',r.first?'O RIVAL COMEÇA':'VOCÊ COMEÇA',board);
 part('p','Marque até 3 cartas para substituir. As descartadas voltam ao baralho depois da compra.');
 const row=part('div','','d21-hand');
 const go=btn('Manter as cinco',()=>{
  if(G.room22)return send22({k:"swap",slots:[...take]});
  if(G.r21!==r||!swap21(0,[...take]))return;
  delete r.swap;round21();paint21()
 },'gold');
 G.p[0].hand.forEach((id,h)=>{
  const c=C[id],b=btn('',()=>{
   if(take.has(h))take.delete(h);else if(take.size<3)take.add(h);
   b.setAttribute('aria-pressed',String(take.has(h)));
   go.textContent=take.size?'Trocar '+take.size+' e iniciar':'Manter as cinco'
  });
  b.setAttribute('aria-pressed',String(take.has(h)));b.setAttribute('aria-label',c.n+' · custo '+c.c);
  const img=document.createElement('img');img.alt='';img.src=mr14ArtURL(id);
  const name=document.createElement('b');name.textContent=c.n;
  const price=document.createElement('small');price.textContent='⚡ '+c.c+' · '+(c.t==='m'?'Monstro':'Magia');
  b.append(img,name,price);row.append(b)
 });
 btn('Voltar ao menu',()=>{scr='lobby';render()},'quiet');
 dialog.querySelector('button').focus()
}
function info21(board){
 clearTimeout(aiTimer21);
 const r=G.r21,{part,btn,cover}=panel21('Diário do duelo','RODADA '+r.round+'   /   '+(r.phase==='fight'?'COMBATE':'PREPARAÇÃO'),board);
 btn('Voltar ao duelo',()=>{cover.remove();schedule21()}).focus();
 for(const [i,p] of G.p.entries())part('p',(i?'Rival':'Você')+' · '+p.used+'/'+r.cap+' ataques · '+p.bank+' na reserva · carga '+(p.mrElementCharge||0)+'/'+RULE21.charge+' · '+(p.reacted?'já reagiu':'reação livre'));
 part('h3','Últimas ações');
 for(const entry of r.history)part('p',entry,'event');
 part('h3','Regras desta arena');
 for(const text of [
  'A iniciativa se alterna. Preparação permite invocar e mudar a posição de cada veterano uma vez. Combate permite até '+r.cap+' ataques, um por criatura. Magias e Pulso cabem nas duas fases.',
  'Dois passes seguidos avançam a fase. Se o rival agir depois de você passar, você pode responder. A essência sobe de 2 a 10. Até 2 pontos da essência normal que sobrou ficam reservados para magias e reações por uma rodada.',
  'Monstros novos enfrentam criaturas imediatamente. Só os veteranos podem atacar o Guardião com o campo inimigo vazio. As duas criaturas causam dano ao mesmo tempo, mesmo sob golpe letal. O excesso do golpe inicial atravessa o alvo e atinge o Guardião.',
  'Defesa dá +2 de guarda e impede iniciar ataques. Na rodada 7 em diante, golpes ignoram 1 de guarda. Cada '+RULE21.charge+' pontos de ataque acumulados em vantagem elemental rendem +1 de dano.',
  'Pulso • duas cargas por duelo, uma por rodada. Com 4 criaturas visíveis, causa 3 em cada uma. Com 2 ou 3, causa 1 em cada. Com uma, causa 2. Sem criaturas visíveis, acerta o Guardião.',
  'As reações substituem a Ascensão neste modo. Cada uma pode ser usada uma vez por duelo, no máximo uma por rodada. A escolha aparece ao sofrer um ataque se houver reserva.'
 ])part('p',text);
 for(const [k,[name,cost,desc]] of REACT21.entries())part('p',name+' · '+cost+' ✦ '+desc+(G.p[0].reactions&(1<<k)?' (usada)':''));
 btn('Fechar diário',()=>{cover.remove();schedule21()})
}
function reaction21(board){
 const r=G.r21,{m,target}=r.wait,f=forecast21(m,target);
 const {part,btn}=panel21('Sua reação',G.p[0].bank+' ✦ NA RESERVA   /   UMA REAÇÃO POR RODADA',board);
 part('h3',C[m.id].n+' → '+(target?C[target.id].n:'Guardião'));
 part('p','Dano previsto · '+f.dmg+' no alvo'+(f.overflow?' e '+f.overflow+' no Guardião':'')+' · '+f.counter+' no atacante.');
 if(G.lesson22)part('p','Dica · Barreira evita até 2 de dano. Se a perda for pequena, aceite para guardar a reserva.');
 const choose=k=>{if(G.room22)return send22({k:'react',value:k});if(G.r21===r&&strike21(k))paint21()};
 for(const k of options21(0,target)){
  const [title,cost,desc]=REACT21[k];const b=btn(cost+' ✦  '+title,()=>choose(k),'reaction');
  const help=document.createElement('span');help.textContent=desc;b.append(help)
 }
 btn('Aceitar o ataque',()=>choose(-1),'quiet')
}
function paint21(){
 PS=pend=sel=null;busy=false;if(mr14Dialog)mr14Close();render()
}
function schedule21(){
 clearTimeout(aiTimer21);
 const game=G,r=game?.r21,seq=r?.seq;
 if(game?.room22||!r||r.phase==='swap'||!mrBattleCurrent(game)||PAUSE||r.wait||!game.t)return;
 aiTimer21=setTimeout(function reply(){
  if(!mrBattleCurrent(game)||game.r21!==r||r.seq!==seq||!game.t||r.wait||PAUSE)return;
  if(mr14Dialog){aiTimer21=setTimeout(reply,350);return}
  const style=game.mrDifficulty==='normal'?({aggro:'aggressive',control:'control',guardian:'control'}[game.mrStyle]||'normal'):game.mrDifficulty;
  const x=game.lesson22?teacher22():choose21(1,style);
  if(!step21(x))step21({k:'pass'});
  paint21()
 },PF.efx===0?350:850)
}
function detail21(kind,index,ref){
 const p=G.p[0],r=G.r21;
 if(G.over||G.t||G.toss||busy||PAUSE||r.phase==='swap'||r.wait)return null;
 if(kind==='h'){
  const c=C[ref];
  if(!c||p.hand[index]!==ref||!cost21(p,c)||need(ref)&&!vt(0,ref).length)return null;
  if(c.t==='m'&&(r.phase!=='prep'||p.f.length>=4))return null;
  return 'Jogar carta'
 }
 const side=kind==='own'?0:1,m=G.p[side].f[index];
 if(!m||m!==ref||m.hp<=0)return null;
 if(pend)return vt(0,pend.id).some(t=>t.m===m)?'Escolher como alvo':null;
 if(!side){
  if(can21(0,m)||legal21({k:'shift',a:index}))return 'Selecionar monstro'
 }else if(can21(0,sel))return 'Atacar este monstro';
 return null
}
function handle21(k,i){
 const g=G,r=g.r21,p=g.p[0];
 if(g.over&&g.lesson22&&(k==='again'||k==='next22')){lesson22(k==='again'?g.lesson22:Math.min(3,g.lesson22+1));return true}
 if(k==='again'&&g.over){if(g.fast22)go22({mine:DEL,opp:CHS[metaOpp()].el});else start21();return true}
 if(g.room22&&['surr','pause'].includes(k)){leave22();return true}
 if(!['h','own','en','eg','og','ab','def','end','sumA','sumD','sumX'].includes(k))return false;
 if(PAUSE||g.over||g.t||r.wait||r.phase==='swap'||busy)return true;
 const play=x=>{if(g.room22)return send22(x);if(!step21(x))g.log='Jogada indisponível nesta fase.';paint21()};
 if(k==='sumX'){paint21();return true}
 if(k==='sumA'||k==='sumD'){
  if(PS?.g===g&&PS.seq===r.seq&&PS.id===p.hand[PS.h])play({k:'play',h:PS.h,def:k==='sumD'});
  return true
 }
 if(k==='end'){if(sel||pend||PS){paint21();return true}play({k:'pass'});return true}
 if(k==='def'){play({k:'shift',a:p.f.indexOf(sel)});return true}
 if(k==='ab'){play({k:'pulse'});return true}
 if(k==='h'){
  const id=p.hand[i],c=C[id];if(!detail21(k,i,id))return true;
  sel=pend=PS=null;
  const x={h:i,id,g,turn:g.tc,seq:r.seq};
  if(c.t==='m')PS=x;
  else if(need(id)){pend=x;g.log='Escolha o alvo de '+c.n}
  else{play({k:'play',h:i});return true}
  render();return true
 }
 const side=k==='en'||k==='eg'?1:0,m=k==='eg'||k==='og'?null:g.p[side].f[i];
 if(pend){
  if(pend.g===g&&pend.seq===r.seq&&pend.id===p.hand[pend.h])play({k:'play',h:pend.h,t:{s:side,m}});
  return true
 }
 if(k==='own'&&detail21(k,i,m)){sel=sel===m?null:m;g.log=sel?(r.phase==='fight'?'Escolha o alvo.':'Use Posição para mudar a postura.'):'Seleção cancelada.';render()}
 if(side&&sel)play({k:'hit',a:p.f.indexOf(sel),b:k==='eg'?-1:i});
 return true
}
function view21(){
 clearTimeout(aiTimer21);
 const r=G?.r21,board=document.querySelector('.mr16-board');
 if(!r||!board||G.over)return;
 board.classList.add('d21');
 const insp=board.querySelector('.mr14-inspect-toggle');if(insp){insp.textContent='◎';insp.setAttribute('aria-label','Inspecionar cartas')}
 const first=board.querySelector('.ctr'),prepare=r.phase==='prep',p=G.p[0];
 first.replaceChildren();
 const turn=document.createElement('b'),phase=document.createElement('b');
 turn.textContent='Rodada '+Math.max(1,r.round);phase.textContent=r.phase==='swap'?'Mão':prepare?'Preparação':'Combate';first.append(turn,phase);
 const button=board.querySelector('[data-k="end"]'),def=board.querySelector('[data-k="def"]'),pulse=board.querySelector('[data-k="ab"]');
 button.textContent=sel||pend?'Cancelar':G.t?'Aguarde':r.passes?(prepare?'Ir à luta':'Nova rodada'):'Passar';
 button.disabled=!!G.t||!!r.wait;def.disabled=!sel||!legal21({k:'shift',a:p.f.indexOf(sel)});
 pulse.disabled=!!G.t||!legal21({k:'pulse'});pulse.textContent='✧ Pulso '+Math.max(0,2-AU[0][0])+'/2';
 const count=G.p[1].f.filter(m=>!m.veil).length;
 pulse.textContent+=' · '+(count===4?'3 em cada':count>=2?'1 em cada':count?'2 no alvo':'2 no Guardião');
 const banner=board.querySelector('.mr20-banner')||board.querySelector('.mr16-ally h3');
 const info=document.createElement('button');info.type='button';info.className='d21-info';
 info.textContent='⚔ '+(r.cap-p.used)+'/'+r.cap+'   ✦ '+p.bank+'   ☰';
 info.setAttribute('aria-label','Histórico e regras do duelo');info.onclick=e=>{e.stopPropagation();info21(board)};banner.append(info);
 const rival=board.querySelector('.rowa .lp small:last-child');if(rival)rival.append(' ✦'+G.p[1].bank);
 const log=board.querySelector('.bub');log.setAttribute('aria-live','polite');
 if(!G.t&&!sel&&!pend&&!r.wait){
  const tip=prepare?'Invoque ou passe':p.f.some(m=>can21(0,m))?'Ataque ou passe':'Magia ou passe';
  log.textContent=(G.log||'')+' · '+tip
 }
 coach22(board,log);
 if(G.room22){roomView22(board,log);return}
 if(r.phase==='swap')hand21(board);
 else if(r.wait)reaction21(board);
 else schedule21()
}

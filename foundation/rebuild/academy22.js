// Quick duels use a separate pool. Saved 30-card decks are never rewritten.
var launch22=null;
function guardian22(el){return KEYS.find(k=>CHS[k].el===el)||CHR}
function list22(el){return Object.keys(DPRE[el])}
function deck22(el,custom=false){
 const ids=list22(el),roles=roles22();
 if(custom&&PF.reserve22?.[el])roles[roles.indexOf(3)]=4;
 return roles.map(j=>ids[j])
}
function reserves22(list){
 const box=document.createElement('details'),title=document.createElement('summary');
 box.className='res22';title.textContent='Reservas grátis · Duelo rápido';box.append(title);
 const ids=list22(DEL),active=!!PF.reserve22?.[DEL];
 const hint=document.createElement('p');hint.textContent='Das 30 cartas, 10 ficam na reserva. As cópias continuam disponíveis no editor completo. Troque uma criatura de custo 3 por uma curandeira do mesmo custo.';box.append(hint);
 for(const [j,id] of ids.entries()){
  const n=DPRE[DEL][id]-deck22(DEL,true).filter(x=>x===id).length;
  if(!n)continue;
  const item=document.createElement('div'),img=document.createElement('img');
  img.loading='lazy';img.src=mr14ArtURL(id);img.alt='';item.append(img,n+' × '+C[id].n);box.append(item)
 }
 const b=document.createElement('button');
 b.textContent=active?'Voltar à formação rápida padrão':'Incluir '+C[ids[4]].n+' · grátis';
 b.onclick=()=>{
  PF.reserve22={...PF.reserve22,[DEL]:!active};pfSave();box.remove();reserves22(list);
  list.querySelector('.res22').open=true
 };
 box.append(b);list.prepend(box)
}
function go22(options){
 launch22=options;
 try{start21()}finally{launch22=null}
}
function deal22(opts){
 const n=opts.lesson;
 G.lesson22=n;G.fast22=true;G.trial=!!(n||opts.room);G.room22=!!opts.room;
 if(G.trial)G.mrDifficulty='easy';
 const ordered=[2,1,8,5,10,9,3,11];
 G.p=[opts.mine,opts.opp].map((el,i)=>{
  const player=newPl(deck22(el,!i&&!G.trial));
  if(n){
   const roles=roles22();
   for(const role of ordered)roles.splice(roles.indexOf(role),1);
   player.deck=ordered.concat(roles).map(role=>list22(el)[role]).reverse()
  }
  return player
 })
}
function school22(){
 const {btn,part,cover}=panel21('Academia dos Reinos','TREINO OPCIONAL  /  SEM CUSTO');
 const art=part('div','Treine sem alterar suas estatísticas','d21-art');
 art.style.backgroundImage='linear-gradient(transparent,#050923cf),url('+MR17_REALM_ART.F+')';
 part('p','Três duelos completos com dicas. Você pode seguir a sugestão, jogar do seu jeito ou sair a qualquer hora. Os dois primeiros têm a mesma ordem de compra.');
 for(const [j,title] of ['Espelho de Fogo · você começa','Espelho de Fogo · rival começa','Fogo × Gelo · vantagem elemental'].entries()){
  btn((j+1)+'  ·  '+title,()=>{cover.remove();lesson22(j+1)},j?'':'gold')
 }
 btn('Conhecer o lobby',()=>{cover.remove();tour22()});
 btn('Pular treinos',()=>cover.remove(),'quiet')
}
function lesson22(n){go22({lesson:n,mine:'F',opp:n===3?'I':'F'})}
function tour22(i=0){
 const steps=[
  ['.lhud .lav','Seu perfil','Toque no retrato e escolha Trocar Guardião. Deslize a lista e confirme a seleção.'],
  ['.asc-dock [data-k="shop"]','Loja','Em Cartas, filtre pelo elemento e abra os detalhes. Em Reservas grátis, mude a formação rápida. Tesouros reúne campos e auras.'],
  ['.asc-dock [data-k="deck"]','Baralho','Toque na carta da coleção para adicionar. Toque na carta do baralho para remover. O editor completo pede 20 monstros e 10 magias.'],
  ['.asc-dock [data-k="play"]','Duelo','Comece pelo treino, escolha a partida rápida ou compartilhe um código com um amigo. A opção com 30 cartas usa seu baralho editado.']
 ];
 const [select,title,text]=steps[i],target=document.querySelector(select);
 if(!target)return;
 const {btn,part,cover}=panel21(title,'GUIA DO LOBBY   /   '+(i+1)+' DE 4');
 cover.classList.add('tour22',i?'low':'high');
 const mark=part('div','','marker22');cover.append(mark);
 const position=()=>{const b=target.getBoundingClientRect();Object.assign(mark.style,{left:b.x+'px',top:b.y+'px',width:b.width+'px',height:b.height+'px'})};
 const observer=new ResizeObserver(position);observer.observe(document.body);observer.observe(target);position();
 const done=()=>{observer.disconnect();cover.remove()};
 part('p',text);
 btn(i===3?'Concluir':'Próxima dica',()=>{done();if(i<3)tour22(i+1)},'gold');
 btn('Pular guia',done,'quiet')
}
function bonus22(flags,m,c){
 const delta=(name,v)=>{if(v)flags.push(name+' '+(v>0?'+':'')+v)};
 delta('Ataque',atk(m)-c.a);delta('Guarda extra',guard(m)-c.g-(m.def?2:0));
 if(m.rallyBonus)flags.push('Convergência +'+m.rallyBonus+' até renovar a essência');
 const el=ELEM(c.e),up=ADV[el]?.[0];
 if(up){
  const p=G.p.find(x=>x.f.includes(m));
  flags.push('Vantagem contra '+EN[up]+' · carga '+(p.mrElementCharge||0)+'/20')
 }
 if(m.def||m.gb>0)flags.push('Pode bloquear todo o dano físico básico')
}
function result22(){
 const n=G.lesson22;
 return '<h2>'+(G.over==='win'?'Vitória!':'Fim do duelo')+'</h2><p>'+(n?'Treino '+n+' · '+(G.over==='win'?'Boa leitura do campo!':'Tente guardar essência para reagir.'):'VS por código')+' · Sem recompensas</p>'+
 (n?(n<3?'<button data-k="next22">Próximo treino</button>':'')+'<button data-k="again">Repetir treino</button>':'')+'<button data-k="lobby">Voltar ao lobby</button>'
}
function tip22(){
 const r=G.r21,p=G.p[0],e=G.p[1],n=G.lesson22;
 if(r.round===1&&r.phase==='prep'&&!p.f.length&&p.hand.length===5)return {k:'play',h:0};
 return choose21(0,'normal')
}
function coach22(board,log){
 const g=G,r=g.r21;
 if(!g.lesson22||g.over||r.wait||r.phase==='swap'||PS||pend||sel)return;
 const help=document.createElement('button');help.type='button';help.className='coach22';
 help.textContent=g.t?'Treino '+g.lesson22+' · rival joga':'✦ Treino '+g.lesson22+' · Ver próxima jogada';
 log.replaceChildren(help);
 help.onclick=()=>{
  clearTimeout(aiTimer21);
  const x=g.t?null:tip22(),p=g.p[0],e=g.p[1],{btn,part,cover}=panel21('Seu próximo passo','TREINO '+g.lesson22+' / '+(r.phase==='fight'?'COMBATE':'PREPARAÇÃO'));
  const resume=()=>{cover.remove();schedule21()};
  const name=m=>m?C[m.id].n:'Guardião';
  const tips=['','Experimente atacar depois de enfraquecer o alvo com Projétil. O excesso de dano do ataque passa ao Guardião.','O rival abriu o duelo. Observe o que ele gastou. Reserve 1 de essência para Barreira na próxima rodada.','Fogo tem vantagem contra Gelo. Os ataques e revides favoráveis carregam o bônus. A cada 20 pontos, +1 de dano.'];
  part('p',tips[g.lesson22]);
  if(x){
   let label='Passar';
   if(x.k==='play'){
    const id=p.hand[x.h],c=C[id];
    label=(c.t==='m'?'Invocar ':'Usar ')+c.n;
    part('h3',label+' · ⚡ '+c.c);
    part('p',c.x+(c.t==='m'?titanHint(c,null,{kind:'battle'}):''));
    part('p','Toque na carta → Jogar carta'+(c.t==='m'?' → '+(x.def?'Defesa':'Ataque'):x.t?' → '+name(x.t.m)+(x.t.s?' rival':' aliado'):'')+'.')
   }else if(x.k==='hit'){
    const m=p.f[x.a],t=e.f[x.b],v=forecast21(m,t);
    label='Atacar '+name(t);
    part('p','Arraste '+name(m)+' até '+name(t)+'. Antes de reações, o golpe causa '+v.dmg+' e o revide causa '+v.counter+'.')
   }else if(x.k==='shift'){label='Mudar posição';part('p','Selecione '+name(p.f[x.a])+' e toque em Posição para liberar o ataque.')}
   else if(x.k==='pulse'){label='Usar Pulso';part('p','Toque em Pulso. Não custa essência e você tem duas cargas por duelo.')}
   else part('p','Passe para guardar até 2 de essência. Dois passes seguidos '+(r.phase==='prep'?'iniciam o combate.':'iniciam outra rodada.'));
   btn('Fazer junto · '+label,()=>{cover.remove();if(g===G&&!g.t&&legal21(x))step21(x);paint21()},'gold')
  }else part('p','Observe a resposta do rival antes de escolher sua jogada.');
  btn('Voltar ao campo',resume);
  btn('Pular treinos',()=>{cover.remove();scr='lobby';render()},'quiet')
 }
}
function effect22(side,text){
 if(!G||!G.mrDifficulty)return;
 const label=(side?'Rival':'Você')+' · '+text;
 if(G.r21)note21(label);
 if(typeof render!=='function'||!document.querySelector('.mr16-board')||document.hidden)return;
 let box=document.getElementById('effects22');
 if(!box){box=document.createElement('div');box.id='effects22';box.setAttribute('role','status');document.body.append(box)}
 const line=document.createElement('div');line.textContent=label;box.append(line);
 if(box.children.length>3)box.firstChild.remove();
 setTimeout(()=>{line.remove();if(!box.children.length)box.remove()},2600)
}
function healCard22(i,n,title){
 const before=G.p[i].hp;heal({s:i,m:null},n);
 const gain=G.p[i].hp-before;
 effect22(i,title+(gain?' · +'+gain+' LP':' · vida já cheia'))
}
function deathDraw22(i,c){
 const p=G.p[i],size=p.hand.length;
 draw(p,c.dr);
 effect22(i,c.n+' · '+(p.hand.length>size?'compre +'+(p.hand.length-size):size>=8?'mão cheia (8)':'sem cartas disponíveis'))
}
// Use the visible viewport when browser controls, rotation or the keyboard change it.
(function(){
 const viewport=window.visualViewport;
 let frame;
 const resize=()=>{
  cancelAnimationFrame(frame);
  frame=requestAnimationFrame(()=>{
   const h=viewport&&Math.abs(viewport.scale-1)<.01?Math.min(innerHeight,viewport.height):innerHeight;
   if(h>0)document.documentElement.style.setProperty('--visible22',Math.floor(h)+'px')
  })
 };
 for(const name of ['resize','pageshow','orientationchange'])window.addEventListener(name,resize);
 viewport?.addEventListener('resize',resize);resize();
 function recover(){
  if(document.hidden||scr!=='game'||!G||G.over)return;
  const stage=document.querySelector('.immersive .sw'),canvas=stage?.querySelector('canvas');
  if(stage&&(!canvas||!canvas.width||!canvas.height||!canvas.getBoundingClientRect().width||TH?.ren?.getContext?.().isContextLost?.())){
   mr13Tactical=true;render()
  }
 }
 document.addEventListener('visibilitychange',()=>{if(!document.hidden){resize();setTimeout(recover,600)}});
 window.addEventListener('pageshow',()=>setTimeout(recover,800));
 window.addEventListener('error',()=>{
  if(typeof G==='undefined'||!G||scr!=='game'||G.over||G.recover22)return;
  G.recover22=true;
  setTimeout(()=>{
   if(scr!=='game'||document.querySelector('.fix22'))return;
   const button=document.createElement('button');button.className='fix22';button.textContent='Recuperar em 2D';
   button.onclick=()=>{button.remove();mr13Tactical=true;render()};
   document.querySelector('#app').append(button)
  },300)
 })
})();
function spell22(i,id,t){
 const c=C[id],role=mr16Spell(id),p=G.p[i];
 if(['fur','mal','mur','mr16ward','uiv','mr16rally'].includes(role)){
  const targets=t?[t.m]:p.f;
  const line=targets.map(m=>C[m.id].n+' ⚔ '+atk(m)+' 🛡 '+guard(m)).join(' · ');
  effect22(i,c.n+' · '+(line||'sem aliados'))
 }
}
function dealt22(i,m,t,d){
 if(d>0&&C[m.id].ab?.w==='hit')fxRun(i,m,'hit',t)
}
// The tutor spends a single preparation action and attempts one attack.
// It never looks at the learner's hand, changes stats, or predetermines a result.
function teacher22(){
 const r=G.r21,p=G.p[1],o=G.p[0],pass={k:'pass'};
 if(r.phase==='prep'){
  if(p.lessonRound===r.round)return pass;
  p.lessonRound=r.round;
  const hand=p.hand.map((id,h)=>({h,c:C[id]}));
  const monster=hand.filter(x=>x.c.t==='m'&&x.c.c<=p.ess).sort((a,b)=>a.c.c-b.c.c)[0];
  if(monster&&p.f.length<(G.lesson22===1?1:2))return {k:'play',h:monster.h};
  if(G.lesson22===3&&r.round>=4&&o.f.length){
   const bolt=hand.find(x=>['chm','rai'].includes(mr16Spell(p.hand[x.h]))&&cost21(p,x.c));
   if(bolt)return {k:'play',h:bolt.h,t:{s:0,m:o.f[0]}}
  }
 }else if(!p.used&&r.round>1){
  const a=p.f.findIndex(m=>can21(1,m));
  if(a>=0)return {k:'hit',a,b:o.f.length?0:-1}
 }
 return pass
}

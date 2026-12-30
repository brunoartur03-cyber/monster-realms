// Room credentials live only in memory. The server sends counts for hidden cards.
var room22=null;
async function request22(payload){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),9000);
 try{
  const response=await fetch('/duel22',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'omit',cache:'no-store',signal:controller.signal,body:JSON.stringify(payload)});
  if(!response.ok)throw Error(response.status===404?'Sala expirada, ocupada ou código incorreto.':'Serviço ocupado. Tente novamente.');
  return await response.json()
 }finally{clearTimeout(timer)}
}
function stopRoom22(){
 const s=room22;if(!s)return;
 clearTimeout(s.timer);room22=null;
 request22({op:'leave',code:s.code,token:s.token}).catch(()=>{})
}
function versus22(){
 const {btn,part,cover,dialog}=panel21('VS por código','AMISTOSO ONLINE   /   SEM RANKING');
 part('p','Use dois aparelhos. Um jogador cria a sala e o outro digita o código. Só compartilhe com seu adversário. A sala expira após 5 min sem jogadas ou 45 min no total.');
 part('p','Formação padrão de '+EN[ELEM(DEL)]+' · 20 cartas, 12 LP, sem melhorias ou recompensas. Não recarregue durante o duelo.');
 const status=part('p','');status.setAttribute('role','status');
 let pending=false;
 async function launch(op){
  if(pending)return;
  pending=true;status.textContent='Conectando…';
  try{
   const data=await request22({op,el:DEL,code:input.value.toUpperCase().trim()});
   if(!cover.isConnected)return;
   room22={code:data.code,token:data.token,cover,status,version:0};
   if(data.state){receive22(data.state);poll22(room22)}
   else{
    dialog.querySelectorAll('input,button:not(.quiet)').forEach(n=>n.remove());
    status.textContent='Aguardando o outro jogador. Envie este código a ele.';
    const code=part('p',data.code,'code22');dialog.insertBefore(code,status.nextSibling);
    const copy=btn('Copiar código',async()=>{try{await navigator.clipboard.writeText(data.code);copy.textContent='Código copiado'}catch{copy.textContent='Selecione o código acima para copiar'}});
    poll22(room22)
   }
  }catch(e){status.textContent=e.message.includes('Sala')?e.message:'Conexão indisponível. Tente novamente.'}
  finally{pending=false}
 }
 btn('Criar sala',()=>launch('create'),'gold');
 const input=part('input','');input.autocomplete='off';input.maxLength=10;input.placeholder='Código da sala';input.setAttribute('aria-label','Código da sala');
 btn('Entrar na sala',()=>{if(/^[0-9a-f]{10}$/i.test(input.value.trim()))launch('join');else status.textContent='Digite os 10 caracteres do código.'});
 btn('Voltar',()=>{stopRoom22();cover.remove()},'quiet')
}
function poll22(s){
 if(!s||room22!==s||s.finished||s.pending)return;
 clearTimeout(s.timer);
 s.timer=setTimeout(()=>sync22(s,null),document.hidden?5000:s.version&&G&&!G.t&&!G.r21?.wait?2200:950)
}
async function sync22(s,x){
 if(!s||s!==room22||s.pending||s.finished)return;
 clearTimeout(s.timer);s.pending=true;
 try{
  const data=await request22({op:x?'move':'poll',x,v:s.version,code:s.code,token:s.token});
  if(s!==room22)return;
  if(data.state){receive22(data.state);poll22(room22)}
  else if(x&&s.version){G.log='Ação recusada. Confira a fase e o alvo.';paint21()}
  s.errors=0
 }catch(e){
  if(s!==room22)return;
  s.errors=(s.errors||0)+1;
  if(e.message.startsWith('Sala')||s.errors>=4){
   stopRoom22();s.cover.remove();scr='lobby';msg='Conexão encerrada. Abra outra sala em Duelo.';render();return
  }
  const el=s.version?document.querySelector('.bub'):s.status;if(el)el.textContent='Reconectando à sala…'
 }finally{s.pending=false;poll22(s)}
}
function send22(x){
 if(!room22||room22.pending)return;
 if(x.t)x={...x,t:{s:x.t.s,slot:x.t.m?G.p[x.t.s].f.indexOf(x.t.m):-1}};
 sync22(room22,x)
}
function receive22(state){
 const s=room22;
 if(!s||state.version<=s.version)return;
 const first=!s.version;s.version=state.version;
 if(first){
  s.cover.remove();
  go22({mine:state.seats[0].el,opp:state.seats[1].el,room:state})
 }else applyRoom22(state)
}
function applyRoom22(state){
 if(!G.r21)open21(state.first);
 const r=G.r21;
 G.p=state.seats.map(({el,charges,deck,hand,f,...rest},i)=>{
  AU[i][0]=charges;
  const ids=list22(el);
  return {...rest,deck:Array(deck),tot:20,hand:i?Array(hand):hand.map(j=>ids[j]),f:f.map(m=>({...m,id:ids[m.id]}))}
 });
 G.t=state.t;G.tc=state.tc;G.over=state.over;room22.finished=!!state.over;
 Object.assign(r,{round:state.round,phase:state.phase,first:state.first,passes:state.passes,seq:state.version,wait:null});
 if(state.phase==='swap')r.swap??=new Set();
 if(state.wait){
  const {a,b}=state.wait;r.wait={a,b,m:G.p[G.t].f[a],target:b<0?null:G.p[1-G.t].f[b]}
 }
 const e=state.event;
 const title=e&&(e.k==='play'?C[list22(state.seats[e.i].el)[e.role]].n:({hit:'Ataque',pass:'Passe',pulse:'Pulso',shift:'Posição'})[e.k]);
 note21(title?(e.i?'Rival':'Você')+' · '+title:'Duelo amistoso');
 if(G.over){G.rw=G.mrXp=0;G.mrStatsDone=true}
 paint21()
}
function leave22(){
 if(!room22||document.querySelector('.leave22'))return;
 const {btn,cover}=panel21('Sair do amistoso?','VS POR CÓDIGO');cover.classList.add('leave22');
 btn('Continuar',()=>cover.remove());
 btn('Sair da sala',()=>{cover.remove();stopRoom22();scr='lobby';render()},'quiet')
}
function roomView22(board,log){
 const r=G.r21;
 const status=board.querySelector('.mr13-status');if(status)status.textContent='VS · '+(G.t?'Vez do rival':'Sua vez');
 const pause=board.querySelector('[data-k=pause]');if(pause){pause.title='Sair do amistoso';pause.setAttribute('aria-label',pause.title)}
 if(r.phase==='swap'){
  if(!G.p[0].swapped)hand21(board);
  else{
   const {btn}=panel21('Aguardando a mão do rival','VS POR CÓDIGO',board);
   btn('Sair da sala',leave22,'quiet')
  }
 }else if(r.wait){
  if(G.t===1)reaction21(board);else log.textContent='O rival está escolhendo uma reação.'
 }else if(G.t)log.textContent='VS · Vez do rival · '+G.log
}

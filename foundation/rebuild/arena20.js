// One interactive surface per live creature. The 2D fallback keeps its card art.
var mr20Arena=null;
function mr20Pause(dialog){
 if(G.guide||G.online)return;
 const game=G,btn=document.createElement('button');
 btn.className='mr20-give';btn.type='button';btn.textContent='Desistir do duelo';
 let armed=false;
 btn.onclick=()=>{
  if(G!==game||!PAUSE||G.over||!dialog.isConnected)return;
  if(!armed){armed=true;btn.textContent='Confirmar derrota';btn.classList.add('armed');return}
  togglePause();SURR_T=Date.now()+1000;surrender()
 };
 dialog.querySelector('.pz').append(btn)
}
function mr20Can(m){
 return !!m&&scr==='game'&&G&&!G.over&&!G.toss&&!PAUSE&&!busy&&!PS&&!pend&&G.t===0&&
  G.p[0].f.includes(m)&&m.hp>0&&ready(m)&&!m.stuck&&!m.frozen&&!m.def;
}
function mr20Mount(){
 mr20Arena=null;
 const board=document.querySelector('#app .mr16-board');
 if(!board||!mrFeedbackEnabled(G))return;
 const sw=board.querySelector('.sw');
 board.classList.add('mr20');
 board.querySelector('.sb [data-k="surr"]')?.remove();
 const pause=board.querySelector('[data-k="pause"]');
 if(pause){
  pause.setAttribute('role','button');pause.tabIndex=0;pause.title='Pausar ou desistir';
  pause.setAttribute('aria-label',pause.title);
  pause.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();pause.click()}}
 }
 if(!TH){
  const mode=board.querySelector('.mr13-toggle');
  if(mode){mode.textContent='Tático 2D';mode.setAttribute('aria-label','Modo tático ativo. 3D indisponível neste navegador.')}
  return
 }
 if(board.classList.contains('mr13-tactical'))return;
 const enemy=board.querySelector('.mr16-enemy'),ally=board.querySelector('.mr16-ally');
 if(!enemy||!ally)return;
 board.classList.add('immersive');
 const a=mr20Arena={board,sw,units:[],game:G,turn:G.tc};
 const banner=document.createElement('div');banner.className='mr20-banner';
 const phase=document.createElement('div');phase.className='mr20-phase';
 const el=sw.dataset.sky||CHS[CHR].el;
 const title=board.querySelector('.wake-title b')?.textContent||EN[el];
 const sub=document.createElement('small'),main=document.createElement('strong');
 sub.textContent=title;main.textContent=G.over?'Fim do duelo':G.t?'Vez do rival':'Sua vez';
 phase.append(sub,main);banner.append(phase);
 const notes=[];
 for(const zone of [enemy,ally]){
  const h=zone.querySelector('h3');
  const line=Array.from(h.childNodes).filter(n=>n.nodeType===3).map(n=>n.textContent).join('').replace(/^(Campo adversário|Seu campo) · [0-4]\/4( · )?/,'');
  if(line)notes.push((zone===enemy?'Rival · ':'Você · ')+line);
  for(const n of Array.from(h.childNodes))if(n.nodeType===3)n.remove();
  const note=zone.querySelector('.asc-note');
  if(note){notes.push(note.textContent);note.remove()}
  banner.append(zone);
  const side=zone===enemy?1:0;
  zone.querySelectorAll('.mr16-field-card').forEach((button,i)=>{
   const m=G.p[side].f[i],live=button.querySelector('.mr16-live');
   button.dataset.slot=i;button.dataset.side=side;
   live.replaceChildren();
   for(const [key,val] of [['life','♥ '+m.hp],['power','⚔ '+atk(m)],['armor','🛡 '+guard(m)]]){
    const span=document.createElement('span');span.className=key;span.textContent=val;live.append(span)
   }
   const can=!side&&mr20Can(m),state=button.querySelector('.mr16-state');
   button.classList.toggle('can-strike',can);
   if(can)state.textContent='↑';
   else if(m.def)state.textContent='◆';
   else if(m.stuck||m.frozen)state.textContent='❄';
   else if(m.sleep)state.textContent='z';
   else if(m.acted)state.textContent='✓';
   else if(m.wakeFrost)state.textContent='❄';
   else state.remove();
   button.setAttribute('aria-label',button.getAttribute('aria-label')+(can?', pronto para atacar':''));
   if(side&&mr20Can(sel))button.classList.add('can-target');
   a.units.push({button,i,side,m});
   if(can)mr20Drag(a,button,m)
  })
 }
 sw.append(banner);
 if(notes.length){
  const note=document.createElement('div');note.className='mr20-note asc-note'+(G.titan19?' t19-notice':'');
  note.textContent=notes.join(' · ');sw.before(note)
 }
 if(!G.p[1].f.length&&G.p[0].f.some(mr20Can)){
  const hero=document.createElement('button');hero.className='mr20-hero';
  hero.textContent='Atacar Guardião';
  hero.onclick=()=>{if(mr20Can(sel)&&canHitG(0))act('eg');else say('Arraste um monstro pronto até o Guardião.')};
  sw.append(hero)
 }
 const log=board.querySelector('.bub');
 if(!G.over&&G.p[0].f.some(mr20Can)&&!sel&&/^Sua vez[!.]?$/.test(G.log))log.textContent='Arraste um monstro com ↑ até o alvo ou toque para inspecionar.';
}
function mr20Camera(T){
 const c=T.cam,aspect=c.aspect||1;
 // Fit the near row, leave room above for the guardian and below for the badges.
 const half=Math.max(6.55/aspect,6.15)*(.9+.1*CZ);
 const d=half/Math.tan(c.fov*Math.PI/360),angle=.86;
 c.position.set(0,d*Math.sin(angle)+.48,d*Math.cos(angle));c.lookAt(0,.48,0);
 c.updateMatrixWorld();T.mrArenaView=null
}
function mr20Layout(T,initial=false){
 const a=mr20Arena;if(!a||a.game!==G)return;
 const w=initial?a.sw.clientWidth:T.w,h=initial?a.sw.clientHeight:T.h;
 if(!w||!h||(!initial&&a.w===w&&a.h===h&&a.zoom===CZ))return;
 a.w=w;a.h=h;a.zoom=CZ;
 if(initial){T.cam.aspect=w/h;T.cam.fov=32;T.cam.updateProjectionMatrix();mr20Camera(T)}
 const v=new THREE.Vector3();
 for(const {button,i,side} of a.units){
  v.set((i-1.5)*2.7,0,side?-3.2:3.2).project(T.cam);
  const x=(1+v.x)*w/2,feet=(1-v.y)*h/2;
  const gap=Math.abs(x-w/2)/Math.abs(i-1.5);
  const width=Math.min(148,Math.max(87,gap-4),w/4-4);
  const cx=w/2+(i-1.5)*Math.min(w/4,Math.max(width+4,gap));
  const tag=h<290?33:52;
  const bottom=Math.min(h-3,feet+tag*.88);
  const size=Math.max(44,Math.min(gap*1.16+tag*.64,h*.4,bottom-(side?34:h*.49)));
  Object.assign(button.style,{left:Math.round(cx-width/2)+'px',top:Math.round(bottom-size)+'px',width:Math.floor(width)+'px',height:Math.round(size)+'px'})
 }
 a.sw.classList.toggle('mr20-short',h<290);
 a.sw.classList.toggle('mr20-tiny',h<232);
}
function mr20Drag(a,button,m){
 let drag=null,skip=false;
 const valid=()=>a===mr20Arena&&a.game===G&&a.turn===G.tc&&button.isConnected&&mr20Can(m);
 const log=a.board.querySelector('.bub');
 const preview=hit=>{
  if(!hit)return 'Solte fora do alvo para cancelar.';
  if(hit.dataset.slot==null)return 'Ataque direto · '+atk(m)+' de dano ao Guardião';
  const target=G.p[1].f[Number(hit.dataset.slot)],r=ascPreview(m,target);
  return 'Dano previsto · '+r.dmg+' no alvo'+(!r.th?' (letal)':'')+' · '+(r.counter+r.spike)+' no atacante';
 };
 const stop=()=>{
  if(!drag)return;
  if(drag.line){log.replaceChildren(...drag.previous);log.classList.remove('mr20-forecast')}
  drag.line?.remove();drag.target?.classList.remove('aimed');
  button.classList.remove('aiming');a.board.classList.remove('aiming');drag=null
 };
 const aim=e=>{
  const hit=document.elementFromPoint(e.clientX,e.clientY)?.closest('.mr16-field-card[data-side="1"],.mr20-hero,.pt.te');
  if(!hit||!a.board.contains(hit))return null;
  if(hit.dataset.side==='1')return a.units.find(u=>u.button===hit&&G.p[1].f[u.i]===u.m&&u.m.hp>0)?hit:null;
  return canHitG(0)?hit:null
 };
 button.onpointerdown=e=>{
  if(!valid()||!e.isPrimary||e.button!==0)return;
  skip=false;drag={id:e.pointerId,x:e.clientX,y:e.clientY};button.setPointerCapture(e.pointerId)
 };
 button.onpointermove=e=>{
  if(!drag||e.pointerId!==drag.id)return;
  if(!valid())return stop();
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y,len=Math.hypot(dx,dy);
  if(!drag.line){
   if(len<9)return;
   drag.previous=Array.from(log.childNodes);log.classList.add('mr20-forecast');
   skip=true;const r=a.board.getBoundingClientRect(),line=drag.line=document.createElement('i');
   line.className='mr20-line';line.style.left=drag.x-r.left+'px';line.style.top=drag.y-r.top+'px';
   a.board.append(line);button.classList.add('aiming');a.board.classList.add('aiming')
  }
  drag.line.style.transform='rotate('+Math.atan2(dy,dx)+'rad)';drag.line.style.width=len+'px';
  const hit=aim(e);
  if(hit!==drag.target){
   drag.target?.classList.remove('aimed');drag.target=hit;hit?.classList.add('aimed');
   drag.line.classList.toggle('locked',!!hit);log.textContent=preview(hit)
  }
 };
 button.onpointercancel=button.onlostpointercapture=stop;
 button.onpointerup=e=>{
  if(!drag||e.pointerId!==drag.id)return;
  const hit=drag.line&&valid()&&aim(e);stop();
  if(!hit)return;
  const own=G.p[0].f.indexOf(m),target=hit.dataset.slot;
  if(sel!==m)act('own',own);
  if(sel===m&&G===a.game&&G.tc===a.turn&&mr20Can(m))act(target==null?'eg':'en',Number(target))
 };
 button.addEventListener('click',e=>{if(skip&&e.detail){skip=false;e.stopImmediatePropagation();e.preventDefault()}},true)
}
// Slot coordinates survive deaths and the synchronous board rebuild.
function mr20Impact(target,element){
 G.impact20={at:Date.now(),element,side:target.s,slot:target.m?G.p[target.s].f.indexOf(target.m):-1}
}
function mr20Burst(a){
 const fx=G.impact20;if(!fx||Date.now()-fx.at>620||!mrArenaMotion(G))return;
 const v=new THREE.Vector3(fx.slot<0?0:(fx.slot-1.5)*2.7,1,(fx.side?-1:1)*(fx.slot<0?5.4:3.2)).project(TH.cam);
 const bloom=document.createElement('div');bloom.className='mr20-impact';bloom.dataset.el=fx.element;
 bloom.setAttribute('aria-hidden','true');bloom.style.color=EC[fx.element]?.[0]||'#fff';
 bloom.style.left=50*(v.x+1)+'%';bloom.style.top=50*(1-v.y)+'%';
 bloom.style.setProperty('--age',Math.min(0,fx.at-Date.now())+'ms');
 for(let i=0;i<6;i++){const p=document.createElement('i');p.style.setProperty('--angle',i*60+'deg');bloom.append(p)}
 bloom.onanimationend=e=>{if(e.target===bloom)bloom.remove()};a.sw.append(bloom)
}

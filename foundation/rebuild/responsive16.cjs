'use strict';
function patchResponsive(html){
 const once=(a,b)=>{const i=html.indexOf(a);if(i<0||html.indexOf(a,i+a.length)>=0)throw Error('Responsive marker changed: '+a.slice(0,100));html=html.slice(0,i)+b+html.slice(i+a.length)};
 const range=(a,b,v)=>{const i=html.indexOf(a),j=html.indexOf(b,i+a.length);if(i<0||j<0||html.indexOf(a,i+a.length)>=0)throw Error('Responsive block changed: '+a.slice(0,100));html=html.slice(0,i)+v+html.slice(j)};
 range('function mr14Details(id,m){','function mr14InspectList(board){',String.raw`
let mr16Detail=null;
function mr16DetailAction(kind,index,ref){
 if(scr!=='game'||!G||G.over||G.t!==0||busy||G.toss)return null;
 if(kind==='h'){
  const id=G.p[0].hand[index];if(id!==ref||G.p[0].ess<C[id]?.c)return null;
  if(C[id].t==='m'&&G.p[0].f.length>=4)return null;
  if(need(id)&&!vt(0,id).length)return null;
  return 'Jogar carta';
 }
 const side=kind==='own'?0:1,m=G.p[side].f[index];if(m!==ref||m.hp<=0)return null;
 if(pend&&vt(0,G.p[0].hand[pend.h]).some(t=>t.m===m))return 'Escolher como alvo';
 if(kind==='own')return 'Selecionar monstro';
 if(sel&&G.p[0].f.includes(sel)&&ready(sel)&&!sel.stuck)return 'Atacar este monstro';
 return null;
}
function mr16DetailUpdate(){
 const d=mr16Detail;if(!d||!mr14Dialog)return;
 const {id,m,context,stats,status,action}=d,c=mrBalanceCard(id);
 if(c.t==='m'){
  const live=m&&scr==='game'&&G===d.match&&G.p.some(p=>p.f.includes(m));
  const values=[live?Math.max(0,m.hp)+'/'+m.mh:m?'0/'+m.mh:String(c.h),live?atk(m):c.a,live?guard(m):c.g];
  for(let i=0;i<3;i++)stats.children[i].querySelector('b').textContent=values[i];
  const flags=live?[m.def?'Em defesa (+2 Guarda)':'Em ataque',m.sleep?'Aguardando próximo turno':m.stuck||m.frozen?'Congelado':m.acted?'Já agiu':'Pronto',m.veil?'Oculto':null,m.pois?'Envenenado':null].filter(Boolean):[m?'Removido do campo':'Atributos base'];
  status.textContent=flags.join(' · ');
 }else status.textContent='Magia · efeito fixo · não recebe modificador elemental de ataque.';
 if(context?.kind==='battle'){
  const i=context.k==='h'?context.i:G===d.match?G.p[context.k==='own'?0:1].f.indexOf(m):-1;
  const label=G===d.match?mr16DetailAction(context.k,i,m||id):null;
  action.hidden=!label;action.textContent=label||'Indisponível';action.disabled=!label;
 }else if(context?.kind==='deck'){
  const cnt=DK[id]||0,valid=dks().includes(id),remove=context.mode==='deck';action.textContent=remove?'Remover do baralho':'Adicionar ao baralho';action.disabled=!valid||(remove?cnt<=0:cnt>=3||total()>=DSZ);
  status.textContent+=(status.textContent?' · ':'')+'No baralho: '+cnt+'/3';
 }else if(context?.kind==='shop'){
  const it=shopItems().find(x=>x.t==='card'&&x.id===id);
  action.textContent=PF.own?.[id]?'Adquirida':'Comprar · 🪙 '+(it?.p||0);action.disabled=!it||!!PF.own?.[id]||PF.c<it.p;
 }else action.hidden=true;
}
function mr14Details(id,m,context){
 const c=C[id]&&mrBalanceCard(id);if(!c)return;
 mr14Close();mr14Focus=document.activeElement;
 const shade=document.createElement('div');shade.className='mr14-shade';
 const dialog=document.createElement('section');dialog.className='mr14-dialog mr16-card-detail';dialog.setAttribute('role','dialog');dialog.setAttribute('aria-modal','true');dialog.setAttribute('aria-label',c.n);dialog.style.setProperty('--element-color',(EC[c.e]||EC.N)[0]);
 const visual=document.createElement('div');visual.className='mr16-art-panel';
 const img=document.createElement('img');img.src=mr14ArtURL(id);img.alt='Ilustração de '+c.n;visual.appendChild(img);
 const info=document.createElement('div');info.className='mr16-card-info';
 const title=document.createElement('h2');title.textContent=c.n;
 const type=document.createElement('p');type.className='mr16-kind';type.textContent=(EN[c.e]||c.e)+' · '+(c.t==='m'?'Monstro':'Magia')+' · ⚡ '+c.c+' essência';
 const stats=document.createElement('div');stats.className='mr14-stats mr16-stats';stats.setAttribute('aria-label',m?'Atributos atuais':'Atributos base');
 if(c.t==='m')for(const [label,cl] of [['Vida','hp'],['Ataque','atk'],['Defesa','guard']]){const box=document.createElement('div');box.className='mr16-stat '+cl;const l=document.createElement('small');l.textContent=label;const b=document.createElement('b');box.append(l,b);stats.appendChild(box)}
 const status=document.createElement('p');status.className='mr16-card-status';status.setAttribute('aria-live','polite');
 const heading=document.createElement('h3');heading.textContent=c.t==='m'?'Habilidade':'Efeito';
 const desc=document.createElement('p');desc.className='mr16-effect';desc.textContent=c.x||'Sem habilidade adicional.';
 const actions=document.createElement('div');actions.className='mr16-detail-actions';
 const action=document.createElement('button');action.type='button';action.className='mr16-primary';
 const close=document.createElement('button');close.type='button';close.className='alt';close.textContent='Fechar detalhes';close.onclick=mr14Close;
 action.onclick=()=>{
  if(action.disabled||action.hidden)return;
  const match=mr16Detail?.match;
  if(context?.kind==='battle'){
   const i=context.k==='h'?context.i:match===G?G.p[context.k==='own'?0:1].f.indexOf(m):-1;
   if(match!==G||!mr16DetailAction(context.k,i,m||id))return mr16DetailUpdate();
   mr14Close();act(context.k,i);
  }else if(context?.kind==='deck'&&scr==='deck'){
   const i=dks().indexOf(id);if(i<0)return;mr14Close();act(context.mode==='deck'?'dec':'inc',i);
  }else if(context?.kind==='shop'&&scr==='shop'){mr14Close();mr16BuyCard(id)}
 };
 actions.append(action,close);info.append(title,type,stats,status,heading,desc,actions);dialog.append(visual,info);shade.append(dialog);shade.onclick=e=>{if(e.target===shade)mr14Close()};
 document.body.append(shade);mr14Dialog=shade;mr16Detail={id,m,context,match:G,stats,status,action};mr16DetailUpdate();close.focus();
}
function mr16OpenBattle(k,i){
 if(!G||scr!=='game'||G.guide)return;
 const m=k==='h'?null:G.p[k==='own'?0:1].f[i],id=m?.id||(k==='h'?G.p[0].hand[i]:null);
 if(id)mr14Details(id,m,{kind:'battle',k,i});
}
function mr16Fields(){
 const board=document.querySelector('.bd.map'),stage=board?.querySelector('.sw');if(!stage||G.guide)return;
 document.getElementById('app').classList.add('mr16-battle');board.classList.add('mr16-board');
 for(const side of [1,0]){
  const section=document.createElement('section');section.className='mr16-zone '+(side?'mr16-enemy':'mr16-ally');
  const h=document.createElement('h3');h.textContent=(side?'Campo adversário':'Seu campo')+' · '+G.p[side].f.length+'/4';section.appendChild(h);
  const row=document.createElement('div');row.className='mr16-field-grid';section.appendChild(row);
  for(let i=0;i<4;i++){
   const m=G.p[side].f[i];if(!m){const empty=document.createElement('span');empty.className='mr16-empty';empty.textContent='Vazio';row.appendChild(empty);continue}
   const c=mrBalanceCard(m.id),k=side?'en':'own',b=document.createElement('button');b.type='button';b.className='mr16-field-card';b.style.setProperty('--card-color',(EC[c.e]||EC.N)[0]);
   b.setAttribute('aria-label',(side?'Adversário, ':'Seu campo, ')+c.n+', vida '+m.hp+' de '+m.mh+', ataque '+atk(m)+', defesa '+guard(m));
   if(sel===m)b.classList.add('chosen');if(pend&&vt(0,G.p[0].hand[pend.h]).some(t=>t.m===m))b.classList.add('target');
   const img=document.createElement('img');img.src=mr14ArtURL(m.id);img.alt='';
   const info=document.createElement('div'),name=document.createElement('b');name.textContent=c.n;
   const stats=document.createElement('small');stats.className='mr16-live';stats.textContent='♥ '+m.hp+'/'+m.mh+'  ⚔ '+atk(m)+'  🛡 '+guard(m);
   const state=document.createElement('small');state.className='mr16-state';state.textContent=m.stuck||m.frozen?'Congelado':m.def?'Defesa':m.sleep?'Invocado':m.acted?'Já agiu':'Pronto';
   info.append(name,stats,state);b.append(img,info);b.onclick=e=>{e.stopPropagation();mr16OpenBattle(k,i)};row.appendChild(b)
  }
  if(side)stage.before(section);else stage.after(section)
 }
 // The 2D cards above always remain accessible even on a device without WebGL.
 board.querySelectorAll('.hand .fc[data-k="h"]').forEach((el,i)=>{el.setAttribute('role','button');el.tabIndex=0;el.setAttribute('aria-label','Detalhes de '+C[G.p[0].hand[i]].n)});
 mr16DetailUpdate();
}
`);
 // Keep the legacy inspect toggle as a shortcut but inspection is now the default.
 once("if(!mr14Inspect||scr!=='game'||!G||mr14Dialog)return;","if(scr!=='game'||!G||G.guide||mr14Dialog)return;");
 once(".bd.map .m[data-k=\"en\"]');if(!el)return;",".bd.map .m[data-k=\"en\"],.bd.map .mr13-slot[data-k]');if(!el)return;");
 once("e.preventDefault();e.stopImmediatePropagation();mr14Details(id,m);","e.preventDefault();e.stopImmediatePropagation();mr16OpenBattle(k,i);");
 once("if(mr14Dialog&&e.key==='Escape')","if(!mr14Dialog&&(e.key==='Enter'||e.key===' ')&&e.target.matches?.('.hand .fc[data-k=\"h\"]')&&scr==='game'&&!G?.guide){e.preventDefault();mr16OpenBattle('h',Number(e.target.dataset.i));return}if(mr14Dialog&&e.key==='Escape')");
 once("e.preventDefault();mr14Dialog.querySelector('button')?.focus()","const buttons=[...mr14Dialog.querySelectorAll('button:not([disabled]):not([hidden])')];if(buttons.length){e.preventDefault();const i=buttons.indexOf(document.activeElement);buttons[(i+(e.shiftKey?-1:1)+buttons.length)%buttons.length].focus()}");
 once("mr14Dialog.remove();mr14Dialog=null;","mr14Dialog.remove();mr14Dialog=null;mr16Detail=null;");
 once("u.lb.onclick=e=>{e.stopPropagation();INFO=INFO===m?null:m;labels(T)}","u.lb.onclick=e=>{e.stopPropagation();if(G.guide){INFO=INFO===m?null:m;labels(T)}else mr16OpenBattle(u.s?'en':'own',G.p[u.s].f.indexOf(m))}");
 once("if(i>=0)act(s===0?'own':'en',i)}","if(i>=0){if(G.guide)act(s===0?'own':'en',i);else mr16OpenBattle(s===0?'own':'en',i)}}");
 once("mr13BattlePanel();mr14Tools();if(G.mr13Recovery)","mr13BattlePanel();mr14Tools();mr16Fields();if(G.mr13Recovery)");
 once("function screen(){if(scr!=='game'){","function screen(){document.getElementById('app')?.classList.remove('mr16-battle');if(mr14Dialog)mr14Close();if(scr!=='game'){");
 once("function mr14InspectList(board){","document.addEventListener('click',e=>{if(scr!=='deck'||mr14Dialog)return;const tile=e.target.closest('.dtile[data-card]');if(!tile)return;e.preventDefault();e.stopImmediatePropagation();mr14Details(tile.dataset.card,null,{kind:'deck',mode:tile.classList.contains('deck')?'deck':'col'})},true);\nfunction mr14InspectList(board){");
 // The full image is kept separate from interactive game state; the dialog
 // refreshes on each render and never spends essence or acts until confirmed.
 once('</body>',`<style id="mr16-responsive">
 html,body{width:100%!important;min-width:0!important;height:100%!important;margin:0!important}
 body{position:relative!important;inset:auto!important;transform:none!important;max-width:none!important;height:100dvh!important;overflow:hidden!important}
 #app{width:100%!important;max-width:1240px!important;height:100%!important;min-height:0!important;margin:0 auto!important;box-sizing:border-box;padding:clamp(4px,1vw,12px)!important}
 #app>.mt{width:100%;max-width:1100px!important;min-height:0;overflow:auto;overscroll-behavior:contain}
 #app>.lby{width:100%;max-width:860px;margin:auto}
 #app.mr16-battle{padding:4px!important}
 .mr16-board{height:100%!important;min-height:0!important;display:flex!important;flex-direction:column!important;overflow:auto!important;gap:4px!important;padding:4px!important;box-sizing:border-box;overscroll-behavior:contain}
 .mr16-board .sw{flex:1 1 150px!important;min-height:108px!important;max-height:none!important;position:relative!important}
 .mr16-board .rowa,.mr16-board .rowc,.mr16-board .bub{flex:0 0 auto!important;min-width:0}
 .mr16-board .rowa .ctr{min-width:0;font-size:12px;padding:3px!important}
 .mr16-board .rowa .pt,.mr16-board .rowc .pt{min-width:0!important}
 .mr16-board .rowa .ic{gap:5px!important;max-width:36%;font-size:18px!important;flex-wrap:wrap;justify-content:flex-end}
 .mr16-board .rowa .ic>button{min-height:28px;font-size:11px!important}
 .mr16-board .map .sb{min-width:0}
 .mr16-board .rowc .sb button{min-width:0;min-height:42px!important;height:auto!important}
 .mr16-board .bub{font-size:12px!important;line-height:1.2;padding:5px!important;max-height:40px;overflow:auto}
 .mr16-zone{flex:0 0 auto;min-width:0;padding:3px 4px;background:#15182be8;border:1px solid #52658166;border-radius:8px}
 .mr16-zone h3{font:600 11px/1.2 system-ui;margin:0 0 3px;color:#cddbf3}
 .mr16-field-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px}
 .mr16-field-card,.mr16-empty{position:relative;display:flex!important;min-width:0;min-height:48px;align-items:center;box-sizing:border-box;border:1px solid var(--card-color,#46516c);border-radius:6px;background:#101523!important;color:#f6f6fb!important;padding:3px!important;box-shadow:none!important;gap:3px}
 .mr16-empty{justify-content:center;color:#687389!important;border:1px dashed #3c465c;font-size:10px}
 .mr16-field-card img{width:30px;height:34px;object-fit:cover;border-radius:3px;flex-shrink:0}
 .mr16-field-card>div{min-width:0;text-align:left;overflow:hidden}
 .mr16-field-card b,.mr16-field-card small{display:block;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font:600 10px/1.2 system-ui}
 .mr16-field-card .mr16-live{color:#ffe6a1;font-size:10px}.mr16-field-card .mr16-state{color:#b6c6e1;font-size:9px}
 .mr16-field-card.chosen,.mr16-field-card.target{outline:2px solid #ffd376;outline-offset:-2px;background:#34324b!important}
 .mr16-board .hand{flex:0 0 auto!important;height:auto!important;min-height:104px;display:flex!important;justify-content:flex-start!important;overflow-x:auto!important;overflow-y:hidden!important;gap:5px!important;touch-action:pan-x;padding:4px 3px!important;position:static!important;scroll-snap-type:x proximity}
 .mr16-board .hand .fc{flex:0 0 92px!important;width:92px!important;height:108px!important;min-height:0!important;scroll-snap-align:start;cursor:pointer;opacity:1!important}
 .mr16-board .hand .fc.dim{filter:saturate(.65);opacity:.8!important}
 .mr16-board .hand .fc .artw{flex:1 1 auto;min-height:38px}.mr16-board .hand .fc .st{font-size:9px!important}
 .mr16-board .hand .fc .nm{font-size:10px!important}
 .mr16-board.mr13-tactical .sw{display:none!important}
 .mr16-board .mr14-list{grid-column:1/-1;grid-row:auto;max-height:100px}
 .mr16-card-detail{width:min(760px,100%)!important;max-height:calc(100dvh - 24px)!important;border-color:var(--element-color)!important;padding:14px!important;box-sizing:border-box;overflow:auto;overscroll-behavior:contain}
 .mr16-art-panel{border-radius:11px;background:#090d18;overflow:hidden;min-width:0}
 .mr16-card-detail img{width:100%!important;max-height:40dvh!important;object-fit:contain!important;display:block}
 .mr16-card-info{min-width:0}.mr16-card-info h2{font-size:clamp(19px,2vw,25px)!important;color:#fff}
 .mr16-kind{color:var(--element-color);font-weight:600}
 .mr16-stats{display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px!important;margin:10px 0}
 .mr16-stat{padding:10px 4px;text-align:center;border:1px solid #59627c;background:#11192c;border-radius:8px}
 .mr16-stat b,.mr16-stat small{display:block}.mr16-stat b{font-size:1.45rem;color:#f8e8be}
 .mr16-stat.hp b{color:#ff9b9f}.mr16-stat.atk b{color:#ffd27a}.mr16-stat.guard b{color:#93c9ff}
 .mr16-card-status{font-size:12px;color:#b8cce6}.mr16-card-info h3{margin:8px 0 0;color:#f4d18d;font-size:14px}
 .mr16-effect{font-size:15px;line-height:1.45;white-space:normal}
 .mr16-detail-actions{display:flex;gap:8px;flex-wrap:wrap}.mr16-detail-actions button{width:auto!important;flex:1 1 120px;min-height:44px!important;margin:0!important;white-space:normal}
 .mr16-detail-actions [hidden]{display:none!important}.mr16-primary{color:#171122!important;background:#f2c879!important;font-weight:800!important}.mr16-primary:disabled{opacity:.5}
 .mr16-filters{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin:9px 0}
 .mr16-filters input{grid-column:1/-1}.mr16-filters input,.mr16-filters select{width:100%;min-width:0;min-height:42px;background:#11182b;color:#fff;border:1px solid #5b637f;border-radius:7px;padding:7px;font:13px system-ui}
 .mr16-bundle:not(:empty){display:flex;gap:8px;align-items:center;justify-content:space-between;flex-wrap:wrap;padding:10px;margin:7px 0;background:#242c44;border:1px solid #63738c;border-radius:9px;color:#e9dcba;font-size:13px}.mr16-bundle .mb{min-height:42px}
 .mr16-store-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(142px,1fr));gap:10px;margin-bottom:16px}
 .mr16-store-card{display:flex;flex-direction:column;gap:6px;min-width:0;border:1px solid var(--card-color);border-radius:9px;background:linear-gradient(160deg,#222a43,#101525);padding:7px;box-sizing:border-box}
 .mr16-store-card .mr16-store-preview{display:flex;flex-direction:column;gap:4px;align-items:stretch;background:none!important;padding:0!important;box-shadow:none!important;border:0!important;color:#fff!important;text-align:left;min-height:0}
 .mr16-store-preview img{width:100%;aspect-ratio:1.3;object-fit:contain;background:#0c1220;border-radius:5px}
 .mr16-store-preview b{font-size:13px;line-height:1.2}.mr16-store-preview small,.mr16-store-preview span{font-size:11px;line-height:1.3;color:#c6d3e8}
 .mr16-store-card>.mb{margin-top:auto;min-height:40px}
 @media(min-width:700px){
 .mr16-card-detail{display:grid!important;grid-template-columns:minmax(0,1fr) minmax(0,1.1fr);gap:18px;align-items:center}
 .mr16-card-detail img{max-height:65dvh!important}
 .mr16-board .hand .fc{flex-basis:112px!important;width:112px!important;height:126px!important}
 .mr16-field-card img{width:48px;height:48px}.mr16-field-card b{font-size:12px}.mr16-field-card .mr16-live{font-size:12px}.mr16-field-card .mr16-state{font-size:11px}
 }
 @media(min-width:900px) and (min-height:600px){
 .mr16-board{display:grid!important;grid-template-columns:minmax(0,1fr) minmax(300px,36%);grid-template-rows:auto minmax(0,1fr) minmax(0,1fr) auto auto auto;gap:8px!important;padding:8px!important;overflow:auto!important}
 .mr16-board .rowa{grid-area:1/1/2/3}.mr16-board .sw{grid-area:2/1/4/2;min-height:0!important}.mr16-enemy{grid-area:2/2/3/3}.mr16-ally{grid-area:3/2/4/3}
 .mr16-board .bub{grid-area:4/1/5/3}.mr16-board .rowc{grid-area:5/1/6/3}.mr16-board .hand{grid-area:6/1/7/3}
 .mr16-zone{display:flex;flex-direction:column;overflow:auto}
 .mr16-zone h3{font-size:13px;padding:3px}.mr16-field-grid{grid-template-columns:repeat(2,minmax(0,1fr));flex:1;min-height:0}
 .mr16-field-card,.mr16-empty{min-height:45px}
 .mr16-board.mr13-tactical .mr16-enemy{grid-area:2/1/4/2}.mr16-board.mr13-tactical .mr16-ally{grid-area:2/2/4/3}
 .mr16-board .hand .fc{flex-basis:132px!important;width:132px!important;height:145px!important}
 .mr16-store-grid{grid-template-columns:repeat(auto-fill,minmax(165px,1fr))}
 }
 @media(max-width:550px){
 .mr16-board .rowc{display:grid!important;grid-template-columns:minmax(0,1fr) auto;gap:3px}
 .mr16-board .rowc .sb{grid-column:1/-1;grid-row:2;width:100%;gap:4px}
 .mr16-board .rowc .pt{grid-column:1;grid-row:1}.mr16-board .rowc .dk{grid-column:2;grid-row:1}
 .mr16-board .rowc .sb button{font-size:16px!important;min-height:39px!important;padding:3px!important}
 .mr16-board .rowc .sb button small{font-size:10px!important}
 .mr16-board .rowa .pt .av,.mr16-board .rowc .pt .av{width:36px!important;height:36px!important}
 .mr16-board .rowa .lp,.mr16-board .rowc .lp{font-size:10px!important}.mr16-board .rowa .lp b,.mr16-board .rowc .lp b{font-size:13px!important}
 .mr16-field-card{flex-direction:column;gap:1px;min-height:61px}.mr16-field-card img{width:28px;height:24px}.mr16-field-card>div{width:100%;text-align:center}
 .mr16-field-card .mr16-live{font-size:9px;letter-spacing:-.3px}
 .mr16-field-card .mr16-state{display:none}
 .mr16-card-detail{padding:10px!important}.mr16-art-panel img{max-height:32dvh!important}
 .mr16-store-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
 }
 @media(max-height:600px) and (orientation:landscape){.mr16-board{overflow:auto!important}.mr16-board .sw{min-height:140px!important}.mr16-card-detail img{max-height:58dvh!important}}
 @supports(padding:max(0px)){#app{padding-bottom:max(4px,env(safe-area-inset-bottom))!important}}
 </style></body>`);
 return html;
}
module.exports={patchResponsive};

'use strict';
// Tower fairness and accessible card presentation for the guest preview.
function patchPolish(html,{tower=true}={}){
 const once=(a,b)=>{const i=html.indexOf(a);if(i<0||html.indexOf(a,i+a.length)>=0)throw Error('Polish marker changed: '+a.slice(0,90));html=html.slice(0,i)+b+html.slice(i+a.length)};
 if(tower){
 // Tower challenge scales through decision quality. Both sides receive equal resources.
 once("function difOf(f,p){const L=f*3+p;return{L,e:Math.min(2,Math.floor(L/5)),a:Math.min(3,Math.floor(L/4)),d:Math.min(2,Math.floor(L/6))}}",
 "function difOf(f,p){const L=f*3+p;return{L,e:0,a:0,d:0}}");
 once("G.mrDifficulty=(!gd&&!RANK&&!TOW.on)?mrDifficulty(PF.aiDifficulty):null;G.mrStyle=mrSolo?MR_GUARDIANS[OPP]:null;",
 "G.mrTower=!!(TOW.on&&!gd&&!RANK);G.mrDifficulty=G.mrTower?(G.dif.L<6?'easy':G.dif.L<18?'normal':'hard'):(!gd&&!RANK&&!TOW.on)?mrDifficulty(PF.aiDifficulty):null;G.mrStyle=(mrSolo||G.mrTower)?MR_GUARDIANS[OPP]:null;");
 once("draw(G.p[0],4);draw(G.p[1],5+(G.dif?G.dif.d:0));",
 "draw(G.p[0],G.mrTower?5:4);draw(G.p[1],G.mrTower?5:5+(G.dif?G.dif.d:0));");
 once("const reward=mrSoloReward(G,w);","const reward=G.mrTower?{coins:w?10:0,xp:w?25:10}:mrSoloReward(G,w);");
 once("IA: +${d.e} energia · +${d.a} ATK · +${d.d} carta(s)","${d.L<6?'Aprendiz':d.L<18?'Normal':'Veterano'} · recursos iguais");
 once("G.mrDifficulty?'<p>Duelo '","G.mrDifficulty&&!G.mrTower?'<p>Duelo '");
 }
 // Prefer a full illustration when available and provide original elemental artwork for missing assets.
 once("const art=(SPV[id]&&(SPV[id].k||SPV[id].f)||SPR[id])?", "const art=(SPV[id]&&(SPV[id].b||SPV[id].a||SPV[id].k||SPV[id].f)||SPR[id])?");
 once("bu((SPV[id]&&(SPV[id].k||SPV[id].f)||SPR[id]).u)", "bu((SPV[id]&&(SPV[id].b||SPV[id].a||SPV[id].k||SPV[id].f)||SPR[id]).u)");
 once("<div class=\"art\" data-em=\"${EM[c.e]||''}\">${c.ic||AR[id]||'✨'}</div>","<div class=\"art\" data-em=\"${EM[c.e]||''}\" style=\"background-image:url('${mr14Art(id)}');background-size:contain;background-color:#0008\"></div>");
 // Inline vector illustrations are locally generated, independent of remote assets.
 once("function cardH(id,m,cls,at){",String.raw`
const mr14Palette={F:['#ff9b42','#6b192b','#211127'],I:['#8ae5ff','#315ba0','#101b42'],L:['#ffe96a','#9560c4','#261646'],S:['#cf89ff','#593178','#17112c'],H:['#fff0a4','#bd7040','#302044'],V:['#a4ef61','#34765b','#132f36'],B:['#8fef9a','#33764e','#122d2d'],W:['#65d9ff','#2866a2','#132744'],R:['#e5ad78','#655777','#22233a'],M:['#ffcb56','#b44140','#37152a'],N:['#cbd8ed','#59687c','#1c2438']};
const mr14ArtCache=new Map();
function mr14Art(id){
 if(mr14ArtCache.has(id))return mr14ArtCache.get(id);
 const c=C[id];if(!c)return '';
 const [a,b,d]=mr14Palette[c.e]||mr14Palette.N;
 let seed=Array.from(id).reduce((n,k)=>n*31+k.charCodeAt(0)>>>0,17);
 const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 let stars='',ridges='',scales='';
 for(let j=0;j<46;j++){let x=rand()*240,y=rand()*155,r=rand()*1.8+.4;stars+='<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+a+'" opacity="'+(.2+rand()*.55)+'"/>'}
 for(let j=0;j<12;j++){const x=44+j*13,y=36+rand()*23;ridges+='<path d="M'+x+' 76 l-7 -20 12 8 5 14z" fill="url(#metal)" stroke="'+a+'" stroke-width="1" opacity=".9"/>'}
 for(let j=0;j<30;j++){const x=83+rand()*78,y=75+rand()*39;scales+='<path d="M'+x+' '+y+' q5 -5 10 0 q-5 6 -10 0" fill="'+a+'" opacity=".35"/>'}
 const wings=(seed%2===0)?'<path d="M110 85 Q69 19 15 28 L41 52 29 67 61 63 55 85 90 77 104 99 M132 83 Q173 19 225 28 L200 52 213 67 179 63 184 85 149 77 137 99" fill="url(#metal)" stroke="'+a+'" stroke-width="2"/><path d="M105 82 L23 32 M98 84 L43 56 M138 82 L217 32 M146 84 L197 56" stroke="'+a+'" opacity=".65"/>':'';
 const creature='<ellipse cx="120" cy="147" rx="73" ry="8" fill="#080c18" opacity=".7"/>'+wings+ridges+
 '<path d="M82 101 Q58 117 43 111 Q29 103 35 93 Q41 105 60 100 L84 83" fill="url(#metal)" stroke="'+a+'" stroke-width="2"/>'+
 '<path d="M83 104 Q75 126 67 139 L89 141 102 114 M133 110 Q145 132 148 141 L171 140 153 108" fill="url(#metal)" stroke="'+a+'" stroke-width="2"/>'+
 '<path d="M76 91 Q86 61 126 64 Q151 65 161 87 Q164 116 135 122 Q99 127 78 110Z" fill="url(#metal)" stroke="'+a+'" stroke-width="2"/>'+
 '<g clip-path="url(#body)">'+scales+'</g><path d="M131 84 Q140 57 157 53 L180 65 187 78 172 91 150 92 139 106" fill="url(#metal)" stroke="'+a+'" stroke-width="2"/>'+
 '<path d="M148 61 L140 37 159 54 M161 56 L164 34 174 62" fill="url(#metal)" stroke="'+a+'" stroke-width="2"/>'+
 '<path d="M161 68 l13 3 -10 5z" fill="'+a+'"/><path d="M164 83 l15 -4" stroke="#211124" stroke-width="3"/>'+
 '<path d="M83 139 l-7 4 15 0 M151 140 l-4 4 19 -2" stroke="'+a+'" stroke-width="2" fill="none"/>';
 const spell='<g transform="translate(120 82)" fill="none" stroke="'+a+'"><circle r="53" opacity=".4"/><circle r="44" stroke-width="2"/><circle r="32" stroke-dasharray="3 5" stroke-width="3"/><path d="M0 -42 36 21 -36 21Z M0 42 36 -21 -36 -21Z" stroke-width="2"/><path d="M0 -23 12 0 0 23 -12 0Z" fill="url(#metal)" stroke-width="2"/></g>';
 const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 164"><defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="'+d+'"/><stop offset=".65" stop-color="'+b+'"/><stop offset="1" stop-color="'+d+'"/></linearGradient><linearGradient id="metal" x2=".8" y2="1"><stop stop-color="'+a+'"/><stop offset=".46" stop-color="'+b+'"/><stop offset="1" stop-color="'+d+'"/></linearGradient><radialGradient id="glow"><stop stop-color="'+a+'" stop-opacity=".65"/><stop offset="1" stop-color="'+a+'" stop-opacity="0"/></radialGradient><clipPath id="body"><ellipse cx="120" cy="94" rx="37" ry="25"/></clipPath></defs><path fill="url(#sky)" d="M0 0h240v164H0z"/><circle cx="122" cy="76" r="75" fill="url(#glow)"/>'+stars+'<path d="M0 123 24 92 40 108 62 80 86 114 118 91 151 110 181 83 205 104 223 88 240 107 V164 H0Z" fill="'+d+'" opacity=".8"/>'+(c.t==='m'?creature:spell)+'<path d="M4 18V4h15 M221 4h15v14 M4 146v14h15 M221 160h15v-14" fill="none" stroke="'+a+'" opacity=".7"/></svg>';
 const url='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
 mr14ArtCache.set(id,url);return url;
}
function mr14ArtURL(id){
 const a=SPV[id]&&(SPV[id].b||SPV[id].a||SPV[id].k||SPV[id].f)||SPR[id];
 return a?bu(a.u):mr14Art(id);
}
function cardH(id,m,cls,at){`);
 once('function cardH(id,m,cls,at){',String.raw`
let mr14Inspect=false,mr14RevealTimer=0,mr14Dialog=null,mr14Focus=null;
function mr14Reveal(id,side,label){
 try{
  if(!C[id]||scr!=='game'||document.hidden||PF.efx===0||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  document.querySelector('.mr14-reveal')?.remove();clearTimeout(mr14RevealTimer);
  const n=document.createElement('div');n.className='mr14-reveal';n.setAttribute('aria-hidden','true');
  const img=document.createElement('img');img.src=mr14ArtURL(id);img.alt='';
  const info=document.createElement('div'),small=document.createElement('small'),name=document.createElement('b');
  small.textContent=(side?'Adversário':'Você')+' · '+label;name.textContent=C[id].n;info.append(small,name);n.append(img,info);document.body.append(n);
  mr14RevealTimer=setTimeout(()=>n.remove(),2250);
 }catch(_){}
}
function mr14Close(){
 if(!mr14Dialog)return;mr14Dialog.remove();mr14Dialog=null;
 if(mr14Focus?.isConnected)mr14Focus.focus();mr14Focus=null;
}
function mr14Details(id,m){
 const c=C[id];if(!c)return;
 mr14Close();mr14Focus=document.activeElement;
 const shade=document.createElement('div');shade.className='mr14-shade';
 const dialog=document.createElement('section');dialog.className='mr14-dialog';dialog.setAttribute('role','dialog');dialog.setAttribute('aria-modal','true');dialog.setAttribute('aria-label',c.n);
 const img=document.createElement('img');img.src=mr14ArtURL(id);img.alt='Ilustração de '+c.n;
 const title=document.createElement('h2');title.textContent=c.n;
 const type=document.createElement('p');type.textContent=(EN[c.e]||c.e)+' · '+(c.t==='m'?'Monstro':'Feitiço')+' · Custo '+c.c;
 const stats=document.createElement('div');stats.className='mr14-stats';
 if(c.t==='m')stats.textContent='ATK '+(m?atk(m):mrBalanceCard(id).a)+' · GD '+(m?guard(m):mrBalanceCard(id).g)+' · HP '+(m?m.hp+'/'+m.mh:mrBalanceCard(id).h);
 const desc=document.createElement('p');desc.textContent=c.x||'Sem habilidade adicional.';
 const close=document.createElement('button');close.textContent='Fechar detalhes';close.onclick=mr14Close;
 dialog.append(img,title,type,stats,desc,close);shade.append(dialog);shade.onclick=e=>{if(e.target===shade)mr14Close()};
 document.body.append(shade);mr14Dialog=shade;close.focus();
}
function mr14InspectList(board){
 board.querySelector('.mr14-list')?.remove();
 if(!mr14Inspect)return;
 const list=document.createElement('div');list.className='mr14-list';
 const add=(label,id,m)=>{if(!C[id])return;const b=document.createElement('button');b.type='button';b.textContent=label+' · '+C[id].n;b.onclick=e=>{e.stopPropagation();mr14Details(id,m)};list.append(b)};
 G.p[0].hand.forEach(id=>add('Mão',id,null));
 G.p.forEach((p,side)=>p.f.forEach(m=>add(side?'Adversário':'Campo',m.id,m)));
 board.prepend(list);
}
function mr14Tools(){
 const board=document.querySelector('.bd.map'),ic=board?.querySelector('.rowa .ic');if(!board||!ic)return;
 board.classList.toggle('mr14-inspecting',mr14Inspect);
 const b=document.createElement('button');b.type='button';b.className='mr14-inspect-toggle';b.textContent='Inspecionar';b.setAttribute('aria-pressed',String(mr14Inspect));
 b.onclick=e=>{e.stopPropagation();mr14Inspect=!mr14Inspect;board.classList.toggle('mr14-inspecting',mr14Inspect);b.setAttribute('aria-pressed',String(mr14Inspect));mr14InspectList(board)};ic.prepend(b);mr14InspectList(board);
}
document.addEventListener('click',e=>{
 if(!mr14Inspect||scr!=='game'||!G||mr14Dialog)return;
 const el=e.target.closest('.bd.map .hand .fc[data-k="h"],.bd.map .m[data-k="own"],.bd.map .m[data-k="en"]');if(!el)return;
 const i=Number(el.dataset.i),k=el.dataset.k,m=k==='h'?null:G.p[k==='own'?0:1].f[i],id=m?.id||(k==='h'?G.p[0].hand[i]:null);
 if(!id)return;e.preventDefault();e.stopImmediatePropagation();mr14Details(id,m);
},true);
document.addEventListener('keydown',e=>{if(mr14Dialog&&e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();mr14Close()}else if(mr14Dialog&&e.key==='Tab'){e.preventDefault();mr14Dialog.querySelector('button')?.focus()}},true);
function cardH(id,m,cls,at){`);
 // Add artwork to public field cards without changing their action handlers.
 once('data-k="${k}" data-i="${i}"><b>${EM[c.e]} ${c.n}</b>',
 'data-k="${k}" data-i="${i}"><img class="mr14-field-art" alt="" src="${mr14ArtURL(m.id)}"><b>${EM[c.e]} ${c.n}</b>');
 once('mrRememberAction(i,"summon",C[id].e,C[id].n,dfn?"Posição defensiva":"Posição ofensiva");',
 'mr14Reveal(id,i,"Invocação");mrRememberAction(i,"summon",C[id].e,C[id].n,dfn?"Posição defensiva":"Posição ofensiva");');
 once('mrRememberAction(i,"spell",C[id].e,C[id].n,"Efeito de magia");',
 'mr14Reveal(id,i,"Feitiço");mrRememberAction(i,"spell",C[id].e,C[id].n,"Efeito de magia");');
 once('mr13BattlePanel();if(G.mr13Recovery)', 'mr13BattlePanel();mr14Tools();if(G.mr13Recovery)');
 once('</head>',`<style>
 .mr14-field-art{width:100%;height:clamp(24px,5vh,64px);object-fit:cover;object-position:center;border-radius:4px;display:block;pointer-events:none}
 .mr14-inspect-toggle{border:1px solid #d6b879!important;background:#29243e!important;color:#fff1c3!important;font:700 11px system-ui!important;padding:5px 9px!important;border-radius:8px}
 .mr14-list{position:relative;z-index:30;display:flex;gap:5px;flex-wrap:wrap;padding:6px;background:#17152b;border-radius:8px;max-height:24vh;overflow:auto}.mr14-list button{font:600 11px system-ui;padding:5px 8px;border:1px solid #bba16a;border-radius:6px;color:#fff1c3;background:#29243e}
 .mr14-inspect-toggle[aria-pressed=true]{outline:2px solid #ffe09a}
 .mr14-inspecting .fc,.mr14-inspecting .m{outline:2px solid #e8c57e;cursor:zoom-in}
 .mr14-shade{position:fixed;inset:0;z-index:100000;background:#080914c9;display:grid;place-items:center;padding:12px;box-sizing:border-box}
 .mr14-dialog{width:min(390px,100%);max-height:90dvh;overflow:auto;border:1px solid #ba9b62;background:linear-gradient(155deg,#29233e,#111321);border-radius:16px;color:#f8f3e9;padding:14px;box-sizing:border-box;box-shadow:0 12px 45px #000a;font:15px/1.4 system-ui}
 .mr14-dialog img{display:block;width:100%;max-height:38dvh;object-fit:contain;border-radius:9px;background:#101122}
 .mr14-dialog h2{font-size:20px;margin:9px 0 3px}.mr14-dialog p{margin:6px 0}.mr14-dialog button{margin-top:10px;width:100%}
 .mr14-stats{display:flex;gap:8px;flex-wrap:wrap;color:#ffe1a0;font-weight:700}
 .mr14-reveal{position:fixed;z-index:8000;left:50%;top:16%;transform:translateX(-50%);display:flex;align-items:center;gap:9px;max-width:min(340px,88vw);padding:6px 10px;border:1px solid #d9bb76;border-radius:12px;background:#17152bf2;color:#fff5dc;box-shadow:0 5px 18px #0008;pointer-events:none;animation:mr14-in 2.2s both;font:600 12px system-ui}
 .mr14-reveal img{width:64px;height:48px;object-fit:contain;background:#100f20;border-radius:5px}.mr14-reveal small,.mr14-reveal b{display:block}.mr14-reveal small{color:#e9ce92}
 @keyframes mr14-in{0%{opacity:0;transform:translate(-50%,-8px)}12%,78%{opacity:1;transform:translate(-50%,0)}100%{opacity:0;transform:translate(-50%,-5px)}}
 @media(prefers-reduced-motion:reduce){.mr14-reveal{display:none}}
 </style>
 <script>
 </script></head>`);
 // Functions live in the main game script so they share its lexical state.

 return html;
}
module.exports={patchPolish};

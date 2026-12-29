// The app locks body scrolling during play. Give each store tab its own viewport.
let SHV='';
const shopOffsets21={1:0,2:0};
shopScreen=function(A){
 const old=A.querySelector('.shop21-list');
 if(old)shopOffsets21[old.dataset.tab]=old.scrollTop;
 else shopOffsets21[1]=shopOffsets21[2]=0;
 const tab=SHV==='2'?'2':'1',treasure=tab==='2';
 A.innerHTML=`<div class="shp shop21">
  <div class="shp-bg" style="background-image:url(${bu(LREF.shop)})"></div>
  <header>
   <div class="rk2-top"><button class="rk2-back" data-k="lobby" aria-label="Voltar ao lobby">←</button>
   <h1>Loja</h1><span class="rk2-coin">🪙 ${PF.c}</span></div>
   <nav class="shp-tabs" aria-label="Loja">${['🃏 Cartas','💰 Tesouros'].map((name,i)=>`<button class="${+tab===i+1?'on':''}" aria-pressed="${+tab===i+1}" data-k="shv" data-i="${i+1}">${name}</button>`).join('')}</nav>
   <nav class="shop21-jump" aria-label="Categorias de tesouros"></nav>
   <div class="shop21-msg" role="status"></div>
  </header>
  <section class="shop21-list ${treasure?'shp-in':'mt'}" data-tab="${tab}" tabindex="0" aria-label="${treasure?'Lista de tesouros':'Lista de cartas'}"></section>
 </div>`;
 A.querySelector('.shop21-msg').textContent=msg||'';
 const list=A.querySelector('.shop21-list');
 if(treasure)treasures21(list,A.querySelector('.shop21-jump'));
 else{
  list.innerHTML='<section id="mr16Catalog"></section>';
  mr16Shop();mr15Shop();
  const note=document.createElement('p');note.className='mt-p';note.textContent='Use as moedas do jogo. Nenhuma compra usa dinheiro real.';list.append(note)
 }
 list.scrollTop=shopOffsets21[tab]
};
function treasures21(list,nav){
 const items=shopItems();
 const groups=[
  ['Auras',it=>it.t==='skn'],
  ['Campos',it=>it.t==='fld'||it.t==='rsk'&&it.id.startsWith('campo:')],
  ['Baralhos',it=>it.t==='rsk'&&it.id.startsWith('deck:')]
 ];
 for(const [name,accept] of groups){
  if(!items.some(accept))continue;
  const title=document.createElement('h2'),grid=document.createElement('div'),link=document.createElement('button');
  title.textContent=name;grid.className='shp-grid';list.append(title,grid);
  link.textContent=name;link.onclick=()=>{
   list.scrollTop+=title.getBoundingClientRect().top-list.getBoundingClientRect().top-8
  };nav.append(link);
  // Keep indexes in shopItems, including the entries skipped by this view.
  items.forEach((it,i)=>{
   if(!accept(it))return;
   const field=it.t==='fld',aura=it.t==='skn',[kind,index]=(it.id||'').split(':');
   const owned=field?PF.fx[it.i]:aura?PF.skn[it.id]:(PF.rskl||[]).includes(it.id);
   const equipped=aura?PF.eq[CHR]===it.id:!field&&PF.rsk?.[kind]===+index;
   const uri=field?FIELDIMG[it.i]:window.SKART?.[aura?it.id:kind+index];
   const tile=document.createElement('article');tile.className='shp-it';
   const art=document.createElement('div');art.className='im'+(field?' cov':'');
   if(uri)art.style.backgroundImage='url('+bu(uri)+')';else art.textContent=aura?'✨':kind==='deck'?'🃏':'🏟️';
   const label=document.createElement('b'),hint=document.createElement('small'),button=document.createElement('button');
   label.textContent=it.n;hint.textContent=it.d;
   const action=field?'Possuído':kind==='campo'?'Ver campo':equipped?'Desequipar':'Equipar';
   button.dataset.k='buy';button.dataset.i=i;
   button.textContent=owned?action:'🪙 '+it.p;
   button.setAttribute('aria-label',(owned?action:'Comprar')+' '+it.n+(owned?'':' por '+it.p+' moedas'));
   button.className=owned?'got':PF.c<it.p?'no':'';
   button.disabled=!!(owned&&field);
   tile.append(art,label,hint,button);grid.append(tile)
  })
 }
}

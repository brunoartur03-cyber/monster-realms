// The hand is rebuilt after an action. Keep the first visible index for this turn.
var mrHandResize;
function mrHandNav(){
 mrHandResize?.disconnect();
 const board=document.querySelector('#app .mr16-board');
 const hand=board?.querySelector('.hand'),tray=board?.querySelector('.rowc');
 if(!hand||!tray||G.guide)return;
 const cards=Array.from(hand.querySelectorAll('.fc[data-k="h"]'));
 if(!cards.length)return;
 const game=G,turn=game.tc;
 const nav=document.createElement('div');nav.className='mr-hand-nav';
 nav.innerHTML='<button type="button" aria-label="Cartas anteriores">‹</button><span>Mão <b></b></span><button type="button" aria-label="Próximas cartas">›</button>';
 const [back,next]=nav.querySelectorAll('button'),label=nav.querySelector('b');
 tray.append(nav);
 const step=()=>cards.length>1?cards[1].offsetLeft-cards[0].offsetLeft:cards[0].offsetWidth;
 const remember=()=>{
  if(!hand.isConnected||game!==G||game.tc!==turn||!nav.offsetWidth)return;
  const width=step();if(!width)return;
  const first=Math.round(hand.scrollLeft/width);
  game.mrHand19={first,turn};
  const last=Math.min(cards.length,first+4);
  label.textContent=cards.length<=4?String(cards.length):[first+1,last].join('–')+'/'+cards.length;
  back.disabled=hand.scrollLeft<=1;
  next.disabled=hand.scrollLeft+hand.clientWidth>=hand.scrollWidth-1;
 };
 function restore(){
  if(!nav.offsetWidth)return;
  const index=game.mrHand19&&game.mrHand19.turn===turn?game.mrHand19.first:0;
  hand.scrollLeft=step()*index;
  remember()
 }
 nav.onclick=e=>{
  e.stopPropagation();
  if(e.target===back||e.target===next){
   hand.scrollLeft+=(e.target===back?-4:4)*step();
   remember()
  }
 };
 hand.addEventListener('scroll',remember,{passive:true});
 if(typeof ResizeObserver==='function'){
  mrHandResize=new ResizeObserver(restore);
  mrHandResize.observe(hand)
 }
 restore()
}

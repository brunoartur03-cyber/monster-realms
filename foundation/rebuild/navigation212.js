// Keep the controls outside the moving list. Rebuilding a selection replaces
// the list node, so remember its offset only for the same Guardian screen.
function mrSelectionPage(app,draw,guardian){
 const old=guardian&&app.querySelector('.menu[data-view="chr"]');
 const previous=old?.scrollTop||0;
 const wasLast=previous>0&&previous+old.clientHeight>=old.scrollHeight-2;
 draw(app);
 const list=app.querySelector('.menu');
 list.dataset.view=guardian?'chr':'field';
 list.tabIndex=0;
 list.setAttribute('aria-label',guardian?'Guardiões e baralhos':'Campos de batalha');
 const controls=document.createElement('footer');
 controls.className='selection-controls';
 if(guardian){
  const jump=document.createElement('button');
  jump.type='button';jump.className='alt';jump.textContent='Baralho ↓';
  const atEnd=()=>list.scrollTop+list.clientHeight>=list.scrollHeight-2;
  list.addEventListener('scroll',()=>{
   const label=atEnd()?'Guardiões ↑':'Baralho ↓';
   if(jump.textContent!==label)jump.textContent=label
  },{passive:true});
  jump.onclick=()=>{list.scrollTop=atEnd()?0:list.scrollHeight};
  controls.append(jump);
 }
 const done=list.querySelector(guardian?'[data-k="home"]':'[data-k="lobby"]');
 controls.append(done);app.append(controls);
 list.scrollTop=wasLast?list.scrollHeight:previous
}

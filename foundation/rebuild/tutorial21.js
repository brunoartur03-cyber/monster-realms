// Interactive examples are isolated from the match, rewards and saved deck.
var welcome21=false,classicLessons21=false;
function tutorialScreen(A){
 if(classicLessons21)return classicTutorial21(A);
 const lessons=[
  ['Sua primeira mão','16 LP por lado  ·  2 de essência','Marque até três cartas caras para trocar. Os dois jogadores podem fazer isso uma vez. As cartas escolhidas voltam ao baralho depois da compra.'],
  ['Prepare o campo','Preparação  ·  sua ação','A essência cresce de 2 até 10. Cada lado faz uma ação por vez. Você acabou de invocar uma criatura. Quem age agora?',
   ['Você joga de novo','O rival joga ou passa'],1,'A vez muda a cada ação. Duas passadas seguidas encerram a fase.','Na preparação você invoca e pode mudar a posição de cada veterano uma vez. Defesa dá +2 de guarda e impede iniciar ataques.'],
  ['Dois passes','Preparação  ·  o rival passou','Você tem dois pontos de essência sobrando. Como entrar em combate agora?',
   ['Passar também','Invocar outro monstro'],0,'Uma invocação reinicia a contagem de passes. O rival terá outra ação.','Agora começa o combate. A iniciativa é a mesma nas duas fases e alterna na próxima rodada. Se alguém agir após um passe, o outro pode responder.'],
  ['O primeiro golpe','Combate  ·  2 ataques disponíveis','Toque para inspecionar ou arraste o atacante até o alvo na arena 3D. O campo rival ficou vazio. Sua criatura acabou de entrar nesta rodada.',
   ['Atacar o Guardião','Poupar a criatura'],1,'Só veteranos podem atacar o Guardião, e apenas quando o campo rival está vazio.','Novatos já podem atacar monstros. Cada criatura ataca uma vez, até dois ataques por lado. Magias e Pulso funcionam nas duas fases.'],
  ['O preço do ataque','Combate  ·  dano após a guarda','Seu golpe causa 4 de dano a um monstro com 2 de vida. A retaliação dele causa 2. O que acontece sem reações?',
   ['Ambos os lados sofrem dano','Só o rival sofre dano'],0,'O defensor revida mesmo se morrer. A troca de golpes é simultânea.','Seu atacante perde 2 de vida. Os 2 pontos que sobraram do golpe inicial atingem o Guardião rival. A derrota de uma criatura por si só não tira LP. A partir da rodada 7, os golpes ignoram 1 de guarda.'],
  ['Guarde uma resposta','Nova rodada  ·  1 na reserva','Dois passes no combate abrem outra rodada. Até 2 pontos de essência comum que sobraram ficam reservados para magias e reações. Bloqueie um ataque de 2 com apenas 1 ponto.',
   ['Interrupção · custa 2','Barreira · custa 1'],1,'Interrupção cancela o ataque, mas custa 2 pontos de reserva.','Barreira absorveu 2. As seis reações substituem a Ascensão neste duelo. Use cada uma uma vez por partida, até uma por rodada. A reserva expira após uma rodada.'],
  ['Quebre a formação','Pulso  ·  2 cargas por duelo','Há quatro monstros visíveis do outro lado. Você quer ferir todos com uma ação. Qual é a melhor jogada?',
   ['Usar Pulso','Atacar uma criatura'],0,'O golpe normal tem um alvo. O Pulso atinge todas as criaturas visíveis.','Com 4 visíveis, o Pulso causa 3 em cada uma. Com 2 ou 3, causa 1 em cada. Com apenas uma, causa 2. Sem alvo visível, causa 2 no Guardião. Use no máximo uma carga por rodada.']
 ];
 const i=Math.min(TUTP,lessons.length),last=i===lessons.length;
 const [title,sub,text,choices,correct,wrong,right]=last?['Pronto para o duelo','Beta 22  ·  Academia dos Reinos','No campo, toque em ☰ para consultar as ações, as reações e a reserva. Em vantagem elemental, cada '+RULE21.charge+' de ataque acumulado rende +1 de dano. Reabra estas lições pelo botão ❔ no lobby.']:lessons[i];
 A.replaceChildren();
 const {part,btn,dialog}=panel21(title,sub,A);
 dialog.classList.add('lesson21');
 const progress=part('progress','');progress.max=lessons.length;progress.value=last?lessons.length:i+1;
 progress.setAttribute('aria-label','Progresso do tutorial');
 const art=part('div','','d21-art');
 art.style.backgroundImage='linear-gradient(0deg,#030715db,transparent 75%),url('+ascArts[[2,0,4,5,3,6,8,1][i]]+')';
 art.textContent=last?'Treino concluído':'Tutorial de rodadas  ·  '+(i+1)+' / '+lessons.length;
 part('p',text);
 const finish=()=>{welcome21=false;PF.learn21=1;PF.tutd=1;pfSave();scr='lobby';msg='';render()};
 const next=()=>{TUTP++;render()};
 if(last){
  btn('Iniciar os três treinos',()=>{finish();school22()},'gold');
  btn('Conhecer o lobby',()=>{finish();tour22()});
  btn('Jogar com rodadas',()=>{finish();start21()});
  btn('Repetir tutorial',()=>{TUTP=0;render()});
  btn('Tutorial clássico · Torre e Ascensão',()=>{welcome21=false;PF.learn21=1;PF.tutd=1;pfSave();classicLessons21=true;TUTP=0;render()});
  btn('Ir para o lobby',finish,'quiet');return
 }
 const feedback=part('p','','lesson-feedback');feedback.setAttribute('role','status');
 if(!i){
  const row=part('div','','d21-hand'),marked=new Set();
  const go=btn('Manter a mão',next,'gold');
  const ids=['mr16fm0','mr16fm1','mr16fchm','mr16frai','mr16fluz'];
  ids.forEach((id,h)=>{
   const b=btn('',()=>{
    if(marked.has(h))marked.delete(h);
    else if(marked.size<3)marked.add(h);
    else{feedback.textContent='Limite de três. Toque numa marcada para desmarcar.';return}
    feedback.textContent='';b.setAttribute('aria-pressed',String(marked.has(h)));
    go.textContent=marked.size?'Trocar '+marked.size+' e continuar':'Manter a mão'
   });
   const img=document.createElement('img');img.alt='';img.src=mr14ArtURL(id);
   const name=document.createElement('b');name.textContent='⚡ '+C[id].c+' · '+C[id].n;
   b.setAttribute('aria-pressed','false');b.append(img,name);row.append(b)
  })
 }else{
  const buttons=choices.map((label,j)=>btn(label,b=>{
   if(j!==correct){feedback.textContent=wrong;b.disabled=true;return}
   feedback.textContent=right;progress.value=i+1;
   buttons.forEach(x=>x.remove());go.hidden=false;go.focus({preventScroll:true});
   feedback.scrollIntoView({block:'nearest'})
  }));
  const go=btn('Continuar',next,'gold');go.hidden=true
 }
 if(i)btn('Voltar',()=>{TUTP--;render()},'quiet');
 btn('Pular tutorial',finish,'quiet');
}

// Ecos dos Titãs. Battle state lives on the current match, never on a card definition.
const titanArts={
 F:['Fúria vulcânica','2 de dano ao seu Guardião'],
 I:['Prisão glacial','Congela seu monstro visível mais forte por um turno'],
 L:['Raio bifurcado','1 de dano a até dois dos seus monstros visíveis'],
 S:['Eclipse','Drena 1 de vida do seu Guardião'],
 H:['Alvorada eterna','Cura 3 de vida do chefe'],
 T:['Fortaleza','+2 de defesa ao portador da marca até o próximo turno do chefe'],
 G:['Renovação','Cura 1 do chefe e de cada monstro dele'],
 A:['Correnteza','O chefe compra uma carta se houver espaço']
};
function titanCount(n){return Number.isSafeInteger(n)&&n>=0?n:0}
function titanEarned(){return 2*mr17Progress().frontier+titanCount(PF.crystals19)}
function titanStreak(g,won,first){
 if(g.online||g.guide||g.trial||!g.mrDifficulty||RANK||g.titanReward)return;
 if(won&&g.mrCampaign&&!first)return;
 const n=won?titanCount(PF.chain19)+1:0,bonus=n>0&&n%3===0;
 PF.chain19=n;
 if(bonus)PF.crystals19=titanCount(PF.crystals19)+1;
 g.titanReward={n,bonus}
}
function titanSave(g,won){
 const chain=PF.chain19,crystals=PF.crystals19;
 titanStreak(g,won,true);
 if(!pfSave()){
  PF.chain19=chain;PF.crystals19=crystals;g.titanReward=null;g.titanSaveError=true
 }
}
function titanResult(g){
 if(g.titanSaveError)return '<p>Não foi possível salvar a sequência neste navegador.</p>';
 const r=g.titanReward;
 if(!r)return '';
 return '<p class="t19-result">'+(r.bonus?'✦ +1 fragmento de forja · '+r.n+' vitórias seguidas':r.n?'Série de vitórias · '+r.n+' · Faltam '+(3-r.n%3)+' para +1 fragmento':'Sequência reiniciada · seus fragmentos foram mantidos')+'</p>'
}
// The same pairing rules and cap apply to both seats. No sort or mutation during previews.
function titanMatch(p,c,skip){
 if(!G||!G.mrDifficulty||G.guide||G.online||p.linkTurn===G.tc||c.t!=='m'||c.c===3||c.c===0)return null;
 return p.f.find(m=>m!==skip&&m.hp>0&&!m.dead&&(c.c>=4?C[m.id].c>=1&&C[m.id].c<=2:C[m.id].c>=4))
}
function titanPair(i,m,id){
 if(!m||m.id!==id||m.dead||m.hp<=0)return;
 const p=G.p[i],c=C[id],other=titanMatch(p,c,m);
 if(!other)return;
 p.linkTurn=G.tc;
 other.gb++;m.gb++;
 healCard22(i,1,'Baluarte +1 de defesa à dupla · Sopro vital');
 for(const unit of [m,other])unit.link19=G.tc;
 G.link19={i,tc:G.tc,label:'Baluarte +1 de defesa à dupla · Sopro vital +1 LP (até o limite)'};
 mrCineEvent('skill',i,other,c.e)
}
function titanHint(c,m,context){
 if(c.t!=='m'||c.c===3||c.c===0)return '';
 const rule='Baluarte + Sopro vital · Ao juntar custo 1 ou 2 com custo 4 ou mais, em qualquer ordem, ambos ganham +1 de defesa até o início do seu próximo turno ou rodada e o Guardião recupera 1 LP até o limite.';
 const now=!m&&context?.kind==='battle'&&G.t===0&&titanMatch(G.p[0],c);
 return ' '+(m?.link19!=null&&m.gb>0&&m.link19===G.p.find(p=>p.f.includes(m))?.linkTurn?'✦ Dupla ativada! ':now?'✦ Par em campo! ':'')+rule+' Uma dupla por turno.'
}
function titanStage(key){return campaignStage(REALMS.findIndex(r=>r[0]===ascBook[key][4].e)*3+2)}
function titanTraining(stage){
 G.titanDemo=stage;G.mrStyle=stage.style;G.mrDifficulty='normal';
 const id='mr16'+stage.el.toLowerCase()+'m';
 const foe=mk(id+'1');foe.sleep=false;G.p[1].f=[foe];
 G.p[0].hand.splice(0,4,id+'0',id+'1',id.slice(0,-1)+'chm',id.slice(0,-1)+'rai');
 // Teach the interrupt with the same threshold as campaign bosses.
 titanPhase()
}
function titanPhase(){
 const s=G.titanDemo||G.mrCampaign;
 if(s?.tier!==2||G.titan19||G.online||G.guide||G.p[1].hp>20||G.p[1].hp<=0||G.p[0].hp<=0)return;
 G.titan19={stage:s,state:'rising'};
 const card=ascBook[s.guardian][4];mr14Reveal(card.id,1,'Titã')
}
function titanTurn(i){
 const phase=G.titan19;
 if(!phase||G.over||G.p.some(p=>p.hp<=0||p.out))return;
 const boss=G.p[1],player=G.p[0];
 if(i===0&&phase.state==='rising'){
  const target=strongest(boss.f.filter(m=>m.hp>0&&!m.veil));
  phase.state=target?'armed':'blocked';
  if(target)target.seal19=true;
  return
 }
 if(i!==1||phase.state!=='armed')return;
 const m=boss.f.find(x=>x.seal19&&x.hp>0);
 if(!m){phase.state='blocked';return}
 delete m.seal19;
 phase.state='spent';
 const visible=player.f.filter(a=>a.hp>0&&!a.veil).sort((a,b)=>atk(b)-atk(a));
 const you={s:0,m:null},me={s:1,m:null};
 switch(phase.stage.el){
  case 'F':hit(you,2);break;
  case 'I':if(visible.length)visible[0].frozen=1;break;
  case 'L':for(const a of visible.slice(0,2))hit({s:0,m:a},1);break;
  case 'S':hit(you,1);heal(me,1);break;
  case 'H':heal(me,3);break;
  case 'T':m.gb+=2;break;
  case 'G':heal(me,1);for(const a of boss.f)if(a.hp>0)heal({s:1,m:a},1);break;
  case 'A':if(boss.hand.length<8&&boss.deck.length)draw(boss,1);break;
 }
 mrCineEvent('skill',1,m,phase.stage.el)
}

// Bake faceted plates into one mesh per moving attachment, with flat normals.
function titanInlay(T,parent,draw){
 const xyz=[],rgb=[];
 function blade(x,y,z,dx,dy,dz,w,col){
  const a=new T.Vector3(x,y,z),d=new T.Vector3(dx,dy,dz),b=a.clone().add(d);
  const cross=new T.Vector3(Math.abs(d.y)>.85*d.length()?1:0,Math.abs(d.y)>.85*d.length()?0:1,0);
  const u=d.clone().cross(cross).normalize().multiplyScalar(w),v=d.clone().cross(u).normalize().multiplyScalar(w*.58);
  const mid=a.clone().lerp(b,.35),edge=[u,v,u.clone().negate(),v.clone().negate()].map(p=>p.add(mid));
  const color=new T.Color(col);
  for(let k=0;k<4;k++){
   const e=edge[k],f=edge[(k+1)%4];
   for(const pt of [a,f,e,b,e,f]){
    xyz.push(pt.x,pt.y,pt.z);const t=pt===a?.44:pt===b?1.18:.84;
    rgb.push(color.r*t,color.g*t,color.b*t)
   }
  }
 }
 draw(blade);if(!xyz.length)return;
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
 geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));geo.computeVertexNormals();
 const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.44,metalness:.36}));
 parent.add(mesh);return mesh
}
function titanSculpt(T,body,heads,kind,armor,eyes,hide){
 const accent=eyes.color.getHex(),ink=hide.color.getHex(),trim=armor.color.getHex();
 const wing=['falcon','griffin'].includes(kind),sea=['serpent','leviathan'].includes(kind);
 const stone=['ent','colossus','scarab'].includes(kind),dragon=['hydra','dragon','wyvern'].includes(kind);
 for(const head of heads)titanInlay(T,head,blade=>{
  for(const s of [-1,1]){
   blade(0,.06,.26,s*.28,.09,-.15,.05,ink);
   if(wing)for(let j=0;j<3;j++)blade(s*.06,.11,.11,s*(.1+j*.06),.25-j*.06,-.46,.071,j===1?ink:trim);
   else if(sea)for(let j=0;j<4;j++)blade(s*.15,.06-j*.04,0,s*(.28+j*.032),.35-j*.18,-.17,.092,j%2?trim:accent);
   else if(stone)blade(s*.12,-.04,.16,s*.24,.42,-.19,.129,accent);
   else if(dragon)blade(s*.12,.09,.04,s*.3,.39,-.45,.11,ink);
   else{
    blade(s*.12,.08,.04,s*.17,kind==='lynx'?.51:.33,-.1,.12,ink);
    blade(s*.17,-.01,.18,s*.22,-.18,-.21,.1,accent)
   }
  }
  blade(0,.03,.275,0,.27,-.16,.063,accent)
 });
 titanInlay(T,body,blade=>{
  for(const s of [-1,1]){
   if(stone)for(let i=0;i<3;i++)blade(s*.3,kind==='scarab'?.55:1.12,-.03*i,s*(.26+i*.11),.47-i*.11,-.22,.16,i===1?accent:trim);
   else if(sea)for(let i=0;i<6;i++)blade(s*.1,.7-i*.06,.36-i*.18,s*.47,.16,-.4,.095,i%2?trim:accent);
   else for(let i=0;i<4;i++)blade(s*.23,wing?.96:.86,.38-i*.17,s*(.32-i*.04),.17-i*.05,-.35,.111,i===0?accent:trim)
  }
 })
}
function titanCrest(g,c){
 const idx=ascKeys.indexOf(c.guardian),light=MR_CINE_COLORS[c.e];
 const crown=titanInlay(THREE,g,blade=>{
  for(let j=0;j<9;j++){
   const a=(j-4)*.355,s=Math.sin(a),v=Math.cos(a);
   const l=j===4?.98:j%2?.52:.73;
   blade(.38*s,1.04+.38*v,-.47,l*s,l*v,-.23,.102,j%2?light:0xf8c05f)
  }
  for(let i=0;i<12;i++){
   const a=i*Math.PI/6,s=Math.sin(a),v=Math.cos(a);
   blade(.83*s,.09,.83*v,.11*s,i%2?.14:.32,.11*v,.062,i%2?light:0xffdc89)
  }
 });
 crown.name='Coroa de '+c.n;
 const prev=g.userData.anim;
 g.userData.anim=(t,l)=>{prev(t,l);crown.position.y=.034*Math.sin(2*t+idx);crown.rotation.y=.09*Math.sin(t+idx)}
}
const titanWeather={F:'Brasas',I:'Nevasca',L:'Tempestade',S:'Eclipse',G:'Folhas',H:'Aurora',T:'Areia',A:'Chuva'};
function titanTint(el,e){
 el.style.setProperty('--tint19',MR_CINE_COLORS[e]||'#fedc91');el.dataset.sky=e
}
function titanReveal(el,c,side){
 const boss=side&&G.titan19?.state==='rising'&&G.titan19.stage.guardian===c.guardian;
 if(boss)el.querySelector('small').textContent='Fase II · '+titanArts[c.e][0];
 el.classList.add('t19-cine');titanTint(el,c.e);
 const seal=document.createElement('i');seal.className='t19-sigil';el.prepend(seal);
 el.style.setProperty('--crest19',String(ascKeys.indexOf(c.guardian)*15)+'deg');
 el.style.setProperty('--scene19','url('+MR17_REALM_ART[c.e]+')')
}
function titanGuide(main,key){
 const s=titanStage(key),test=document.createElement('button');
 test.className='t19-demo';test.style.setProperty('--scene19','url('+MR17_REALM_ART[s.el]+')');
 test.innerHTML='<img alt="" src="'+ascBook[s.guardian][4].art+'"><span><small>ECOS DOS TITÃS　/　TREINO</small>Enfrentar '+s.title.split(',')[0]+' · Fase II</span><b>›</b>';
 test.onclick=()=>ascQuick(key,true);main.append(test);titanRules(main);
}
function titanRules(main){
 const n=document.createElement('div');n.className='t19-rules';
 n.innerHTML='<strong>Duplas</strong> · Uma por turno, em qualquer reino.<br><b>1–2 → 4+</b> de essência · +1 de defesa à dupla até seu próximo turno.<br><b>4+ → 1–2</b> · Recupera 1 de vida do Guardião.<hr>✦ Série de vitórias · '+titanCount(PF.chain19)+'　·　+1 fragmento a cada 3.<br>Treinos e vitórias em fases repetidas não contam.';
 main.append(n)
}
function titanMark(b,m){
 if(m.link19!=null&&m.link19===G.tc)b.classList.add('t19-pair');
 if(!m.seal19)return;
 const tag=document.createElement('i');tag.className='t19-seal';tag.textContent='◆';b.append(tag);
 b.classList.add('t19-target');b.setAttribute('aria-label',b.getAttribute('aria-label')+', marca do titã')
}
function titanArena(board,heading){
 if(!board)return;
 const boss=G.titan19,stage=boss?.stage||G.mrCampaign,surface=board.querySelector('.sw');
 const element=G.land?ascDeck(G.land.i)[3].e:stage?.el||ascDeck(0)[4].e;
 const storm=!!boss||!!G.land||G.tc%8>=4;
 if(surface){
  titanTint(surface,element);
  surface.classList.toggle('t19-storm',storm);
  surface.classList.toggle('t19-duel',!!boss);
  if(PF.efx!==0&&!G.over&&!PAUSE&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
   const layer=document.createElement('div');layer.className='t19-weather';layer.setAttribute('aria-hidden','true');
   const count=mrPerfQuality()===0?5:storm?18:10;
   for(let j=0;j<count;j++){
    const mote=document.createElement('i');
    mote.style.left=(j*61+13)%101+'%';mote.style.animationDelay=-(j*.79+G.tc*.17)+'s';
    mote.style.animationDuration=((storm?2.1:3.6)+j%4*.65)*(element==='A'||element==='L'?.34:1)+'s';
    layer.append(mote)
   }
   surface.append(layer)
  }
 }
 const tag=board.querySelector('.wake-title small');
 if(tag)tag.append(' · '+(boss?'FASE II':titanWeather[element].toUpperCase()));
 const note=board.querySelector('.asc-note'),link=G.link19;
 let text='';
 if(boss){
  titanAvatar(TH,boss);
  const s=boss.stage,hero=ascBook[s.guardian][4],target=G.p[1].f.find(m=>m.seal19);
  const av=board.querySelector('.rowa .av');
  if(av)av.style.backgroundImage='url('+hero.art+')';
  const label=board.querySelector('.rowa .lp small');
  if(label)label.textContent=hero.n.split(',')[0]+' II';
  const title=board.querySelector('.wake-title b');if(title)title.textContent=titanArts[s.el][0];
  const effect=titanArts[s.el][1];
  text=boss.state==='armed'&&target?'◆ Elimine '+C[target.id].n+' neste turno ou o chefe ativa '+titanArts[s.el][0]+' · '+effect+'.':boss.state==='rising'?'Fase II · No seu próximo turno, elimine o alvo dourado.':boss.state==='spent'?'Fase II · '+titanArts[s.el][0]+' ativada':'Fase II · Poder interrompido';
 }else if(stage?.tier===2)text='Aos 20 de vida, o chefe assume a forma de Titã.';
 if(link&&link.tc===G.tc){
  const bar=board.querySelector('.asc-bar span');
  if(bar&&!link.i)bar.textContent=link.label.startsWith('Baluarte')?'✦ Defesa +1':'✦ Vida +1';
  if(!text)text=(link.i?'Rival · ':'✦ ')+link.label
 }
 if(text){
  const n=note||document.createElement('span');n.className='asc-note t19-notice';
  n.textContent=(note&&G.p[0].f.some(m=>m.ember)?note.textContent+' · ':'')+text;
  if(!note)heading.after(n)
 }
 for(const [j,card] of [...board.querySelectorAll('.hand .fc[data-k="h"]')].entries()){
  const c=C[G.p[0].hand[j]];
  if(c&&G.t===0&&c.c<=G.p[0].ess&&G.p[0].f.length<4&&titanMatch(G.p[0],c))card.classList.add('t19-ready')
 }
}
function titanAvatar(T,phase){
 const g=T?.gd?.[1];
 if(!g||g.userData.titan19||mrPerfQuality()===0)return;
 const model=wakeChampion(ascBook[phase.stage.guardian][4]);
 model.scale.setScalar(1.32);g.userData.in.visible=false;
 g.userData.titan19=model;g.add(model);g.visible=true
}
function titanRelease(T){
 const g=T?.gd?.[1],model=g?.userData.titan19;
 if(!model)return;
 g.remove(model);delete g.userData.titan19;g.visible=false;g.userData.in.visible=true;
 mrPerfDispose([model])
}

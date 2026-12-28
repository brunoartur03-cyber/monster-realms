// Despertar dos Reinos. One entrance effect per Ancestral, paid via ascUse.
const wakePowers={
 m:['Manto astral','O outro aliado visível com menos vida ganha véu e 1 de defesa até seu próximo turno. Sem alvo, protege Nyxar.'],
 o:['Augúrio','Compra 1 carta se restar no máximo 1 na mão e houver carta no baralho.'],
 f:['Coroa de brasas','Causa 2 de dano ao Guardião adversário.'],
 i:['Geada polar','O inimigo visível de maior ataque perde 1 de ataque no próximo turno, até o mínimo de zero.'],
 h:['Alvorada','Recupera 3 de vida do seu Guardião.'],
 v:['Presa de jade','Causa 1 de dano ao inimigo visível com menos vida. Sem alvo, atinge o Guardião.'],
 b:['Raízes vivas','Concede 1 de defesa aos outros aliados até seu próximo turno.'],
 w:['Maré vital','Cura 1 de vida do seu Guardião e de cada outro aliado.'],
 r:['Bastião','Torg recebe 2 de defesa até seu próximo turno.'],
 z:['Voo solar','O outro aliado pronto de maior ataque ganha 1 de ataque neste turno. Sem alvo, cura 2 do Guardião.'],
 l:['Arco voltaico','Causa 1 de dano ao Guardião adversário e recupera 1 do seu.']
};
function wakeResolve(i,m){
 if(!m||m.dead||m.hp<=0||!C[m.id].asc||m.awakened)return;
 const key=C[m.id].guardian,p=G.p[i],allies=p.f.filter(a=>a!==m&&a.hp>0);
 const foes=G.p[1-i].f.filter(a=>a.hp>0&&!a.veil);
 const weak=a=>a.slice().sort((x,y)=>x.hp-y.hp)[0];
 const strong=a=>a.slice().sort((x,y)=>atk(y)-atk(x))[0];
 const foe={s:1-i,m:null},me={s:i,m:null};
 m.awakened=true;
 switch(key){
  case 'm': {const a=weak(allies.filter(a=>!a.veil))||m;a.veil=1;a.gb++;break}
  case 'o': if(p.hand.length<=1&&p.deck.length)draw(p,1);break;
  case 'f': hit(foe,2);break;
  case 'i': {const a=strong(foes);if(a){a.wakeFrost=Math.min(1,atk(a));a.ab=(a.ab||0)-a.wakeFrost}break}
  case 'h': heal(me,3);break;
  case 'v': hit({s:1-i,m:weak(foes)||null},1);break;
  case 'b': for(const a of allies)a.gb++;break;
  case 'w': heal(me,1);for(const a of allies)heal({s:i,m:a},1);break;
  case 'r': m.gb+=2;break;
  case 'z': {const a=strong(allies.filter(a=>ready(a)&&!a.def&&!a.stuck));if(a){a.wakeSun=1;a.ab=(a.ab||0)+1}else heal(me,2);break}
  case 'l': hit(foe,1);heal(me,1);break;
 }
}
function wakeExpire(i){
 // Clear the departing side's modifiers at the next change of turn.
 for(const m of G.p[1-i].f){
  if(m.wakeFrost){m.ab+=m.wakeFrost;delete m.wakeFrost}
  if(m.wakeSun){m.ab-=m.wakeSun;delete m.wakeSun}
 }
}
function wakeVeteran(g){return g.mrDifficulty==='hard'&&g.mrTower&&!g.guide&&!g.online}
function wakeThreat(m,t,e){
 const d=ascReact(1,m,{m:t},mr151CombatDamage(m,t),false);
 const cd=mrAiCounterDamage(m,t,d>=t.hp)+(G.p[0].rites?.trap===1?2:0);
 return mrHardAttackScore(m,t,d,cd,e);
}

// A single texture on the arena's existing floor mesh. No work on animation frames.
function wakeFloor(c){
 const x=c.getContext('2d'),pi=Math.PI,tau=pi*2;
 x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,c.width,c.height);
 x.translate(256,256);
 function circle(r,stroke,width=1,fill){
  x.beginPath();x.arc(0,0,r,0,tau);
  if(fill){x.fillStyle=fill;x.fill()}x.strokeStyle=stroke;x.lineWidth=width;x.stroke();
 }
 function gem(r,w,h,col){
  x.beginPath();x.moveTo(r-h,0);x.lineTo(r,w);x.lineTo(r+h,0);x.lineTo(r,-w);
  x.closePath();x.fillStyle=col;x.fill()
 }
 function radial(r,a,b){
  const g=x.createRadialGradient(0,0,0,0,0,r);g.addColorStop(0,a);g.addColorStop(1,b);return g;
 }
 const gold='#f6cb81',dim='#ac884e',base='#0a1223';
 circle(253,dim,3,radial(252,'#31406a',base));
 for(const r of [248,242,218,213,189,170,153,63,59])circle(r,r===218?gold:'#8c856d',r>210?1.6:.7);
 for(let j=0;j<96;j++){
  x.rotate(tau/96);
  gem(230,j%4?1.3:4.5,j%4?5:11,j%4?dim:gold);
  if(j%8===0){gem(95,11,90,'#838bbb44');gem(95,8,86,'#131e36')}
 }
 for(const sign of [-1,1]){
  const col=sign===1?'#65dbff':'#ff937a';
  for(let i=0;i<4;i++){
   x.save();x.translate((i-1.5)*2.7*256/8.2,sign*3.2*256/8.2);
   circle(39,'#070a14',3,radial(40,'#060e21','#293345'));
   circle(37,dim);circle(32,col,1.8,radial(32,base,col+'50'));circle(28,'#ffffff44');
   for(let j=0;j<8;j++){x.rotate(pi/4);gem(34,3,5,gold)}
   x.restore()
  }
 }
 circle(55,dim,1.5,base);circle(50,gold);circle(38,dim,1,radial(37,'#794ea6',base));
 for(let j=0;j<16;j++){x.rotate(pi/8);gem(21,j%2?3:5,j%2?12:25,j%2?dim:gold)}
 circle(13,gold,2,radial(13,'#f7fcff','#399ee4'));
}
function wakeChampion(c){
 const form={m:'wolf',o:'falcon',f:'dragon',i:'lynx',h:'lion',v:'serpent',b:'stag',w:'leviathan',r:'colossus',z:'griffin',l:'wyvern'};
 const g=creatureModel(THREE,form[c.guardian],c.e,true);
 // A darker coat and gilded armor keep the champion legible in the front row.
 const visited=new Set();
 g.traverse(part=>{
  const mat=part.material;
  if(!mat?.isMeshStandardMaterial||visited.has(mat))return;
  visited.add(mat);
  if(mat.emissiveIntensity===.08)mat.color.multiplyScalar(.36);
  else if(mat.emissiveIntensity<.3){mat.color.setHex(0xd6ac56);mat.metalness=.48}
 });
 g.userData.sc=1.08;g.userData.dh=3.2;
 const ring=new THREE.Mesh(new THREE.TorusGeometry(.88,.025,5,36),new THREE.MeshBasicMaterial({color:0xffdd82}));
 ring.position.y=.1;ring.rotation.x=Math.PI/2;g.add(ring);
 const crown=new THREE.Mesh(new THREE.OctahedronGeometry(.145),new THREE.MeshBasicMaterial({color:0xffdb71}));
 crown.position.y=2.04;crown.scale.y=1.6;g.add(crown);
 const animate=g.userData.anim;
 g.userData.anim=(t,l)=>{animate(t,l);crown.rotation.y=t*1.4;crown.position.y=2.08+Math.sin(t*2)*.055};
 return g
}
function wakeArena(board){
 if(!board)return;
 const key=G.quick||CHR,e=G.land?ascDeck(G.land.i)[3].e:G.mrCampaign?.el||ascBook[key][4].e;
 const tint=EC[e]?.[0]||'#efcd82',realm=REALMS.find(r=>r[0]===e);
 board.style.setProperty('--wake-tint',tint);
 board.style.setProperty('--realm-bg','url('+MR17_REALM_ART[e]+')');
 const title=document.createElement('div');title.className='wake-title';
 const chapter=document.createElement('small');chapter.textContent=G.trial?'TREINO':G.mrTower?'TORRE · '+(TOW.i+1):G.mrCampaign?'CAMPANHA':'DUELO';
 const label=document.createElement('b');label.textContent=G.land?ascDeck(G.land.i)[3].n:realm?.[2]||'Arena ancestral';
 title.append(chapter,label);board.querySelector('.rowa')?.append(title);
 const stage=board.querySelector('.sw');
 if(stage&&!TH){stage.classList.add('wake-flat');stage.style.backgroundImage='var(--realm-bg)'}
}

function wakeImpact(layer,e,to,age){
 if(!['attack','spell','summon'].includes(e.kind)||mrPerfQuality()<1)return;
 const burst=document.createElement('div');
 burst.className='wake-impact wake-'+e.element+(e.kind==='summon'?' wake-rise':'');
 burst.style.left=to.x+'px';burst.style.top=to.y+'px';
 burst.style.color=MR_CINE_COLORS[e.element];
 burst.style.animationDuration=e.life+'ms';burst.style.animationDelay=(-age)+'ms';
 layer.appendChild(burst);
}

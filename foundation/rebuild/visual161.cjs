'use strict';
const fs=require('node:fs'),path=require('node:path');
// The factory is serialized into the isolated game, and uses only its local
// Three.js runtime. Each model owns its geometries/materials so the existing
// battle lifecycle can dispose them without affecting the other creatures.
function creatureModel(THREE,kind,element,big){
 const g=new THREE.Group(),body=new THREE.Group();g.add(body);
 const palettes={F:[0xb8431d,0xff8d38,0xffdb80],I:[0x3b85a7,0xaeeaff,0xe7ffff],L:[0x58407d,0xffd345,0xfff29d],S:[0x302041,0x9a54d3,0xe1aaff],H:[0xb08b39,0xffe1a1,0xfffbe1],G:[0x3e6535,0x91cb5b,0xe1ff9b],A:[0x175e8e,0x48cae7,0xb3f8ff],T:[0x745138,0xc79b64,0xfce1b1],N:[0x54566c,0xa8b0c4,0xe5eafa]};
 const [dark,light,glow]=palettes[element]||palettes.N;
 const mat=(color,emissive=0)=>new THREE.MeshStandardMaterial({color,roughness:.66,metalness:.17,emissive:color,emissiveIntensity:emissive,flatShading:true});
 const hide=mat(dark,.08),armor=mat(light,.14),eyes=mat(glow,.85);
 const put=(p,geometry,material,x,y,z)=>{const m=new THREE.Mesh(geometry,material);m.position.set(x,y,z);p.add(m);return m};
 const ell=(p,x,y,z,sx,sy,sz,m=hide)=>{const a=put(p,new THREE.SphereGeometry(1,10,7),m,x,y,z);a.scale.set(sx,sy,sz);return a};
 const rock=(p,x,y,z,sx,sy,sz,m=armor)=>{const a=put(p,new THREE.IcosahedronGeometry(1,0),m,x,y,z);a.scale.set(sx,sy,sz);return a};
 const box=(p,x,y,z,sx,sy,sz,m=hide)=>put(p,new THREE.BoxGeometry(sx,sy,sz),m,x,y,z);
 const cone=(p,x,y,z,r,h,m=armor,rx=0,rz=0)=>{const a=put(p,new THREE.ConeGeometry(r,h,6),m,x,y,z);a.rotation.set(rx,0,rz);return a};
 const join=(p,a,b,r1,r2,m=hide)=>{const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),v=B.clone().sub(A);const n=put(p,new THREE.CylinderGeometry(r2,r1,v.length(),6),m,0,0,0);n.position.copy(A.addScaledVector(v,.5));n.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize());return n};
 const pivot=(x,y,z,p=body)=>{const n=new THREE.Group();n.position.set(x,y,z);p.add(n);return n};
 const limbs=[],wings=[],tails=[],heads=[];
 const eyePair=(p,x,y,z)=>{ell(p,-x,y,z,.042,.042,.037,eyes);ell(p,x,y,z,.042,.042,.037,eyes)};
 function head(x,y,z,scale=1,profile='beast'){
  const h=pivot(x,y,z);h.scale.setScalar(scale);heads.push(h);ell(h,0,0,0,.26,.23,.28,armor);
  if(profile==='bird'){cone(h,0,-.02,.31,.12,.3,eyes,Math.PI/2);eyePair(h,.15,.08,.19)}
  else{ell(h,0,-.07,.25,.17,.12,.21,hide);eyePair(h,.17,.055,.23);ell(h,0,-.02,.43,.085,.055,.035,armor)}
  return h;
 }
 function legs(tall=false,wide=.28,two=false){
  for(const side of [-1,1])for(const z of (two?[-.44]:[-.44,.43])){
   const p=pivot(side*wide,tall?.75:.55,z);limbs.push(p);
   join(p,[0,0,0],[side*.035,-(tall?.4:.28),.03],.12,.09);
   join(p,[side*.035,-(tall?.4:.28),.03],[0,-(tall?.69:.49),.1],.09,.065,armor);
   ell(p,0,-(tall?.68:.48),.13,.13,.07,.19,hide);
  }
 }
 function tail(length=5,thick=.19,up=.15){
  const p=pivot(0,.57,-.57);tails.push(p);
  for(let i=0;i<length;i++){const f=i/length;ell(p,0,up*Math.sin(i*.5),-.18-i*.17,thick*(1-f*.7),thick*(1-f*.6),.2, i%2?armor:hide)}
  return p;
 }
 function wingPair(feather=false,y=1.03){
  for(const side of [-1,1]){
   const p=pivot(side*.35,y,-.04);wings.push([p,side]);const sh=new THREE.Shape();sh.moveTo(0,0);sh.lineTo(side*.58,.24);sh.lineTo(side*1.02,.05);sh.lineTo(side*.9,-.29);sh.lineTo(side*.58,-.12);sh.lineTo(side*.45,-.43);sh.lineTo(0,-.22);
   const wm=mat(light,.12);wm.side=THREE.DoubleSide;const panel=put(p,new THREE.ShapeGeometry(sh),wm,0,0,0);panel.rotation.x=-Math.PI/2;
   join(p,[0,0,0],[side*.95,0,-.03],.052,.028,hide);
   if(feather)for(let k=0;k<4;k++){const q=ell(p,side*(.36+k*.14),-.015,-.19-k*.025,.09,.038,.31,armor);q.rotation.y=side*.4}
   else for(let k=1;k<4;k++)join(p,[0,0,0],[side*(.22+k*.19),0,.25-k*.04],.026,.015,hide);
  }
 }
 if(['fox','lynx','panther','wolf','stag','lion','dragon','wyvern','griffin','hydra'].includes(kind)){
  const tall=kind==='stag',bird=kind==='griffin',dragon=['dragon','wyvern','hydra'].includes(kind);
  ell(body,0,tall?.79:.64,0,.38,tall?.31:.34,.67,hide);ell(body,0,tall?.84:.69,.26,.35,.35,.4,armor);
  legs(tall,dragon?.33:.27,kind==='wyvern');tail(kind==='fox'?6:dragon?7:kind==='panther'?6:4,kind==='fox'?.26:kind==='panther'?.115:.16);
  if(kind==='hydra'){
   for(const side of [-1,0,1]){join(body,[side*.14,.8,.33],[side*.42,1.28,.65],.16,.11,armor);const h=head(side*.42,1.38,.72,.73);cone(h,-.12,.23,-.03,.055,.27,eyes,0,.2);cone(h,.12,.23,-.03,.055,.27,eyes,0,-.2)}
   for(let k=0;k<5;k++)rock(body,0,.94,-.37+k*.17,.13,.23,.12);
  }else{
   const h=head(0,tall?1.27:dragon?1.12:.98,.58,dragon?1.03:.94,bird?'bird':'beast');
   if(tall){join(body,[0,.8,.3],[0,1.23,.52],.18,.13,hide);for(const s of [-1,1]){join(h,[s*.16,.16,-.03],[s*.28,.61,-.11],.055,.025,eyes);join(h,[s*.23,.35,-.07],[s*.46,.49,-.08],.039,.013,eyes);join(h,[s*.25,.47,-.1],[s*.14,.7,-.14],.03,.012,eyes)}}
   else if(dragon){for(const s of [-1,1])cone(h,s*.16,.22,-.03,.065,.33,eyes,-.25,s*.25);for(let k=0;k<5;k++)cone(body,0,.97,-.4+k*.19,.105,.29,armor,-.3);wingPair(false,.98)}
   else if(bird||kind==='lion'){if(kind==='lion')for(let k=0;k<9;k++){const a=k/9*Math.PI*2;ell(h,Math.cos(a)*.25,Math.sin(a)*.25,-.02,.13,.16,.11,hide)}else for(const s of [-1,1])cone(h,s*.13,.2,-.03,.065,.23,armor,.35,s*.22);wingPair(true,.97)}
   else{if(kind==='wolf'){ell(h,0,-.06,.31,.16,.1,.27,hide);for(const s of [-1,1])for(let k=0;k<3;k++)cone(body,s*.29,.76+k*.08,.43-k*.19,.1,.25,armor,-.5,s*.45)}if(kind==='panther'){ell(body,0,.57,-.38,.31,.24,.5,hide);for(const s of [-1,1])ell(h,s*.19,.18,0,.11,.09,.08,hide)}for(const s of [-1,1])cone(h,s*.16,.21,-.03,kind==='lynx'?.09:.105,kind==='lynx'?.34:.24,armor,-.1,s*.22);if(kind==='lynx')for(const s of [-1,1])cone(h,s*.21,.42,-.05,.035,.14,eyes,0,s*.18)}
  }
 }else if(kind==='falcon'){
  ell(body,0,.93,0,.28,.39,.42,hide);head(0,1.26,.25,.85,'bird');wingPair(true,1.04);tail(3,.12,.02);
  for(const s of [-1,1]){join(body,[s*.13,.7,.06],[s*.15,.26,.18],.065,.045,armor);cone(body,s*.15,.22,.25,.07,.18,eyes,1.2)}
 }else if(kind==='serpent'||kind==='leviathan'){
  const p=pivot(0,.25,-.05);tails.push(p);
  for(let i=0;i<9;i++){const r=.29-i*.018, x=Math.sin(i*.75)*.37,z=.55-i*.19,y=.29+Math.max(0,3-i)*.19;ell(p,x,y,z,r,r,.26,i%2?armor:hide);if(kind==='leviathan')cone(p,x,y+r,z,.1,.24,eyes,-.3)}
  const h=head(0,1.22,.6,kind==='leviathan'?1.05:.87);for(const s of [-1,1])cone(h,s*.24,.12,-.01,.07,.3,armor,0,-s*.8);if(kind==='leviathan')wingPair(false,.75);
 }else if(kind==='scarab'){
  ell(body,0,.46,-.14,.44,.34,.61,armor);ell(body,0,.41,.35,.32,.26,.3,hide);const h=head(0,.44,.57,.7);
  for(const s of [-1,1]){cone(h,s*.16,-.02,.29,.075,.28,eyes,Math.PI/2,-s*.18);for(let j=0;j<3;j++){const z=-.43+j*.36,p=pivot(s*.3,.41,z);limbs.push(p);join(p,[0,0,0],[s*.36,.05,-.03],.067,.045);join(p,[s*.36,.05,-.03],[s*.54,-.36,.06],.045,.025,armor)}}
  for(let i=0;i<4;i++)rock(body,0,.73,-.49+i*.23,.12,.12,.15,hide);
 }else{ // Ent and mineral colossus: chunky animated humanoid silhouettes.
  const tree=kind==='ent';
  rock(body,0,.92,0,.48,.54,.34,hide);rock(body,0,1.02,.27,.25,.27,.12,eyes);
  const h=pivot(0,1.5,.06);heads.push(h);rock(h,0,0,0,.28,.3,.24,armor);eyePair(h,.12,.015,.18);
  for(const s of [-1,1]){
   const p=pivot(s*.48,1.12,0);limbs.push(p);rock(p,0,-.17,0,.23,.29,.24,hide);rock(p,s*.02,-.48,.02,.26,.27,.25,armor);
   join(body,[s*.22,.61,0],[s*.26,.19,0],.18,.19,hide);rock(body,s*.27,.14,.09,.22,.18,.3,armor);
   if(tree){join(h,[s*.12,.13,0],[s*.37,.47,0],.075,.036,hide);ell(h,s*.29,.42,0,.26,.17,.17,armor);rock(body,s*.25,1.25,-.04,.22,.18,.19,armor)}
   else{rock(body,s*.3,1.29,-.05,.19,.27,.2,armor);rock(p,s*.04,-.29,.19,.12,.22,.11,eyes)}
  }
 }
 const shadow=new THREE.Mesh(new THREE.CircleGeometry(.65,16),new THREE.MeshBasicMaterial({color:0,transparent:true,opacity:.28,depthWrite:false}));shadow.rotation.x=-Math.PI/2;shadow.position.y=.018;g.add(shadow);
 g.userData.sc=big?1:.91;g.userData.dh=big?2.6:2.15;g.userData.mr161Model=kind;
 g.userData.anim=(t,L)=>{
  body.position.y=(kind==='falcon'?.12:0)+Math.sin(t*2.2)*.025;
  heads.forEach((p,i)=>{p.rotation.x=Math.sin(t*2+i)*.06+L*.18;p.rotation.y=Math.sin(t*1.4+i)*.07});
  limbs.forEach((p,i)=>{p.rotation.x=Math.sin(t*3+i*2)*(.045+.18*L)-L*.12});
  wings.forEach(([p,s],i)=>{p.rotation.z=s*(.18+Math.sin(t*(3+L*3)+i*.3)*(.24+L*.12))});
  tails.forEach((p,i)=>{p.rotation.y=Math.sin(t*2.2+i)*.19;p.rotation.x=Math.sin(t*1.6)*.07});
 };
 return g;
}
function patchVisual(html){
 const once=(a,b)=>{const i=html.indexOf(a);if(i<0||html.indexOf(a,i+a.length)>=0)throw Error('Visual 16.1 marker: '+a.slice(0,100));html=html.slice(0,i)+b+html.slice(i+a.length)};
 const range=(a,b,value)=>{const i=html.indexOf(a),j=html.indexOf(b,i+a.length);if(i<0||j<0||html.indexOf(a,i+a.length)>=0)throw Error('Visual 16.1 block: '+a);html=html.slice(0,i)+value+html.slice(j)};
 const spellArt=Object.assign({},...Array.from({length:4},(_,i)=>JSON.parse(fs.readFileSync(path.join(__dirname,'spell161-art-'+i+'.json'),'utf8'))));
 const map={F:['fox','dragon'],I:['lynx','wyvern'],L:['falcon','griffin'],S:['panther','hydra'],H:['stag','lion'],G:['wolf','ent'],A:['serpent','leviathan'],T:['scarab','colossus']};
 once('function mr14ArtURL(id){',`const MR161_SPELL_ART=${JSON.stringify(spellArt)};
 const MR161_MODELS=${JSON.stringify(map)};
 const mr161Valid=d=>typeof d?.u==='string'&&d.u.length>6&&d.u!=='data:,'&&d.u!=='data:;'&&!d.u.startsWith('data:,');
 function mr161Sprite(id,view){const d=SPV[id]?.[view]||(view==='f'?SPR[id]:null);if(mr161Valid(d))return d;if(view==='f')return [SPR[id],SPV[id]?.f,SPV[id]?.b,SPV[id]?.a,SPV[id]?.k].find(mr161Valid)||null;return null}
 function mr14ArtURL(id){if(MR161_SPELL_ART[id])return MR161_SPELL_ART[id];`);
 once('const a=SPV[id]&&(SPV[id].b||SPV[id].a||SPV[id].k||SPV[id].f)||SPR[id];','const a=[SPV[id]?.b,SPV[id]?.a,SPV[id]?.k,SPV[id]?.f,SPR[id]].find(mr161Valid);');
 once('const TXV={};','const TXV={};');
 range('function vtex(id,v){','function buildSpr(id){',`function vtex(id,v){const k=id+'|'+v;if(TXV[k])return TXV[k];const d=mr161Sprite(id,v);if(!d)return null;const out={r:d.r||1,failed:false};out.t=new THREE.TextureLoader().load(d.u,undefined,undefined,()=>{out.failed=true});return TXV[k]=out}
 function pickT(u){const id=u.m.id,pp=u.lg>0?1-u.lg:0;let T=vtex(id,u.lg>0&&pp>=.12&&pp<=.8?'a':(u.s===0?'b':'f'));if(!T||T.failed||!T.t.image)T=vtex(id,'f');return T}
 `);
 once('const d=SPR[id]||SPV[id].f,c=C[id],g=new THREE.Group();','const chosen=mr161Sprite(id,"f"),d={...chosen,h:chosen.h||SPR[id]?.h||SPV[id]?.f?.h||2.6,r:chosen.r||1},c=C[id],g=new THREE.Group();');
 once('if(!TV||!TV.t.image){s.visible=false;return}s.visible=true;',`if(!TV||TV.failed||!TV.t.image){s.visible=false;if(TV?.failed&&!u.mr161Fallback){u.mr161Fallback=mr161Model(u.m.id);g.add(u.mr161Fallback)}if(u.mr161Fallback)u.mr161Fallback.userData.anim?.(t,Math.min(1,Math.max(0,u.lg)*3));return}s.visible=true;if(u.mr161Fallback){g.remove(u.mr161Fallback);mrPerfDispose([u.mr161Fallback]);u.mr161Fallback=null}`);
 range('function buildX(id){','function setGd(){',`${creatureModel.toString()}
 function mr161Model(id){const c=C[id],pair=MR161_MODELS[c.e]||MR161_MODELS.T,big=c.c>=4,kind=pair[big?1:0];return creatureModel(THREE,kind,c.e,big)}
 function buildX(id){const c=C[id];if(c.mr16&&c.t==='m')return mr161Model(id);if(mr161Sprite(id,'f'))return buildSpr(id);const g=buildHQ(c.md||id);if(g.children.length<=1){mrPerfDispose([g]);return mr161Model(id)}detail(g,c.md||id);g.userData.sc=c.sc||1;return g}
 `);
 // Expose the cinematic only on request, without automatic video download.
 range('const IVID_OK=true;','</script>',String.raw`const IVID_OK=true;
 function mr161Intro(){
  if(document.getElementById('intro'))return;
  const d=document.createElement('div');d.id='intro';d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');d.setAttribute('aria-label','Abertura do Monster Realms');
  const v=document.createElement('video');v.playsInline=true;v.controls=true;v.preload='none';v.style.cssText='position:absolute;inset:0;width:100%;height:100%;object-fit:contain;background:#090715';
  const close=document.createElement('button');close.type='button';close.textContent='Fechar abertura';close.style.cssText='position:absolute;right:16px;top:max(16px,env(safe-area-inset-top));z-index:10;padding:12px;color:white;background:#241b37;border:1px solid #e1cda2;border-radius:9px';
  const end=()=>{v.pause();v.removeAttribute('src');v.load();d.remove();window.OPEN_TRACK=null;document.querySelector('.mr161-intro')?.focus()};
  close.onclick=end;v.addEventListener('ended',end,{once:true});v.addEventListener('error',()=>{v.style.display='none';const note=document.createElement('p');note.textContent='A abertura não é compatível com este navegador.';d.prepend(note)},{once:true});
  d.append(v,close);document.body.append(d);window.OPEN_TRACK=v;v.src=IVID;v.play().catch(()=>{});close.focus();
 }
 document.addEventListener('click',e=>{if(e.target.closest('.mr161-intro'))mr161Intro()});
 document.addEventListener('keydown',e=>{if(e.key==='Escape')document.querySelector('#intro button')?.click()});
 `);
 once('${accHtml()}<div class="mt-c"><div class="mt-i"><b>Dificuldade do duelo solo</b>', '${accHtml()}<div class="mt-c"><div class="mt-i"><b>Abertura cinematográfica</b><small>Opcional, sem download automático.</small></div><button class="mb mr161-intro">Assistir</button></div><div class="mt-c"><div class="mt-i"><b>Dificuldade do duelo solo</b>');
 once("if(cfg&&!hud.querySelector('[data-k=\"soc\"]'))","if(false&&cfg&&!hud.querySelector('[data-k=\"soc\"]'))");
 once("b.className='lrank';b.setAttribute('data-k','rank');","b.className='lrank';b.disabled=true;b.setAttribute('aria-label','Modo online em breve');");
 once('<b>RANQUEADA</b><small>⚔️ PvP ao vivo · 🃏 vs Baralho</small>','<b>ONLINE EM BREVE</b><small>Duelo contra a IA disponível</small>');
 // Collapse hundreds of upgrade buttons into a clear, intentional section.
 once("const host=document.createElement('section');host.id='mr15shop';","const host=document.createElement('details');host.id='mr15shop';");
 once("const title=document.createElement('h3');title.textContent='Aprimoramentos da Torre';","const title=document.createElement('summary');title.textContent='Aprimoramentos da Torre · abrir';");
 once('</head>',`<style>.lrank:disabled{opacity:.8;cursor:default;pointer-events:none}.mr15-shop>summary{cursor:pointer;padding:12px;font-weight:800;color:#ffe2a1}.mr15-shop[open]>summary{border-bottom:1px solid #bca36355;margin-bottom:8px}.mr161-intro{min-width:84px}</style></head>`);
 return html;
}
module.exports={patchVisual,creatureModel};

'use strict';
// Performance Engine 12: presentation/lifecycle only. Never changes duel rules or saves.
function createFrameHub(request,cancel,active,frame){
 let handle=null,generation=0;
 function stop(){generation++;if(handle!==null){cancel(handle);handle=null}}
 function sync(){
  if(!active()){stop();return}
  if(handle!==null)return;
  const token=generation;
  handle=request(ms=>{
   if(token!==generation)return;
   handle=null;if(!active())return;
   try{frame(ms)}finally{if(token===generation)sync()}
  });
 }
 return {sync,stop};
}
function createQualityMonitor(){
 let last=null,slow=0,ema=16.7,cap=3;
 function reset(){last=null;slow=0;ema=16.7}
 function sample(ms,quality,enabled,limit){
  if(!enabled||quality<=0){reset();return false}
  if(last===null){last=ms;return false}
  const elapsed=ms-last;last=ms;
  if(elapsed<=0||elapsed>500){reset();last=ms;return false}
  ema=ema*.90+elapsed*.10;
  const threshold=limit===30?42:30;
  slow=ema>threshold?slow+elapsed:0;
  if(slow<3500)return false;
  cap=Math.max(0,Math.min(cap,quality)-1);reset();return true;
 }
 return {sample,reset,quality:requested=>Math.max(0,Math.min(cap,Number.isInteger(requested)?requested:2))};
}
// Dispose only resources that this retired object owns. Sprite images shared by the
// texture cache and shared particle geometries stay valid for other meshes.
function disposeVisuals(objects,protectedResources=new Set()){
 const resources=new Set();
 for(const root of objects){
  if(!root)continue;
  const visit=o=>{
   if(o.geometry)resources.add(o.geometry);
   for(const mat of Array.isArray(o.material)?o.material:[o.material]){
    if(!mat)continue;resources.add(mat);
    for(const value of Object.values(mat))if(value?.isCanvasTexture)resources.add(value);
   }
  };
  if(typeof root.traverse==='function')root.traverse(visit);else visit(root);
 }
 for(const resource of resources)if(!protectedResources.has(resource)&&typeof resource.dispose==='function')resource.dispose();
 return resources.size;
}
function patchPerformance(html){
 const once=(a,b)=>{const i=html.indexOf(a);if(i<0||html.indexOf(a,i+a.length)>=0)throw Error('Performance marker changed: '+a.slice(0,100));html=html.slice(0,i)+b+html.slice(i+a.length)};
 once('let FPSL=0;',`
const mrPerfMonitor=(${createQualityMonitor.toString()})();
const mrPerfDispose=${disposeVisuals.toString()};
let mrPerfField=null,mrPerfFieldClear=null,mrPerfLastMatch=null;
function mrPerfQuality(){return mrPerfMonitor.quality(PF.gq??2)}
function mrPerfActive(){return !document.hidden&&scr==='game'&&!!G&&!!document.getElementById('stage')}
function mrPerfAdaptive(ms){
 if(mrPerfMonitor.sample(ms,mrPerfQuality(),!!PF.gqa&&!!TH&&!PAUSE&&!G.over&&!G.toss,PF.fps||0)){
  document.documentElement.classList.toggle('lowfx',mrPerfQuality()<=1);
  try{TH.r.setPixelRatio(Math.min(window.devicePixelRatio||1,gqCap()));TH.w=0}catch(e){}
 }
}
const mrPerfHub=(${createFrameHub.toString()})(cb=>requestAnimationFrame(cb),id=>cancelAnimationFrame(id),mrPerfActive,ms=>{
 mrPerfAdaptive(ms);
 if(TH&&TH.cv.isConnected)loop3d(ms);
 if(mrPerfField)mrPerfField(ms);
});
function mrPerfRemoveBattle(T){
 if(!T)return;
 const objects=T.objs.slice(),fx=T.fx.map(f=>f.m),pj=T.pj.map(p=>p.m).filter(Boolean);
 for(const o of objects){const u=o.userData;if(u?.m?.o3===o)delete u.m.o3;u?.lb?.remove()}
 for(const o of [...objects,...fx,...pj])T.sc.remove(o);
 const trails=new Set(T.pj.map(p=>p.tm).filter(Boolean));
 mrPerfDispose([...objects,...fx,...pj],new Set([T.bg,T.oc,T.rg,...trails]));
 for(const mat of trails)mat.dispose();
 T.objs=[];T.fx=[];T.pj=[];T.mrArenaView=null;T.t=0;
}
function mrPerfLeave(){
 mrPerfHub.stop();mrPerfMonitor.reset();
 if(mrPerfLastMatch){mrPerfRemoveBattle(TH);mrPerfLastMatch=null}
 if(mrPerfFieldClear)mrPerfFieldClear();
}
document.addEventListener('visibilitychange',()=>{
 mrPerfMonitor.reset();FPSL=0;if(TH)TH.t=0;
 mrPerfHub.sync();
});
let FPSL=0;`);
 once('function gqCap(){return [.6,1,1.5,2][PF.gq??2]}','function gqCap(){return [.6,1,1.5,2][mrPerfQuality()]}');
 once('if(PF.gq===0)f=f?Math.min(f,30):30;','if(mrPerfQuality()===0||PAUSE&&scr===\'game\')f=f?Math.min(f,30):30;');
 once("function screen(){const A=document.getElementById('app');","function screen(){if(scr!=='game')mrPerfLeave();const A=document.getElementById('app');");
 once('setTheme();requestAnimationFrame(loop3d)}catch(e){TH=0}}','setTheme()}catch(e){TH=0}}');
 once("function mount3d(){init3d();const s=document.getElementById('stage');if(TH&&s&&TH.cv.parentNode!==s)s.appendChild(TH.cv)}",
 "function mount3d(){init3d();const s=document.getElementById('stage');if(mrPerfLastMatch!==G){mrPerfRemoveBattle(TH);mrPerfLastMatch=G;mrPerfMonitor.reset();FPSL=0}if(TH&&s&&TH.cv.parentNode!==s)s.appendChild(TH.cv);mrPerfHub.sync()}");
 once("function loop3d(ms){requestAnimationFrame(loop3d);if(!fpsOk(ms))return;const T=TH;if(!T||!T.cv.parentNode||scr!=='game'||!G)return;",
 "function loop3d(ms){const T=TH;if(!T||!T.cv.isConnected||scr!=='game'||!G||!fpsOk(ms))return;");
 once('if(s<.03){T.sc.remove(g);return false}', 'if(s<.03){T.sc.remove(g);if(u.m?.o3===g)delete u.m.o3;u.lb?.remove();mrPerfDispose([g]);return false}');
 once('function setGd(){const T=TH;T.sc.remove(T.gd[0],T.gd[1]);','function setGd(){const T=TH;T.sc.remove(T.gd[0],T.gd[1]);mrPerfDispose(T.gd);');
 // Retire expired particles in one batch. Keep resources still used by live particles/projectiles.
 once('T.fx=T.fx.filter(f=>{f.l-=dt;if(f.l<=0){T.sc.remove(f.m);return false}', 'const retired=[];T.fx=T.fx.filter(f=>{f.l-=dt;if(f.l<=0){T.sc.remove(f.m);retired.push(f.m);return false}');
 once('scene3d(T,t,dt);T.r.render(T.sc,T.cam)}','if(retired.length){const keep=new Set([T.bg,T.oc,T.rg]);for(const f of T.fx){keep.add(f.m.geometry);keep.add(f.m.material)}for(const p of T.pj){keep.add(p.tm);if(p.m){keep.add(p.m.geometry);keep.add(p.m.material)}}mrPerfDispose(retired,keep)}scene3d(T,t,dt);T.r.render(T.sc,T.cam)}');
 // A projectile trail shares its material with live FX. Retire it only after the final reference.
 once("if(o.hit&&(o.e!=='L'||o.el>o.d+.3)){T.sc.remove(m);return false}", "if(o.hit&&(o.e!=='L'||o.el>o.d+.3)){T.sc.remove(m);mrPerfDispose([m]);if(o.tm&&!T.fx.some(f=>f.m.material===o.tm))o.tm.dispose();return false}");
 // No permanently persisted downgrade. Respect the selected quality up to a temporary session cap.
 const a=html.indexOf(' let ema=16,slow=0,last=0;'),b=html.indexOf(' /* WebGL:',a);
 if(a<0||b<0)throw Error('Monitor block changed');
 html=html.slice(0,a)+" window.TH_OK=()=>{try{return !!(TH&&TH.r)}catch(e){return false}};\n"+html.slice(b);
 once("TH.cv.addEventListener('webglcontextlost',ev=>{ev.preventDefault();try{if(TH.cv.parentNode)TH.cv.parentNode.removeChild(TH.cv)}catch(e){}\n    try{if(G)G.p.forEach(p=>p.f.forEach(m=>{delete m.o3}))}catch(e){}TH=null;setTimeout(()=>{try{render()}catch(e){}},400)},false)",
 "const lost=TH;TH.cv.addEventListener('webglcontextlost',ev=>{ev.preventDefault();if(TH!==lost)return;const g=G;mrPerfHub.stop();mrPerfMonitor.reset();try{mrPerfRemoveBattle(lost);lost.cv.remove();mrPerfDispose([lost.sc]);for(const geo of [lost.bg,lost.oc,lost.rg])geo.dispose();lost.r.dispose()}catch(e){}TH=null;setTimeout(()=>{if(TH===null&&G===g&&scr==='game')try{render()}catch(e){}},400)},false)");
 // Field overlays participate in the one battle hub, releasing canvas buffers and
 // rejecting stale async image loads when a match/screen changes.
 once('function load(c){FX.src=c.src;', 'function clearField(){if(FX.cv){FX.cv.remove();FX.cv.width=FX.cv.height=1}FX.cv=FX.cx=FX.img=FX.mask=FX.flow=FX.fl2=FX.pat=null;FX.src=FX.type=\'\';FX.parts=[];FX.last=FX.flash=0;FX.nextBolt=0;FX.loadToken=(FX.loadToken||0)+1}\nfunction load(c){const token=FX.loadToken=(FX.loadToken||0)+1;FX.img=null;FX.src=c.src;');
 once('if(FX.src!==c.src)return;FX.img=im;', 'if(FX.loadToken!==token||FX.src!==c.src)return;FX.img=im;');
 once('const pr=P[c.type];FX.flow=mkFlow(pr.c);FX.pat=null;', 'const pr=P[c.type];FX.flow=null;FX.pat=null;');
 once('FX.img=im;FX.mask=mkMask(im,pr);', 'FX.img=im;FX.mask=mkMask(im,pr);if(FX.mask)FX.flow=mkFlow(pr.c);');
 once('const W=Math.min(420,img.naturalWidth)', 'const W=Math.min(mrPerfQuality()<=1?256:420,img.naturalWidth)');
 once('function frame(ms){requestAnimationFrame(frame);if(document.hidden)return;', 'function frame(ms){if(document.hidden)return;');
 once('if(mrArenaSolo(G)&&!mrArenaMotion(G)){if(FX.cv?.parentNode){FX.cv.remove();FX.parts=[]}FX.last=0;FX.flash=0;return}', 'if(mrPerfQuality()===0||PF.efx===0||PAUSE||(mrArenaSolo(G)&&!mrArenaMotion(G))){if(FX.cv||FX.src)clearField();return}');
 once("if(mrArenaSolo(G))return mrArenaDensity(PF,document.getElementById(\"stage\")?.clientWidth||800);return (PF.gq??2)<=0?.45:(PF.gq??2)===1?.7:1", "const quality=mrPerfQuality();if(mrArenaSolo(G))return mrArenaDensity({gq:quality},document.getElementById(\"stage\")?.clientWidth||800);return quality<=0?.45:quality===1?.7:1");
 once('if(ms-FX.last<(q()<.6?50:33))return;', 'const density=q();if(ms-FX.last<(density<.6?67:34))return;');
 once('const st=ensure();if(!st)return;const c=cur();', 'const st=ensure();if(!st||!FX.cx)return;const c=cur();');
 once('const dpr=Math.min(1.5,window.devicePixelRatio||1)*q(),W=', 'const dpr=Math.min(1.5,window.devicePixelRatio||1)*density,W=');
 once('const N=Math.round(pr.n*q());if(mrArenaSolo(G)&&FX.parts.length>N)', 'const N=Math.round(pr.n*density);if(FX.parts.length>N)');
 once("x.globalAlpha=pulse*.45;x.filter='blur('+Math.round(6*dpr)+'px)';x.drawImage(f,R.x,R.y,R.w,R.h);x.filter='none'", "if(mrPerfQuality()>=2){x.globalAlpha=pulse*.45;x.filter='blur('+Math.round(6*dpr)+'px)';x.drawImage(f,R.x,R.y,R.w,R.h);x.filter='none'}");
 once('requestAnimationFrame(frame);\nwindow.FFX=FX;', 'mrPerfField=frame;mrPerfFieldClear=clearField;mrPerfHub.sync();\nwindow.FFX=FX;');
 once('Number(PF.gq??2)>0&&', 'mrPerfQuality()>0&&');
 once('Escolha conforme seu aparelho. Ao trocar, o jogo reinicia.', "Escolha conforme seu aparelho. Ao trocar, o jogo reinicia.${mrPerfQuality()<(PF.gq??2)?' · Qualidade reduzida temporariamente para manter a fluidez.':''}");
 return html;
}
module.exports={patchPerformance,createFrameHub,createQualityMonitor,disposeVisuals};

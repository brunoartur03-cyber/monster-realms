'use strict';
// Keep changes scoped to the guest build. Fail the build if an upstream hook moves.
module.exports=function arena20(html,read){
 function change(from,to){
  if(html.split(from).length!==2)throw Error('Arena 20 hook changed: '+from.slice(0,68));
  html=html.replace(from,()=>to)
 }
 change('const wakePowers=',read('arena20.js')+'\nconst wakePowers=');
 change('</body>','<style>'+read('arena20.css')+'</style></body>');
 change('mrArenaPaint();mrCineRender();mrPaintBattle();','mrArenaPaint();mrPaintBattle();');
 change('mr16Fields();ascBar();mrHandNav();','mr16Fields();ascBar();mrHandNav();mr20Mount();mrCineRender();');
 change('function screen(){mrHandResize','function screen(){mr20Arena=null;mrHandResize');
 change('function labels(T){','function labels(T){if(mr20Arena)return mr20Layout(T);');
 change('const asp=T.cam.aspect||1,fov=asp<1?62:46','const asp=T.cam.aspect||1,fov=mr20Arena?32:asp<1?62:46');
 change('function mrArenaCamera(T,g,target,look,dt,motion){','function mrArenaCamera(T,g,target,look,dt,motion){if(mr20Arena)return mr20Camera(T);');
 change('1.55*(u.sc||1)-g.scale.x','(mr20Arena?1.78:1.55)*(u.sc||1)-g.scale.x');
 change('function mrCineAttack(i,m,t,element){','function mrCineAttack(i,m,t,element){if(mr20Arena&&mrArenaMotion(G))mr20Impact(t,element);');
 change('document.body.appendChild(d)}else{PAUSE=false;', 'document.body.appendChild(d);mr20Pause(d)}else{PAUSE=false;');
 return html
};

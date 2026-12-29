'use strict';
module.exports=function duel21(html,read){
 function patch(from,to){
  if(html.split(from).length!==2)throw Error('Beta 21 hook changed '+from.slice(0,100));
  html=html.replace(from,()=>to)
 }
 patch('const wakePowers=',read('duel21.js')+'\n'+read('duel21ui.js')+'\nconst wakePowers=');
 patch('function tutorialScreen(A){',read('tutorial21.js')+'\nfunction classicTutorial21(A){');
 patch('limpaCache();pfLoad();dayCheck();','limpaCache();pfLoad();welcome21=!!PF.tutd&&!PF.learn21;dayCheck();');
 patch("if(scr==='lobby'&&!PF.tutd)","if(scr==='lobby'&&(!PF.tutd||welcome21))");
 patch("if(k==='tut'){scr='tut';","if(k==='tut'){classicLessons21=false;scr='tut';");
 patch("if(k==='tutd'){PF.tutd=1;", "if(k==='tutd'){welcome21=false;PF.learn21=1;PF.tutd=1;");
 patch('Math.min(TUT_PAGES().length-1,TUTP+1)','Math.min(TUT_PAGES().length,TUTP+1)');
 patch('🎓 Treino guiado (recomendado)','🎓 Treino guiado clássico');
 patch('🥋 Treino livre contra a IA','🥋 Duelo clássico contra a IA');
 patch('<b>Tutorial · ', '<b>Clássico · ');
 patch('</body>','<style>'+read('duel21.css')+'</style></body>');
 patch('if(!m.def){const ad=atk(m);','if(!G.r21&&!m.def){const ad=atk(m);');
 patch('nm.bt=G.tc;nm.def=!!dfn;', 'if(G.r21)nm.sleep=false;nm.bt=G.tc;nm.def=!!dfn;');
 patch('function ascOn(){return !!(', 'function ascOn(){return !G?.r21&&!!(');
 patch('const d=ascReact(i,m,t,','const d=G.r21?G.r21.damage.dmg:ascReact(i,m,t,');
 patch('mrRecordAttack(i,m,t,d);hit(t,d);','mrRecordAttack(i,m,t,d);hit(t,d);if(G.r21&&G.r21.damage.counter)hit({s:i,m},G.r21.damage.counter);');
 patch('if(t.m&&t.m.hp>0&&!t.m.def&&atk(t.m)>atk(m)){const B=', 'if(!G.r21&&t.m&&t.m.hp>0&&!t.m.def&&atk(t.m)>atk(m)){const B=');
 patch('function ascPreview(m,t){','function ascPreview(m,t){if(G.r21){const v=forecast21(m,t);return {...v,th:Math.max(0,v.th),mh:Math.max(0,v.mh)}}');
 patch('else G.p[t.s].hp=Math.min(HPMAX,G.p[t.s].hp+n)','else G.p[t.s].hp=Math.min(G.r21?RULE21.lp:HPMAX,G.p[t.s].hp+n)');
 patch('if(c.dh)G.p[s].hp=Math.min(HPMAX,','if(c.dh)G.p[s].hp=Math.min(G.r21?RULE21.lp:HPMAX,');
 patch('if(G.r21&&G.r21.damage.counter)hit','if(G.r21?.damage.overflow)hit({s:t.s,m:null},G.r21.damage.overflow);if(G.r21&&G.r21.damage.counter)hit');
 patch("if(k==='play'){if(total()!==DSZ)", "if(k==='play'&&scr!=='tut')return mode21();if(k==='play'){if(total()!==DSZ)");
 patch('busy=true;G.toss=tossNew();','if(starting21&&mrSolo&&!mrStage&&!ascLoan)return begin21();busy=true;G.toss=tossNew();');
 patch("function act0(k,i){",'function act0(k,i){if(scr==="game"&&G?.r21&&handle21(k,i))return;');
 patch('function mr20Can(m){','function mr20Can(m){if(G?.r21&&!can21(0,m))return false;');
 patch('function mr16DetailAction(kind,index,ref){','function mr16DetailAction(kind,index,ref){if(G?.r21&&scr==="game")return detail21(kind,index,ref);');
 patch('function ascBar(){','function ascBar(){if(G.r21){const board=document.querySelector(".mr16-board");if(board){wakeArena(board);titanArena(board,board.querySelector(".mr16-enemy h3"))}return}');
 patch('mr20Mount();mrHandNav();','mr20Mount();view21();mrHandNav();');
 patch('function screen(){mr20Arena=null;', 'function screen(){clearTimeout(aiTimer21);mr20Arena=null;');
 patch('if(G.t!==0||busy||G.guide){if(el)', 'if(G.r21||G.t!==0||busy||G.guide){if(el)');
 patch("const label=G===d.match?mr16DetailAction", "if(G?.r21&&context.k==='h'&&c.t==='m'&&G.r21.phase==='fight')status.textContent+=' · Invoque na preparação.';if(G?.r21&&context.k==='h'&&c.t==='m'&&G.r21.phase==='prep'&&G.p[0].f.filter(x=>!x.veil).length===3&&AU[1][0]<2)status.textContent+=' · Com 4 monstros visíveis, o Pulso rival causa 3 em cada.';if(G?.r21&&m?.bt===G.tc)status.textContent+=' · Só ataca criaturas nesta rodada.';const label=G===d.match?mr16DetailAction");
 patch("function mrSoloDebrief(g){","function mrSoloDebrief(g){if(g.r21&&g.mrResult)return titanResult(g)+'<p class=\"mr-debrief\">Rodadas · '+g.r21.round+' · Mundo +'+g.mrResult.worldXp+' XP</p>';");
 patch("+(r.counter+r.spike)+' no atacante';","+(r.counter+r.spike)+' no atacante'+(r.overflow?' · Guardião −'+r.overflow:'');");
 const map=html.indexOf('function renderMap2()');
 html=html.slice(0,map)+html.slice(map).replace('p.ess<C[id].c','(G.r21?(!cost21(p,C[id])||C[id].t==="m"&&(G.r21.phase!=="prep"||p.f.length===4)):p.ess<C[id].c)').replace('pl.hp)/HPMAX','pl.hp)/(G.r21?RULE21.lp:HPMAX)');
 return html
};

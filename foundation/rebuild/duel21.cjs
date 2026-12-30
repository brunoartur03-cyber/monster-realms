'use strict';
module.exports=function duel21(html,read){
 function patch(from,to){
  if(html.split(from).length!==2)throw Error('Beta 21 hook changed '+from.slice(0,100));
  html=html.replace(from,()=>to)
 }
 patch('const wakePowers=',read('duel21.js').split('// BEGIN_SHARED')[1].split('// END_SHARED')[0]+'\n'+read('packs22.js')+'\n'+read('academy22.js')+'\n'+read('versus22.js')+'\n'+read('duel21ui.js')+'\nconst wakePowers=');
 patch('function tutorialScreen(A){',read('tutorial21.js')+'\nfunction classicTutorial21(A){');
 patch('limpaCache();pfLoad();dayCheck();','limpaCache();pfLoad();welcome21=!!PF.tutd&&!PF.learn21;dayCheck();');
 patch("if(scr==='lobby'&&!PF.tutd)","if(scr==='lobby'&&(!PF.tutd||welcome21))");
 patch("if(k==='tut'){scr='tut';","if(k==='tut'){classicLessons21=false;scr='tut';");
 patch("if(k==='tutd'){PF.tutd=1;", "if(k==='tutd'){welcome21=false;PF.learn21=1;PF.tutd=1;");
 patch('Math.min(TUT_PAGES().length-1,TUTP+1)','Math.min(TUT_PAGES().length,TUTP+1)');
 patch('🎓 Treino guiado (recomendado)','🎓 Treino guiado clássico');
 patch('🥋 Treino livre contra a IA','🥋 Duelo clássico contra a IA');
 patch('<b>Tutorial · ', '<b>Clássico · ');
 patch('</body>','<style>'+read('duel21.css')+read('academy22.css')+'</style></body>');
 patch('if(!m.def){const ad=atk(m);','if(!G.r21&&!m.def){const ad=atk(m);');
 patch('nm.bt=G.tc;nm.def=!!dfn;', 'if(G.r21)nm.sleep=false;nm.bt=G.tc;nm.def=!!dfn;');
 patch('function ascOn(){return !!(', 'function ascOn(){return !G?.r21&&!!(');
 patch('const d=ascReact(i,m,t,','const d=G.r21?G.r21.damage.dmg:ascReact(i,m,t,');
 patch('mrRecordAttack(i,m,t,d);hit(t,d);','mrRecordAttack(i,m,t,d);hit(t,d);if(G.r21&&G.r21.damage.counter)hit({s:i,m},G.r21.damage.counter);');
 patch('if(t.m&&t.m.hp>0&&!t.m.def&&atk(t.m)>atk(m)){const B=', 'if(!G.r21&&t.m&&t.m.hp>0&&!t.m.def&&atk(t.m)>atk(m)){const B=');
 patch('function ascPreview(m,t){','function ascPreview(m,t){if(G.r21){const v=forecast21(m,t);return {...v,th:Math.max(0,v.th),mh:Math.max(0,v.mh)}}');
 patch('else G.p[t.s].hp=Math.min(HPMAX,G.p[t.s].hp+n)','else G.p[t.s].hp=Math.min(G.r21?G.r21.lp:HPMAX,G.p[t.s].hp+n)');
 patch('if(c.dh)G.p[s].hp=Math.min(HPMAX,','if(c.dh)G.p[s].hp=Math.min(G.r21?G.r21.lp:HPMAX,');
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
 html=html.slice(0,map)+html.slice(map).replace('p.ess<C[id].c','(G.r21?(!cost21(p,C[id])||C[id].t==="m"&&(G.r21.phase!=="prep"||p.f.length===4)):p.ess<C[id].c)').replace('pl.hp)/HPMAX','pl.hp)/(G.r21?G.r21.lp:HPMAX)');
 patch('return Math.max(1,a+step.bonus-(guard(t)-guardReduction));','return blocked22(a,guard(t)-guardReduction,t)+step.bonus;');
 patch("if(!gd&&!ascLoan&&!legalDeck", "if(!gd&&!ascLoan&&!launch22&&!legalDeck");
 patch("OEL=CHS[OPP].el;if(TH)", "if(launch22)OPP=guardian22(launch22.opp);OEL=CHS[OPP].el;if(TH)");
 patch("draw(G.p[0],gd?4:5);","if(launch22)deal22(launch22);draw(G.p[0],gd?4:5);");
 patch("function ovHtml(){", "function ovHtml(){if(G.lesson22||G.room22)return result22();");
 patch("function togglePause(){","function togglePause(){if(G?.room22&&scr==='game')return leave22();");
 patch("if(scr!=='lobby')ascCleanup();","if(scr!=='game')stopRoom22();if(scr!=='lobby')ascCleanup();");
 patch("function mrDifficulty(value){return", "function mrDifficulty(value){if(value==null&&!(PF.st?.play>=3))return 'easy';return");
 patch("status.textContent=flags.join(' · ');","if(live)bonus22(flags,m,c);status.textContent=flags.join(' · ');");
 patch("mr16Shop();mr15Shop();","mr16Shop();mr15Shop();reserves22(list);");

 patch('<div class="askt">Duelos dos Reinos<', '<div class="askt">Beta 22 · Academia dos Reinos<');
 patch('if(cc.sh)heal({s:i,m:null},cc.sh);','if(cc.sh)healCard22(i,cc.sh,cc.n);');
 patch('if(c.dr)draw(G.p[s],c.dr);','if(c.dr)deathDraw22(s,c);');
 patch("if(scr!=='game')stopRoom22();","if(scr!=='game'){document.getElementById('effects22')?.remove();stopRoom22()}");
 patch("if(PF.fs!==0&&!e.target.closest?.", "if(PF.fs===1&&!e.target.closest?.");
 patch("PF.fs=PF.fs===0?1:0","PF.fs=PF.fs===1?0:1");
 patch("if(C[m.id].ab&&C[m.id].ab.w==='hit'&&m.hp>0)fxRun(i,m,'hit',t);", "dealt22(i,m,t,d);if(G.r21&&t.m)dealt22(1-i,t.m,{s:i,m},G.r21.damage.counter);");
 patch('m.hp-=counter}',"m.hp-=counter;dealt22(1-i,t.m,{s:i,m},counter)}");
 patch('return mr15CastCore(i,h,t)','mr15CastCore(i,h,t);spell22(i,id,t)');
 patch("if(cc.sr)draw(p,cc.sr);","if(cc.sr){const before=p.hand.length;draw(p,cc.sr);effect22(i,cc.n+' · '+(p.hand.length>before?'compre +1':'sem compra'))}");
 patch("if(x!==t.m&&!x.veil)x.hp-=ac2.aa","if(x!==t.m&&!x.veil)hit({s:1-i,m:x},ac2.aa)");
 patch("if(cc.sa)G.p[1-i].f.forEach(m=>{m.hp-=cc.sa;hit({s:1-i,m},0)});","if(cc.sa)G.p[1-i].f.forEach(m=>{if(!m.veil)hit({s:1-i,m},cc.sa)});");

 html=html.replaceAll("PF.fs!==0?", "PF.fs===1?");
 return html
};

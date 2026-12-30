'use strict';
const fs=require('node:fs'),path=require('node:path');
function patchTitans(html){
 const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8');
 function replace(s,t){
  if(html.split(s).length!==2)throw Error('Beta 19 hook changed '+s.slice(0,70));
  html=html.replace(s,()=>t);
 }
 function before(s,t){replace(s,t+'\n'+s)}
 before('const wakePowers=',read('titans19.js')+'\n'+read('mobile191.js'));
 before('</body>','<style>'+read('titans19.css')+read('mobile191.css')+'</style>');
 replace('MONSTER REALMS　/　18','MONSTER REALMS　/　22');
 replace('function ascQuick(key=G?.quick){','function ascQuick(key=G?.quick,duel=!!G?.titanDemo&&scr==="game"){');
 replace('ascLoan={deck,ids:[],quick:key};','ascLoan={deck,ids:[],quick:key,demo:duel?titanStage(key):null};');
 before('OEL=CHS[OPP].el;if(TH){setGd();setTheme()}','if(ascLoan?.demo)OPP=ascLoan.demo.guardian;');
 before('startTurn(0);G.p[0].hp=20;', 'if(ascLoan.demo)titanTraining(ascLoan.demo);');
 replace("G.log='Treino • toque em Ascensão", "G.log=G.titanDemo?'Elimine o alvo dourado ou combine as cartas de custo 2 e 4.':'Treino • toque em Ascensão");
 before("const p=document.createElement('p');p.textContent='O treino usa", "titanGuide(main,key);");
 before("const t=document.createElement('p');t.textContent='Você tem", "titanRules(main);");
 replace("const cc=C[id];if(cc.asc)wakeResolve", "const cc=C[id];titanPair(i,p.f[p.f.length-1],id);if(cc.asc)wakeResolve");
 before("if(wakeVeteran(g))s+=c.a*.6", "if(g.mrDifficulty!=='easy'&&titanMatch(p,c))s+=.65;");
 before("if(G.over&&!G.snd){G.snd=1;endStats();sfxEnd(G.over==='win')}", "if(!G.over)titanPhase();");
 replace('abStart(i);ascTurn(i);clean()}','abStart(i);ascTurn(i);titanTurn(i);clean()}');
 replace("PF.camp17=r.progress;inc('play');","PF.camp17=r.progress;titanStreak(g,won,r.first);inc('play');");
 replace('g.mrCampaignSaved=ok;', 'if(!ok)g.titanReward=null;g.mrCampaignSaved=ok;');
 replace('pfSave();accAuto()}\nfunction ovHtml()', 'titanSave(G,w);accAuto()}\nfunction ovHtml()');
 replace('return \'<p class="mr-debrief">Guardião:', 'return titanResult(g)+\'<p class="mr-debrief">Guardião:');
 replace('Math.max(0,2*mr17Progress().frontier-used)','Math.max(0,titanEarned()-used)');
 replace('PF.shardSpent=2*mr17Progress().frontier-ascShards()+cost','PF.shardSpent=titanEarned()-ascShards()+cost');
 replace('+2 por nova fase vencida.',"+2 por nova fase e +1 a cada 3 vitórias seguidas. Série atual · '+titanCount(PF.chain19)+'.");
 before('if(G.land)board.style.setProperty', 'titanArena(board,a);');
 before('ascField(b,m,side,info);','titanMark(b,m);');
 replace("desc.textContent=c.x||'Sem habilidade adicional.';", "desc.textContent=(c.x||'Sem habilidade adicional.')+titanHint(c,m,context);");
 before('const objects=T.objs.slice(),fx=T.fx.map', 'titanRelease(T);');
 before('g.position.set(0,Math.sin(t*2+s)*.03,z0);', 'if(u.titan19&&mrArenaMotion(G))u.titan19.userData.anim(t,Math.min(1,u.cm));');
 before('const shadow=new THREE.Mesh(new THREE.CircleGeometry(.65,16)', 'titanSculpt(THREE,body,heads,kind,armor,eyes,hide);');
 replace("const animate=g.userData.anim;","titanCrest(g,c);const animate=g.userData.anim;");
 before("mr14RevealTimer=setTimeout(()=>n.remove(),2250);","if(C[id].asc)titanReveal(n,C[id],side);");
 // Use clicks only. A touchend also fires when a scroll finishes.
 replace("['click','touchend'].forEach(ev=>document.addEventListener(ev,()=>{if(PF.fs!==0)fsGo()},true));",
  "document.addEventListener('click',e=>{if(PF.fs!==0&&!e.target.closest?.('.hand,.mr-hand-nav'))fsGo()},true);");
 // Native controls support touch, keyboard and delegated clicks in WebKit.
 const avatar=html.match(/<div class="lav" data-k="chr" title="Trocar Guardião" [^>]+><\/div>/)?.[0];
 const row=html.match(/<div class="chc [^`]+data-k="pick"[^`]+/)?.[0];
 if(!avatar||!row)throw Error('Guardian buttons missing');
 replace(avatar,avatar.replace('<div ','<button type="button" aria-label="Meu perfil" ').replace('</div>','</button>'));
 replace(row,row.replace('<div ','<button type="button" aria-pressed="${CHR===k}" ')
  .replace(/<\/div>$/,'</button>').replace(/<(\/?)div\b/g,'<$1span'));
 before('function chrScreen(A){',read('navigation212.js'));
 replace("if(scr==='chr')return chrScreen(A);","if(scr==='chr')return mrSelectionPage(A,chrScreen,true);");
 replace("if(scr==='field')return fieldScreen(A);","if(scr==='field')return mrSelectionPage(A,fieldScreen,false);");
 before('</body>','<style>'+read('navigation212.css')+'</style>');
 before('if(G.mr13Recovery){const b=document.createElement("button")','mrHandNav();');
 replace('function screen(){if(scr', 'function screen(){mrHandResize?.disconnect();if(scr');
 return require('./duel21.cjs')(require('./arena20.cjs')(html,read),read);
}
module.exports={patchTitans};

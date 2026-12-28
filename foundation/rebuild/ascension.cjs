'use strict';
const fs=require('node:fs'),path=require('node:path');
function patchAscension(html){
 const read=name=>fs.readFileSync(path.join(__dirname,name),'utf8');
 const arts=[0,1,2,3,4].flatMap(i=>JSON.parse(read('ascension-art-'+i+'.json')));
 if(arts.length!==15||new Set(arts).size!==15||arts.some(x=>!x.startsWith('data:image/webp;base64,UklGR')))throw Error('Invalid Ascension artwork');
 function edit(a,b){
  let j=html.indexOf(a);
  if(j<0||html.indexOf(a,j+1)>=0)throw Error('Ascension hook changed: '+a.slice(0,72));
  html=html.slice(0,j)+b+html.slice(j+a.length);
 }
 function before(a,b){edit(a,b+'\n'+a)}
 before('var mr17Saving=false;', 'const ascArts='+JSON.stringify(arts)+';\n'+read('ascension.js'));
 before('</body>','<style>'+read('ascension.css')+'</style>');
 // All beta decks share Judgment. Keep resolver, display and AI in sync.
 edit("jus:{n:'Julgamento',t:'s',e:'H',c:3,x:'2 de dano a todos os monstros inimigos e cura 2 do seu Guardião'", "jus:{n:'Julgamento',t:'s',e:'H',c:3,areaDamage:1,x:'Causa 1 de dano a cada monstro inimigo e cura 2 de vida do seu Guardião.'");
 edit("kind==='jus'){G.p[1-i].f.forEach(m=>{m.hp-=2;", "kind==='jus'){G.p[1-i].f.forEach(m=>{m.hp-=C.jus.areaDamage;");
 edit("const dmg=id==='des'?1:2;", "const dmg=id==='des'?1:id==='jus'?C.jus.areaDamage:2;");
 before('if(MR15_BASE[id])return MR15_BASE[id];','if(c.asc)return c;');
 before('if(MR161_SPELL_ART[id])return MR161_SPELL_ART[id];','if(C[id]?.asc)return C[id].art;');
 edit('if(!mrPending)(G.p[s].gy','if(!mrPending&&!C[m.id].asc)(G.p[s].gy');
 edit('function summon(i,h,dfn){','function summon(i,h,dfn){if(ascOn()&&!C[G.p[i].hand[h]].asc)ascPlayer(i).mon++;');
 edit('function cast(i,h,t){','function cast(i,h,t){if(ascOn())ascPlayer(i).spells++;');
 edit('abStart(i);clean()}','abStart(i);ascTurn(i);clean()}');
 edit('const d=t.m?mr151CombatDamage(m,t.m,true):atk(m);','const d=ascReact(i,m,t,t.m?mr151CombatDamage(m,t.m,true):atk(m),true);');
 edit('hit({s:1-i,m},2);clean();say(\'Pulso Elemental!\')',"if(ascMark(i,m))return say('Marca da Brasa! Defenda o alvo para evitar 2 de dano.');hit({s:1-i,m},2);clean();say('Pulso Elemental!')");
 before('while(again&&mrAiCurrent(g0,turn)', 'if(mrAiCurrent(g0,turn))ascAuto(1);');
 before("if(!G.oN)G.oN=AINAMES", "if(G.mrCampaign)return CHS[OPP].n.split(' ')[0];");
 edit("if(sel&&G.p[0].f.includes(sel)&&ready(sel)&&!sel.stuck)", "if(sel&&!sel.def&&G.p[0].f.includes(sel)&&ready(sel)&&!sel.stuck)");
 before("}else if(context?.kind==='deck'){","ascPredict(d);");
 before('info.append(name,stats,state);','ascField(b,m,side,info);');
 before('mr16Fields();if(G.mr13Recovery)','ascCleanup();');
 edit('mr16Fields();if(G.mr13Recovery)','mr16Fields();ascBar();if(G.mr13Recovery)');
 edit('dialog.append(visual,info);shade.append(dialog);','ascDetail(id,m,context,visual,info,actions);dialog.append(visual,info);shade.append(dialog);');
 edit('n.className=\'mr14-reveal\';',"n.className='mr14-reveal'+(C[id].asc?' asc-crown':'');");
 // Render the gallery on first paint, including for returning guests.
 const rankStart=html.indexOf('<script>/* ===== Botão de Ranqueada bem visível no lobby ===== */');
 const rankEnd=html.indexOf('</script>',rankStart);
 if(rankStart<0||rankEnd<0||!html.slice(rankStart,rankEnd).includes('ONLINE EM BREVE'))throw Error('Lobby ranking hook changed');
 edit(html.slice(rankStart,rankEnd+9),'');
 before('<button class="mr17-entry" data-k="campaign">','<button type="button" class="asc-entry"><img alt="" src="${ascBook[CHR][4].art}"><span><small>BETA 17.1 • NOVO</small><b>Ascensão dos Guardiões</b><span>Conhecer os Ancestrais</span></span><strong>›</strong></button>');
 before('<div class="lhud"><div class="lav" data-k="chr" title="Trocar Guardião"', '<nav class="asc-dock" aria-label="Acesso rápido">${[0,1,3,4,5].map(j=>`<button type="button" data-k="${LOCS[j][0]}" aria-label="Abrir ${j===3?"Baralho":LOCS[j][1]}" class="${j===LOCI?"here":""}"><span aria-hidden="true">${LOCS[j][2]}</span>${j===3?"Baralho":LOCS[j][1]}</button>`).join("")}</nav>');
 before("const el=document.getElementById('loc');let sx=null;","A.querySelector('.asc-entry').onclick=()=>ascShow(true);");
 edit("if(!gd&&!legalDeck(C,DK,dks()))", "if(!gd&&!ascLoan&&!legalDeck(C,DK,dks()))");
 edit('newPl(gd?null:deckList())','newPl(gd?null:ascLoan?ascLoan.deck:deckList())');
 before('draw(G.p[0],gd?4:5);', 'if(ascLoan)ascDeal();');
 edit("function inc(k,n){dayCheck();","function inc(k,n){if(scr==='game'&&G?.trial)return;dayCheck();");
 edit("G.mrStatsDone=true;const w=G.over==='win';","G.mrStatsDone=true;if(G.trial){G.rw=G.mrXp=0;return}const w=G.over==='win';");
 before("if(G.mrCampaign)return mr17Result(G);", "if(G.trial)return '<h2>Treino concluído</h2><p>Sem custo ou recompensas. Seu baralho foi preservado.</p><button data-k=\"shop\">Voltar à loja</button><button data-k=\"menu\">Menu</button>';");
 edit("heading.textContent='Catálogo de cartas';host.appendChild(heading);","heading.textContent='Catálogo de cartas';host.appendChild(heading);ascShop(host);");
 edit("function screen(){document.getElementById('app')","function screen(){if(scr!=='lobby')ascCleanup();document.getElementById('app')");
 edit('<div class="askp"><div class="askt">Monster Realms · Beta 17</div>', '<div class="askp"><div class="asc-hero" style="background-image:url('+arts[2]+')"><span>MONSTER REALMS</span></div><div class="askt">Ascensão dos Guardiões</div>');
 edit('function cutIn(i,id){', "function cutIn(i,id){if(C[id].asc||PF.efx===0||matchMedia('(prefers-reduced-motion: reduce)').matches)return;");
 edit("if(scr!=='lobby')ascCleanup();","if(scr!=='lobby')ascCleanup();document.querySelectorAll('.mr14-reveal,.cut').forEach(x=>x.remove());");
 edit("r.first?'Primeira vitória!'","r.first?'Primeira vitória! +2 fragmentos'");
 before('busy=true;G.toss=tossNew();', 'if(ascLoan?.quick){ascQuickStart();return}');
 edit("if(G.trial)return '<h2>Treino concluído", "if(G.quick)return '<h2>'+(G.over===\"win\"?\"Vitória!\":\"Fim do treino\")+'</h2><p>Treino ancestral · sem recompensas</p><button data-k=\"ascRetry\">Treinar novamente</button><button class=\"alt\" data-k=\"menu\">Menu</button>';if(G.trial)return '<h2>Treino concluído");
 before("if(mr17Act(k,i))return true;", "if(k==='ascRetry'&&scr==='game'&&G.over&&G.quick){ascQuick();return true}");
 edit("const P=TUT_PAGES(),n=P.length", "const P=TUT_PAGES();P.splice(1,0,['Ascensão dos Guardiões','No seu campo, toque em <b>Ascensão</b>. Invoque três monstros e use duas magias para liberar um Ancestral de custo 6. Você também pode preparar uma reação e ativar um terreno por duelo. No lobby, abra a galeria para treinar.']);const n=P.length");
 edit('class="mt-c tcard"','class="mt-c tcard asc-guide"');
 before('<div class="mt-c tcard asc-guide">','<div class="asc-tutorial" style="background-image:url(${ascArts[[2,0,3,4,5,6,7,8,9,10,1][i%11]]})"></div>');
 return html.replaceAll('Beta 17 (convidado)','Beta 17.1 (convidado)').replaceAll('Modo convidado · Beta 17<','Modo convidado · Beta 17.1<');
}
module.exports={patchAscension};

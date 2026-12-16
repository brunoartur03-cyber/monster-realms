'use strict';
// Battle Playtest 10 — only the independent beta's free solo duel.
function patchPlaytest(html){
 const once=(a,b)=>{const i=html.indexOf(a);if(i<0||html.indexOf(a,i+a.length)>=0)throw Error('Playtest marker changed: '+a.slice(0,100));html=html.slice(0,i)+b+html.slice(i+a.length)};
 // A summon has two phases of effects. Resolve the first death pass now,
 // but settle the match only after the second pass. Once paid, latch result.
 once('function clean(){NOB=0;','function clean(deferResult=false){NOB=0;if(mrFeedbackEnabled(G)&&G.over)return;');
 once('p.f=p.f.filter(m=>m.hp>0));if(G.p[0].hp<=0','p.f=p.f.filter(m=>m.hp>0));if(mrFeedbackEnabled(G)&&deferResult)return;if(G.p[0].hp<=0');
 once("fxRun(i,p.f[p.f.length-1],'sum');clean();","fxRun(i,p.f[p.f.length-1],'sum');clean(true);");
 // Observe real level-specific XP deltas without changing reward percentages,
 // progression requirements, save schema, or the other duel modes.
 once('function mrSoloReward(g,won){',`
function mrSoloXp(){
 return {guardian:typeof CHR==='undefined'?0:Number(PF.cx?.[CHR]||0),world:Number(PF.wx||0)};
}
function mrSoloDebrief(g){
 if(!mrFeedbackEnabled(g)||!g.mrResult)return '';
 const r=g.mrResult;
 return '<p class="mr-debrief">Guardião: +'+r.guardianXp+' XP · Mundo: +'+r.worldXp+' XP · Turnos: '+r.turns+'</p>';
}
function mrSoloReward(g,won){`);
 once('G.mrXp=reward.xp;gainXP(reward.xp);','G.mrXp=reward.xp;const before=mrFeedbackEnabled(G)?mrSoloXp():null;gainXP(reward.xp);if(before){const after=mrSoloXp();G.mrResult={guardianXp:Math.max(0,after.guardian-before.guardian),worldXp:Math.max(0,after.world-before.world),turns:G.tc||0}}');
 once("+'% XP para o nível atual</p>':''}","+'% XP para o nível atual</p>':''}${mrSoloDebrief(G)}");
 return html;
}
module.exports={patchPlaytest};

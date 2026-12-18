'use strict';
const fs=require('node:fs'),path=require('node:path');
// Campaign is a guest-only extension, with contiguous, versioned progress.
const REALMS=[
 ['F','f','Cidadela das Brasas','🔥','aggro','A pressão inicial exige defender antes de atacar.',0,['Portões de Cinza','Forja Incandescente','Pyrra, Soberana das Chamas']],
 ['I','i','Picos de Cristal','❄️','control','Preserve cartas para recuperar o campo após as trocas.',1,['Trilha Congelada','Abismo de Cristal','Korin, Senhor do Inverno']],
 ['L','l','Torres da Tempestade','⚡','elemental','Controle as criaturas antes de acumular vantagem elemental.',2,['Ponte dos Raios','Observatório Celeste','Ryka, Mestra da Tormenta']],
 ['S','o','Abismo do Eclipse','🌑','control','Evite investir todos os recursos em uma só criatura.',3,['Portal Sombrio','Ruínas do Eclipse','Morgus, Regente do Abismo']],
 ['H','h','Santuário Dourado','☀️','balanced','Planeje ataques consecutivos para superar a recuperação.',4,['Jardim da Aurora','Templo do Sol','Luminar, Protetor da Aurora']],
 ['T','r','Bastião de Pedra','🪨','guardian','Ataques bem escolhidos superam a guarda inimiga.',5,['Pátio dos Gigantes','Muralha de Minério','Dorvan, Titã do Bastião']],
 ['G','b','Floresta Ancestral','🌿','elemental','Use recursos de campo com cuidado e preserve a mão.',6,['Trilha das Raízes','Coração da Selva','Lorin, Guardião Ancestral']],
 ['A','w','Trono das Marés','💧','guardian','Adapte o ritmo do duelo e evite ficar sem recursos.',7,['Costa de Safira','Palácio Submerso','Yuno, Soberano das Marés']]
];
const MISSIONS=[
 ['first','Primeiros passos','clear',1,35,20],
 ['realm','Conquistador de um reino','boss',1,70,30],
 ['six','Explorador dos reinos','clear',6,100,40],
 ['three','Desafiador de chefes','boss',3,140,50],
 ['twelve','Guardião veterano','clear',12,180,60],
 ['master','Mestre dos oito reinos','boss',8,350,100]
];
function normalizeCampaign(value){
 const n=Number.isSafeInteger(value?.frontier)?Math.max(0,Math.min(24,value.frontier)):0;
 const claims={};for(const [id,,type,target] of MISSIONS)if(value?.claims?.[id]===1&&(type==='boss'?Math.floor(n/3):n)>=target)claims[id]=1;
 return {v:1,frontier:n,claims};
}
function campaignStage(index){
 if(!Number.isSafeInteger(index)||index<0||index>=24)return null;
 const realm=Math.floor(index/3),tier=index%3,[el,guardian,name,icon,style,hint,art,titles]=REALMS[realm];
 return {index,realm,tier,el,guardian,name,icon,style,hint,art,title:titles[tier],difficulty:tier===2?'hard':tier===1||realm>=3?'normal':'easy',coins:20+realm*3+tier*10+(tier===2?15:0),xp:25+realm*2+tier*8};
}
function campaignReward(progress,index,won,owned,el){
 const p=normalizeCampaign(progress),stage=campaignStage(index);
 if(!stage||index>p.frontier||!won)return {progress:p,first:false,coins:0,xp:0,card:null};
 if(index<p.frontier)return {progress:p,first:false,coins:5,xp:10,card:null};
 const pool=['m0','m1','ward','spark','rally'].map(s=>'mr16'+el.toLowerCase()+s);
 const card=stage.tier===2?pool.find(id=>!owned?.[id])||null:null;
 return {progress:{...p,frontier:index+1},first:true,coins:stage.coins+(stage.tier===2&&!card?30:0),xp:stage.xp,card};
}
function campaignClaim(progress,id){
 const p=normalizeCampaign(progress),m=MISSIONS.find(q=>q[0]===id);
 if(!m||p.claims[id]||(m[2]==='boss'?Math.floor(p.frontier/3):p.frontier)<m[3])return null;
 return {progress:{...p,claims:{...p.claims,[id]:1}},coins:m[4],xp:m[5],name:m[1]};
}
function campaignDeck(stage,preset,cards){
 const d={...preset};
 const replace=(id,candidates,count,sameCost=true)=>{
  if(!cards[id])return;
  for(let j=0;j<count;j++){
   const from=candidates.find(k=>d[k]>0&&cards[k]?.t===cards[id].t&&(!sameCost||cards[k].c===cards[id].c));
   if(!from||(d[id]||0)>=3)break;d[from]--;d[id]=(d[id]||0)+1;
  }
 };
 const pre='mr16'+stage.el.toLowerCase(),mon=Object.keys(preset).filter(id=>cards[id].t==='m');
 if(stage.tier>=1)replace(pre+'m0',mon,stage.tier);
 if(stage.tier===2){
  replace(pre+'m1',mon,2);
  // Use the tested mixed suite. Its four extra total essence points buy tactical options, not free resources.
  replace(pre+'ward',[pre+'luz'],2);
  replace(pre+'spark',[pre+'chm'],2,false);
  replace(pre+'rally',[pre+'rai'],2,false);
 }
 return Object.entries(d).flatMap(([id,n])=>Array(n).fill(id));
}
function patchCampaign(html){
 const realmArt=JSON.parse(fs.readFileSync(path.join(__dirname,'campaign17-art.json'),'utf8'));
 if(Object.keys(realmArt).length!==8||REALMS.some(r=>!/^data:image\/webp;base64,/.test(realmArt[r[0]])))throw Error('Missing campaign artwork');
 const once=(a,b)=>{const i=html.indexOf(a);if(i<0||html.indexOf(a,i+a.length)>=0)throw Error('Campaign marker changed: '+a.slice(0,100));html=html.slice(0,i)+b+html.slice(i+a.length)};
 // Pure helpers injected once in the guest rules, after all libraries and before profile boot.
 once('function pfSave(){',`
const REALMS=${JSON.stringify(REALMS)},MISSIONS=${JSON.stringify(MISSIONS)},MR17_REALM_ART=${JSON.stringify(realmArt)};
${normalizeCampaign.toString()}
${campaignStage.toString()}
${campaignReward.toString()}
${campaignClaim.toString()}
${campaignDeck.toString()}
var mr17Saving=false;
function pfSave(){if(mr17Saving)return true;`);
 // Variable declarations above may be after load; use a lazy normalized read, and never discard unrelated profile fields.
 once('function init(gd){','function init(gd,mrStageId=null){const mrStage=mrStageId===null?null:campaignStage(mrStageId);if(mrStageId!==null&&(!mrStage||mrStage.index>mr17Progress().frontier||gd||RANK||TOW.on))return;');
 once('if(mrSolo)OPP=mrPickOpponent(PF.aiStyle,OPP,CHR);','if(mrStage)OPP=mrStage.guardian;else if(mrSolo)OPP=mrPickOpponent(PF.aiStyle,OPP,CHR);');
 once('RANK?newPl(RANK.deck):newPl(null)','RANK?newPl(RANK.deck):newPl(mrStage?campaignDeck(mrStage,DPRE[OEL],C):null)');
 once('G.mrStyle=(mrSolo||G.mrTower)?MR_GUARDIANS[OPP]:null;','G.mrStyle=(mrSolo||G.mrTower)?MR_GUARDIANS[OPP]:null;if(mrStage){G.mrCampaign=mrStage;G.mrStyle=mrStage.style;G.mrDifficulty=mrStage.difficulty;G.mrCampaignElement=ELEM(DEL)}');
 once('G.mrStatsDone=true;const w=G.over===\'win\';','G.mrStatsDone=true;const w=G.over===\'win\';if(G.mrCampaign){mr17Settle(G,w);return}');
 // The campaign has explicit reward accounting, which never mixes with ranked/tower results.
 once('return vis.length?strongest(vis).hp<=2:e.hp<=2;','return g.mrCampaign?.tier===2?mr17BossSkill(g,vis):vis.length?strongest(vis).hp<=2:e.hp<=2;');
 once('const d=Math.max(1,Math.floor(atk(m)*mult(a.e,C[t.id].e))-guard(t));','const d=g.mrCampaign?mr151CombatDamage(m,t):Math.max(1,Math.floor(atk(m)*mult(a.e,C[t.id].e))-guard(t));');
 once('function ovHtml(){','function ovHtml(){if(G.mrCampaign)return mr17Result(G);');
 once('if(scr===\'mis\')return missionScreen(A);','if(scr===\'campaign\')return mr17Screen(A);if(scr===\'mis\')return missionScreen(A);');
 once('function metaAct(k,i){','function metaAct(k,i){if(mr17Act(k,i))return true;');
 once('function mr15Enabled(){return scr===\'game\'&&!!G&&G.mrTower','function mr15Enabled(){return scr===\'game\'&&!!G&&!!(G.mrTower||G.mrCampaign)');
 once('Carta aprimorada para a Torre.','Carta aprimorada para a Torre e Campanha.');
 once('Aprimoramentos da Torre','Aprimoramentos PvE');
 once('Na Torre, níveis 5 e 10','Na Torre e Campanha, níveis 5 e 10');
 once('Duelos livres continuam sem bônus.','Ativo na Torre e Campanha. Duelos livres continuam sem bônus.');
 once('${scene}\n<button class="larr l"','${scene}\n<button class="mr17-entry" data-k="campaign">⚑ Campanha <small>${mr17Progress().frontier}/24</small></button>\n<button class="larr l"');
 once("A.innerHTML=wrapM('Missões',\x60${eh}","A.innerHTML=wrapM('Missões',\x60${mr17Missions()}<h3>Outras missões</h3>${eh}");
 once("state.textContent=(G.t===0?'Sua vez':'Vez da IA')","state.textContent=(G.mrCampaign?'Campanha '+(G.mrCampaign.index+1)+' · ':'')+(G.t===0?'Sua vez':'Vez da IA')");
 // Use a single verified save for coins, XP, statistics, reward card and milestone.
 once('function missionScreen(A){',`
function mr17BossSkill(g,visible){
 const p=g.p[1],e=g.p[0],m=strongest(visible);
 const attackers=p.f.filter(a=>ready(a)&&!a.stuck&&(!a.def||(g.tc>=(a.bt||0)+2&&a.pmv!==g.tc)));
 if(!m)return e.hp<=2||(canHitG(1)&&attackers.reduce((n,a)=>n+atk(a),0)>=e.hp-2)||g.tc>=12;
 if(m.hp<=2)return true;
 // Use the existing two-charge ability to set up a legal kill before attacking.
 return attackers.some(a=>{const d=mr151CombatDamage(a,m);return d<m.hp&&d+2>=m.hp})||g.tc>=18;
}
function mr17Progress(){return normalizeCampaign(PF.camp17)}
function mr17Transaction(change){
 const before=JSON.stringify(PF);
 try{mr17Saving=true;change();mr17Saving=false;if(pfSave())return true}catch(e){}
 mr17Saving=false;PF=JSON.parse(before);return false;
}
function mr17Settle(g,won){
 const r=campaignReward(PF.camp17,g.mrCampaign.index,won,PF.own,g.mrCampaignElement);
 const before=mrSoloXp();
 const ok=mr17Transaction(()=>{PF.camp17=r.progress;inc('play');if(won)inc('win');PF.c+=r.coins;if(r.xp)gainXP(r.xp);if(r.card){PF.own=PF.own||{};PF.own[r.card]=1}});
 g.mrCampaignSaved=ok;g.mrCampaignReward=ok?r:null;g.rw=ok?r.coins:0;g.mrXp=ok?r.xp:0;
 const after=mrSoloXp();g.mrResult={guardianXp:Math.max(0,after.guardian-before.guardian),worldXp:Math.max(0,after.world-before.world),turns:g.tc||0};
}
function mr17Claim(index){
 if(scr!=='campaign'&&scr!=='mis')return;
 const id=MISSIONS[index]?.[0],r=campaignClaim(PF.camp17,id);
 if(!r)return;
 const ok=mr17Transaction(()=>{PF.camp17=r.progress;PF.c+=r.coins;gainXP(r.xp)});
 msg=ok?'Missão resgatada: '+r.name+' · +'+r.coins+' moedas.':'Não foi possível salvar. Tente novamente.';
 if(ok)uiSfx('claim');render();
}
function mr17Act(k,i){
 if(k==='campaign'&&(scr!=='game'||G?.over)){TOW.on=false;RANK=null;scr='campaign';msg='';render();return true}
 if(k==='mr17start'){
  if(scr!=='campaign'&&!(scr==='game'&&G?.over&&G?.mrCampaign))return true;
  const stage=campaignStage(i);
  if(!stage||i>mr17Progress().frontier)return true;
  TOW.on=false;RANK=null;init(false,i);return true;
 }
 if(k==='mr17claim'){mr17Claim(i);return true}
 if(k==='again'&&scr==='game'&&G?.mrCampaign&&G.over){scr='campaign';msg='';render();return true}
 return false;
}
function mr17Missions(){
 const p=mr17Progress();
 return '<section class="mr17-missions"><h3>Crônicas dos reinos</h3>'+MISSIONS.map((m,i)=>{
  const count=Math.min(m[3],m[2]==='boss'?Math.floor(p.frontier/3):p.frontier),got=!!p.claims[m[0]],ready=count===m[3];
  return '<div class="mt-c"><div class="mt-i"><b>'+m[1]+'</b><div class="mprog"><i style="width:'+(count/m[3]*100)+'%"></i></div><small>'+count+'/'+m[3]+' '+(m[2]==='boss'?'chefes':'duelos')+' · '+m[4]+' moedas · XP</small></div><button class="mb" data-k="mr17claim" data-i="'+i+'" '+(got||!ready?'disabled':'')+'>'+(got?'Resgatada':ready?'Resgatar':'Em andamento')+'</button></div>';
 }).join('')+'</section>';
}
function mr17Screen(A){
 const p=mr17Progress(),valid=legalDeck(C,DK,dks());
 const intro='<header class="mr17-intro"><span>Crônicas Elementais</span><h1>O pacto dos oito reinos</h1><p>Desafie os Guardiões, vença os chefes e restaure a aliança elemental.</p><div class="mprog"><i style="width:'+(p.frontier/24*100)+'%"></i></div><p><b>'+p.frontier+'/24 duelos</b> · '+Math.floor(p.frontier/3)+'/8 chefes</p></header>';
 const warning=valid?'':'<div class="mt-c"><div class="mt-i">Seu deck precisa ter 20 monstros e 10 magias.</div><button class="mb" data-k="deck">Editar deck</button></div>';
 const realms=REALMS.map((r,i)=>{
  const unlocked=i*3<=p.frontier,done=i*3+3<=p.frontier,stage=campaignStage(i*3),guardian=CHS[r[1]];
  const rows=Array.from({length:3},(_,j)=>{
   const s=campaignStage(i*3+j),complete=s.index<p.frontier,open=s.index<=p.frontier;
   return '<div class="mr17-stage"><div class="mt-i"><small>'+(j===2?'CHEFE':j===1?'ELITE':'EXPLORAÇÃO')+' · '+mrDifficultyLabel(s.difficulty)+'</small><b>'+s.title+'</b><small>'+(complete?'✓ Concluído · repetição: 5 moedas':open?'Primeira vitória: '+s.coins+' moedas + XP'+(j===2?' + carta ou bônus':''):'Conclua o duelo anterior')+'</small></div><button class="mb" data-k="mr17start" data-i="'+s.index+'" '+(!open?'disabled':'')+'>'+(complete?'Repetir':open?'Duelar':'Bloqueado')+'</button></div>';
  }).join('');
  return '<article class="mr17-realm '+(unlocked?'':'locked')+'" style="--realm:'+guardian.col+'"><div class="mr17-land" style="background-image:linear-gradient(0deg,#100e20ee,#100e2030),url('+bu(MR17_REALM_ART[r[0]])+')"><img loading="lazy" alt="'+guardian.n+'" src="'+bu(CHI[r[1]].f)+'"><div><small>REINO '+(i+1)+(done?' · CONQUISTADO':unlocked?'':' · BLOQUEADO')+'</small><h2>'+r[3]+' '+r[2]+'</h2><p>'+r[5]+'</p></div></div>'+rows+'</article>';
 }).join('');
 A.innerHTML=wrapM('Campanha','<div class="mr17-page">'+intro+warning+'<p class="mr17-note">Mesmas regras e recursos para ambos. Chefes usam cartas alternativas e IA veterana. Evolução PvE ativa; derrotas não geram recompensas.</p><div class="mr17-grid">'+realms+'</div>'+mr17Missions()+'</div>');
}
function mr17Result(g){
 const s=g.mrCampaign,r=g.mrCampaignReward,w=g.over==='win',p=mr17Progress();
 return '<h2>'+(w?'Vitória! 🏆':'Derrota')+'</h2><p>'+s.name+' · '+s.title+'</p>'+(!g.mrCampaignSaved?'<p>Não foi possível salvar o resultado. O progresso anterior foi preservado.</p>':w&&r?'<p>'+(r.first?'Primeira vitória!':'Duelo repetido')+' · +'+r.coins+' moedas'+(r.card?' · Carta: '+C[r.card].n:'')+'</p>': '<p>Revise o deck e tente novamente. Nenhuma recompensa perdida.</p>')+mrSoloDebrief(g)+(w&&r?.first&&p.frontier<24?'<button data-k="mr17start" data-i="'+p.frontier+'">Próximo duelo</button>':(!w?'<button data-k="mr17start" data-i="'+s.index+'">Tentar novamente</button>':''))+'<button class="alt" data-k="campaign">Voltar à campanha</button>';
}
function missionScreen(A){`);
 once('</head>',`<style>
.mr17-entry{position:absolute;z-index:5;top:43%;left:50%;transform:translate(-50%,-50%);width:auto;min-width:145px;padding:10px 16px;border:1px solid #dfb96d;background:linear-gradient(145deg,#302343df,#141023ed);border-radius:12px;color:#fff3cb;font-weight:800;box-shadow:0 5px 20px #0006}.mr17-entry small{font-size:11px;color:#e1cba0;display:block}
.mt:has(.mr17-page){max-width:1100px;width:100%;background:#111020}.mr17-page{color:#f5edf9}.mr17-intro{padding:18px;background:linear-gradient(130deg,#392a51,#191424 65%);border:1px solid #8d6ca455;border-radius:16px;margin:12px 0}.mr17-intro span{color:#dbb87d;font-size:12px;font-weight:bold;letter-spacing:1.5px}.mr17-intro h1{font-size:clamp(24px,4vw,38px);margin:8px 0;color:#fff1ca}.mr17-intro p,.mr17-note{line-height:1.5;color:#dfd4e7}.mr17-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr));gap:12px}.mr17-realm{border:1px solid var(--realm);border-radius:14px;background:#181528;overflow:hidden;min-width:0}.mr17-realm.locked{border-color:#555060}.mr17-land{display:flex;align-items:flex-end;gap:10px;min-height:116px;background-size:cover;background-position:center;padding:14px;isolation:isolate}.mr17-land img{width:68px;height:88px;object-fit:cover;border-radius:10px;border:1px solid var(--realm);flex:none;background:#1c1729}.mr17-land h2{font-size:18px;line-height:1.15;text-shadow:0 2px 6px #000;margin:5px 0;color:#fff}.mr17-land p,.mr17-land small{margin:0;color:#efe4f7;font-size:11px;line-height:1.35;text-shadow:0 1px 4px #000}.mr17-stage{display:flex;align-items:center;gap:10px;padding:12px;border-top:1px solid #ffffff18}.mr17-stage .mb{min-height:44px;min-width:84px;flex:none}.mr17-stage .mt-i b{overflow-wrap:anywhere}.mr17-stage small{font-size:11px;line-height:1.35;color:#e0d8e8}.mr17-missions{margin:18px 0}.mr17-missions .mb{min-height:42px}.mr17-page .mprog{height:10px}.mr17-note{font-size:12px}
@media(max-width:480px){.mr17-entry{top:43%;min-width:120px;padding:8px 12px}.mr17-land{padding:10px}.mr17-land img{width:58px;height:76px}.mr17-stage{padding:10px 8px}.mr17-stage .mb{min-width:72px;font-size:11px}.mr17-intro{padding:14px}}
</style></head>`);
 return html;
}
module.exports={REALMS,MISSIONS,normalizeCampaign,campaignStage,campaignReward,campaignClaim,campaignDeck,patchCampaign};

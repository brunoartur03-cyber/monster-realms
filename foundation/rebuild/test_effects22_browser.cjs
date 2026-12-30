'use strict';
// Expected outcomes are independent of the effect flags and runtime spell dispatcher.
// Run inside a disposable browser profile, never in a player save.
async function audit22(){
 PF.efx=0;SM=2;PAUSE=busy=false;TOW.on=false;RANK=sel=pend=PS=null;scr='game';mr15GuideCards(false);
 const rows=[],failed=[];
 const unit=(id,h)=>Object.assign(mk(id),{sleep:false,...(h?{hp:h,mh:h}:{})});
 function setup(side,rounds){
  AU=[[0,0],[0,0]];
  G={trial:true,p:[0,1].map(()=>newPl(Array(12).fill('cin'))),t:side,tc:3,over:false,mrDifficulty:'normal'};
  if(rounds){open21(side);swap21(0,[]);swap21(1,[]);round21()}
  for(const p of G.p){p.ess=p.max=10;p.hp=9}
  return [G.p[side],G.p[1-side]]
 }
 function check(ok,msg='resultado'){if(!ok)throw Error(msg)}
 function test(id,mode,side,fn){
  try{fn();rows.push([id,mode,side])}catch(e){failed.push([id,mode,side,e.message])}
 }
 for(const [id,c] of Object.entries(C))for(const rounds of c.asc?[false]:[true,false])for(const side of [0,1]){
  test(id,rounds?'rodadas':'clássico',side,()=>{
   const [p,o]=setup(side,rounds),a=unit('vor',9),b=unit('vor',8),x=unit('anc',12),y=unit('cin',7);
   p.hand=[id];o.f=[x,y];
   function play(t){
    if(rounds){check(step21({k:'play',h:0,t},true),'ação inválida')}
    else if(c.t==='s')cast(side,0,t);else summon(side,0,false)
   }
   function swing(m){
    if(rounds){G.t=side;G.r21.phase='fight';check(step21({k:'hit',a:p.f.indexOf(m),b:0},true),'ataque')}
    else attack(side,m,{s:1-side,m:x})
   }
   if(c.asc){
    CHR=OPP=c.guardian;p.hand=[];a.hp=6;p.f=[a];ascPlayer(side).mon=3;ascPlayer(side).spells=2;
    check(ascUse(side,4),'invocação ancestral');const m=p.f[1];
    check(m?.awakened&&({m:a.gb===1&&a.veil===1,o:p.hand.length===1,f:o.hp===7,i:atk(x)===4,h:p.hp===12,v:y.hp===6,b:a.gb===1&&!m.gb,w:a.hp===7&&p.hp===10,r:m.gb===2,z:atk(a)===4,l:o.hp===8&&p.hp===10})[c.guardian],'despertar');
    return
   }
   if(c.t==='s'){
    const role=id.match(/^mr16.([a-z]+)$/)?.[1]||id;
    p.f=[a,b];a.hp=3;b.hp=5;
    const ally=['mur','veu','luz','fur','ward'].includes(role);
    const target=ally?{s:side,m:a}:['chm','rai','pil','dre','mal','gel','spark'].includes(role)?{s:1-side,m:x}:null;
    if(target)check(vt(side,id).some(v=>v.m===target.m),'alvo');
    play(target);
    check(({chm:x.hp===10,mur:a.gb===3,des:x.hp===11&&y.hp===6,veu:a.veil===1&&!vt(1-side,'rai').some(t=>t.m===a),
     luz:a.hp===7,cha:p.hand.length===2,sob:p.hand.length===2,tem:x.hp===10&&y.hp===5,ecl:x.hp===10&&y.hp===5,
     fur:atk(a)===5,ing:o.hp===6,nev:x.frozen&&y.frozen,gel:x.frozen&&x.hp===10,uiv:atk(a)===4&&atk(b)===4,
     rai:x.hp===9,pil:x.hp===8,dre:x.hp===10&&p.hp===11,mal:atk(x)===3,ben:a.hp===6&&b.hp===8&&p.hp===11,
     alb:p.hand.length===1&&p.hp===11,jus:x.hp===11&&y.hp===6&&p.hp===11,ward:a.hp===4&&a.gb===1,
     spark:x.hp===11&&p.hand.length===1,rally:a.hp===4&&b.hp===6&&atk(a)===4&&atk(b)===3})[role],role);
    if(['ward','rally','mur','veu','fur','uiv','mal'].includes(role)){
     if(rounds)round21();else startTurn(side);
     check(!a.gb&&!a.veil&&atk(a)===({fur:5,uiv:4}[role]||3)&&atk(x)===(role==='mal'?3:5),'duração')
    }
    return
   }
   if(id==='oby')y.hp=3;
   play();const m=p.f[0];
   check(m?.id===id,'campo');
   if(id==='mag'){m.hp=0;clean();check(x.pois===2&&x.poisT===2&&!y.pois);for(let n=0;n<2;n++)rounds?round21():startTurn(1-side);check(x.hp===8&&!x.pois);return}
   if(id==='ign'||id==='nox'){
    m.mh=14;m.hp=10;x.ab=-4;m.ab=6;swing(m);
    check(id==='ign'?x.pois===1&&y.pois===1&&x.poisT===2:m.hp===12-(rounds?1:0));return
   }
   if(id==='vel'){rounds?round21():startTurn(side);check(x.frozen||x.stuck);return}
   if(id==='sol'){check(p.ess===12-c.c);return}
   if(id==='oby'){check(!o.f.includes(y)&&o.f.includes(x));return}
   switch(c.x){
    case 'Sem habilidade adicional.':check(p.hp===9&&o.hp===9&&!p.hand.length&&x.hp===12&&y.hp===7);break;
    case 'Ao invocar: 1 de dano ao inimigo mais fraco ou ao Guardião.':check(y.hp===6&&x.hp===12);break;
    case 'Ao invocar: 1 de dano a todos os monstros inimigos.':check(x.hp===11&&y.hp===6);break;
    case 'Ao invocar: cure 2 de vida do Guardião.':check(p.hp===11);break;
    case 'Ao invocar: compre 1 carta.':check(p.hand.length===1);break;
    case 'Ao atacar: 1 de dano aos outros monstros inimigos.':swing(m);check(y.hp===6);break;
    case 'Ao ser destruído: compre 1 carta.':m.hp=0;clean();clean();check(p.hand.length===1);break;
    default:throw Error('sem teste '+c.x)
   }
  })
 }
 for(const key of KEYS)for(let k=0;k<4;k++)for(const side of [0,1]){
  test(ascBook[key][k].id,'ascensão',side,()=>{
   const [p,o]=setup(side,false);CHR=OPP=key;
   const m=unit('vor'),a=unit('anc');p.f=[m];o.f=[a];
   check(ascUse(side,k),'preparo');
   if(k===3){for(let turn=1;turn<=7;turn++){G.tc++;const i=(side+turn)%2,u=G.p[i].f[0];u.hp=2;ascTurn(i);check(u.hp===(turn<=6?3:2),'terreno')}return}
   const d=ascReact(1-side,a,{s:side,m},4,true);
   check(d===(k===0?2:4)&&a.hp===a.mh-(k===1?2:0)&&p.hand.length===(k===2?2:0)&&p.rites.trap===-1)
  })
 }
 for(const key of ['mr16sm','mr16fm','mr16im','mr16lm','mr16hm','mr16tm','mr16am','mr16gm'])for(const side of [0,1])for(const order of [0,1])for(const rounds of [false,true]){
  test(key+'-combo'+order,rounds?'rodadas':'clássico',side,()=>{
   const [p]=setup(side,rounds);p.hand=[key+order,key+(1-order),key+0];
   summon(side,0,false);summon(side,0,false);
   check(p.hp===12&&p.f.every(m=>guard(m)===C[m.id].g+1),'+3 LP e defesa');
   summon(side,0,false);check(!p.f[2].gb,'uma dupla');
   if(rounds)round21();else startTurn(side);
   check(p.f.every(m=>!m.gb),'expiração')
  })
 }
 for(const i of [0,1]){
  test('elementos','rodadas',i,()=>{
   const [p,o]=setup(i,true),m=unit('cin'),t=unit('mr16im1');
   p.f=[m];o.f=[t];t.def=true;
   check(forecast21(m,t).dmg===0,'defesa reforçada');
   p.mrElementCharge=19;
   check(forecast21(m,t).dmg===1&&p.mrElementCharge===19,'prévia');
   G.r21.phase='fight';step21({k:'hit',a:0,b:0},true);
   check(t.hp===4&&p.mrElementCharge===1,'carga aplicada uma vez')
  });
  for(const blocked of [0,1])test('ign','revide e bloqueio',i,()=>{
   const [p,o]=setup(i,true),m=unit('ign',20),t=unit('ign',20);
   p.f=[m];o.f=[t];t.gb=blocked*20;m.ab=t.ab=4;G.r21.phase='fight';
   check(step21({k:'hit',a:0,b:0},true)&&m.pois===1&&!!t.pois===!blocked,'veneno só ao causar dano')
  });
  test('limites','clássico',i,()=>{
   const [p]=setup(i,false);p.hand=['mr16sm0','mr16sm1'];p.hp=HPMAX;
   summon(i,0,false);summon(i,0,false);check(p.hp===HPMAX,'limite de vida');
   p.hand=Array(8).fill('cin');p.f[1].hp=0;clean();check(p.hand.length===8,'limite de mão')
  })
 }
 return {catalog:Object.keys(C).length,extra:KEYS.length*4,passed:rows.length,unique:new Set(rows.map(x=>x[0])).size,failed}
}
module.exports=async page=>{
 const result=await page.evaluate(audit22);
 console.log('EFFECTS22',JSON.stringify(result).slice(0,1000));
 if(result.failed.length||result.passed!==922||result.catalog!==196||result.extra!==44)throw Error('Card regression '+JSON.stringify(result.failed.slice(0,2)))
};

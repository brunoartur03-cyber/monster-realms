'use strict';
// Single Render guest process. No player records, database, nicknames or user decks.
const {randomBytes,randomInt}=require('node:crypto');
const core=require('./duel21.js'),{quickRing22:ring,quickElements22:elements,roles22}=require('./packs22.js');
const stats=[[0,1,0,2],[1,1,0,3],[2,2,0,4],[3,3,1,5],[3,2,1,5],[4,4,1,6],[5,4,2,6],[6,5,2,7],[1],[2],[2],[1]];
function shuffleA(d){for(let n=d.length;n>1;n--){const j=randomInt(n);[d[n-1],d[j]]=[d[j],d[n-1]]}return d}
function match(elementsInPlay,first=randomInt(2)){
 const C={},AU=[[0],[0]];
 const p=elementsInPlay.map((el,i)=>{
  const deck=roles22().map(j=>{
   const id=i+'-'+j,[c,a,g,h]=stats[j];C[id]={c,a,g,h,e:elements[el],role:j,t:j<8?'m':'s',n:'Carta '+j,x:''};return id
  });
  shuffleA(deck);
  return {deck,hand:deck.splice(0,5),f:[],ess:0,gy:[]}
 });
 const G={room22:true,fast22:true,p,over:false};
 function draw(q,n){
  while(n--){
   if(!q.deck.length&&!q.rv&&q.gy.length){q.rv=true;q.deck=shuffleA(q.gy);q.gy=[]}
   if(!q.deck.length){if(q.rv)q.out=true;else q.hp-=2;continue}
   const id=q.deck.pop();if(q.hand.length<8)q.hand.push(id)
  }
 }
 function clean(){
  for(const q of p)q.f=q.f.filter(m=>{if(m.hp>0)return true;q.gy.push(m.id);return false});
  for(const i of [G.t,1-G.t])if(p[i].out||p[i].hp<=0){G.over=true;G.winner=1-i;break}
 }
 function hit(t,n){(t.m||p[t.s]).hp-=n}
 function take(i,h){const id=p[i].hand.splice(h,1)[0];p[i].ess-=C[id].c;return id}
 function summon(i,h,def){
  const q=p[i],o=p[1-i],id=take(i,h),c=C[id],m={id,def,hp:c.h,mh:c.h,gb:0,bt:G.tc};
  const mate=q.f.find(a=>c.c>=4?[1,2].includes(C[a.id].c):c.c>=1&&c.c<=2&&C[a.id].c>=4);
  if(mate&&q.linkTurn!==G.tc){
   q.linkTurn=G.tc;mate.gb++;m.gb++;q.hp=Math.min(12,q.hp+1);
   m.link19=mate.link19=G.tc
  }
  q.f.push(m);
  if(c.role===1)draw(q,1);
  if(c.role===2)hit({s:1-i,m:o.f.slice().sort((a,b)=>a.hp-b.hp)[0]},1);
  if(c.role===4)q.hp=Math.min(12,q.hp+2);
  if(c.role===6)for(const a of o.f)a.hp--;
  clean()
 }
 function cast(i,h,t){
  const id=take(i,h),role=C[id].role;p[i].gy.push(id);
  if(role===11)draw(p[i],2);
  else if(role===10){const a=t.m||p[i];a.hp=Math.min(a.mh||12,a.hp+4)}
  else hit(t,role===8?2:3);
  clean()
 }
 function attack(i,m,t){
  const d=G.r21.damage;hit(t,d.dmg);m.hp-=d.counter;p[t.s].hp-=d.overflow;
  if(C[m.id].role===7)for(const a of p[t.s].f)if(a!==t.m)a.hp--;
  clean()
 }
 const r=core({G,C,AU,draw,shuffleA,clean,summon,attack,cast,hit,ascTurn(){},
  ready:m=>!m.acted,canHitG:i=>!p[1-i].f.length,need:id=>C[id].role!==11,
  vt(i,id){const s=C[id].role===10?i:1-i;return [...p[s].f,null].map(m=>({s,m}))},
  atk:m=>C[m.id].a,guard:m=>C[m.id].g+m.gb+(m.def?2:0),mult:(a,b)=>ring[(ring.indexOf(a)+1)%8]===b?1.05:1
 });
 r.open21(first);
 let version=1,event=null;
 function move(i,x,v){
  if(!x||G.over||v!==version&&!(x.k==='swap'&&G.r21.phase==='swap'&&v===1))return false;
  const z=G.r21;
  if(x.k==='quit'){G.over=true;G.winner=1-i}
  else if(z.phase==='swap'){
   if(x.k!=='swap'||!r.swap21(i,x.slots))return false;
   if(p.every(q=>q.swapped))r.round21()
  }else if(z.wait){
   if(G.t===i||x.k!=='react'||!r.strike21(x.value))return false
  }else{
   if(G.t!==i)return false;
   const index=j=>Number.isInteger(j)&&j>=0&&j<8?j:-2;
   const a={k:x.k,h:index(x.h),a:index(x.a),b:x.b===-1?-1:index(x.b),def:x.def===true};
   if(x.t){
    if(![0,1].includes(x.t.s))return false;
    const s=i^x.t.s,m=x.t.slot===-1?null:p[s].f[index(x.t.slot)];
    if(m===undefined)return false;
    a.t={s,m}
   }
   const id=p[i].hand[a.h];
   if(!r.step21(a))return false;
   event={i,k:a.k,role:a.k==='play'?C[id].role:null}
  }
  version++;return true
 }
 function view(i){
  const z=G.r21;
  return {version,first:z.first^i,t:G.t^i,round:z.round,tc:G.tc,phase:z.phase,passes:z.passes,
   wait:z.wait?{a:z.wait.a,b:z.wait.b}:null,over:G.over?(G.winner===i?'win':'lose'):false,
   event:event&&{...event,i:event.i^i},
   seats:[i,1-i].map(j=>{
    const {hand,f,deck,gy,...rest}=p[j];
    return {...rest,el:elementsInPlay[j],charges:AU[j][0],deck:deck.length,hand:i===j?hand.map(id=>C[id].role):hand.length,f:f.map(m=>({...m,id:C[m.id].role}))}
   })}
 }
 return {view,move}
}
function handler(){
 const rooms=new Map(),rates=new Map();
 let sweep=0;
 return (req,res)=>{
  res.setHeader('Content-Type','application/json');res.setHeader('Cache-Control','no-store');
  const send=(data,status=200)=>{res.writeHead(status);res.end(JSON.stringify(data))};
  const fail=(status=400)=>send({error:true},status);
  if(req.method!=='POST'||req.headers['content-type']!=='application/json'||req.headers['sec-fetch-site']&&req.headers['sec-fetch-site']!=='same-origin')return fail(403);
  const now=Date.now();
  if(now>sweep){
   sweep=now+10000;
   for(const [k,m] of rooms)if(now>m.end||now-m.last>300000)rooms.delete(k);
   for(const [k,r] of rates)if(now>r.until)rates.delete(k)
  }
  const key=req.headers['cf-connecting-ip']||req.socket.remoteAddress;
  if(!rates.has(key)&&rates.size<2000)rates.set(key,{until:now+10000,n:0,create:0});
  const rate=rates.get(key);if(!rate||++rate.n>240)return fail(429);
  let body='';req.setEncoding('utf8');
  req.on('data',s=>{if(body.length<=1024)body+=s.slice(0,1025)});
  req.on('end',()=>{
   if(body.length>1024)return fail(413);
   try{
    const {op,el,code,token,x,v}=JSON.parse(body);
    if(op==='create'||op==='join'){
     if(typeof el!=='string'||!Object.hasOwn(elements,el)||++rate.create>12)return fail();
     const secret=randomBytes(18).toString('hex');
     if(op==='create'){
      if(rooms.size>=150)return fail(429);
      let c;do{c=randomBytes(5).toString('hex').toUpperCase()}while(rooms.has(c));
      rooms.set(c,{last:now,end:now+2700000,el,keys:[secret]});return send({code:c,token:secret})
     }
     const m=rooms.get(code);
     if(!m||m.game||now>m.end||now-m.last>300000)return fail(404);
     m.keys.push(secret);m.game=match([m.el,el]);m.last=now;
     return send({code,token:secret,state:m.game.view(1)})
    }
    const m=rooms.get(code),i=m?.keys.indexOf(token);
    if(!m||i<0||now>m.end||now-m.last>300000)return fail(404);
    if(op==='leave'){if(!m.game)rooms.delete(code);else m.game.move(i,{k:'quit'},m.game.view(i).version);return send({})}
    if(op==='move'&&m.game){if(m.game.move(i,x,v))m.last=now}
    else if(op!=='poll')return fail();
    const state=m.game?.view(i);
    return send(state&&state.version!==v?{state}:{})
   }catch{return fail()}
  })
 }
}
module.exports={handler,match};

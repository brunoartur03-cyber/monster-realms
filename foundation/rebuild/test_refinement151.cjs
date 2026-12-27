'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {elementalStep,recommendDeck,legalDeck,duelOutcome}=require('./refinement151.cjs');
test('elemental advantage is exactly 5% regardless of attack partition',()=>{
 for(const attacks of [[20],[40],[10],[1,1,1,1,1,1,1,1,1,1],[2,3,5],[3,4,5,8],[9,1,7,5]]){
  let remainder=0,bonus=0,total=0;
  for(const a of attacks){const x=elementalStep(a,true,remainder);bonus+=x.bonus;remainder=x.remainder;total+=a;}
  assert.equal(bonus,Math.floor(total/20));assert.equal(remainder,total%20);
 }
});
test('neutral and weak elements never lose damage or consume charge',()=>{
 assert.deepEqual(elementalStep(8,false,9),{bonus:0,remainder:9});
 assert.deepEqual(elementalStep(1,true,19),{bonus:1,remainder:0});
});
test('deck recommendation preserves ownership, copies and best possible overlap',()=>{
 const cards=Object.fromEntries(Array.from({length:16},(_,i)=>['c'+i,{t:i<8?'m':'s',c:i%7}]));
 const available=Object.keys(cards),preset=Object.fromEntries(available.map((id,i)=>[id,i<4?3:i<8?2:i<13?2:0]));
 const deck=Object.fromEntries(available.map((id,i)=>[id,i<6?3:i<8?0:i<12?3:0]));
 const original=structuredClone(deck),out=recommendDeck(cards,deck,available,preset);
 assert.deepEqual(deck,original);
 assert.equal(legalDeck(cards,deck,available),false);assert.equal(legalDeck(cards,out,available),true);
 assert.equal(Object.entries(out).reduce((n,[k,v])=>n+(cards[k].t==='m'?v:0),0),20);
 assert.equal(Object.entries(out).reduce((n,[k,v])=>n+(cards[k].t==='s'?v:0),0),10);
 assert.ok(Object.values(out).every(x=>x>=0&&x<=3));
 assert.equal(Object.entries(out).reduce((n,[k,v])=>n+Math.min(deck[k],v),0),28);
 assert.equal(recommendDeck(cards,deck,available.slice(0,3),preset),null);
});

test('simultaneous defeat awards the defender, never favors an absolute seat',()=>{
 assert.equal(duelOutcome([{hp:0},{hp:-1}],0),'lose');
 assert.equal(duelOutcome([{hp:0},{hp:-1}],1),'win');
 assert.equal(duelOutcome([{hp:1},{hp:1,out:1}],0),'win');
 assert.equal(duelOutcome([{hp:2},{hp:1}],1),null);
});

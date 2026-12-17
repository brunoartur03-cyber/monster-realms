'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {makeCatalog,spellKind,migrateCoreDeck,purchaseCards}=require('./collection16.cjs');
test('eight elements have the exact same mechanics, prices and seven spell roles',()=>{
 const {cards,paid,free}=makeCatalog();
 assert.equal(Object.keys(cards).length,72);assert.equal(paid.length,40);assert.equal(Object.keys(free).length,8);
 const signatures=Object.keys(free).map(el=>Object.values(cards).filter(c=>c.e===el).map(c=>[c.t,c.c,c.a,c.g,c.h,c.sr,c.sh,c.dr,c.mrSpell,c.price]));
 assert.equal(new Set(signatures.map(x=>JSON.stringify(x))).size,1);
 assert.equal(Object.values(cards).filter(c=>c.t==='m').length,16);
 assert.equal(Object.values(cards).filter(c=>c.t==='s').length,56);
 assert.equal(spellKind(cards,free.F.chm),'chm');
});
test('stored deck migration preserves all counts and original map',()=>{
 const {free}=makeCatalog();const old={cin:3,chm:3,rai:3,luz:2,cha:2,fur:2};const copy=structuredClone(old);
 const deck=migrateCoreDeck(old,free.F);assert.deepEqual(old,copy);
 assert.equal(deck[free.F.chm],3);assert.equal(deck[free.F.rai],3);assert.equal(deck[free.F.luz],2);assert.equal(deck[free.F.cha],2);assert.equal(deck.cin,3);assert.equal(deck.fur,2);
 assert.equal(Object.values(deck).reduce((a,b)=>a+b,0),Object.values(old).reduce((a,b)=>a+b,0));
 assert.deepEqual(migrateCoreDeck(deck,free.F),deck);
});
test('shop transactions reject duplicate/insufficient funds and roll back failed writes',()=>{
 const state={c:300,own:{old:1}};
 assert.equal(purchaseCards(state,['new'],120,()=>false),false);assert.deepEqual(state,{c:300,own:{old:1}});
 assert.equal(purchaseCards(state,['new'],301,()=>true),false);
 assert.equal(purchaseCards(state,['new','new'],100,()=>true),false);
 assert.equal(purchaseCards(state,['new'],120,()=>true),true);assert.equal(state.c,180);assert.equal(state.own.new,1);
 assert.equal(purchaseCards(state,['new'],120,()=>true),false);assert.equal(state.c,180);
});
test('sixteen local distinct artwork assets are embedded as compressed WebP',()=>{
 const art=JSON.parse(fs.readFileSync(path.join(__dirname,'collection16-art.json'),'utf8'));
 assert.equal(art.length,16);assert.equal(new Set(art).size,16);
 assert.ok(art.every(s=>s.startsWith('data:image/webp;base64,')&&Buffer.from(s.split(',')[1],'base64').subarray(8,12).toString()==='WEBP'));
});

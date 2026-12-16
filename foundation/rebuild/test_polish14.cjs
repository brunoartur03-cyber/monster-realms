'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {guestHTML}=require('./guest-beta.cjs');
const html=guestHTML(fs.readFileSync(path.join(__dirname,'../../index.html'),'utf8'));
test('tower has equal resources at every floor and keeps distinct AI tiers',()=>{
 const start=html.indexOf('function difOf('),end=html.indexOf('function metaOpp(',start);
 const ctx=vm.createContext({});vm.runInContext(html.slice(start,end),ctx);
 for(let f=0;f<10;f++)for(let p=0;p<3;p++){const d=ctx.difOf(f,p);assert.equal(d.e,0);assert.equal(d.a,0);assert.equal(d.d,0);assert.equal(d.L,f*3+p)}
 assert.ok(html.includes("draw(G.p[0],G.mrTower?5:4);draw(G.p[1],G.mrTower?5:5+"));assert.ok(html.includes("G.dif.L<6?'easy':G.dif.L<18?'normal':'hard'"));
});
test('fallback artwork is deterministic, local and distinct for monsters and spells',()=>{
 const start=html.indexOf('const mr14Palette='),end=html.indexOf('let mr14Inspect=',start);
 const ctx=vm.createContext({C:{one:{e:'F',t:'m'},two:{e:'I',t:'s'}},SPV:{},SPR:{},bu:x=>x});vm.runInContext(html.slice(start,end),ctx);
 const a=ctx.mr14Art('one'),b=ctx.mr14Art('two');assert.equal(a,ctx.mr14Art('one'));assert.notEqual(a,b);
 for(const url of [a,b]){assert.ok(url.startsWith('data:image/svg+xml'));const svg=decodeURIComponent(url.split(',')[1]);assert.ok(svg.includes('<svg'));assert.ok(!svg.includes('http://')||svg.includes('www.w3.org/2000/svg'));assert.ok(!svg.includes('<script'))}
});
test('inspection and reveals remain local and never replace action handlers',()=>{
 assert.ok(html.includes('mr14Tools();'));assert.ok(html.includes('mr14Reveal(id,i,"Invocação")'));assert.ok(html.includes('mr14Reveal(id,i,"Feitiço")'));
 assert.ok(html.includes('role\',\'dialog'));assert.ok(html.includes('e.stopImmediatePropagation();mr14Details'));assert.ok(html.includes("const prefix='mr_guest_beta12:"));assert.ok(!html.includes('supabase.co'));
});

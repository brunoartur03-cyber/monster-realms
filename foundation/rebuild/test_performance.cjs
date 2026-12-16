'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {createFrameHub,createQualityMonitor,disposeVisuals}=require('./performance.cjs');
const {configure,validate}=require('./build.cjs');
const raw=fs.readFileSync(path.join(__dirname,'../../index.html'),'utf8');
const html=configure(raw,'https://mrtest.supabase.co','sb_publishable_test','http://127.0.0.1:8000');
function harness(){
 const pending=new Map(),cancelled=[],frames=[];let next=0,active=true;
 const hub=createFrameHub(cb=>{pending.set(++next,cb);return next},id=>{cancelled.push(id);pending.delete(id)},()=>active,ms=>frames.push(ms));
 return {pending,cancelled,frames,hub,setActive:v=>active=v,tick(ms){const [id,cb]=pending.entries().next().value;pending.delete(id);cb(ms)}};
}
test('one pending frame after repeated mount/render',()=>{
 const h=harness();for(let i=0;i<500;i++)h.hub.sync();assert.equal(h.pending.size,1);
 for(let i=0;i<1000;i++){h.tick(i*16.7);h.hub.sync();assert.equal(h.pending.size,1)}
 assert.equal(h.frames.length,1000);
});
test('leaving battle or hiding cancels work; returning schedules only once',()=>{
 const h=harness();h.hub.sync();const stale=[...h.pending.values()][0];
 h.setActive(false);h.hub.sync();assert.equal(h.pending.size,0);assert.equal(h.cancelled.length,1);
 h.setActive(true);h.hub.sync();stale(50);assert.equal(h.frames.length,0);assert.equal(h.pending.size,1);
 h.tick(100);assert.deepEqual(h.frames,[100]);assert.equal(h.pending.size,1);
});
test('restarting during the currently executing callback never creates duplicate loops',()=>{
 const pending=new Map();let next=0,frames=0,hub;
 hub=createFrameHub(cb=>{pending.set(++next,cb);return next},id=>pending.delete(id),()=>true,()=>{frames++;hub.stop();hub.sync();hub.sync()});
 hub.sync();for(let i=0;i<100;i++){const [id,cb]=[...pending.entries()][0];pending.delete(id);cb(i*17);assert.equal(pending.size,1)}
 assert.equal(frames,100);
});
test('60 FPS, 30 FPS intentional limit, and isolated spikes do not reduce quality',()=>{
 for(const [step,limit] of [[16.7,0],[33.3,30]]){
  const m=createQualityMonitor();for(let i=0;i<1000;i++)assert.equal(m.sample(i*step,2,true,limit),false);
  assert.equal(m.quality(2),2);
 }
 const m=createQualityMonitor();for(let i=0;i<100;i++)m.sample(i*17,3,true,0);
 m.sample(10000,3,true,0);assert.equal(m.quality(3),3);
});
test('sustained frame pressure lowers temporary cap once; user setting remains intact',()=>{
 const m=createQualityMonitor(),pref={gq:3};let t=0,changes=0;
 for(let i=0;i<100;i++){t+=50;if(m.sample(t,m.quality(pref.gq),true,0))changes++}
 assert.equal(changes,1);assert.equal(m.quality(pref.gq),2);assert.equal(pref.gq,3);
 assert.equal(m.quality(1),1);
 for(let i=0;i<500;i++){t+=18;assert.equal(m.sample(t,m.quality(pref.gq),true,0),false)}
 assert.equal(m.quality(3),2);
});
test('cap never drops below zero and no adjustment when disabled',()=>{
 const m=createQualityMonitor();let t=0;for(let i=0;i<250;i++){t+=60;m.sample(t,3,false,0)}assert.equal(m.quality(3),3);
 for(let i=0;i<500;i++){t+=60;m.sample(t,m.quality(3),true,0)}assert.equal(m.quality(3),0);
});
test('retiring visuals releases owned resources once and preserves shared assets',()=>{
 const resource=()=>({count:0,dispose(){this.count++}});
 const geometry=resource(),shared=resource(),canvas={...resource(),isCanvasTexture:true},cached={...resource(),isTexture:true},material={...resource(),map:canvas},sprite={...resource(),map:cached};
 const root={traverse(f){f({geometry,material});f({geometry,material:[material,sprite]});f({geometry:shared})}};
 disposeVisuals([root],new Set([shared]));
 assert.equal(geometry.count,1);assert.equal(material.count,1);assert.equal(sprite.count,1);
 assert.equal(canvas.count,1);assert.equal(shared.count,0);assert.equal(cached.count,0);
});
test('actual generated HTML parses and uses one battle scheduler with guarded context recovery',()=>{
 assert.ok(validate(html)>30);
 assert.ok(html.includes('mrPerfHub.sync()'));assert.ok(!html.includes('requestAnimationFrame(loop3d)'));assert.ok(!html.includes('requestAnimationFrame(frame)'));assert.ok(!html.includes('requestAnimationFrame(mon)'));
 assert.ok(html.includes('if(TH!==lost)return'));assert.ok(html.includes("if(TH===null&&G===g&&scr==='game')"));
 assert.ok(html.includes("if(FX.loadToken!==token||FX.src!==c.src)return"));
 assert.ok(html.includes('mrPerfQuality()<=1?256:420'));
 assert.ok(!html.includes('PF.gq=(PF.gq??2)-1'));assert.ok(html.includes('mrPerfDispose(T.gd)'));
});

'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),http=require('node:http');
const {chromium}=require('playwright'),{configure}=require('./build.cjs');
const raw=fs.readFileSync(path.join(__dirname,'../../index.html'),'utf8');
async function main(){
 let html;const server=http.createServer((req,res)=>{if(req.url==='/'){res.writeHead(200,{'content-type':'text/html; charset=utf-8','cache-control':'no-store'});res.end(html)}else{res.writeHead(404);res.end()}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const origin='http://127.0.0.1:'+server.address().port;
 html=configure(raw,'https://examplebeta.supabase.co','sb_publishable_test',origin);
 // A stripped test fixture can replace its markers with a tiny valid PNG. Full
 // repositories normally contain the real artwork; there is no replacement then.
 html=html.replaceAll('MRTESTASSET','iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAHUlEQVR4nGNMsRH5z0ABYKJE86gBowaMGjCYDAAAJ5UB0y1kQlcAAAAASUVORK5CYII=');
 let browser;
 try{
  browser=await chromium.launch({headless:true,...(process.env.MR_CHROMIUM?{executablePath:process.env.MR_CHROMIUM}:{}),args:['--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  for(const [name,viewport] of [['desktop',{width:1280,height:800}],['mobile',{width:390,height:844}]]){
   const ctx=await browser.newContext({viewport,deviceScaleFactor:name==='mobile'?2:1,isMobile:name==='mobile',hasTouch:name==='mobile',serviceWorkers:'block'});
   const page=await ctx.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await ctx.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
   await page.goto(origin);
   await page.waitForFunction(()=>typeof mrPerfHub!=='undefined'&&document.querySelector('#app')?.childElementCount);
   await page.evaluate(()=>{
    PF.tutd=1;PF.gq=1;PF.gqa=0;PF.efx=1;SM=2;
    const render3d=loop3d,field=mrPerfField;
    window.mrFrames={battle:0,field:0};
    loop3d=function(ms){mrFrames.battle++;return render3d(ms)};
    mrPerfField=function(ms){mrFrames.field++;return field(ms)};
    init(false);G.toss=null;G.t=0;G.tc=5;busy=false;G.p[0].f=[mk('cin')];G.p[1].f=[mk('gla')];render();
   });
   await page.waitForFunction(()=>mrFrames.battle>3&&mrFrames.field>3&&TH?.objs?.length===2,{},{timeout:20000});
   const before=await page.evaluate(()=>({snapshot:[G.tc,G.p[0].hp,G.p[1].hp,G.p[0].f[0].hp],frames:{...mrFrames}}));
   await page.evaluate(()=>{for(let i=0;i<20;i++)render()});
   await page.waitForTimeout(350);
   const after=await page.evaluate(()=>({snapshot:[G.tc,G.p[0].hp,G.p[1].hp,G.p[0].f[0].hp],frames:{...mrFrames},objects:TH.objs.length}));
   assert.deepEqual(after.snapshot,before.snapshot);assert.equal(after.objects,2);
   assert.equal(after.frames.battle-before.frames.battle,after.frames.field-before.frames.field);
   // Explicit visibility events exercise the real game's scheduling logic.
   const hidden=await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new Event('visibilitychange'));return {...mrFrames}});
   await page.waitForTimeout(150);assert.deepEqual(await page.evaluate(()=>({...mrFrames})),hidden);
   await page.evaluate(()=>{delete document.hidden;document.dispatchEvent(new Event('visibilitychange'))});
   await page.waitForFunction(n=>mrFrames.battle>n,hidden.battle);
   await page.evaluate(()=>{PF.gq=0;render()});
   await page.waitForFunction(()=>!window.FFX.cv&&!document.getElementById('ffx'));
   await page.evaluate(()=>{PF.gq=1;render();window.oldScene=TH;TH.cv.dispatchEvent(new Event('webglcontextlost',{cancelable:true}))});
   await page.waitForFunction(()=>TH&&TH!==window.oldScene&&TH.objs.length===2,{},{timeout:20000});
   const exiting=await page.evaluate(()=>{scr='cfg';render();return {...mrFrames}});
   await page.waitForTimeout(150);assert.deepEqual(await page.evaluate(()=>({...mrFrames})),exiting);
   assert.equal(await page.evaluate(()=>TH.objs.length+TH.fx.length+TH.pj.length),0);
   assert.equal(await page.evaluate(()=>!!window.FFX.cv),false);
   await page.evaluate(()=>{init(false);G.toss=null;G.p[0].f=[mk('cin')];render()});
   await page.waitForFunction(()=>TH.objs.length===1);
   assert.equal(await page.evaluate(()=>PF.gq),1);
   assert.deepEqual(errors,[]);
   console.log(name+': PASS — render, visibility, lightweight graphics, context recreation, resource cleanup, duel restart');
   await ctx.close();
  }
 }finally{if(browser)await browser.close();await new Promise(r=>server.close(r))}
}
main().catch(e=>{console.error(e);process.exitCode=1});

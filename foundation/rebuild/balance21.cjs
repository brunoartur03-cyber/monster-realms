'use strict';
const {simulation}=require('./round_robin.cjs'),{guestHTML}=require('./guest-beta.cjs'),{chromium}=require('playwright');
const fs=require('node:fs'),http=require('node:http'),path=require('node:path'),assert=require('node:assert/strict');
function report(rows){
 const pct=(a,b)=>b?+(100*a/b).toFixed(2):null,rate=(r,fn)=>pct(r.filter(fn).length,r.length);
 const count=rows.length,rounds=rows.map(r=>r[4]).sort((a,b)=>a-b);
 const first=r=>r[2]===r[3],down=rows.filter(r=>r[5]>=0);
 const el=[...new Set(rows.map(r=>r[0]))],by={},mirrors={},pairs={};
 for(const e of el){
  const pool=rows.filter(r=>r[0]===e||r[1]===e),mirror=pool.filter(r=>r[0]===r[1]);
  by[e]=pct(pool.filter(r=>r[r[3]]===e).length,pool.length+mirror.length);
  mirrors[e]=rate(mirror,first);
  for(const t of el)if(e!==t){
   const p=pool.filter(r=>r[0]===e&&r[1]===t||r[1]===e&&r[0]===t);
   pairs[e+t]=rate(p,r=>r[r[3]]===e)
  }
 }
 const favorable=rows.filter(r=>r[6]==='advantage'||r[6]==='disadvantage');
 const full=rows.filter(r=>r[9]>=0);
 return {count,firstFullGames:full.length,firstFull:rate(full,r=>r[9]===r[3]),first:rate(rows,first),by,mirrors,median:rounds[Math.floor(count/2)],mean:+(rounds.reduce((a,b)=>a+b,0)/count).toFixed(2),early:rate(rows,r=>r[4]<4),twoBehind:down.length,comeback:rate(down,r=>r[5]===r[3]),deckOut:rate(rows,r=>r[8]==='deck'),favorable:rate(favorable,r=>r[3]===Number(r[6]==='disadvantage')),custom:rate(rows.filter(r=>r[7]>=0),r=>r[7]===r[3]),pairs}
}
async function main(){
 const [mode='2',n='250',style='normal',profile='starter',offset='0']=process.argv.slice(2),seeds=+n;
 assert.ok(Number.isSafeInteger(+offset)&&+offset>=0);assert.ok(['classic','2','3'].includes(mode)&&Number.isInteger(seeds)&&seeds>0);
 const html=guestHTML(fs.readFileSync(path.resolve(__dirname,'../../index.html'),'utf8'));
 const server=http.createServer((req,res)=>{res.writeHead(200,{'content-type':'text/html; charset=utf-8'});res.end(html)});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 let browser;
 try{
  browser=await chromium.launch({headless:true,executablePath:process.env.MR_CHROMIUM||undefined,args:['--no-sandbox','--disable-gpu']});
  const page=await browser.newPage();await page.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
  page.on('pageerror',e=>console.error(e.message.slice(0,130)));await page.goto(origin);
  const rows=await page.evaluate(simulation,{seeds,offset:+offset,comparison:true,quick:process.env.MR_QUICK==='1',combat21:mode!=='classic',cap:+mode,style,profile});
  assert.equal(rows.length,seeds*128);console.log(JSON.stringify({mode,style,profile,offset:+offset,...report(rows)}))
 }finally{await browser?.close();server.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});

'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),zlib=require('node:zlib'),http=require('node:http');
const {guestHTML,createGuestDist}=require('./guest-beta.cjs'),{createServer,csp}=require('./guest-server.cjs'),{validate}=require('./build.cjs');
const raw=fs.readFileSync(path.join(__dirname,'../../index.html'),'utf8');
test('guest build is isolated, includes Performance Engine 12, and removes cloud URL and credentials',()=>{
 const html=guestHTML(raw);
 assert.ok(validate(html)>30);
 assert.ok(html.includes('mrPerfHub.sync()'));assert.ok(html.includes('const SB=Object.freeze({url:\'\',key:\'\'})'));
 assert.ok(html.includes("const prefix='mr_guest_beta12:'+uid+':'"));
 assert.ok(html.includes('async function accAuto(){}'));
 assert.ok(html.includes('Modo convidado · Beta 22.0'));
 assert.ok(!html.includes('supabase.co'));assert.ok(!html.includes('sb_publishable_'));assert.ok(!html.includes('cdn.jsdelivr.net/npm/@supabase'));
 assert.ok(!html.includes("location.href=SB.url+'/auth/v1/authorize"));
 assert.ok(!html.includes('serviceWorker.register('));
});
test('guest server only serves built files, blocks cloud connections, and serves gzip',async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'mrguest12-'));let server;
 try{
  createGuestDist(raw,dir);server=createServer(dir);await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const get=(route,headers={},method='GET')=>new Promise((resolve,reject)=>{
   const req=http.request({host:'127.0.0.1',port:server.address().port,path:route,headers,method},res=>{const parts=[];res.on('data',p=>parts.push(p));res.on('end',()=>resolve({status:res.statusCode,headers:res.headers,data:Buffer.concat(parts)}))});req.on('error',reject);req.end()
  });
  const h=await get('/healthz');assert.equal(h.status,200);assert.deepEqual(JSON.parse(h.data),{status:'ok',version:'duelos-22.0',mode:'guest',cloud:false});
  const page=await get('/',{'Accept-Encoding':'gzip'});assert.equal(page.status,200);assert.equal(page.headers['content-encoding'],'gzip');assert.equal(page.headers['content-security-policy'],csp);assert.match(csp,/connect-src 'self'/);
  assert.ok(zlib.gunzipSync(page.data).toString().includes('Monster Realms — Beta 22.0'));
  const plain=await get('/index.html');assert.ok(plain.data.equals(zlib.gunzipSync(page.data)));
  const br=await get('/',{'Accept-Encoding':'br, gzip;q=0.8'});assert.equal(br.headers['content-encoding'],'br');assert.ok(zlib.brotliDecompressSync(br.data).equals(plain.data));
  const identity=await get('/',{'Accept-Encoding':'gzip;q=0, br;q=0'});assert.equal(identity.headers['content-encoding'],undefined);
  assert.ok(plain.data.length<2_000_000,'HTML must remain below 2 MB');assert.ok(br.data.length<500_000,'compressed HTML must remain below 500 KB');
  const media=plain.data.toString().match(/\/assets\/[a-f0-9]{64}\.mp4/)[0];
  const range=await get(media,{Range:'bytes=0-63'});assert.equal(range.status,206);assert.equal(range.data.length,64);assert.equal(range.headers['content-type'],'video/mp4');assert.match(range.headers['cache-control'],/immutable/);assert.match(range.headers['content-range'],/^bytes 0-63\//);
  assert.equal((await get(media,{Range:'bytes=999999999999-'})).status,416);
  const image=plain.data.toString().match(/\/assets\/[a-f0-9]{64}\.webp/)[0];const pic=await get(image);assert.equal(pic.status,200);assert.equal(pic.data.subarray(8,12).toString(),'WEBP');assert.equal(pic.headers['content-type'],'image/webp');
  assert.equal((await get('/assets/not-a-hash.webp')).status,404);assert.equal((await get('/assets/../foundation/rebuild/build.cjs')).status,404);
  assert.equal((await get('/foundation/rebuild/build.cjs')).status,404);assert.equal((await get('/sw.js')).status,404);assert.equal((await get('/social.html')).status,404);assert.equal((await get('/',{},'POST')).status,405);
  const manifest=await get('/manifest.webmanifest');assert.equal(manifest.status,200);assert.equal(JSON.parse(manifest.data).scope,'/');
 } finally{if(server)await new Promise(r=>server.close(r));fs.rmSync(dir,{recursive:true,force:true})}
});

test('22 · room hides both decks, rejects out-of-turn actions and replayed moves',()=>{
 const {match}=require('./rooms22.cjs');
 for(const el of Object.keys(require('./packs22.js').quickElements22)){
  const game=match([el,el],0);
  const a=game.view(0),b=game.view(1);
  assert.equal(a.seats[1].hand,5);assert.equal(b.seats[1].hand,5);
  assert.equal(a.seats[0].deck,15);assert.equal(b.seats[0].deck,15);
  assert.equal(game.move(0,{k:'swap',slots:[0,0]},1),false);
  assert.ok(game.move(0,{k:'swap',slots:[]},1));assert.ok(game.move(1,{k:'swap',slots:[]},1));
  assert.equal(game.move(1,{k:'pulse'},3),false);
  assert.equal(game.move(0,{k:'play',h:19},3),false);
  assert.equal(game.move(0,{k:'hit',a:0,b:-1},3),false);
  assert.ok(game.move(0,{k:'pulse'},3));assert.equal(game.view(1).seats[0].hp,10);
  assert.equal(game.move(1,{k:'pulse'},3),false);assert.ok(game.move(1,{k:'pulse'},4));
  assert.equal(game.move(0,{k:'pulse'},5),false);
  assert.ok(game.move(0,{k:'quit'},5));assert.equal(game.view(1).over,'win')
 }
});

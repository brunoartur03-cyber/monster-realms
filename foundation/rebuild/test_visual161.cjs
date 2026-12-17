'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),os=require('node:os'),crypto=require('node:crypto');
const {extractAssets,quality,parseRange}=require('./assets161.cjs'),{creatureModel}=require('./visual161.cjs'),{makeCatalog}=require('./collection16.cjs');
test('content addressing preserves bytes, deduplicates, leaves SVG fallback inline',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'mr-assets161-'));
 try{
  const bytes=Buffer.from('original asset bytes'),sha=crypto.createHash('sha256').update(bytes).digest('hex'),data='data:image/webp;base64,'+bytes.toString('base64');
  const result=extractAssets(data+' '+data+' data:image/svg+xml,x',dir);
  assert.equal(result.files,1);assert.equal(result.bytes,bytes.length);assert.equal(result.html,'/assets/'+sha+'.webp /assets/'+sha+'.webp data:image/svg+xml,x');
  assert.ok(fs.readFileSync(path.join(dir,'assets',sha+'.webp')).equals(bytes));
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
});
test('compression and media range negotiation reject malformed/disabled values',()=>{
 assert.equal(quality('gzip;q=0, br;q=0.7','gzip'),0);assert.equal(quality('gzip;q=0, br;q=0.7','br'),.7);assert.equal(quality('br;q=NaN','br'),0);assert.equal(quality('gzip','gzip'),1);
 assert.deepEqual(parseRange('bytes=4-9',20),{start:4,end:9});assert.deepEqual(parseRange('bytes=-5',20),{start:15,end:19});assert.deepEqual(parseRange('bytes=19-',20),{start:19,end:19});assert.equal(parseRange('bytes=20-',20),false);assert.equal(parseRange('bytes=0-2,4-5',20),false);assert.equal(parseRange('bytes=-0',20),false);
});
test('all 56 elemental spells have distinct valid original WebP illustrations',()=>{
 const cards=Object.assign({},...Array.from({length:4},(_,i)=>JSON.parse(fs.readFileSync(path.join(__dirname,'spell161-art-'+i+'.json'),'utf8'))));
 const ids=Object.entries(makeCatalog().cards).filter(([,c])=>c.t==='s').map(([id])=>id);
 assert.equal(Object.keys(cards).length,56);assert.equal(new Set(Object.values(cards)).size,56);assert.deepEqual(Object.keys(cards).sort(),ids.sort());
 for(const url of Object.values(cards)){const b=Buffer.from(url.split(',')[1],'base64');assert.equal(b.subarray(0,4).toString(),'RIFF');assert.equal(b.subarray(8,12).toString(),'WEBP')}
});
test('all 16 creature silhouettes construct and animate within a mobile geometry budget',()=>{
 const raw=fs.readFileSync(path.join(__dirname,'../../index.html'),'utf8');
 const code=[...raw.matchAll(/<script>([\s\S]*?)<\/script>/gi)].find(m=>m[1].includes('globalThis.THREE')||m[1].includes('globalThis:t||self).THREE'))?.[1];assert.ok(code,'bundled THREE runtime');
 const ctx=vm.createContext({console});vm.runInContext(code,ctx);const T=ctx.THREE;assert.ok(T?.Group);
 const models={F:['fox','dragon'],I:['lynx','wyvern'],L:['falcon','griffin'],S:['panther','hydra'],H:['stag','lion'],G:['wolf','ent'],A:['serpent','leviathan'],T:['scarab','colossus']};
 const shapes=new Set();
 for(const [el,types] of Object.entries(models))for(const [i,kind] of types.entries()){
  const g=creatureModel(T,kind,el,i===1);assert.equal(g.userData.mr161Model,kind);
  let meshes=0,triangles=0;const positions=[];
  g.traverse(o=>{if(o.isMesh){meshes++;triangles+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3;positions.push([o.geometry.type,o.position.toArray(),o.scale.toArray()])}});
  assert.ok(meshes>=10&&meshes<=100,kind+' '+meshes);assert.ok(triangles<=11000,kind+' '+triangles);
  shapes.add(JSON.stringify(positions));g.userData.anim(2.5,1);g.updateMatrixWorld(true);
  g.traverse(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite),kind));
  g.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});
 }
 assert.equal(shapes.size,16);
});

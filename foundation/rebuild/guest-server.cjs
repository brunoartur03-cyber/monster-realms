'use strict';
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const dist=path.resolve(__dirname,'../../guest-dist');
const allowed=new Map([['/','index.html'],['/index.html','index.html'],['/manifest.webmanifest','manifest.webmanifest'],['/icon-192.png','icon-192.png'],['/icon-512.png','icon-512.png'],['/apple-touch-icon.png','apple-touch-icon.png'],['/privacidade.html','privacidade.html']]);
const types={'.html':'text/html; charset=utf-8','.webmanifest':'application/manifest+json','.png':'image/png'};
const csp="default-src 'none'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' data: blob:; font-src 'self' data:; manifest-src 'self'; connect-src 'none'; worker-src 'none'; frame-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";
function createServer(dir=dist){
 for(const f of ['index.html','index.html.gz','manifest.webmanifest'])if(!fs.statSync(path.join(dir,f)).isFile())throw Error('Missing build file: '+f);
 return http.createServer((req,res)=>{
  res.setHeader('Content-Security-Policy',csp);
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('X-Frame-Options','DENY');
  res.setHeader('Referrer-Policy','no-referrer');
  res.setHeader('Permissions-Policy','camera=(), microphone=(), geolocation=()');
  res.setHeader('Cache-Control','no-cache');
  if(req.method!=='GET'&&req.method!=='HEAD'){res.writeHead(405,{Allow:'GET, HEAD'});return res.end()}
  let p;try{p=new URL(req.url,'http://localhost').pathname}catch(e){res.writeHead(400);return res.end()}
  if(p==='/healthz'){res.writeHead(200,{'content-type':'application/json'});return res.end(req.method==='HEAD'?undefined:JSON.stringify({status:'ok',version:'strategic-progression-15',mode:'guest',cloud:false}))}
  const name=allowed.get(p);if(!name){res.writeHead(404);return res.end('Não encontrado')}
  const accept=req.headers['accept-encoding']||'';
  const gz=name==='index.html'&&/\bgzip\b/i.test(accept)&&fs.existsSync(path.join(dir,'index.html.gz'));
  const file=path.join(dir,gz?'index.html.gz':name);
  let stat;try{stat=fs.statSync(file)}catch(e){res.writeHead(404);return res.end('Não encontrado')}
  if(!stat.isFile()){res.writeHead(404);return res.end()}
  if(name==='index.html')res.setHeader('Vary','Accept-Encoding');
  if(gz)res.setHeader('Content-Encoding','gzip');
  res.writeHead(200,{'Content-Type':types[path.extname(name)],'Content-Length':stat.size});
  if(req.method==='HEAD')return res.end();
  const stream=fs.createReadStream(file);stream.on('error',()=>res.destroy());res.on('close',()=>stream.destroy());stream.pipe(res)
 });
}
if(require.main===module){const server=createServer();const port=Number(process.env.PORT||10000);server.listen(port,'0.0.0.0',()=>console.log('Monster Realms guest beta ready on port '+port));process.on('SIGTERM',()=>server.close(()=>process.exit(0)))}
module.exports={createServer,csp};

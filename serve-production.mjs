import {createServer} from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {resolve,dirname,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawn} from 'node:child_process';
import {createHash} from 'node:crypto';

export const root=resolve(dirname(fileURLToPath(import.meta.url)),'dist');
const url='http://127.0.0.1:5173';
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.ico':'image/x-icon','.woff2':'font/woff2'};
export function createHandler(directory=root){return async(req,res)=>{
 try{
  if(!['GET','HEAD'].includes(req.method)){res.writeHead(405,{'Allow':'GET, HEAD'});res.end();return;}
  const pathname=decodeURIComponent(new URL(req.url,url).pathname);
  if(pathname.includes('\\')||pathname.includes('\0')){res.writeHead(400);res.end();return;}
  let file=resolve(directory,'.'+pathname);
  if(file!==directory&&!file.startsWith(directory+sep)){res.writeHead(403);res.end();return;}
  if(pathname==='/'||!extname(pathname))file=resolve(directory,'index.html');
  const data=await readFile(file);
  res.writeHead(200,{'Content-Type':mime[extname(file)]??'application/octet-stream','Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'});
  res.end(req.method==='HEAD'?undefined:data);
 }catch(error){res.writeHead(error.code==='ENOENT'||error.code==='EISDIR'?404:400);res.end('Ressource indisponible');}
};}
export async function start(){
 await stat(resolve(root,'index.html'));
 const server=createServer(createHandler());
 let port=5173;
 server.on('error',error=>{
  if(error.code==='EADDRINUSE' && port<5193){
   server.listen(++port,'127.0.0.1');
   return;
  }
  console.error('Demarrage impossible : '+error.message);
  process.exitCode=1;
 });
 server.once('listening',()=>{
  const address='http://127.0.0.1:'+server.address().port+'/';
  console.log('Aurora Calc - '+address+'\nGardez cette fenetre ouverte.');
  if(port!==5173) console.log('Port 5173 occupe. Le suivi local est propre a chaque port.');
  if(process.platform==='win32'&&(process.argv.includes('--open')||process.argv.includes('--elite'))){
   const browser=spawn('explorer.exe',[address],{windowsHide:true,stdio:'ignore'});
   browser.on('error',()=>console.log('Ouvrez '+address+' dans votre navigateur.'));
   browser.unref();
  }
 });
 server.listen(port,'127.0.0.1');
 return server;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))start().catch(error=>{console.error('Extrayez TOUT le ZIP avant de lancer Radical Link.\n'+error.message);process.exitCode=1;});

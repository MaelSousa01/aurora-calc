import {readFile,readdir} from 'node:fs/promises';
import {createServer} from 'node:http';
import {resolve,extname} from 'node:path';
import assert from 'node:assert/strict';
import {runSearchJob,fixtureMon} from './node-worker-harness.mjs';
const assets=await readdir('dist/assets');
const workers=assets.filter(n=>/worker-.*\.js$/.test(n));assert.ok(workers.some(n=>n.startsWith('advice.worker-')));assert.ok(workers.some(n=>n.startsWith('validation.worker-')));assert.ok(workers.some(n=>n.startsWith('tactics.worker-')));
const server=createServer(async(req,res)=>{try{const pathname=new URL(req.url,'http://localhost').pathname;const file=pathname==='/'?'index.html':pathname.slice(1);if(file.includes('..'))throw Error('Invalid path');const data=await readFile(resolve('dist',file));res.setHeader('Content-Type',extname(file)==='.js'?'text/javascript':extname(file)==='.css'?'text/css':'text/html');res.end(data);}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let httpChecks=0;
try{const base='http://127.0.0.1:'+server.address().port;for(const file of ['index.html',...assets.map(n=>'assets/'+n)]){const response=await fetch(base+'/'+file);assert.equal(response.status,200,file);if(file.endsWith('.js'))assert.match(response.headers.get('content-type'),/javascript/);httpChecks++;}}finally{await new Promise(r=>server.close(r));}
const ivs={hp:31,atk:31,def:31,spa:31,spd:31,spe:31};
const ally=fixtureMon({species:'Pikachu',level:5,nature:'Hardy',ability:'Static',item:'',moves:['Thunder Shock'],ivs,stats:{hp:20,atk:12,def:10,spa:12,spd:11,spe:15},currentHP:20});
const boss={id:'synthetic-hosting-check',title:'Synthetic hosting check',subtitle:'',category:'Test',notes:'',battleEffect:'',pokemon:[{species:'Magikarp',level:'1',nature:'Hardy',ability:'Swift Swim',item:'',moves:['Splash']}]};
const job={id:1,mode:'current-selected',mons:[ally],boss,highest:5,reflection:'fast'};
const one=await runSearchJob({...job,threads:1});const parallel=await runSearchJob({...job,threads:4});assert.deepEqual(parallel.sequence.probability,one.sequence.probability);assert.equal(parallel.sequence.checkpoint.shards.length,4);
const resumed=await runSearchJob({...job,threads:4,resume:parallel.sequence.checkpoint});assert.ok(resumed.sequence.checkpoint.completed>parallel.sequence.checkpoint.completed);
const forbidden=/\.(?:gba|gbc|sav|srm|lua|ss\d|mgba)$/i;const queue=['dist'];while(queue.length){const dir=queue.pop();for(const entry of await readdir(dir,{withFileTypes:true})){assert.equal(forbidden.test(entry.name),false,entry.name);if(entry.isDirectory())queue.push(dir+'/'+entry.name);}}
console.log(JSON.stringify({staticHttpChecks:httpChecks,workerBundles:workers,compiledWorkers:{single:true,parallel:true,resume:true},syntheticDataOnly:true,browserAndHostedQA:false},null,2));

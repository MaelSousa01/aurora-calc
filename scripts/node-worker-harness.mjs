import {Worker} from 'node:worker_threads';
import {readdirSync} from 'node:fs';
import {resolve} from 'node:path';
const shim=`
const {parentPort,workerData,Worker:Thread}=require('node:worker_threads');
const {pathToFileURL}=require('node:url');const {join,basename}=require('node:path');const children=[];
global.self={location:{href:'http://localhost/assets/'+workerData.filename},postMessage:value=>parentPort.postMessage(value)};
global.Worker=class {
 constructor(url){this.worker=new Thread(workerData.shim,{eval:true,workerData:{...workerData,filename:basename(String(url))}});children.push(this.worker);this.worker.on('message',data=>this.onmessage?.({data}));this.worker.on('error',error=>this.onerror?.({message:error.message}));}
 postMessage(value){this.worker.postMessage(value);}terminate(){return this.worker.terminate();}
};
parentPort.on('message',data=>self.onmessage?.({data}));parentPort.on('close',()=>children.forEach(w=>w.terminate()));
import(pathToFileURL(join(workerData.assets,workerData.filename)).href).then(()=>parentPort.postMessage({type:'ready'}));
`;
export async function runSearchJob(job,timeout=60000){
 const assets=resolve('dist/assets'),filename=readdirSync(assets).find(n=>/^advice\.worker-.*\.js$/.test(n));
 if(!filename)throw new Error('Construire l’application avant ce contrôle.');
 const start=performance.now(),worker=new Worker(shim,{eval:true,workerData:{assets,filename,shim}});
 try{return await new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>reject(new Error('Délai de validation dépassé.')),timeout);
  worker.on('error',e=>{clearTimeout(timer);reject(e);});worker.on('message',m=>{
   if(m.type==='ready')worker.postMessage(job);
   if(m.type==='error'){clearTimeout(timer);reject(new Error(m.error));}
   if(m.type==='result'){clearTimeout(timer);resolve({sequence:m.value.sequence,milliseconds:performance.now()-start});}
  });
 });}finally{await worker.terminate();}
}
export function fixtureMon(m){return {id:m.species,pid:0,otid:0,speciesId:0,nickname:m.species,abilitySlot:0,moveIds:[],evs:{hp:0,atk:0,def:0,spa:0,spd:0,spe:0},location:'Équipe',met:0,egg:false,warnings:[],...m};}

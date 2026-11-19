import type {ProbabilityCheckpoint} from './probabilisticTeam';
const memory=new Map<string,ProbabilityCheckpoint>();
function open():Promise<IDBDatabase>{return new Promise((resolve,reject)=>{
 const request=indexedDB.open('radical-link-search-checkpoints',1);
 request.onupgradeneeded=()=>request.result.createObjectStore('checkpoints');
 request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);
});}
export async function saveSearchCheckpoint(key:string,value:ProbabilityCheckpoint){
 memory.delete(key);memory.set(key,structuredClone(value));
 // Disk retains every saved checkpoint; only the recent working set stays in RAM.
 while(memory.size>3)memory.delete(memory.keys().next().value!);
 if(typeof indexedDB==='undefined')return false;
 const db=await open();try{await new Promise<void>((resolve,reject)=>{
  const tx=db.transaction('checkpoints','readwrite');tx.objectStore('checkpoints').put(value,key);
  tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);
 });return true;}finally{db.close();}
}
export async function loadSearchCheckpoint(key:string):Promise<ProbabilityCheckpoint|undefined>{
 const known=memory.get(key);if(known){memory.delete(key);memory.set(key,known);return structuredClone(known);}
 if(typeof indexedDB==='undefined')return undefined;
 const db=await open();try{return await new Promise((resolve,reject)=>{
  const request=db.transaction('checkpoints').objectStore('checkpoints').get(key);
  request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);
 });}finally{db.close();}
}

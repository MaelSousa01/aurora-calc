import {extractSpeciesReference,referenceSpecies,type SpeciesReference} from './smogon';
export interface ReferenceStore {get:(key:string)=>Promise<unknown|undefined>;set:(key:string,value:unknown)=>Promise<void>;}
const cacheName='radical-link-smogon-once-v1';
export function browserReferenceStore():ReferenceStore {
 const memory=new Map<string,unknown>();
 const request=(key:string)=>new Request(new URL('/__radical-link-reference/'+encodeURIComponent(key),location.origin));
 return {async get(key){try{const c=await caches.open(cacheName),hit=await c.match(request(key));if(hit)return await hit.json();}catch{}if(key.startsWith('species:'))try{const value=localStorage.getItem(cacheName+':'+key);if(value)return JSON.parse(value);}catch{}return memory.get(key);},async set(key,value){memory.set(key,value);try{const c=await caches.open(cacheName);await c.put(request(key),new Response(JSON.stringify(value),{headers:{'Content-Type':'application/json'}}));}catch{if(key.startsWith('species:'))try{localStorage.setItem(cacheName+':'+key,JSON.stringify(value));}catch{}}}};
}
const validReference=(v:unknown,species:string):v is SpeciesReference=>!!v&&typeof v==='object'&&(v as SpeciesReference).species===species&&['found','missing'].includes((v as SpeciesReference).status)&&Array.isArray((v as SpeciesReference).sets);
const pendingCatalogues=new WeakMap<ReferenceStore,Map<number,Promise<unknown>>>();
async function catalogueOnce(store:ReferenceStore,generation:number,fetcher:typeof fetch):Promise<unknown>{
 let pending=pendingCatalogues.get(store);if(!pending){pending=new Map();pendingCatalogues.set(store,pending);}const existing=pending.get(generation);if(existing)return existing;
 const task=(async()=>{const key='catalogue:gen'+generation,hit=await store.get(key);if(hit)return hit;
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),8000);
  try{const response=await fetcher(`https://data.pkmn.cc/sets/gen${generation}.json`,{signal:controller.signal,credentials:'omit',referrerPolicy:'no-referrer',mode:'cors',cache:'force-cache'});if(!response.ok)throw new Error('HTTP '+response.status);const text=await response.text();if(text.length>12_000_000)throw new Error('Catalogue trop volumineux');const raw=JSON.parse(text);if(!raw||typeof raw!=='object'||Array.isArray(raw)||Object.keys(raw).length<10)throw new Error('Catalogue inattendu');await store.set(key,raw);return raw;}finally{clearTimeout(timer);}
 })();pending.set(generation,task);try{return await task;}finally{pending.delete(generation);}
}
/** Successful and negative lookups persist indefinitely. Reimports reuse them, with no TTL refresh. */
export async function referencesOnce(species:string[],store:ReferenceStore,fetcher:typeof fetch=fetch,signal?:AbortSignal,progress?:(done:number,total:number)=>void):Promise<SpeciesReference[]>{
 const unique=[...new Set(species.map(referenceSpecies))],result=new Map<string,SpeciesReference>(),pending:string[]=[];
 for(const s of unique){const hit=await store.get('species:'+s);if(validReference(hit,s))result.set(s,hit);else pending.push(s);}
 const checkedAt=new Date().toISOString();let remaining=[...pending],failures=0;
 for(const generation of [9,8,7]){if(!remaining.length)break;if(signal?.aborted)throw new DOMException('Annulé','AbortError');
  let raw:unknown;try{raw=await catalogueOnce(store,generation,fetcher);}catch(e){if(signal?.aborted)throw e;failures++;continue;}
  if(signal?.aborted)throw new DOMException('Annulé','AbortError');
  const next:string[]=[];for(const s of remaining){const entry=extractSpeciesReference(raw,s,generation,checkedAt);if(entry.status==='found'){result.set(s,entry);await store.set('species:'+s,entry);}else next.push(s);}remaining=next;progress?.(unique.length-remaining.length,unique.length);
 }
 for(const s of remaining){const entry:SpeciesReference={species:s,checkedAt,status:failures?'unavailable':'missing',sets:[],note:failures?'Source en ligne indisponible : conseils locaux conservés, nouvel essai possible au prochain import.':'Aucune référence adaptée dans les catalogues consultés, notamment pour certaines formes propres à RR.'};result.set(s,entry);if(!failures)await store.set('species:'+s,entry);}
 return unique.map(s=>result.get(s)!);
}

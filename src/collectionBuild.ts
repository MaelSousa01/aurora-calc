import native from './data/native.json';
import {canonicalItem} from './itemNames';
import {heldItemInfo,itemKey} from './heldItems';
import {itemLocations} from './itemLocations';
import learn from './data/learnsets.json';
import locations from './data/machine-locations.json';
import {resolveMove} from './engine';
import {extractSpeciesReference,referenceSpecies,type SmogonSet} from './smogon';
const catalogues=new Map<number,{at:number;data:unknown}>();
const pending=new Map<number,Promise<unknown>>();
const ttl=60*60*1000;
const normalized=(move:string)=>{const name=resolveMove(move)??move;return name.startsWith('Hidden Power')?'Hidden Power':name;};
export function buildMachines(species:string,set:SmogonSet){
 const entry=(learn.species as Record<string,{t?:number[]}>)[species];
 const used=new Set(set.moves.flat().map(normalized));
 return (entry?.t??[]).flatMap(id=>{
  const move=normalized((learn.moves as Record<string,string>)[id]??'');if(!used.has(move))return [];
  const tm=(learn.tms as Record<string,number>)[id],hm=(learn.hms as Record<string,number>)[id];
  return ([['CT',tm],['CS',hm]] as const).flatMap(([kind,number])=>{
   if(!number)return [];const location=(locations.locations as Record<string,{move:string;where:string;unavailable:boolean}>)[kind+number];
   const matched=location&&normalized(location.move)===move;
   return [{kind,number,move,where:matched?location.where:'Emplacement non documenté.',unavailable:matched&&location.unavailable,source:locations.source}];
  });
 }).sort((a,b)=>a.kind.localeCompare(b.kind)||a.number-b.number);
}
export function smogonURL(species:string,generation=9,format?:string){const slug=referenceSpecies(species).toLowerCase().replace(/[ .]+/g,'-').replace(/[^a-z0-9-]/g,'');return 'https://www.smogon.com/dex/'+({9:'sv',8:'ss',7:'sm'}[generation]??'sv')+'/pokemon/'+slug+'/'+(format?format+'/':'');}
export async function collectionBuilds(species:string,fetcher:typeof fetch=fetch,force=false):Promise<SmogonSet[]>{
 for(const generation of [9,8,7]){
  const hit=catalogues.get(generation);let data=hit&&!force&&Date.now()-hit.at<ttl?hit.data:undefined;
  if(!data){let task=pending.get(generation);if(!task){task=(async()=>{const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),8000);try{const r=await fetcher('https://data.pkmn.cc/sets/gen'+generation+'.json',{signal:controller.signal,credentials:'omit',referrerPolicy:'no-referrer',mode:'cors',cache:'no-cache'});if(!r.ok)throw Error('Smogon : HTTP '+r.status);const text=await r.text();if(text.length>12_000_000)throw Error('Catalogue trop volumineux');const raw=JSON.parse(text);if(!raw||typeof raw!=='object'||Array.isArray(raw))throw Error('Catalogue invalide');catalogues.set(generation,{at:Date.now(),data:raw});return raw;}finally{clearTimeout(timer);}})();pending.set(generation,task);}try{data=await task;}finally{pending.delete(generation);}}
  const source=extractSpeciesReference(data,species,generation,new Date().toISOString());
  if(source.sets.length){const priorities=['ou','uu','ru','nu','pu','zu','ubers','nationaldex','nationaldexou','nationaldexuu','lc','nfe'];const sets=[...source.sets].sort((a,b)=>(priorities.indexOf(a.format)<0?99:priorities.indexOf(a.format))-(priorities.indexOf(b.format)<0?99:priorities.indexOf(b.format)));return sets.map(set=>({...set,url:smogonURL(species,generation,set.format)}));}
 }
 return [];
}

const rrItems=new Set(Object.values(native.catalogs.items).map(itemKey));
export function buildHeldItems(set:SmogonSet){return [...new Set((set.items??[]).map(canonicalItem))].map(name=>({name,label:heldItemInfo(name).label,documented:rrItems.has(itemKey(name)),locations:itemLocations(name)}));}

export async function latestCollectionBuild(species:string,fetcher:typeof fetch=fetch,force=false){return (await collectionBuilds(species,fetcher,force))[0];}

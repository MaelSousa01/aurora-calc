import type {Mon} from './model';
import type {Resources} from './advice';
import {resolveMove,resolveSpecies} from './engine';
import learn from './data/learnsets.json';
export interface SmogonSet {name:string;format:string;generation:number;moves:string[][];abilities:string[];items?:string[];url:string;}
export interface SpeciesReference {species:string;checkedAt:string;status:'found'|'missing'|'unavailable';sets:SmogonSet[];note?:string;}
export interface MoveReference {species:string;core:string[];label:string;url:string;generation?:number;format?:string;setName?:string;excluded?:string[];}
export interface LearningAnalysis {version:1;signature:string;checkedAt:string;status:'found'|'missing'|'unavailable'|'egg'|'error';reference?:MoveReference;next:{move:string;level:number;replace:string|null}[];learnCount:number;note?:string;}
const fold=(s:string)=>s.toLowerCase().replace(/[^a-z0-9]/g,'');
const formats=new Set(['ou','uu','ru','nu','pu','zu','lc','nfe','ubers','nationaldex','nationaldexou','nationaldexuu','nationaldexubers','battlestadiumsingles','monotype','nationaldexmonotype']);
const obj=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const strings=(v:unknown)=>typeof v==='string'?[v]:Array.isArray(v)?v.filter((x):x is string=>typeof x==='string'):[];
export const referenceSpecies=(species:string)=>resolveSpecies(species)??species;
/** The public generation resource is species -> format -> named set. Other metagames are excluded. */
export function extractSpeciesReference(data:unknown,species:string,generation:number,checkedAt:string):SpeciesReference {
 if(!obj(data))throw new Error('Catalogue Smogon invalide.');
 const canonical=referenceSpecies(species),key=Object.keys(data).find(s=>fold(s)===fold(canonical));const root=key?data[key]:undefined,sets:SmogonSet[]=[];
 if(obj(root))for(const [format,variants]of Object.entries(root)){if(!formats.has(format)||!obj(variants))continue;
  for(const [name,raw]of Object.entries(variants)){if(!obj(raw)||!Array.isArray(raw.moves)||raw.moves.length<1||raw.moves.length>4)continue;
   const moves=raw.moves.map(v=>strings(v).filter(s=>s.length<100).slice(0,12));if(moves.some(m=>!m.length))continue;
   const gen=generation===9?'sv':generation===8?'ss':'sm';sets.push({name:name.slice(0,120),format,generation,moves,abilities:strings(raw.ability),items:strings(raw.item),url:`https://www.smogon.com/dex/${gen}/pokemon/${canonical.toLowerCase()}/${format}/`});
  }
 }
 return {species:canonical,checkedAt,status:sets.length?'found':'missing',sets:sets.slice(0,48)};
}
/** Future natural moves plus actual bag/unlocked access; no Smogon EVs/items/Tera are imported. */
export function allowedReferenceMoves(mon:Mon,res:Resources):Set<string>{
 const entry=(learn.species as Record<string,{l?:number[][];t?:number[];u?:number[]}>)[mon.species],names=learn.moves as Record<string,string>;
 const allowed=new Set(mon.moves.map(m=>resolveMove(m)??m));for(const [id,level]of entry?.l??[]){const n=resolveMove(names[id]);if(n&&(level>mon.level||res.access.reminder||allowed.has(n)))allowed.add(n);}
 for(const id of entry?.t??[]){const tm=(learn.tms as Record<string,number>)[id],hm=(learn.hms as Record<string,number>)[id];if(tm&&res.tms.includes(tm)||hm&&res.hms.includes(hm)){const n=resolveMove(names[id]);if(n)allowed.add(n);}}
 for(const id of entry?.u??[])if(res.access.tutorMoves.some(m=>resolveMove(m)===resolveMove(names[id]))){const n=resolveMove(names[id]);if(n)allowed.add(n);}
 return allowed;
}
export function chooseReference(mon:Mon,source:SpeciesReference,res:Resources):MoveReference|undefined{
 if(source.status!=='found'||referenceSpecies(mon.species)!==source.species)return;
 const allowed=allowedReferenceMoves(mon,res),known=new Set(mon.moves.map(m=>resolveMove(m)??m));
 const choices=source.sets.map(set=>{const excluded:string[]=[];const core=set.moves.flatMap(slot=>{const legal=slot.map(raw=>({raw,move:resolveMove(raw)})).filter(x=>{const valid=x.move&&allowed.has(x.move);if(!valid)excluded.push(x.raw);return valid;});const selected=legal.find(x=>known.has(x.move!))??legal[0];return selected?[selected.move!]:[];});
  const abilityCompatible=!set.abilities.length||set.abilities.includes(mon.ability),formatBonus=set.format==='nationaldex'?4:['ou','uu','ru','nu','pu','zu','lc','nfe'].includes(set.format)?3:1;
  return {set,core:[...new Set(core)],excluded,score:core.length*20+core.filter(m=>known.has(m)).length*2+(abilityCompatible?5:0)+formatBonus};
 }).filter(c=>c.core.length>=2).sort((a,b)=>b.score-a.score||a.set.name.localeCompare(b.set.name));
 const c=choices[0];return c?{species:source.species,core:c.core,label:'Référence Smogon adaptée à Radical Red',url:c.set.url,generation:c.set.generation,format:c.set.format,setName:c.set.name,excluded:[...new Set(c.excluded)]}:undefined;
}
export {learningSignature} from './learningSignature';

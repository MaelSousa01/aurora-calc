import {it,expect} from 'vitest';
// @ts-expect-error Node APIs are provided by the test runner, not browser typings.
import {mkdirSync,writeFileSync} from 'node:fs';
import dex from './data/types.json';
import native from './data/native.json';
import {asBoss,buildPokemon,resolveSpecies} from './engine';
import {calcStats,natures} from './parser';
import {fighter,calculateLines,calcSpecies,calcAbilities,calcItems} from './duel';
import {resolveRRMove,nativeMoveKind} from './rrMoveCatalog';
const stats=['hp','atk','def','spa','spd','spe'] as const;
it('audite toutes les identités importables, statistiques natives et sélections du calculateur',()=>{
 const selected=new Map<number,string>();Object.entries(dex.spriteIds).sort(([a],[b])=>a.split('-').length-b.split('-').length||a.length-b.length||a.localeCompare(b)).forEach(([name,id])=>{if(!selected.has(id))selected.set(id,name);});
 const unknown:{id:number;name:string}[]=[],mismatch:unknown[]=[],unhandled:unknown[]=[],damageErrors:unknown[]=[];
 const target=fighter(asBoss({species:'Snorlax',level:'50',nature:'Hardy',ability:'Immunity',item:'',moves:['Tackle']},50));let comparable=0,statChecks=0;const statErrors:unknown[]=[];
 for(const [id,name]of selected){const resolved=resolveSpecies(name);if(!resolved){unknown.push({id,name});continue;}try{const mon=asBoss({species:name,level:'50',nature:'Hardy',ability:'',item:'',moves:['Tackle']},50);mon.speciesId=id;const p=buildPokemon(mon);const base=(native.catalogs.base_stats as Record<string,Record<string,number>>)[id];if(base){comparable++;const delta=stats.filter(k=>p.species.baseStats[k]!==base[k]);if(delta.length)mismatch.push({id,name,resolved,differences:delta.map(k=>({stat:k,rom:base[k],calculator:p.species.baseStats[k]}))});}const r=calculateLines(fighter(mon),target,{attackerSide:{},defenderSide:{}});if(r.lines[0].error)damageErrors.push({id,name,error:r.lines[0].error});}catch(e){unhandled.push({id,name,error:String(e)});}}
 const freeFailures=calcSpecies.flatMap(name=>{try{fighter(asBoss({species:name,level:'50',nature:'Hardy',ability:'',item:'',moves:[]},50));return [];}catch(e){return [{name,error:String(e)}];}});
 const ordinaryMoves=Object.entries(native.catalogs.moves).filter(([id])=>Number(id)>0&&nativeMoveKind(Number(id))==='ordinary');const unresolvedMoves=ordinaryMoves.filter(([,name])=>!resolveRRMove(name));
 const moveErrors=ordinaryMoves.flatMap(([id,name])=>{const source={...target,mon:{...target.mon,moves:[name]}};try{const line=calculateLines(source,target,{attackerSide:{},defenderSide:{}}).lines[0];return line.error?[{id,name,error:line.error}]:[];}catch(e){return [{id,name,error:String(e)}];}});
 const itemErrors=calcItems.flatMap(item=>{try{const f=fighter({...target.mon,item});const r=calculateLines(f,target,{attackerSide:{},defenderSide:{}});return r.lines[0].error?[{item,error:r.lines[0].error}]:[];}catch(e){return [{item,error:String(e)}];}});
 const abilityErrors=calcAbilities.flatMap(ability=>{try{const f=fighter({...target.mon,ability});const r=calculateLines(f,target,{attackerSide:{},defenderSide:{}});return r.lines[0].error?[{ability,error:r.lines[0].error}]:[];}catch(e){return [{ability,error:String(e)}];}});
 for(const [id,name]of selected){if(!resolveSpecies(name))continue;for(const nature of natures){const mon=asBoss({species:name,level:'50',nature,ability:'',item:'',moves:[]},50);mon.speciesId=id;mon.ivs={hp:0,atk:7,def:13,spa:19,spd:25,spe:31};const actual=buildPokemon(mon).rawStats,expected=calcStats(id,50,mon.ivs,{hp:0,atk:0,def:0,spa:0,spd:0,spe:0},nature);statChecks++;if(stats.some(k=>actual[k]!==expected[k]))statErrors.push({id,name,nature,actual,expected});}}
 const mappedIds=new Set(selected.keys());const fallback=Object.entries(native.catalogs.species).filter(([id,name])=>Number(id)>0&&!mappedIds.has(Number(id))&&name!=='?').map(([id,name])=>({id:Number(id),name,resolved:resolveSpecies(name),classification:name==='Bad Egg'?'invalid-egg':!resolveSpecies(name)?'unresolved-fallback':'numeric-form-needs-review'}));
 const result={fallback,statChecks,statErrors,moveErrors,itemErrors,abilityErrors,method:'Catalogue local RR et moteur embarqué ; aucun tour ROM exécuté.',importedIdentities:selected.size,comparable,unknown,mismatch,unhandled,damageErrors,freeSelections:calcSpecies.length,freeFailures,ordinaryMoves:ordinaryMoves.length,unresolvedMoves,abilityChoices:calcAbilities.length,itemChoices:calcItems.length};mkdirSync('.test-temp/calculator-global',{recursive:true});writeFileSync('.test-temp/calculator-global/coverage.json',JSON.stringify(result,null,2));
 expect(statErrors).toEqual([]);expect(moveErrors).toEqual([]);expect(itemErrors).toEqual([]);expect(abilityErrors).toEqual([]);expect(selected.size).toBeGreaterThan(1000);expect(freeFailures).toEqual([]);expect(unknown).toEqual([]);expect(mismatch).toEqual([]);expect(unhandled).toEqual([]);expect(damageErrors).toEqual([]);expect(unresolvedMoves).toEqual([]);
});

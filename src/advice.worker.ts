import {comparePreparation} from './preparationComparison';
import {installPolicySamples} from './policyCalibration';
import {parallelTeamSearch,searchThreads} from './parallelSearch';
import {isReflectionMode,legacyMode,type ReflectionMode} from './reflectionBudget';
import type {TeamSearchMode} from './teamSequence';
import {optimizePokemon,solveTeam,currentBuildReport,defaultAccess,type Resources,admissionReason} from './advice';
import type {Mon} from './model';
import type {Boss} from './engine';
interface Job {calibration?:import('./policyCalibration').PolicySample[];threads?:number;resume?:import('./probabilisticTeam').ProbabilityCheckpoint;reflection?:ReflectionMode;searchMode?:TeamSearchMode;id:number;mode:'single'|'team'|'selected'|'current'|'current-selected';mons:Mon[];boss:Boss;highest:number;resources:Resources;}
self.onmessage=async(event:MessageEvent<Job>)=>{
 const job=event.data;installPolicySamples(job.calibration??[]);
 try{
  const fixed=job.mode==='current-selected',current=job.mode==='current'||fixed;
  if(fixed&&(job.mons.length<1||job.mons.length>6||new Set(job.mons.map(m=>m.id)).size!==job.mons.length))throw new Error('Sélectionnez de un à six Pokémon distincts.');
  const eligible=job.mons.filter(m=>!admissionReason(m,job.boss)&&(!current||m.currentHP!==0));
  if(fixed&&eligible.length!==job.mons.length)throw new Error('Un Pokémon sélectionné n’est plus admissible ou est K.-O. Corrigez la sélection.');
  const reports:import('./advice').Advice[]=[];
  const failures:string[]=job.mons.filter(m=>admissionReason(m,job.boss)).map(m=>`${m.species} : ${admissionReason(m,job.boss)}`);
  for(const [i,mon]of eligible.entries()){
   self.postMessage({id:job.id,type:'progress',completed:i,total:eligible.length,species:mon.species});
   try{reports.push(current?currentBuildReport(mon,job.boss,job.highest):optimizePokemon(mon,job.boss,job.highest,job.resources,job.mode==='single'));}
   catch(e){failures.push(`${mon.species} : ${e instanceof Error?e.message:String(e)}`);}
  }
  if(fixed&&reports.length!==eligible.length)throw new Error('Équipe conservée : analyse interrompue, un membre ne peut pas être calculé. '+failures.join(' ; '));
  if(!reports.length)throw new Error(failures.join('\n')||'Aucun Pokémon admissible.');
  const resources=job.resources??{access:defaultAccess,counts:{},items:[],tms:[],hms:[],inventoryImported:false};
  const reflection=isReflectionMode(job.reflection)?job.reflection:undefined;
  const search={calibration:job.calibration,resume:fixed?job.resume:undefined,fixedTeam:fixed,mode:reflection?legacyMode(reflection):job.searchMode,reflection:fixed?reflection:undefined,highest:job.highest};
  const checkpoint=(value:import('./advice').TeamPlan)=>self.postMessage({id:job.id,type:'checkpoint',value,failures});
  let value;
  if(fixed&&reflection&&searchThreads(job.threads)>1){
   const sequence=await parallelTeamSearch(reports.map(r=>r.best),job.boss,search,searchThreads(job.threads),s=>checkpoint(solveTeam(reports,job.boss,resources,6,{...search,precomputedSequence:s})));
   value=solveTeam(reports,job.boss,resources,6,{...search,precomputedSequence:sequence});
  }else value=job.mode==='single'?reports[0]:solveTeam(reports,job.boss,resources,job.mode==='selected'?eligible.length:6,{...search,onPlanCheckpoint:fixed?checkpoint:undefined,progress:p=>self.postMessage({id:job.id,type:'search-progress',...p})});
  if((job.mode==='selected'||job.mode==='team')&&'members' in value){self.postMessage({id:job.id,type:'progress',completed:reports.length,total:reports.length,species:'Validation avant / après de la préparation'});value=comparePreparation(value,eligible,job.boss,job.highest,job.calibration);}
  self.postMessage({id:job.id,type:'result',mode:job.mode,value,failures});
 }catch(e){self.postMessage({id:job.id,type:'error',failures:job.mons.map(m=>`${m.species} : ${admissionReason(m,job.boss)??'Échec de calcul ; voir le message.'}`),error:e instanceof Error?e.message:String(e)});}
};

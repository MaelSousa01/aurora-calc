import {stopCounts} from './trialDiagnostics';
import {assessProbabilisticTeam,victoryEstimate,preferObservedLead,type ProbabilityCheckpoint} from './probabilisticTeam';
import {addBattleOutcomes,compareBattleEstimates} from './battleOutcomes';
import {reflectionProfiles} from './reflectionBudget';
import type {Variant} from './advice';
import type {Boss} from './engine';
import type {SequenceOptions,TeamSequence} from './teamSequence';
import {maximumHP} from './engine';
import {battleWon,battleFinished} from './battleState';
export function searchThreads(value:unknown,hardware=4){return Math.max(1,Math.min(12,Math.floor(Number(value)||Math.min(4,hardware))));}
/** Independent RNG streams validate a shared prepared strategy. Training games
 * are never included in the validation frequencies. */
export async function parallelTeamSearch(team:Variant[],boss:Boss,options:SequenceOptions,threads:number,onCheckpoint:(s:TeamSequence)=>void):Promise<TeamSequence>{
 const count=searchThreads(threads),profile=reflectionProfiles[options.reflection??'balanced'];
 if(count===1)return assessProbabilisticTeam(team,boss,options);
 if(options.resume?.shards&&options.resume.shards.length!==count)throw new Error('Reprenez avec le même nombre de threads.');
 if(options.resume&&!options.resume.shards&&options.resume.completed>0)throw new Error('Un point de reprise mono-thread doit être repris avec un seul thread.');
 const started=performance.now();
 const prepared=options.resume?undefined:assessProbabilisticTeam(team,boss,{...options,probabilityTrials:0,milliseconds:Math.min(10000,(profile.milliseconds??40000)*.25)});
 const base=prepared?.checkpoint??options.resume!;
 const latest:TeamSequence[]=[];const workers:Worker[]=[];let lastPublish=0;
 try{
  const results=await Promise.all(Array.from({length:count},(_,i)=>new Promise<TeamSequence>((resolve,reject)=>{
   const worker=new Worker(new URL('./validation.worker.ts',import.meta.url),{type:'module'});workers.push(worker);
   worker.onmessage=event=>{const m=event.data;if(m.type==='error'){reject(new Error(m.error));return;}if(m.type==='checkpoint'||m.type==='result'){
    latest[i]=m.value;
    if(latest.filter(Boolean).length===count&&(m.type==='result'||performance.now()-lastPublish>5000)){lastPublish=performance.now();onCheckpoint(mergeValidationResults(latest,base.sharedBase??base,performance.now()-started));}
    if(m.type==='result'){worker.terminate();resolve(m.value);}
   }};worker.onerror=e=>reject(new Error(e.message||'Échec du thread de validation.'));
   worker.postMessage({team,boss,options:{...options,checkpoint:undefined,progress:undefined,resume:options.resume?.shards?.[i]??base,seedOffset:i,seedStride:count,budget:{...options.budget,simulations:Math.max(1,Math.floor(profile.simulations/count))},milliseconds:profile.milliseconds===null?Infinity:Math.max(1,profile.milliseconds-(performance.now()-started)),probabilityTrials:Math.max(team.length,Math.ceil(profile.trials/count))}});
  })));
  return mergeValidationResults(results,base.sharedBase??base,performance.now()-started);
 }finally{workers.forEach(w=>w.terminate());}
}
export function mergeValidationResults(results:TeamSequence[],base:ProbabilityCheckpoint,elapsed:number):TeamSequence{
 if(!results.length)throw new Error('Aucun résultat de validation.');
 const shards=results.map(r=>r.checkpoint!);if(shards.some(s=>!s||s.fingerprint!==base.fingerprint))throw new Error('Résultats de combats incompatibles.');
 const openings=results[0].openings.map(o=>{
  const rows=results.map(r=>r.openings.find(x=>x.leadIds.join('|')===o.leadIds.join('|'))!);
  const records=shards.flatMap(s=>s.openings.find(x=>x.leads.map(v=>v.mon.id).join('|')===o.leadIds.join('|'))?.outcomes??[]);
  const probability=addBattleOutcomes(victoryEstimate(rows.reduce((n,r)=>n+(r.probability?.wins??0),0),rows.reduce((n,r)=>n+(r.probability?.losses??0),0),rows.reduce((n,r)=>n+(r.probability?.unresolved??0),0),rows.some(r=>r.probability?.policyUncertain)),records);
  const representative=rows.find(r=>r.completion==='won')??rows[0];
  return {...representative,probability};
 });
 // Small samples keep the equal-budget tactical prior; intervals cannot certify
 // a superiority simply because a thread happened to finish an extra game.
 const prior=[...openings].sort((a,b)=>(b.openingScore??0)-(a.openingScore??0))[0];
 // Compare the same prefix within EACH seed stream. Uneven worker completion
 // must not favour a lead that happened to receive easier/additional seeds.
 const matched=shards.map(s=>Math.min(...s.openings.map(o=>o.verdicts.length)));
 const evidence=(ids:string[])=>{const rows=shards.flatMap((s,i)=>s.openings.find(o=>o.leads.map(v=>v.mon.id).join('|')===ids.join('|'))!.outcomes.slice(0,matched[i]));return addBattleOutcomes(victoryEstimate(rows.filter(r=>r.perfect).length,rows.filter(r=>r.valid&&r.deaths>0).length,rows.filter(r=>!r.valid||!r.perfect&&r.deaths===0).length,true),rows);};
 const strongest=[...openings].sort((a,b)=>compareBattleEstimates(evidence(b.leadIds),evidence(a.leadIds)))[0];
 const strongestEvidence=evidence(strongest.leadIds),priorEvidence=evidence(prior.leadIds);
 const chooseEvidence=strongestEvidence.trials>=8&&(strongestEvidence.wins>=2||(strongestEvidence.battleWins??0)>=2)&&compareBattleEstimates(strongestEvidence,priorEvidence)>0;
 const chosen=(chooseEvidence||preferObservedLead(strongestEvidence,priorEvidence))?strongest:prior;
 const source=results.find(r=>r.leadIds.join('|')===chosen.leadIds.join('|')&&r.completion==='won')??results.find(r=>r.leadIds.join('|')===chosen.leadIds.join('|'))??results[0];
 const chosenStates=shards.flatMap(s=>s.openings).filter(o=>o.leads.map(v=>v.mon.id).join('|')===chosen.leadIds.join('|'));
 const representative=chosenStates.find(o=>o.representative?.verdict==='win')?.representative??chosenStates.find(o=>o.last)?.last;
 const own=representative?[...representative.state.allies,...representative.state.bench]:[],foes=representative?[...representative.state.enemies,...representative.state.reserve]:[];
 const metrics=representative?{turns:representative.line.length,depthReached:representative.line.length,deaths:own.filter(a=>a.unit.hp<=0).length,remaining:foes.filter(a=>a.unit.hp>0).length,progress:foes.reduce((n,a)=>n+100*(1-a.unit.hp/maximumHP(a.mon)),0),health:own.reduce((n,a)=>n+100*a.unit.hp/maximumHP(a.mon),0),switches:representative.switches,completion:representative.verdict==='unresolved'?'incomplete' as const:battleWon(representative.state)?representative.verdict==='win'?'won' as const:'won-with-losses' as const:battleFinished(representative.state)?'lost' as const:'incomplete' as const}:chosen;
 const warnings=[...new Set(results.flatMap(r=>r.warnings).filter(w=>!w.startsWith('Lead provisoire')&&!w.startsWith('Lead retenu')))];
 warnings.push(`Validation sur ${results.length} threads : flux aléatoires disjoints et stratégie préparée partagée. Les intervalles restent conditionnels au modèle et à la politique simulée.`);
 if(chosen===prior)warnings.push('Lead provisoire : les échantillons ne démontrent pas la supériorité statistique d’une autre ouverture.');
 else warnings.push('Lead provisoire : meilleur objectif estimé sur les graines communes ; supériorité statistique non certifiée.');
 const delta=(key:'simulations'|'nodes'|'cacheHits'|'completed')=>results.reduce((n,r)=>n+(r.checkpoint![key]-base[key]),base[key]);
 const mergedOpenings=base.openings.map(o=>{const rows=shards.map(s=>s.openings.find(x=>x.leads.map(v=>v.mon.id).join('|')===o.leads.map(v=>v.mon.id).join('|'))!);return {...o,outcomes:rows.flatMap(r=>r.outcomes),wins:rows.reduce((n,r)=>n+r.wins,0),losses:rows.reduce((n,r)=>n+r.losses,0),unresolved:rows.reduce((n,r)=>n+r.unresolved,0),verdicts:rows.flatMap(r=>r.verdicts),winQuality:rows.reduce((n,r)=>n+r.winQuality,0),trials:rows.flatMap(r=>r.trials).slice(-24),representative:rows.find(r=>r.representative)?.representative,last:rows.find(r=>r.last)?.last};});
 const checkpoint:ProbabilityCheckpoint={...base,openings:mergedOpenings,sharedBase:base,shards,simulations:delta('simulations'),nodes:delta('nodes'),cacheHits:delta('cacheHits'),completed:delta('completed'),elapsed,warnings};
 return {...source,diagnostics:stopCounts(mergedOpenings.flatMap(o=>o.outcomes)),checkpoint,elapsedMs:elapsed,leadIds:chosen.leadIds,openings,probability:chosen.probability,score:chosen.probability.interval[0]*1000,line:representative?.line??(source.leadIds.join('|')===chosen.leadIds.join('|')?source.line:[]),...metrics,complete:chosen.probability.trials>0&&chosen.probability.unresolved===0&&chosen.probability.globalUnresolved===0,simulations:checkpoint.simulations,totalSimulations:checkpoint.simulations,nodes:checkpoint.nodes,responseEvaluations:checkpoint.simulations,responseCandidates:checkpoint.simulations,statesExplored:results.reduce((n,r)=>n+r.statesExplored,0),warnings,strategyTransitions:base.strategyTransitions??0,validationTransitions:results.reduce((n,r)=>n+((r.validationTransitions??0)-(base.validationTransitions??0)),base.validationTransitions??0)};
}

import type {Action} from './tactics';
import type {BattleState} from './battleState';
import {enemyPolicy,incomingOdds} from './enemyPolicy';
import {actionKey} from './sequenceActions';
import {RR_ROM_SHA1,RR_AI_REVISION} from './rrAiEvidence';
import {rrMoveData} from './rrMoveCatalog';
export interface OracleSample {
 id:string;encounterGroup:string;split:'development'|'evaluation';
 provenance:{kind:'mgba-rom';romSha1:string;capture:string;stateHash:string;seed?:string;[key:string]:unknown};
 state:BattleState;actor:string;
 /** Selection recorded before execution. A fainted/flinched battler's absent move is not a selection. */
 phase:'selection'|'replacement';actual:Action;referenceScores?:{target:number;values:Record<string,number>}[];
}
interface Count {correct:number;total:number;accuracy:number|null;}
const count=():Count=>({correct:0,total:0,accuracy:null});
const add=(m:Count,ok:boolean)=>{m.total++;m.correct+=Number(ok);m.accuracy=m.correct/m.total;};
const spread=(a:Action)=>a.kind==='attack'&&['allAdjacent','allAdjacentFoes','all'].includes(rrMoveData(a.move)?.target??'');
export const equivalentOracleAction=(a:Action,b:Action)=>actionKey(a)===actionKey(b)||spread(a)&&a.actor===b.actor&&a.kind===b.kind&&a.move===b.move&&a.switchTo===b.switchTo;
/** Held-out oracle runner. No supplied ROM decisions => null accuracy/calibration,
 * never a percentage inferred from synthetic regressions or source examples. */
export function evaluateOracle(samples:OracleSample[],developmentGroups:string[]=[],options:{purpose?:'development'|'evaluation';predictor?:typeof enemyPolicy}={}){
 const purpose=options.purpose??'evaluation';
 const attack=count(),attackExact=count(),moveOnly=count(),switchDecision=count(),incoming=count(),incomingVoluntary=count(),incomingReplacement=count();const switchConfusion={truePositive:0,falsePositive:0,falseNegative:0,trueNegative:0};let supportMisses=0,impossible=0,brierSum=0,calibrated=0;
 const bins=Array.from({length:10},()=>({n:0,p:0,y:0}));
 const cases:{id:string;phase:string;top:Action|undefined;actual:Action;represented:boolean;probability:number|null;divergence:string|null;predictions?:{action:Action;calculationWeight:number}[]}[]=[];
 const ids=new Set<string>();
 for(const sample of samples){
  if(!sample.encounterGroup||sample.split!==purpose||purpose==='evaluation'&&developmentGroups.includes(sample.encounterGroup))throw new Error('Evaluation leakage: '+sample.id);
  if(sample.provenance.kind!=='mgba-rom'||sample.provenance.fixtureOnly===true||sample.provenance.romSha1!==RR_ROM_SHA1||!sample.provenance.capture||!sample.provenance.stateHash)throw new Error('Missing RR 4.1 oracle provenance: '+sample.id);
  if(ids.has(sample.id))throw new Error('Duplicate oracle record: '+sample.id);ids.add(sample.id);
  if(sample.actual.actor!==sample.actor)throw new Error('Oracle actor mismatch: '+sample.id);
  if(sample.phase==='replacement'){
   const odds=incomingOdds(sample.state),top=odds[0];add(incoming,top?.value===sample.actual.switchTo);add(incomingReplacement,top?.value===sample.actual.switchTo);
   const represented=odds.some(r=>r.value===sample.actual.switchTo);supportMisses+=Number(!represented);
   cases.push({id:sample.id,phase:sample.phase,top:top?{actor:sample.actor,kind:'switch',move:'Switch',switchTo:top.value}:undefined,actual:sample.actual,represented,probability:null,divergence:!represented?'incoming-absent-from-support':top?.value!==sample.actual.switchTo?'incoming-ranking':null});continue;
  }
  const p=(options.predictor??enemyPolicy)(sample.state),marginal=new Map<string,{action:Action;weight:number}>();
  for(const r of p.rows){const action=r.value.find(a=>a.actor===sample.actor);if(!action)continue;const k=actionKey(action),old=marginal.get(k);if(old)old.weight+=r.probability;else marginal.set(k,{action,weight:r.probability});}
  const ordered=[...marginal.values()].sort((a,b)=>b.weight-a.weight),top=ordered[0]?.action;
  const predictedSwitch=top?.kind==='switch',actualSwitch=sample.actual.kind==='switch';
  add(switchDecision,!!top&&predictedSwitch===actualSwitch);
  if(predictedSwitch&&actualSwitch)switchConfusion.truePositive++;else if(predictedSwitch)switchConfusion.falsePositive++;else if(actualSwitch)switchConfusion.falseNegative++;else switchConfusion.trueNegative++;
  if(sample.actual.kind!=='switch'){
   const bestMove=ordered.find(r=>r.action.kind!=='switch')?.action;
   add(moveOnly,!!bestMove&&bestMove.move===sample.actual.move);
   add(attackExact,!!bestMove&&bestMove.move===sample.actual.move&&bestMove.target===sample.actual.target);
   add(attack,!!bestMove&&equivalentOracleAction(bestMove,sample.actual));
  } else {const bestSwitch=ordered.find(r=>r.action.kind==='switch')?.action;add(incoming,bestSwitch?.switchTo===sample.actual.switchTo);add(incomingVoluntary,bestSwitch?.switchTo===sample.actual.switchTo);}
  const represented=ordered.some(r=>equivalentOracleAction(r.action,sample.actual));supportMisses+=Number(!represented);impossible+=Number(p.complete&&!represented);
  // Score only genuine full probabilities, not calculationWeight or a null probability.
  const known=p.complete&&p.actions.every(r=>r.probability!==null);
  let probability:number|null=null;
  if(known){const aggregate=new Map<string,number>();for(const r of p.actions){const a=r.actions.find(a=>a.actor===sample.actor);if(a)aggregate.set(actionKey(a),(aggregate.get(actionKey(a))??0)+r.probability!);}
   const key=actionKey(sample.actual);probability=aggregate.get(key)??0;
   brierSum+=[...new Set([...aggregate.keys(),key])].reduce((n,k)=>n+((aggregate.get(k)??0)-Number(k===key))**2,0);calibrated++;
   const topKey=top? actionKey(top):'',confidence=aggregate.get(topKey)??0,bin=bins[Math.min(9,Math.floor(confidence*10))];bin.n++;bin.p+=confidence;bin.y+=Number(topKey===key);
  }
  const divergence=!represented?(actualSwitch?'switch-trigger-or-incoming-missing':'move-or-target-missing'):!top?'missing-prediction':predictedSwitch!==actualSwitch?'attack-switch-ranking':!equivalentOracleAction(top,sample.actual)?actualSwitch?'incoming-ranking':'move-or-target-ranking':null;
  cases.push({id:sample.id,phase:sample.phase,top,actual:sample.actual,represented,probability,divergence,predictions:ordered.map(r=>({action:r.action,calculationWeight:r.weight}))});
 }
 return {sourceRevision:RR_AI_REVISION,purpose,independentValidation:purpose==='evaluation',records:samples.length,coverage:{encounterGroups:new Set(samples.map(s=>s.encounterGroup)).size,states:new Set(samples.map(s=>s.provenance.stateHash)).size,seeds:new Set(samples.map(s=>s.provenance.seed).filter(Boolean)).size,phases:{selection:samples.filter(s=>s.phase==='selection').length,replacement:samples.filter(s=>s.phase==='replacement').length}},attack,attackExact,moveOnly,switchDecision:{...switchDecision,confusion:switchConfusion,precision:switchConfusion.truePositive+switchConfusion.falsePositive?switchConfusion.truePositive/(switchConfusion.truePositive+switchConfusion.falsePositive):null,recall:switchConfusion.truePositive+switchConfusion.falseNegative?switchConfusion.truePositive/(switchConfusion.truePositive+switchConfusion.falseNegative):null},incoming,
  incomingVoluntary,incomingReplacement,supportMisses:{count:supportMisses,rate:samples.length?supportMisses/samples.length:null},
  falselyImpossible:{count:impossible,rate:samples.length?impossible/samples.length:null},
  calibration:{eligible:calibrated,abstained:samples.length-calibrated,brier:calibrated?brierSum/calibrated:null,ece:calibrated?bins.reduce((n,b)=>n+(b.n?Math.abs(b.p-b.y):0),0)/calibrated:null},cases};
}

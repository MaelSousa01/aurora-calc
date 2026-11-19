import {turnDistribution} from './probabilisticRound';
import type {BattleState} from './battleState';
import type {Action,Conditions,Unit} from './tactics';
import {actionKey} from './sequenceActions';
export interface ObservationSupport {complete:boolean;units:Record<string,{hpMin:number;hpMax:number;hpValues:number[];values:Record<string,unknown[]>}>;}
export interface ModalObservation {responseSupport?:{complete:boolean;actions:{action:Action;probability:number}[]};support?:ObservationSupport;actions:Action[];units:Record<string,{hp:number;unit?:Unit}>;conditions?:Conditions;source?:'modal';probability?:number;unexplored?:number;uncertainties?:string[];}
/** One JOINT modal outcome, not independently chosen HP/status marginals. */
export function modalObservation(state:BattleState,actions:Action[],response?:Action[],limit=768):ModalObservation|undefined{
 const result=turnDistribution(state,actions,limit,response),groups=new Map<string,{probability:number;value:ModalObservation}>();
 for(const row of result.rows){if(row.value.mechanicsUnknown)continue;const out=row.value.outcome,units=Object.fromEntries([...out.allies,...out.enemies,...out.bench,...out.enemyBench].map(a=>[a.key,{hp:a.unit.hp,unit:structuredClone(a.unit)}]));
  const value:ModalObservation={actions:[...actions,...row.value.response],units,conditions:structuredClone(out.conditions),source:'modal',uncertainties:row.value.uncertainties};
  // Replacement choices happen after the observed turn: marginalize them here.
  const key=JSON.stringify([value.actions,units,value.conditions]),old=groups.get(key);if(old)old.probability+=row.probability;else groups.set(key,{probability:row.probability,value});
 }
 const support:ObservationSupport={complete:result.unexplored<1e-9&&!result.sampled&&result.rows.every(r=>!r.value.mechanicsUnknown&&!r.value.policyUnknown),units:{}};
 for(const row of result.rows)for(const a of [...row.value.outcome.allies,...row.value.outcome.enemies,...row.value.outcome.bench,...row.value.outcome.enemyBench]){
  const unit=support.units[a.key]??={hpMin:Infinity,hpMax:-Infinity,hpValues:[],values:{}};unit.hpMin=Math.min(unit.hpMin,a.unit.hp);unit.hpMax=Math.max(unit.hpMax,a.unit.hp);if(!unit.hpValues.includes(a.unit.hp))unit.hpValues.push(a.unit.hp);
  for(const field of ['status','boosts','used','heldItem','lostItem','abilityOverride','originalAbility','flashFire','pp','substituteHP','sleepTurns','confusionTurns','tauntTurns','toxicTurns']){const value=(a.unit as unknown as Record<string,unknown>)[field];const values=unit.values[field]??=[];if(!values.some(v=>JSON.stringify(v)===JSON.stringify(value)))values.push(structuredClone(value));}
 }
 const responseRows=new Map<string,{action:Action;probability:number}>();
 for(const row of result.rows)for(const action of row.value.response){const key=actionKey(action),known=responseRows.get(key);if(known)known.probability+=row.probability;else responseRows.set(key,{action,probability:row.probability});}
 const best=[...groups.values()].sort((a,b)=>b.probability-a.probability)[0];return best?{...best.value,support,responseSupport:{complete:result.unexplored<1e-9&&!result.sampled&&result.rows.every(r=>!r.value.policyUnknown),actions:[...responseRows.values()]},probability:best.probability,unexplored:result.unexplored,uncertainties:[...(best.value.uncertainties??[]),...(result.unexplored>1e-9?['Préremplissage : résultat le plus probable parmi les branches explorées ; mode global non certifié.']:[])]}:undefined;
}

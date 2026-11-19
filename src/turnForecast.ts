import {modalObservation,type ModalObservation} from './modalObservation';
import {sampleEnemyResponses} from './enemyResponses';
import {simulateRoundBranches} from './roundBranches';
import {predictEnemy,type EnemyPrediction} from './aiPrediction';
import {voluntarySwitches,predictIncoming,type IncomingPrediction} from './aiSwitch';
import {speed} from './engine';
import {tacticalPokemon} from './battleEffects';
import {buildPokemon} from './engine';
import {possibleActions,simulateRound,type Action,type Actor,type Conditions,type OrderStep,type Unit} from './tactics';
export interface ForecastCase {before:number;taken:number;adjustment:number;after:number;consumedItem?:string;}
export interface ActorForecast {key:string;hp:number;maxHP:number;afterMin:number;afterMax:number;takenMin:number;takenMax:number;dealtMin:number;dealtMax:number;cloneMax:number;speedBefore:number;speedAfter:number;worst:ForecastCase;best:ForecastCase;}
export interface TurnForecast {observation?:ModalObservation;prediction?:EnemyPrediction;incoming?:IncomingPrediction[];actors:ActorForecast[];scenarios:number;truncated:boolean;anticipatedResponse:Action[];order:OrderStep[];}
export function forecastTurn(allies:Actor[],enemies:Actor[],bench:Actor[],conditions:Conditions,actions:Action[],reserve:Actor[]=[]):TurnForecast{
 const prediction=predictEnemy(allies,enemies,reserve,conditions,bench);
 const observation=modalObservation({allies,enemies,bench,reserve,conditions},actions);
 const modalResponse=observation?.actions.filter(a=>enemies.some(e=>e.key===a.actor));
 const anticipatedResponse=modalResponse?.length?modalResponse:prediction.anticipated;
 const simulationBench=[...bench,...reserve];
 const lists=enemies.filter(e=>e.unit.hp>0).map(e=>[...possibleActions(e,allies,enemies,reserve,true),...voluntarySwitches(e,allies,enemies,reserve,conditions).map(s=>s.action)]);
 const sampled=sampleEnemyResponses(lists,128,[...allies,...enemies,...simulationBench],prediction.decisions.flatMap(d=>d.switches.map(s=>s.action))),responses=sampled.rows;
 const pairs=responses.flatMap(response=>[...simulateRoundBranches(allies,enemies,simulationBench,conditions,actions,response),...simulateRoundBranches(allies,enemies,simulationBench,conditions,actions,response,false,true),...simulateRoundBranches(allies,enemies,simulationBench,conditions,actions,response,true)].map(outcome=>({response,outcome})));
 const outcomes=pairs.map(p=>p.outcome);
 const threatening=[...pairs].sort((a,b)=>b.outcome.deaths-a.outcome.deaths||a.outcome.teamHealth-b.outcome.teamHealth||a.outcome.kos-b.outcome.kos||a.outcome.progress-b.outcome.progress);
 const anticipated=anticipatedResponse.length?simulateRoundBranches(allies,enemies,simulationBench,conditions,actions,anticipatedResponse).sort((a,b)=>b.deaths-a.deaths||a.teamHealth-b.teamHealth)[0]:threatening[0]?.outcome;const velocity=(a:Actor,c:Conditions)=>speed(tacticalPokemon(a),{weather:c.weather,terrain:c.terrain,attackerSide:{isTailwind:(a.key.startsWith('a-')?c.allies:c.enemies).tailwind}});
 const normal=simulateRoundBranches(allies,enemies,simulationBench,conditions,actions,anticipatedResponse.length?anticipatedResponse:threatening[0]?.response??[],false,false,1,'enemy-max-player-min')[0];
 const participants=[...allies,...enemies,...[...bench,...reserve].filter(b=>!allies.some(a=>a.key===b.key)&&!enemies.some(a=>a.key===b.key)&&(actions.some(a=>a.switchTo===b.key)||pairs.some(p=>p.response.some(a=>a.switchTo===b.key))||outcomes.some(o=>o.transitions.some(t=>t.to===b.key))))];
 return {observation,prediction,incoming:anticipated?.enemies.some(e=>e.unit.hp<=0)?predictIncoming(reserve,anticipated.allies,anticipated.enemies,anticipated.conditions,allies.length+bench.length):undefined,order:anticipated?.order??[],anticipatedResponse:anticipatedResponse.length?anticipatedResponse:threatening[0]?.response??[],scenarios:outcomes.length,truncated:sampled.truncated,actors:participants.map(a=>{
  const hp=outcomes.map(o=>[...o.allies,...o.enemies,...o.bench,...o.enemyBench].find(b=>b.key===a.key)?.unit.hp??a.unit.hp);const trace=outcomes.map(o=>o.trace[a.key]);
  const cases=outcomes.map((o,i)=>{const unit=[...o.allies,...o.enemies,...o.bench,...o.enemyBench].find(b=>b.key===a.key)?.unit;const before=o.trace[a.key].before;return {before,taken:trace[i].taken,adjustment:hp[i]-before+trace[i].taken,after:hp[i],consumedItem:!a.unit.used&&unit?.used?(a.unit.heldItem??a.mon.item)||undefined:undefined};}).sort((a,b)=>a.after-b.after||b.taken-a.taken);
  const afterActor=anticipated?[...anticipated.allies,...anticipated.enemies,...anticipated.bench,...anticipated.enemyBench].find(b=>b.key===a.key):a;return {key:a.key,hp:a.unit.hp,speedBefore:velocity(a,conditions),speedAfter:afterActor?velocity(afterActor,anticipated?.conditions??conditions):0,maxHP:buildPokemon(a.mon).maxHP(),afterMin:Math.min(...hp),afterMax:Math.max(...hp),takenMin:Math.min(...trace.map(t=>t.taken)),takenMax:Math.max(...trace.map(t=>t.taken)),dealtMin:Math.min(...trace.map(t=>t.dealt)),dealtMax:Math.max(...trace.map(t=>t.dealt)),cloneMax:Math.max(...trace.map(t=>t.clone)),worst:cases[0],best:cases[cases.length-1]};
 })};
}

export function observationForActions(allies:Actor[],enemies:Actor[],bench:Actor[],conditions:Conditions,actions:Action[],response:Action[]):TurnForecast['observation']{
 return modalObservation({allies,enemies,bench:bench.filter(a=>a.key.startsWith('a-')),reserve:bench.filter(a=>a.key.startsWith('e-')),conditions},actions,response,384);
}

import {resolveMove} from './engine';
import {draw,distribution,enumerateChance,seededChance,type ChanceSource,type Weighted} from './chance';
import {enemyPolicy,incomingOdds} from './enemyPolicy';
import {stateKey,type BattleState} from './battleState';
import {simulateRound,type Action,type Actor,type Board,type Outcome} from './tactics';
import {chooseReplacement} from './replacementChoice';
import {isForcedMove} from './effectRegistry';
import {calledMoves} from './advancedStatus';
import {rrMoveFacts} from './rrMoveCatalog';
import {remainingPP} from './movePP';
export interface RandomTurn {policyUnknown?:boolean;mechanicsUnknown:boolean;state:BattleState;response:Action[];outcome:Outcome;uncertainties:string[];}
export function replaceEnemies(s:BattleState,rng:ChanceSource):BattleState{
 let current=s;
 for(let slot=0;slot<current.enemies.length;slot++){
  if(current.enemies[slot].unit.hp>0)continue;
  const odds=incomingOdds(current);if(!odds.length)continue;
  const key=odds[draw(rng,'incoming:'+slot,odds.map((o,value)=>({value,probability:o.probability})))].value;
  const all=[...current.allies,...current.bench,...current.enemies,...current.reserve],old=current.enemies[slot];
  const board:Board={allies:current.allies.map(a=>a.key),enemies:current.enemies.map(a=>Number(a.key.slice(2))),units:Object.fromEntries(all.map(a=>[a.key,a.unit])),conditions:current.conditions};
  const next=chooseReplacement(board,'enemy',slot,key,all.filter(a=>a.key.startsWith('a-')),all.filter(a=>a.key.startsWith('e-')));
  const pool=all.map(a=>({...a,unit:next.units[a.key]??a.unit}));
  current={allies:next.allies.map(k=>pool.find(a=>a.key===k)!),bench:pool.filter(a=>a.key.startsWith('a-')&&!next.allies.includes(a.key)),enemies:next.enemies.map(i=>pool.find(a=>a.key==='e-'+i)!),reserve:pool.filter(a=>a.key.startsWith('e-')&&!next.enemies.includes(Number(a.key.slice(2)))),conditions:next.conditions};
  if(current.enemies[slot].unit.hp<=0&&current.reserve.some(a=>a.unit.hp>0)){slot--;if(old.key===key)break;}
 }
 return current;
}
/** The random source is injected: exact branch enumeration and seeded sampling share one engine. */
export function randomTurn(s:BattleState,actions:Action[],rng:ChanceSource,response?:Action[]):RandomTurn{
 const policy=response?undefined:enemyPolicy(s),rows=policy?.rows??[];
 const selected=response??(rows.length?rows[draw(rng,'enemy-decision',rows.map((r,value)=>({value,probability:r.probability})))].value:[]);
 const forced:Record<string,string>={},uncertainties=[...(policy?.uncertainties??[])];
 for(const action of [...actions,...selected])if(isForcedMove(action.move)){
  const side=action.target?.startsWith('a-')??!action.actor.startsWith('a-'),pool=side?s.bench:s.reserve,candidates=pool.filter(a=>a.unit.hp>0);
  if(candidates.length)forced[action.actor]=candidates[draw(rng,'forced:'+action.actor,distribution(candidates.map((_,i)=>i)))].key;
 }
 for(const action of [...actions,...selected])if(calledMoves.has(action.move))uncertainties.push('Capacité appelée non résolue probabilistiquement : '+action.move);
 const outcome=simulateRound(s.allies,s.enemies,[...s.bench,...s.reserve],s.conditions,actions,selected,false,false,{rng,forced,enemyPivot:(state,actor)=>{const odds=incomingOdds(state);return odds.length?odds[draw(rng,'pivot-incoming:'+actor.key,odds.map((o,value)=>({value,probability:o.probability})))].value:undefined;}});
 let state:BattleState={allies:outcome.allies,enemies:outcome.enemies,bench:outcome.bench,reserve:outcome.enemyBench,conditions:outcome.conditions};
 state=replaceEnemies(state,rng);
 for(const w of outcome.warnings)if(/non résolu|non reconn|non calcul|couverture partielle|non validé/i.test(w))uncertainties.push(w);
 const unresolvedMoves=[...s.allies,...s.enemies].filter(a=>a.unit.hp>0).flatMap(a=>a.mon.moves.filter(m=>!resolveMove(m)));
 unresolvedMoves.forEach(m=>uncertainties.push('Attaque active non résolue : '+m));
 const noUsableMove=[...actions,...selected].some(action=>{const actor=[...s.allies,...s.enemies].find(a=>a.key===action.actor);return action.kind==='other'&&!!actor&&actor.unit.hp>0&&!actor.unit.recharge&&!actor.unit.charging&&actor.mon.moves.length>0&&actor.mon.moves.every(m=>remainingPP(actor,m)===0);});
 if(noUsableMove)uncertainties.push('PP épuisés : Lutte et son recul ne sont pas résolus par cette transition.');
 const mechanicsUnknown=noUsableMove||unresolvedMoves.length>0||outcome.warnings.some(w=>/non résolu|non reconn|non calcul|couverture partielle/i.test(w))||[...actions,...selected].some(a=>calledMoves.has(a.move));
 return {policyUnknown:(policy?!policy.complete:false)||outcome.transitions.some(t=>t.from.startsWith('e-')&&t.kind==='pivot')||s.enemies.some(a=>a.unit.hp<=0)&&s.reserve.some(a=>a.unit.hp>0),mechanicsUnknown,state,response:selected,outcome,uncertainties:[...new Set(uncertainties)]};
}
export function turnDistribution(s:BattleState,actions:Action[],limit=192,response?:Action[],completionSamples=0,seed=1){
 const enumeration=enumerateChance(rng=>randomTurn(s,actions,rng,response),limit,completionSamples,seed),merged=new Map<string,Weighted<RandomTurn>>();
 for(const row of enumeration.outcomes){const key=stateKey(row.value.state)+'|'+JSON.stringify(row.value.response),known=merged.get(key);if(known)known.probability+=row.probability;else merged.set(key,{...row});}
 return {rows:[...merged.values()].sort((a,b)=>b.probability-a.probability),unexplored:enumeration.unexplored,executions:enumeration.executions,sampled:enumeration.sampledMass>0,sampledMass:enumeration.sampledMass};
}
export function initialEnemyPP(actors:Actor[]):Actor[]{return actors.map(a=>({...a,unit:{...a.unit,pp:a.unit.pp??Object.fromEntries(a.mon.moves.map(m=>[resolveMove(m)??m,rrMoveFacts(m)?.pp??null]))}}));}

export function sampledTurnDistribution(s:BattleState,actions:Action[],samples=12,seed=1){
 const rows:Weighted<RandomTurn>[]=[],rng=seededChance(seed);for(let i=0;i<samples;i++)rows.push({value:randomTurn(s,actions,rng),probability:1/samples});
 return {rows,unexplored:0,executions:samples,sampled:true};
}

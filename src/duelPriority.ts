import {moveFacts} from './advice';
import type {Mon} from './model';
import type {Boss} from './engine';
import {openingStates} from './openingState';
import {possibleActions,simulateRound,type Action,type Outcome} from './tactics';
export interface DuelRoute {winsInTwo:boolean;margin:number;firstMove:string;nextMove?:string;speedControl:boolean;winsWithoutProtection?:boolean;turnsToKO?:number;tempoMargin?:number;pressure?:number;safe?:boolean;}
const controls=new Set(['Nuzzle','Mud Shot','Rock Tomb','Low Sweep','Drum Beating','Pounce','Bulldoze','Icy Wind','Electroweb','Scary Face','String Shot','Thunder Wave']);
const options=(state:Outcome)=>possibleActions(state.allies[0],state.enemies,state.allies,[]).filter(a=>a.kind==='attack'||a.kind==='support'&&controls.has(a.move)).slice(0,4);
const fails=(a:Action,state:Pick<Outcome,'allies'>)=>{const accuracy=moveFacts(a.move)?.accuracy;return (typeof accuracy==='number'&&accuracy>0&&accuracy<100)||state.allies[0].unit.status==='par'||(state.allies[0].unit.confusionTurns??0)>0?[false,true]:[false];};
interface End {wins:boolean;safe:boolean;margin:number;pressure:number;move?:string;}
const empty:End={wins:false,safe:false,margin:0,pressure:0};
const value=(e:End)=>(e.safe?10000:0)+(e.wins?2000:0)+e.pressure*10+e.margin*.1;
/** Two-turn duels from the imported state. Protection branches remain distinct from offensive tempo. */
export function currentDuelRoute(mon:Mon,boss:Boss,index:number,highest:number,preferred:string):DuelRoute|undefined{
 const states=openingStates([mon],{...boss,pokemon:[boss.pokemon[index]]},highest);const initial=states[0];if(!initial)return;
 const available=possibleActions(initial.allies[0],initial.enemies,initial.allies,[]).filter(a=>a.kind==='attack'||a.kind==='support'&&controls.has(a.move));
 const actions=[...available].sort((a,b)=>Number(b.move===preferred)-Number(a.move===preferred)||Number(controls.has(b.move))-Number(controls.has(a.move))).slice(0,4);
 let best:DuelRoute|undefined,bestScore=-Infinity;
 for(const action of actions){let wins=true,safe=true,margin=100,tempoWins=true,tempoMargin=100,pressure=100,turns=1,tempoCases=0;let nextMove:string|undefined;
  for(const state of states){const responses=possibleActions(state.enemies[0],state.allies,state.enemies,[],true),enemyHP=state.enemies[0].unit.hp;
   for(const response of responses)for(const failed of fails(action,state)){
    const outcome=simulateRound(state.allies,state.enemies,[],state.conditions,[action],[response],failed),tempo=response.kind!=='protect';
    const progress=(o:Outcome)=>Math.max(0,Math.min(100,100*(enemyHP-(o.enemies[0]?.unit.hp??0))/Math.max(1,enemyHP)));
    let full:End={wins:outcome.kos>0&&outcome.deaths===0,safe:outcome.deaths===0,margin:outcome.margin,pressure:progress(outcome)},offense:End={...full};
    if(!outcome.deaths&&!outcome.kos){let bestFull:End|undefined,bestOffense:End|undefined;
     const replies=possibleActions(outcome.enemies[0],outcome.allies,outcome.enemies,[],true);
     for(const follow of options(outcome)){const all:Outcome[]=[],attacking:Outcome[]=[];
      for(const reply of replies)for(const miss of fails(follow,outcome)){const result=simulateRound(outcome.allies,outcome.enemies,[],outcome.conditions,[follow],[reply],miss);all.push(result);if(reply.kind!=='protect')attacking.push(result);}
      const summary=(cases:Outcome[]):End=>cases.length?{wins:cases.every(o=>o.deaths===0&&o.kos>0),safe:cases.every(o=>o.deaths===0),margin:Math.min(outcome.margin,...cases.map(o=>o.margin)),pressure:Math.min(...cases.map(progress)),move:follow.move}:empty;
      const f=summary(all),t=summary(attacking);if(!bestFull||value(f)>value(bestFull))bestFull=f;if(!bestOffense||value(t)>value(bestOffense))bestOffense=t;
     }
     full=bestFull??empty;offense=bestOffense??empty;nextMove=offense.move;
    }
    wins=wins&&full.wins;safe=safe&&full.safe;margin=Math.min(margin,full.margin);
    if(tempo){tempoCases++;tempoWins=tempoWins&&offense.wins;tempoMargin=Math.min(tempoMargin,offense.margin);pressure=Math.min(pressure,offense.pressure);if(!outcome.kos)turns=2;}
   }
  }
  if(!tempoCases){tempoWins=false;tempoMargin=0;pressure=0;}
  const score=(safe?10000:0)+(wins?3000:0)+(tempoWins?2000:0)+(tempoWins?(3-turns)*150:0)+pressure*10+tempoMargin*.1;
  if(score>bestScore){bestScore=score;best={winsInTwo:wins,safe,margin,firstMove:action.move,nextMove,speedControl:controls.has(action.move),winsWithoutProtection:tempoWins,turnsToKO:tempoWins?turns:undefined,tempoMargin,pressure};}
 }
 return best;
}

import {chooseReplacement} from './replacementChoice';
import type {Actor,Conditions,Board} from './tactics';
export interface AlliedArrivalState {allies:Actor[];bench:Actor[];enemies:Actor[];reserve:Actor[];conditions:Conditions;}
/** Resolve allied KOs between turns without resetting resources or consuming a turn. */
export function alliedReplacementScenarios(initial:AlliedArrivalState,limit=8){
 const queue=[structuredClone(initial)],states:AlliedArrivalState[]=[];let truncated=false;
 while(queue.length){if(states.length>=limit){truncated=true;break;}const state=queue.shift()!,slot=state.allies.findIndex(a=>a.unit.hp<=0);
  if(slot<0){states.push(state);continue;}
  const candidates=state.bench.filter(a=>a.unit.hp>0);
  if(!candidates.length){const [dead]=state.allies.splice(slot,1);state.bench.push(dead);queue.push(state);continue;}
  const own=[...state.allies,...state.bench],foes=[...state.enemies,...state.reserve];
  const board:Board={allies:state.allies.map(a=>a.key),enemies:state.enemies.map(a=>Number(a.key.slice(2))),units:Object.fromEntries([...own,...foes].map(a=>[a.key,a.unit])),conditions:state.conditions};
  for(const candidate of candidates){const next=chooseReplacement(board,'ally',slot,candidate.key,own,foes),map=(a:Actor)=>({...a,unit:next.units[a.key]??a.unit});
   queue.push({allies:next.allies.map(key=>map(own.find(a=>a.key===key)!)),bench:own.filter(a=>!next.allies.includes(a.key)).map(map),enemies:state.enemies.map(map),reserve:state.reserve.map(map),conditions:next.conditions});
  }
 }
 return {states,truncated};
}

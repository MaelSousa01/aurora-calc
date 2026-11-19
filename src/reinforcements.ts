import {receiveHealingWish} from './advancedState';
import {buildPokemon,speed} from './engine';
import {entryDamage,hpBounds,type Actor,type Conditions} from './tactics';
import {onEntry,enterHazards,tacticalPokemon} from './battleEffects';
export interface Arrival {key:string;species:string;slot:number;hp:number;entryKO:boolean;}
export interface IncomingState {allies:Actor[];enemies:Actor[];reserve:Actor[];conditions:Conditions;arrivals:Arrival[];}
export interface IncomingScenarios {states:IncomingState[];truncated:boolean;}
/** Enumerate distinct legal replacements. No assumption about the opponent's AI. */
export function replacementScenarios(allies:Actor[],enemies:Actor[],reserve:Actor[],conditions:Conditions,limit=64):IncomingScenarios{
 const activeKeys=new Set(enemies.map(e=>e.key));
 const available=[...new Map(reserve.filter(a=>a.unit.hp>0&&!activeKeys.has(a.key)).map(a=>[a.key,a])).values()];
 const queue:IncomingState[]=[structuredClone({allies,enemies,reserve:available,conditions,arrivals:[]})],states:IncomingState[]=[];const seen=new Set<string>();let truncated=false;
 while(queue.length){if(states.length>=limit){truncated=true;break;}const state=queue.shift()!;
  const empty=state.enemies.findIndex(e=>e.unit.hp<=0);
  if(empty<0||!state.reserve.length){
   state.enemies=state.enemies.filter(e=>e.unit.hp>0);
   const newcomers=state.arrivals.filter(a=>!a.entryKO).map(a=>state.enemies.find(e=>e.key===a.key)!).filter(Boolean);
   const velocity=(a:Actor)=>speed(tacticalPokemon(a),{weather:state.conditions.weather,terrain:state.conditions.terrain});
   newcomers.sort((a,b)=>velocity(b)-velocity(a));
   const orders=[newcomers];if(newcomers.length===2&&velocity(newcomers[0])===velocity(newcomers[1]))orders.push([...newcomers].reverse());
   for(const order of orders){if(states.length>=limit){truncated=true;break;}const final=structuredClone(state);for(const entrant of order){const a=final.enemies.find(e=>e.key===entrant.key)!;onEntry(a,final.allies,final.conditions);}for(const arrival of final.arrivals){if(!arrival.entryKO)arrival.hp=final.enemies.find(e=>e.key===arrival.key)?.unit.hp??arrival.hp;}const fingerprint=JSON.stringify({allies:final.allies,enemies:final.enemies,reserve:final.reserve,conditions:final.conditions,arrivals:final.arrivals});if(!seen.has(fingerprint)){seen.add(fingerprint);states.push(final);}}
   continue;
  }
  for(const entrant of state.reserve){const next=structuredClone(state),incoming=next.reserve.find(a=>a.key===entrant.key)!;next.reserve=next.reserve.filter(a=>a.key!==entrant.key);
   incoming.unit.hp=hpBounds(incoming)[1];incoming.unit={...incoming.unit,boosts:{},choiceLock:'',tauntTurns:0,seedSource:'',protectedLast:false,toxicTurns:1,flashFire:false,substituteHP:0,destinyBond:false,lastMove:''};
   incoming.unit.hp=Math.max(0,incoming.unit.hp-entryDamage(incoming,next.conditions.enemies,next.conditions));
   incoming.unit.berryBlocked=next.allies.some(a=>a.unit.hp>0&&['Unnerve','As One (Glastrier)','As One (Spectrier)'].includes(a.mon.ability));if(incoming.unit.hp>0)enterHazards(incoming,next.conditions.enemies,next.conditions);receiveHealingWish(incoming,next.conditions,empty);
   incoming.unit.estimated=false;incoming.unit.uncertainty=0;
   next.enemies[empty]=incoming;
   next.arrivals.push({key:incoming.key,species:incoming.mon.species,slot:empty,hp:incoming.unit.hp,entryKO:incoming.unit.hp<=0});
   queue.push(next);
  }
 }
 return {states,truncated};
}

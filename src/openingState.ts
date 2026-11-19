import {savedUnit} from './movePP';
import {asBoss,buildPokemon,speed,type Boss} from './engine';
import {freshUnit} from './combat';
import {onEntry} from './battleEffects';
import {initialConditions,type Actor,type Conditions} from './tactics';
import type {Mon} from './model';
export interface OpeningState {allies:Actor[];enemies:Actor[];conditions:Conditions;}
/** Entry ties are explored in both directions, rather than assuming a favorable weather. */
export function openingStates(mons:Mon[],boss:Boss,highest:number):OpeningState[]{
 const allies=mons.map(mon=>({key:'a-'+mon.id,mon,unit:savedUnit(mon)}));
 const enemies=boss.pokemon.slice(0,mons.length).map((raw,i)=>{const mon=asBoss(raw,highest);return {key:'e-'+i,mon,unit:freshUnit(buildPokemon(mon).maxHP())};});
 const c=initialConditions(boss),all=[...allies,...enemies];
 const velocities=new Map(all.map(a=>[a.key,speed(buildPokemon(a.mon),{weather:c.weather,terrain:c.terrain})]));
 const sorted=[...all].sort((a,b)=>velocities.get(b.key)!-velocities.get(a.key)!||a.key.localeCompare(b.key));
 let orders:Actor[][]=[[]];
 for(let i=0;i<sorted.length;){let end=i+1;while(end<sorted.length&&velocities.get(sorted[end].key)===velocities.get(sorted[i].key))end++;
  const group=sorted.slice(i,end);const permute=(xs:Actor[]):Actor[][]=>xs.length<=1?[xs]:xs.flatMap((x,j)=>permute(xs.filter((_,k)=>k!==j)).map(rest=>[x,...rest]));
  orders=orders.flatMap(order=>permute(group).map(p=>[...order,...p]));i=end;
 }
 const unique=new Map<string,OpeningState>();
 for(const order of orders){const state:OpeningState=structuredClone({allies,enemies,conditions:c});const actors=[...state.allies,...state.enemies];for(const key of order.map(a=>a.key)){const a=actors.find(x=>x.key===key)!;onEntry(a,a.key.startsWith('a-')?state.enemies:state.allies,state.conditions,false);}unique.set(JSON.stringify(state),state);}
 return [...unique.values()];
}

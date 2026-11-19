import type {TeamPlan} from './advice';
import type {Boss} from './engine';
import type {Mon} from './model';
import type {ReflectionMode} from './reflectionBudget';
import {combatRosterSignature} from './combatData';
import {DECISION_MODEL} from './battleState';
export interface CachedTeamPlan {plan:TeamPlan;failures:string[];}
export function teamPlanKey(mons:Mon[],boss:Boss,highest:number,mode:ReflectionMode){return JSON.stringify(['selected-team-reference-rng-v8',DECISION_MODEL,highest,mode,boss,combatRosterSignature(mons)]);}
export function createTeamPlanCache(limit=6){const entries=new Map<string,CachedTeamPlan>();return {
 get(key:string){const hit=entries.get(key);if(!hit)return;entries.delete(key);entries.set(key,hit);return structuredClone(hit);},
 set(key:string,value:CachedTeamPlan){entries.delete(key);entries.set(key,structuredClone(value));while(entries.size>Math.max(1,limit))entries.delete(entries.keys().next().value!);},
 clear(){entries.clear();},size(){return entries.size;}
};}
/** Session-only, bounded and invalidated by the exact input data and search profile. */
export const teamPlanCache=createTeamPlanCache();

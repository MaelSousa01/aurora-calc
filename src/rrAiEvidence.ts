import type {Actor,Conditions} from './tactics';
/** Pinned research revision: confidence applies to individual findings, never to the whole model. */
export const RR_AI_REVISION='bb99222a96d45400089a9495da0bde1f38cf600a';
export const RR_AI_SOURCE=`https://github.com/senorale/radical-red-battle-ai/blob/${RR_AI_REVISION}/docs/`;
export const RR_ROM_SHA1='964f951a0fdaf209e4ea1344883ef0d557bb3a80';
/** Move/switch strategy falls back to singles at 1v1, even in a doubles battle.
 * Damage mechanics keep Conditions.format (spread damage etc.) separately.
 * Source: doubles/moves-and-targets.md, Step 1. Code-derived, not a universal live validation. */
export function usesDoubleStrategy(allies:Actor[],enemies:Actor[]){
 return allies.filter(a=>a.unit.hp>0).length>1||enemies.filter(a=>a.unit.hp>0).length>1;
}
export const absorbAbilities:Record<string,readonly string[]>={Fire:['Flash Fire'],Water:['Water Absorb','Dry Skin','Storm Drain'],Electric:['Volt Absorb','Lightning Rod','Motor Drive'],Grass:['Sap Sipper']};
/** Tested in doubles only (findings M2). Keep this separate from Fake Out's
 * turnsActive: a lead has turnsActive=0 but did not switch in. */
export function recentEntryGate(a:Actor,allies:Actor[],enemies:Actor[]){return usesDoubleStrategy(allies,enemies)&&a.unit.aiJustSwitched===true;}
export function strategyConditions(c:Conditions,allies:Actor[],enemies:Actor[]):Conditions{return {...c,format:usesDoubleStrategy(allies,enemies)?'Doubles':'Singles'};}

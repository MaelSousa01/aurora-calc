import {conditionalMoveNote} from './rrMoveCatalog';
import {buildPokemon,damage,speed} from './engine';
import {activeItem,tacticalPokemon} from './battleEffects';
import {mechanicsMove,damageState,rangeCacheHP} from './combatMechanics';
import {effectiveActor,battleTypes} from './advancedState';
import type {Actor,Conditions,Ground} from './tactics';

export const AI_REFERENCE='https://github.com/senorale/radical-red-battle-ai';
export type Validation='verified'|'tested'|'observed'|'hypothesis'|'approximation';
export interface AIRule {id:string;label:string;delta:number;validation:Validation;source:string;}
export interface AIDamage {min:number;max:number;criticalMax:number;estimate:number;aiKO:boolean;guaranteedKO:boolean;calculationFailed?:boolean;uncertainties:string[];}
const cache=new Map<string,ReturnType<typeof damage>>();
const side=(g:Ground)=>({isReflect:g.reflect,isLightScreen:g.lightScreen,isTailwind:g.tailwind,isAuroraVeil:g.auroraVeil});
export function aiSpeed(a:Actor,c:Conditions){return speed(tacticalPokemon(a),{weather:c.weather,terrain:c.terrain,attackerSide:side(a.key.startsWith('a-')?c.allies:c.enemies)});}
export function priority(a:Actor,move:string){const m=mechanicsMove(move);return (m?.priority??0)+(m?.category==='Status'&&effectiveActor(a).mon.ability==='Prankster'?1:0);}
/** The AI's asymmetric comparison is deliberately distinct from real turn ordering (finding 10). */
export function aiGoesFirst(a:Actor,b:Actor,move:string,predicted:string,c:Conditions){return priority(a,move)>priority(b,predicted)||(c.trickRoom?aiSpeed(a,c)<aiSpeed(b,c):aiSpeed(a,c)>aiSpeed(b,c));}
export function aiDamage(a:Actor,b:Actor,move:string,c:Conditions):AIDamage {
 a=effectiveActor(a);b=effectiveActor(b);
 if(move==='Psywave'){
  // RR 090871D0 -> 090A1600: input 50, level read from gBattlerAttacker
  // (02023D6B), not necessarily the damage source. No 93% multiplier here.
  const immune=battleTypes(b).includes('Dark')&&!b.unit.miracleEye;
  const level=c.nativeAISnapshot?.psywaveLevel;
  const unsupported=b.mon.ability==='Wonder Guard'||a.mon.ability==='Parental Bond';
  const min=immune||unsupported?0:Math.max(1,Math.floor(a.mon.level/2)),max=immune?0:Math.max(1,Math.floor(a.mon.level*1.5));
  const estimate=immune||unsupported?0:level??0;
  return {min,max,criticalMax:max,estimate:Math.min(b.unit.hp,estimate),aiKO:!immune&&!unsupported&&level!==undefined&&estimate>=b.unit.hp,guaranteedKO:min>=b.unit.hp,...(!immune&&(level===undefined||unsupported)?{calculationFailed:true}:{}),uncertainties:unsupported?['Vague Psy : interaction Garde Mystik / Amour Filial non validée ; aucun KO certain.']:!immune&&level===undefined?['Vague Psy : contexte global du cache IA non capturé ; estimation et seuil de KO inconnus.']:[]};
 }
 const own=a.key.startsWith('a-')?c.allies:c.enemies,other=b.key.startsWith('a-')?c.allies:c.enemies;
 const key=JSON.stringify([damageState(a,rangeCacheHP(a,move)),damageState(b,rangeCacheHP(b,move)),move,c.format,c.weather,c.terrain,side(own),side(other)]);
 let d=cache.get(key);if(!d){d=damage(tacticalPokemon(a),tacticalPokemon(b),move,{gameType:c.format??'Singles',weather:c.weather,terrain:c.terrain,attackerSide:side(own),defenderSide:side(other)});if(cache.size>=12000)cache.delete(cache.keys().next().value!);cache.set(key,d);}
 const uncertainties:string[]=[];const condition=conditionalMoveNote(move);if(condition)uncertainties.push(condition);const m=mechanicsMove(move);let estimate=Math.floor(d.max*93/100);
 if(['Seismic Toss','Night Shade','Dragon Rage','Sonic Boom','Endeavor'].includes(move)){estimate=move==='Endeavor'?Math.max(0,b.unit.hp-a.unit.hp):['Seismic Toss','Night Shade'].includes(move)?a.mon.level:move==='Dragon Rage'?40:20;}
 if(['Super Fang',"Nature’s Madness","Nature's Madness",'Ruination'].includes(move))estimate=Math.floor(b.unit.hp/2);
 if(m?.multihit||a.mon.ability==='Parental Bond')uncertainties.push('Estimation IA des frappes multiples non validée dans la référence.');
 if(m?.willCrit)uncertainties.push('Interaction critique garanti / estimation IA non validée.');
 if(d.error)uncertainties.push(d.error);
 const guarded=d.guard&&b.unit.hp===buildPokemon(b.mon).maxHP();if(guarded)estimate=Math.min(estimate,Math.max(0,b.unit.hp-1));if(b.unit.estimated||(b.unit.uncertainty??0)>0)uncertainties.push('PV adverses estimés : seuil de K.-O. IA incertain.');if(guarded)uncertainties.push('Fermeté / Ceinture Force : interaction avec le cache de K.-O. IA non validée.');
 const value={min:d.min,max:d.max,criticalMax:d.criticalMax,estimate:Math.min(b.unit.hp,estimate),aiKO:estimate>=b.unit.hp,guaranteedKO:!guarded&&d.min>=b.unit.hp,...(d.error?{calculationFailed:true}:{}),uncertainties};
 return value;
}
export function typeEffectiveness(type:string,b:Actor,chart:Record<string,Record<string,number>>){return battleTypes(b).reduce((n,t)=>n*(chart[type]?.[t]??1),1);}
export const currentItem=activeItem;

import * as mechanics from 'rr-damage-calc/mechanics/util.js';
import type * as rr from 'rr-damage-calc';
import {gen,pokemon,type Fighter} from './duel';
type EntryPokemon=rr.Pokemon & {boosts:Record<string,number>};

// The bundled calculator exports this rule but its vendor declaration omits it.
const {checkIntimidate}=mechanics as unknown as {
 checkIntimidate:(generation:typeof gen,source:rr.Pokemon,target:rr.Pokemon)=>void;
};

/** Display the same entry stages the damage engine applies, without storing
 * them again (which would apply Intimidate twice on the next calculation). */
export function calculatorEntryBoosts(target:Fighter,source:Fighter|null):Record<string,number>{
 if(!source||source.mon.ability!=='Intimidate')return {...target.boosts};
 const p=pokemon(target) as EntryPokemon;
 checkIntimidate(gen,pokemon(source),p);
 return {...p.boosts};
}

/** Translate an edited final stage back to its pre-entry value. At the stage
 * bounds some values cannot be reached while the entry effect stays enabled. */
export function calculatorBoostChoices(target:Fighter,source:Fighter|null,stat:string):Map<number,number>{
 const current=target.boosts[stat]??0;
 const candidates=Array.from({length:13},(_,i)=>i-6).sort((a,b)=>Math.abs(a-current)-Math.abs(b-current));
 if(!source||source.mon.ability!=='Intimidate'||!['atk','spa'].includes(stat))return new Map(candidates.map(n=>[n,n]));
 const p=pokemon(target) as EntryPokemon,s=pokemon(source),choices=new Map<number,number>();
 for(const base of candidates){p.boosts={...pokemonBoosts(target),[stat]:base};checkIntimidate(gen,s,p);const final=p.boosts[stat as keyof typeof p.boosts]??0;if(!choices.has(final))choices.set(final,base);}
 return choices;
}

const pokemonBoosts=(target:Fighter)=>({atk:0,def:0,spa:0,spd:0,spe:0,...target.boosts});

import type {Mon} from './model';
import {fighter} from './duel';
import {buildPokemon} from './engine';
/** The calculator prepares a fresh matchup; imported HP remains source data only. */
export function calculatorFighter(mon:Mon){return {...fighter(mon),hp:buildPokemon(mon).maxHP(),hpMode:'full' as const};}

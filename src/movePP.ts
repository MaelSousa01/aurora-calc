import {buildPokemon,resolveMove} from './engine';
import {freshUnit} from './combat';
import type {Mon} from './model';
import type {Actor,Unit} from './tactics';
export const ppKey=(move:string)=>resolveMove(move)??move;
export function savedPP(mon:Mon):Record<string,number|null>{return Object.fromEntries(mon.moves.map((m,i)=>[ppKey(m),mon.movePP?.[i]??null]));}
export function remainingPP(a:Actor,move:string){const key=ppKey(move);return a.unit.pp&&key in a.unit.pp?a.unit.pp[key]:savedPP(a.mon)[key]??null;}
export function consumePP(a:Actor,move:string,cost=1){const key=ppKey(move),current=remainingPP(a,move);a.unit.pp={...savedPP(a.mon),...a.unit.pp};if(typeof current==='number')a.unit.pp[key]=Math.max(0,current-cost);}
export function savedUnit(mon:Mon):Unit{return {...freshUnit(mon.currentHP??buildPokemon(mon).maxHP()),status:mon.currentStatus??'',sleepTurns:mon.sleepTurns,pp:savedPP(mon)};}

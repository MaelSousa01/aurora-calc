import {maximumHP} from './engine';
import {Expectimax,asProposal} from './expectimax';
import {openingStates} from './openingState';
import {asBoss,buildPokemon,type Boss} from './engine';
import {freshUnit} from './combat';
import {savedUnit} from './movePP';
import {initialEnemyPP} from './probabilisticRound';
import type {Mon} from './model';
import type {BattleState} from './battleState';
import type {Proposal,Action} from './tactics';
import {aiDamage,aiSpeed,priority} from './aiDamage';
import {rrMoveData} from './rrMoveCatalog';

/** Single-turn screen uses the same probability engine and budget for each lead. */
export function screenOpeningState(s:BattleState){
 const r=new Expectimax().search(s,{maxDepth:1,maxNodes:120,maxTransitions:600,chanceLimit:64,plans:16,milliseconds:Infinity},[],true);
 const proposal=(i:number)=>{const p=asProposal(r,s,i),v=p.expectimax!.value;return {...p,score:p.actions.length?p.score:-100000,horizon:1,warnings:[...p.warnings,'Ouverture provisoire : comparaison à budget fixe du premier tour, sans switch immédiat.']};};
 const ranked=r.ranked.map((_,i)=>proposal(i)).filter(p=>p.actions.length).sort((a,b)=>b.score-a.score);
 return {plan:ranked[0]??proposal(0),alternative:ranked[1],truncated:r.truncated,transitions:r.transitions};
}
/** Starting directly with another Pokémon is a separate candidate. Future turns can switch. */
export function screenSingleOpening(mon:Mon,team:Mon[],boss:Boss,highest:number):{plan:Proposal;alternative?:Proposal;entryScenarios:number;truncated:boolean}{
 const states:BattleState[]=openingStates([mon],boss,highest).map(entry=>({...entry,enemies:initialEnemyPP(entry.enemies),bench:team.filter(m=>m.id!==mon.id).sort((a,b)=>a.id.localeCompare(b.id)).map(m=>({key:'a-'+m.id,mon:m,unit:savedUnit(m)})),reserve:initialEnemyPP(boss.pokemon.slice(1).map((raw,i)=>{const m=asBoss(raw,highest);return {key:'e-'+(i+1),mon:m,unit:freshUnit(maximumHP(m))};}))}));
 const rows=states.map(screenOpeningState);
 return {...rows.sort((a,b)=>a.plan.score-b.plan.score)[0],entryScenarios:states.length};
}

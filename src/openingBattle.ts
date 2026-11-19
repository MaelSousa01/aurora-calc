import {screenOpeningState} from './singleLeadScreen';
import {initialEnemyPP} from './probabilisticRound';
import {savedUnit} from './movePP';
import {asBoss} from './engine';
import {screenSingleOpening} from './singleLeadScreen';
import type {Mon} from './model';
import type {Boss} from './engine';
import {admissionReason} from './advice';
import {possibleActions,simulateRound,victoryScore,type Action,type Proposal,type ProjectionBudget} from './tactics';
import {openingStates,type OpeningState} from './openingState';
export interface PairOpening {ids:string[];plan:Proposal;alternative?:Proposal;entryScenarios:number;truncated:boolean;}
export interface DoubleOpening {pairs:PairOpening[];pairsCompared:number;warnings:string[];}
const combos=(lists:Action[][])=>lists.reduce<Action[][]>((rows,list)=>rows.flatMap(row=>list.map(x=>[...row,x])),[[]]);
/** The same allied actions must work across all possible entry orders. */
function assess(states:OpeningState[],budget:ProjectionBudget,bench:import('./tactics').Actor[]=[],reserve:import('./tactics').Actor[]=[]):Omit<PairOpening,'ids'> {
 const results=states.map(s=>screenOpeningState({...s,enemies:initialEnemyPP(s.enemies),bench,reserve:initialEnemyPP(reserve)}));
 const unsupported=stateWarnings(states);
 const worst=[...results].sort((a,b)=>a.plan.score-b.plan.score)[0];
 return {plan:{...worst.plan,unresolved:!!unsupported.length,warnings:[...worst.plan.warnings,...unsupported]},alternative:worst.alternative,entryScenarios:states.length,truncated:results.some(r=>r.truncated)};
}
import {resolveMove,GEN} from './engine';
import * as rr from 'rr-damage-calc';
import {supportEffect} from './battleEffects';
function stateWarnings(states:OpeningState[]){return [...new Set(states[0].enemies.flatMap(e=>e.mon.moves).filter(raw=>{const name=resolveMove(raw);if(!name||['Endeavor','Sheer Cold','Horn Drill','Fissure','Guillotine'].includes(name))return true;const m=rr.Generations.get(GEN).moves.get(rr.toID(name)) as unknown as {category?:string};return m?.category==='Status'&&!supportEffect(name)&&!['Protect','Detect',"King's Shield",'Spiky Shield','Baneful Bunker','Silk Trap','Obstruct','Burning Bulwark'].includes(name);}))].map(m=>'Effet adverse non résolu : '+m+'. Survie non validée.');}
export function compareDoubleLeads(mons:Mon[],boss:Boss,highest:number,locked?:string[],budget:ProjectionBudget={plans:96,responses:128},progress?:(done:number,total:number)=>void):DoubleOpening{
 const eligible=mons.filter(m=>!admissionReason(m,boss)&&m.currentHP!==0).sort((a,b)=>a.id.localeCompare(b.id));
 if(eligible.length>6)throw new Error('Sélectionnez au maximum six Pokémon pour comparer les paires.');
 if(boss.pokemon.length<2||eligible.length<2)return {pairs:[],pairsCompared:0,warnings:['Deux alliés et deux adversaires documentés sont nécessaires.']};
 const pairs:PairOpening[]=[];const total=locked?1:eligible.length*(eligible.length-1)/2;
 for(let i=0;i<eligible.length;i++)for(let j=i+1;j<eligible.length;j++){
  const members=locked?locked.map(id=>eligible.find(m=>m.id===id)).filter((m):m is Mon=>!!m):[eligible[i],eligible[j]];
  if(locked&&(i!==0||j!==1))continue;if(members.length!==2||members[0].id===members[1].id)continue;
  const states=openingStates(members,boss,highest);const result=assess(states,budget,eligible.filter(m=>!members.includes(m)).map(mon=>({key:'a-'+mon.id,mon,unit:savedUnit(mon)})),boss.pokemon.slice(2).map((raw,i)=>{const mon=asBoss(raw,highest);return {key:'e-'+(i+2),mon,unit:savedUnit(mon)};}));if(result.plan)pairs.push({ids:members.map(m=>m.id),...result});progress?.(pairs.length,total);
 }
 return {pairs:pairs.sort((a,b)=>b.plan.score-a.plan.score||a.ids.join('|').localeCompare(b.ids.join('|'))),pairsCompared:pairs.length,warnings:['Premier tour uniquement, contre les deux premiers adversaires documentés.','Même moteur Expectimax probabiliste que les combats simples ; cumul, zones, redirections et talents d’entrée pris en charge.','Recherche bornée et politique adverse partielle : aucune garantie de victoire. Aucun changement de build ni objet ajouté.']};
}

/** Start directly with a useful actor, rather than recommending an avoidable turn-one switch. */
export function compareSingleLeads(mons:Mon[],boss:Boss,highest:number):DoubleOpening{
 const eligible=mons.filter(m=>!admissionReason(m,boss)&&m.currentHP!==0);if(eligible.length>6)throw new Error('Sélectionnez au maximum six Pokémon.');
 if(!boss.pokemon.length)return {pairs:[],pairsCompared:0,warnings:['Aucun adversaire documenté.']};
 const pairs:PairOpening[]=eligible.map(mon=>({ids:[mon.id],...screenSingleOpening(mon,eligible,boss,highest)}));
 return {pairs:pairs.sort((a,b)=>b.plan.score-a.plan.score||a.ids[0].localeCompare(b.ids[0])),pairsCompared:pairs.length,warnings:['Même budget Expectimax et même horizon pour chaque lead simple. Pas de switch immédiat dans la comparaison des ouvertures.','Scores heuristiques de premier tour, pas des probabilités de victoire complète. L’action sera recalculée après observation.']};
}

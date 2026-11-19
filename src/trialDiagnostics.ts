import type {Action} from './tactics';
export type TrialStopReason='victory'|'defeat'|'global-time'|'global-transitions'|'opening-time'|'opening-transitions'|'trial-time'|'policy-budget'|'no-action'|'loop'|'turn-limit'|'mechanic';
export const trialStopLabels:Record<TrialStopReason,string>={victory:'Combat gagné',defeat:'Équipe épuisée','global-time':'Temps de recherche atteint','global-transitions':'Budget de calcul atteint','opening-time':'Temps alloué à une ouverture atteint','opening-transitions':'Budget d’une ouverture atteint','trial-time':'Temps alloué à un essai atteint','policy-budget':'Calcul insuffisant pour décider du tour','no-action':'Aucune action modélisée',loop:'Position répétée','turn-limit':'Limite de tours',mechanic:'Mécanique non prise en charge'};
export interface TrialStop {reason:TrialStopReason;phase:'preparation'|'validation';turn:number;seed:number;elapsedMs:number;transitions:number;notes:string[];actions?:Action[];response?:Action[];}
export interface BudgetUsage {globalMs:number;globalLimit:number;transitions:number;transitionLimit:number;openingMs:number;openingLimit:number;openingTransitions:number;openingTransitionLimit:number;trialMs:number;trialLimit:number;}
export function budgetStop(x:BudgetUsage):TrialStopReason|undefined{
 if(x.globalMs>=x.globalLimit)return 'global-time';
 if(x.transitions>=x.transitionLimit)return 'global-transitions';
 if(x.openingTransitions>=x.openingTransitionLimit)return 'opening-transitions';
 if(x.openingMs>=x.openingLimit)return 'opening-time';
 if(x.trialMs>=x.trialLimit)return 'trial-time';
}
export function stopCounts(rows:{stop?:TrialStop}[]){const counts:Partial<Record<TrialStopReason,number>>={};for(const row of rows)if(row.stop)counts[row.stop.reason]=(counts[row.stop.reason]??0)+1;return counts;}

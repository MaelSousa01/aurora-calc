import {currentBuildReport,type TeamPlan,type Variant} from './advice';
import {maximumHP,resolveMove,type Boss} from './engine';
import {assessProbabilisticTeam} from './probabilisticTeam';
import {rrMoveFacts} from './rrMoveCatalog';
import type {Mon} from './model';
import type {PolicySample} from './policyCalibration';
/** Build changes do not silently heal the team or reset PP of retained moves. */
export function preparedCombatVariant(v:Variant,origin:Mon):Variant{
 const hp=origin.currentHP==null?null:Math.max(1,Math.min(maximumHP(v.mon),origin.currentHP+maximumHP(v.mon)-maximumHP(origin)));
 const movePP=v.mon.moves.map(move=>{const i=origin.moves.findIndex(m=>resolveMove(m)===resolveMove(move));return i>=0?origin.movePP?.[i]??rrMoveFacts(move)?.pp??0:rrMoveFacts(move)?.pp??0;});
 return {...v,mon:{...v.mon,currentHP:hp,currentStatus:origin.currentStatus,sleepTurns:origin.sleepTurns,movePP}};
}
export function comparePreparation(plan:TeamPlan,origins:Mon[],boss:Boss,highest:number,calibration:PolicySample[]=[]):TeamPlan{
 const members=plan.members.map(v=>preparedCombatVariant(v,origins.find(m=>m.id===v.mon.id)!));
 const baseline=members.map(v=>currentBuildReport(origins.find(m=>m.id===v.mon.id)!,boss,highest).best);
 const options={highest,reflection:'fast' as const,milliseconds:5000,probabilityTrials:72,calibration};
 const before=assessProbabilisticTeam(baseline,boss,options),after=assessProbabilisticTeam(members,boss,options);
 return {...plan,members,sequence:after,leadIds:after.leadIds,leadId:after.leadIds[0]??plan.leadId,leadReason:'Lead retenu par la validation probabiliste de la préparation ; résultat conditionnel au modèle et à un échantillon borné.',preparation:{before:before.probability!,after:after.probability!,exhaustive:false,assumptions:['Même sélection de Pokémon avant et après ; builds autorisés par les ressources confirmées.','PV actuels et PP des attaques conservées préservés ; les nouvelles attaques commencent avec leurs PP de base.','Recherche de builds présélectionnés, non exhaustive. Les écarts de fréquence ne prouvent pas à eux seuls une amélioration réelle.']},warnings:[...plan.warnings,...after.warnings]};
}

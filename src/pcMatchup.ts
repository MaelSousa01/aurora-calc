import type {Mon} from './model';
import {calculateLines,type Fighter,type DuelField,type CalcLine,type Side} from './duel';
import {calculatorFighter} from './calculatorHealth';
import {readinessForm} from './calculatorForms';
import {speedAdvantage} from './damageDisplay';
import {buildPokemon} from './engine';
import {rrMoveData} from './rrMoveCatalog';
export interface PcMatchup{favorable:boolean;known:boolean;faster:boolean;speedLabel?:string;outgoing?:CalcLine;incoming?:CalcLine;dealtMin?:number;dealtMax?:number;receivedMin?:number;receivedMax?:number;normalKo:boolean;criticalKo:boolean;priorityThreat:boolean;error?:string;}
export interface PcMatchupContext{enemy:Fighter;field:DuelField;allyValues?:Record<string,Fighter>;allyConditions?:Record<string,Partial<Side>>;enemyConditions?:Partial<Side>;}
/** Drop known exhausted moves; an unknown PC PP count is never invented. */
function usable(f:Fighter):Fighter{return {...f,crit:false,mon:{...f.mon,moves:f.mon.moves.filter((_,i)=>f.mon.movePP?.[i]!==0)}};}
const offensive=(line:CalcLine)=>!line.error&&!line.status&&line.max>0;
/** Compare actual HP removed, capped at current HP and respecting one-HP guards. */
function hpPercent(line:CalcLine,target:Fighter,roll:'min'|'max'){
 const floor=line.risk?.normal.protection?1:0;
 return Math.min(line[roll],Math.max(0,target.hp-floor))/buildPokemon(target.mon).maxHP()*100;
}
export function assessPcMatchup(ally:Fighter,enemy:Fighter,field:DuelField,out:CalcLine[],incoming:CalcLine[]):PcMatchup{
 const speed=speedAdvantage(ally,enemy,field),faster=speed?.winner==='ally';
 const unknown=out.some(l=>l.error)||incoming.some(l=>l.error)||!speed||ally.hp<=0||enemy.hp<=0;
 const attacks=out.filter(l=>offensive(l)&&!l.risk?.conditional).sort((a,b)=>hpPercent(b,enemy,'min')-hpPercent(a,enemy,'min')||b.maxPct-a.maxPct);
 const threats=incoming.filter(offensive).sort((a,b)=>hpPercent(b,ally,'max')-hpPercent(a,ally,'max')||b.maxPct-a.maxPct);
 const outgoing=attacks[0],strongest=threats[0],dealtMin=outgoing?hpPercent(outgoing,enemy,'min'):0,receivedMax=strongest?hpPercent(strongest,ally,'max'):0;
 const normalKo=threats.some(l=>l.risk?l.risk.normal.ko!=='none'||(l.risk.normalEndHp??1)<=0:l.max>=ally.hp);
 const criticalKo=!normalKo&&threats.some(l=>l.risk&&(l.risk.critical.ko!=='none'||(l.risk.criticalEndHp??1)<=0));
 const priorityThreat=!!outgoing&&threats.some(l=>(rrMoveData(l.move)?.priority??0)>(rrMoveData(outgoing.move)?.priority??0));
 return {known:!unknown,favorable:!unknown&&faster&&!!outgoing&&dealtMin>receivedMax,faster,speedLabel:speed?.label,outgoing,incoming:strongest,dealtMin,dealtMax:outgoing?hpPercent(outgoing,enemy,'max'):0,receivedMin:strongest?hpPercent(strongest,ally,'min'):0,receivedMax,normalKo,criticalKo,priorityThreat,...(unknown?{error:'Une attaque ou un état du duel n’est pas évaluable.'}:{})};
}
export function evaluatePcCandidate(mon:Mon,context:PcMatchupContext):PcMatchup{
 try{
  const ally=usable(readinessForm(context.allyValues?.[mon.id]??calculatorFighter(mon))),enemy=usable(readinessForm(context.enemy));
  const field={...context.field,attackerSide:{...context.field.attackerSide,...context.allyConditions?.[mon.id]},defenderSide:{...context.field.defenderSide,...context.enemyConditions}};
  return assessPcMatchup(ally,enemy,field,calculateLines(ally,enemy,field).lines,calculateLines(enemy,ally,field,true).lines);
 }catch(error){return {favorable:false,known:false,faster:false,normalKo:false,criticalKo:false,priorityThreat:false,error:error instanceof Error?error.message:String(error)};}
}

import {calculatorLabel} from './calculatorLabels';
import {calculateLines,pokemon,types,type CalcLine,type DuelField,type Fighter} from './duel';
import dex from './data/types.json';
import {TypeBadge} from './TypeBadge';
export {calculatorTypeLabel} from './TypeBadge';
export function calculatorTypeChart(f:Fighter){
 const p=pokemon(f),chart=dex.matchup as Record<string,Record<string,number>>;
 return types.map(type=>{
  let multiplier=p.types.filter(Boolean).reduce((n,t)=>n*(chart[type]?.[t]??1),1);
  return {type,multiplier};
 });
}
export function contextualNoDamage(value:Fighter,opponent:Fighter,field:DuelField,reverse=false){return calculateLines(opponent,value,field,reverse).lines.filter(line=>!line.error&&!line.status&&line.max===0).map(line=>line.move);}
export function CalculatorTypeChart({value,opponent,field,reverse=false,incomingLines}:{value:Fighter;opponent?:Fighter|null;field?:DuelField;reverse?:boolean;incomingLines?:CalcLine[]}){
 let rows:ReturnType<typeof calculatorTypeChart>,ownTypes:string[];try{rows=calculatorTypeChart(value);ownTypes=pokemon(value).types.filter(Boolean);}catch{return null;}
 const groups=[{label:'Très résistant à',values:rows.filter(r=>r.multiplier>0&&r.multiplier<=0.25)},{label:'Résiste à',values:rows.filter(r=>r.multiplier>0.25&&r.multiplier<1)},{label:'Vulnérable à',values:rows.filter(r=>r.multiplier>1&&r.multiplier<4)},{label:'Très vulnérable à',values:rows.filter(r=>r.multiplier>=4)},{label:'Immunités de type',values:rows.filter(r=>r.multiplier===0)}].filter(g=>g.values.length);
 const incoming=opponent&&field?(incomingLines??calculateLines(opponent,value,field,reverse).lines):[];
 const blocked=incoming.filter(line=>!line.error&&!line.status&&line.max===0).map(line=>line.move);const uncertain=incoming.some(line=>!!line.error);
 return <div className="compat-type-chart calculator-type-profile" aria-label={'Faiblesses et résistances de '+value.mon.species}>
  <div className="calculator-own-types"><span>Type{ownTypes.length>1?'s':''}</span>{ownTypes.map(type=><TypeBadge key={type} type={type}/>)}</div>
  <div className="calculator-type-matchups" title="Table des types uniquement, hors talents, objets et terrain.">{groups.map(g=><div className="calculator-type-group" key={g.label}><strong>{g.label}<small>×{String(g.values[0].multiplier).replace('.',',')}</small></strong><div>{g.values.map(r=><TypeBadge key={r.type} type={r.type} multiplier={r.multiplier}/>)}</div></div>)}</div>
  {(blocked.length>0||uncertain)&&<div className="calculator-contextual-blocks"><span>Dans ce duel</span>{blocked.map(move=><span className="calculator-blocked-move" key={move}>{calculatorLabel('moves',move)} · sans dégâts</span>)}{uncertain&&<small>Certains calculs sont indisponibles : consultez les résultats.</small>}</div>}
 </div>;
}

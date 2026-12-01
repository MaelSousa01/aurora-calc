import {calculatorLabel} from './calculatorLabels';
import {calculateLines,pokemon,types,type CalcLine,type DuelField,type Fighter} from './duel';
import dex from './data/types.json';
const labels:Record<string,string>={Normal:'Normal',Fire:'Feu',Water:'Eau',Electric:'Électrik',Grass:'Plante',Ice:'Glace',Fighting:'Combat',Poison:'Poison',Ground:'Sol',Flying:'Vol',Psychic:'Psy',Bug:'Insecte',Rock:'Roche',Ghost:'Spectre',Dragon:'Dragon',Dark:'Ténèbres',Steel:'Acier',Fairy:'Fée'};
export function calculatorTypeLabel(type:string){return labels[type]??type;}
// Cell coordinates from Coup Critique's original 5-column French type sprite sheet.
const typeCells:Record<string,[number,number]>={Bug:[0,0],Dark:[1,0],Dragon:[2,0],Electric:[3,0],Fairy:[4,0],Fighting:[0,1],Fire:[1,1],Flying:[2,1],Ghost:[3,1],Grass:[4,1],Ground:[0,2],Ice:[1,2],Normal:[2,2],Poison:[3,2],Psychic:[4,2],Rock:[0,3],Steel:[1,3],Water:[4,3]};
function TypeBadge({type,multiplier}:{type:string;multiplier?:number}){const [x,y]=typeCells[type]??typeCells.Normal;const factor=multiplier===undefined?'':' ×'+String(multiplier).replace('.',',');return <span className="calculator-type-pill" data-type={type} aria-label={(labels[type]??type)+factor} title={(labels[type]??type)+factor}><span className="calculator-type-art" aria-hidden="true" style={{backgroundPosition:(-x*100)+'px '+(-y*20)+'px'}}/>{multiplier!==undefined&&<b aria-hidden="true">{factor}</b>}</span>;}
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

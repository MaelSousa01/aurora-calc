import {calculatorLabel} from './calculatorLabels';
import {calculateLines,pokemon,types,type CalcLine,type DuelField,type Fighter} from './duel';
import dex from './data/types.json';
const labels:Record<string,string>={Normal:'Normal',Fire:'Feu',Water:'Eau',Electric:'Électrik',Grass:'Plante',Ice:'Glace',Fighting:'Combat',Poison:'Poison',Ground:'Sol',Flying:'Vol',Psychic:'Psy',Bug:'Insecte',Rock:'Roche',Ghost:'Spectre',Dragon:'Dragon',Dark:'Ténèbres',Steel:'Acier',Fairy:'Fée'};
export function calculatorTypeChart(f:Fighter){
 const p=pokemon(f),chart=dex.matchup as Record<string,Record<string,number>>;
 return types.map(type=>{
  let multiplier=p.types.filter(Boolean).reduce((n,t)=>n*(chart[type]?.[t]??1),1);
  return {type,multiplier};
 });
}
export function contextualNoDamage(value:Fighter,opponent:Fighter,field:DuelField,reverse=false){return calculateLines(opponent,value,field,reverse).lines.filter(line=>!line.error&&!line.status&&line.max===0).map(line=>line.move);}
export function CalculatorTypeChart({value,opponent,field,reverse=false,incomingLines}:{value:Fighter;opponent?:Fighter|null;field?:DuelField;reverse?:boolean;incomingLines?:CalcLine[]}){
 let rows:ReturnType<typeof calculatorTypeChart>;try{rows=calculatorTypeChart(value);}catch{return null;}
 const groups=[{label:'Faiblesses',values:rows.filter(r=>r.multiplier>1)},{label:'Résistances',values:rows.filter(r=>r.multiplier>0&&r.multiplier<1)},{label:'Immunités de type',values:rows.filter(r=>r.multiplier===0)}];
 const incoming=opponent&&field?(incomingLines??calculateLines(opponent,value,field,reverse).lines):[];
 const blocked=incoming.filter(line=>!line.error&&!line.status&&line.max===0).map(line=>line.move);const uncertain=incoming.some(line=>!!line.error);
 return <div className="compat-type-chart" aria-label={'Faiblesses et résistances de '+value.mon.species} title="Table théorique des types uniquement, hors talents, objets et effets de combat. Les attaques sans dégâts ci-dessous utilisent le moteur du duel actuel.">
  <small>Types seuls · hors effets de combat</small>
  {groups.map(g=><div className="compat-type-chart-row" key={g.label}><span>{g.label}</span><div>{g.values.length?g.values.map(r=><span className="compat-type-badge" key={r.type} style={{color:(dex.colors as Record<string,string>)[r.type],background:(dex.colors as Record<string,string>)[r.type]+'20'}}>{labels[r.type]??r.type} ×{String(r.multiplier).replace('.',',')}</span>):<small>Aucune</small>}</div></div>)}
 {opponent&&field&&<div className="compat-type-chart-row"><span>Sans dégâts dans ce duel</span><div>{blocked.length?blocked.map(move=><small key={move}>{calculatorLabel('moves',move)}</small>):<small>{uncertain?'Certaines attaques ne sont pas évaluables : consultez les résultats.':'Aucune attaque offensive évaluée à dégâts nuls'}</small>}</div></div>}
 </div>;
}

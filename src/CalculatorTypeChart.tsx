import {Flame,Droplets,Leaf,Zap,Snowflake,Mountain,Wind,Bug,Ghost,Swords,Shield,Moon,Sparkles,Brain,Gem,Circle,Skull,Orbit,Info} from 'lucide-react';
import type {CSSProperties} from 'react';
import {calculatorLabel} from './calculatorLabels';
import {calculateLines,pokemon,types,type CalcLine,type DuelField,type Fighter} from './duel';
import dex from './data/types.json';
const labels:Record<string,string>={Normal:'Normal',Fire:'Feu',Water:'Eau',Electric:'Électrik',Grass:'Plante',Ice:'Glace',Fighting:'Combat',Poison:'Poison',Ground:'Sol',Flying:'Vol',Psychic:'Psy',Bug:'Insecte',Rock:'Roche',Ghost:'Spectre',Dragon:'Dragon',Dark:'Ténèbres',Steel:'Acier',Fairy:'Fée'};
const typeAppearance:Record<string,{color:string;ink?:string;icon:typeof Flame}>={
 Normal:{color:'#737c8d',icon:Circle},Fire:{color:'#d43c31',icon:Flame},Water:{color:'#2674c9',icon:Droplets},Electric:{color:'#f0c431',ink:'#292313',icon:Zap},Grass:{color:'#388a38',icon:Leaf},Ice:{color:'#3baaba',ink:'#092c34',icon:Snowflake},Fighting:{color:'#c76b2c',icon:Swords},Poison:{color:'#8b48ba',icon:Skull},Ground:{color:'#a47d36',icon:Mountain},Flying:{color:'#78a6d9',ink:'#142d47',icon:Wind},Psychic:{color:'#d33f7d',icon:Brain},Bug:{color:'#778f27',icon:Bug},Rock:{color:'#927d47',icon:Gem},Ghost:{color:'#64558f',icon:Ghost},Dragon:{color:'#526ac0',icon:Orbit},Dark:{color:'#484451',icon:Moon},Steel:{color:'#657b91',icon:Shield},Fairy:{color:'#cb61cb',ink:'#28172e',icon:Sparkles}
};
function TypeBadge({type,multiplier}:{type:string;multiplier?:number}){const appearance=typeAppearance[type]??typeAppearance.Normal,Icon=appearance.icon;const factor=multiplier===undefined?'':' ×'+String(multiplier).replace('.',',');return <span className="calculator-type-pill" data-type={type} style={{'--type-color':appearance.color,'--type-ink':appearance.ink??'#fff'} as CSSProperties} aria-label={(labels[type]??type)+factor}><Icon aria-hidden="true" size={16} strokeWidth={2.5}/><span>{labels[type]??type}</span>{multiplier!==undefined&&<b aria-hidden="true">{factor}</b>}</span>;}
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
  <div className="calculator-type-matchups"><span className="calculator-type-scope" title="Table des types uniquement. Les talents, objets et effets du terrain sont pris en compte dans les résultats du duel." aria-label="Table des types uniquement, hors talents, objets et terrain" tabIndex={0}><Info size={15}/></span>{groups.map(g=><div className="calculator-type-group" key={g.label}><strong>{g.label}</strong><div>{g.values.map(r=><TypeBadge key={r.type} type={r.type} multiplier={r.multiplier}/>)}</div></div>)}</div>
  {(blocked.length>0||uncertain)&&<div className="calculator-contextual-blocks"><span>Dans ce duel</span>{blocked.map(move=><span className="calculator-blocked-move" key={move}>{calculatorLabel('moves',move)} · sans dégâts</span>)}{uncertain&&<small>Certains calculs sont indisponibles : consultez les résultats.</small>}</div>}
 </div>;
}

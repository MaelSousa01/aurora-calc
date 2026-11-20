import {pokemon,types,type Fighter} from './duel';
import dex from './data/types.json';
const labels:Record<string,string>={Normal:'Normal',Fire:'Feu',Water:'Eau',Electric:'Électrik',Grass:'Plante',Ice:'Glace',Fighting:'Combat',Poison:'Poison',Ground:'Sol',Flying:'Vol',Psychic:'Psy',Bug:'Insecte',Rock:'Roche',Ghost:'Spectre',Dragon:'Dragon',Dark:'Ténèbres',Steel:'Acier',Fairy:'Fée'};
export function calculatorTypeChart(f:Fighter){
 const p=pokemon(f),chart=dex.matchup as Record<string,Record<string,number>>;
 return types.map(type=>{
  let multiplier=p.types.filter(Boolean).reduce((n,t)=>n*(chart[type]?.[t]??1),1);
  if(type==='Ground'&&(p.ability==='Levitate'||p.item==='Air Balloon'))multiplier=0;
  if(type==='Water'&&['Water Absorb','Storm Drain','Dry Skin'].includes(p.ability??''))multiplier=0;
  if(type==='Electric'&&['Volt Absorb','Lightning Rod','Motor Drive'].includes(p.ability??''))multiplier=0;
  if(type==='Fire'&&p.ability==='Flash Fire')multiplier=0;
  if(type==='Grass'&&p.ability==='Sap Sipper')multiplier=0;
  return {type,multiplier};
 });
}
export function CalculatorTypeChart({value}:{value:Fighter}){
 let rows:ReturnType<typeof calculatorTypeChart>;try{rows=calculatorTypeChart(value);}catch{return null;}
 const groups=[{label:'Faiblesses',values:rows.filter(r=>r.multiplier>1)},{label:'Résistances',values:rows.filter(r=>r.multiplier>0&&r.multiplier<1)},{label:'Immunités',values:rows.filter(r=>r.multiplier===0)}];
 return <div className="compat-type-chart" aria-label={'Faiblesses et résistances de '+value.mon.species} title="Table des types et immunités de talent/objet reconnues. Les autres effets de combat sont évalués dans les dégâts du calculateur.">
  {groups.map(g=><div className="compat-type-chart-row" key={g.label}><span>{g.label}</span><div>{g.values.length?g.values.map(r=><span className="compat-type-badge" key={r.type} style={{color:(dex.colors as Record<string,string>)[r.type],background:(dex.colors as Record<string,string>)[r.type]+'20'}}>{labels[r.type]??r.type} ×{String(r.multiplier).replace('.',',')}</span>):<small>Aucune</small>}</div></div>)}
 </div>;
}

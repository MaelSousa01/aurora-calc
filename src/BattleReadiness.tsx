import {calculatorFighter} from './calculatorHealth';
import {readinessForm} from './calculatorForms';
import {ReadinessTeamEditor} from './ReadinessTeamEditor';
import {initialReadinessTeam,normalizeReadinessTeam,moveReadinessSlot,replaceReadinessSlot} from './readinessTeam';
import {KoRiskSummary} from './KoRiskSummary';
import {useEffect,useMemo,useState} from 'react';
import {asBoss,type Boss} from './engine';
import {pokemon,type Fighter,type DuelField,type CalcLine,type Side} from './duel';
import type {Mon} from './model';
import {frenchSpecies} from './names';
import {calculatorLabel} from './calculatorLabels';
import {CalculatorHint} from './CalculatorHint';
import {Portrait} from './BossHub';
import {readinessRows} from './readinessMatrix';
import {ItemSprite} from './ItemSprite';
import {Zap,Equal,ArrowLeftRight,GripVertical,LayoutGrid,ChevronDown,X} from 'lucide-react';
import {hpGauge,currentHpPercent,speedAdvantage} from './damageDisplay';
import './battle-readiness.css';

interface Participant{mon:Mon;value:Fighter|null;error?:string;}
function participant(mon:Mon,override?:Fighter):Participant{
 try{const value=readinessForm(override??calculatorFighter(mon));pokemon(value);return {mon:value.mon,value};}catch(error){return {mon,value:null,error:error instanceof Error?error.message:String(error)};}
}
export function BattleReadiness({mons,boss,highest,left,right,index,field,onPair,allyValues={},enemyValues={},allyConditions={},enemyConditions={},teamIds,onTeamChange}:{mons:Mon[];boss:Boss;highest:number;left:Fighter|null;right:Fighter|null;index:number;field:DuelField;teamIds?:string[];onTeamChange?:(ids:string[])=>void;allyValues?:Record<string,Fighter>;enemyValues?:Record<string,Fighter>;allyConditions?:Record<string,Partial<Side>>;enemyConditions?:Record<string,Partial<Side>>;onPair:(ally:Fighter,enemy:Fighter,index:number)=>void}){
 const [open,setOpen]=useState(false),[incoming,setIncoming]=useState(false),[allySlot,setAllySlot]=useState(0),[enemySlot,setEnemySlot]=useState(index);
 const [localIds,setLocalIds]=useState<string[]|null>(null),[editSlot,setEditSlot]=useState<number|null>(null),[dragSlot,setDragSlot]=useState<number|null>(null);
 const ids=useMemo(()=>normalizeReadinessTeam(teamIds??localIds??initialReadinessTeam(mons),mons),[teamIds,localIds,mons]);
 const setIds=(next:string[])=>{const valid=normalizeReadinessTeam(next,mons),active=ids[allySlot],moved=active?valid.indexOf(active):-1;if(moved>=0)setAllySlot(moved);if(onTeamChange)onTeamChange(valid);else setLocalIds(valid);};
 const team=useMemo(()=>ids.map(id=>{const mon=mons.find(m=>m.id===id);if(!mon)return null;const p=participant(mon,left?.mon.id===id?left:allyValues[id]);if(p.value&&left?.mon.id!==id)p.value={...p.value,crit:!!left?.crit};return p;}),[ids,mons,left,allyValues]);
 const enemies=useMemo(()=>boss.pokemon.slice(0,6).map((raw,i)=>{
  try{const p=participant(asBoss(raw,highest),i===index&&right?right:enemyValues[i]);if(p.value&&i!==index)p.value={...p.value,crit:!!right?.crit};return p;}catch(error){return {mon:{species:raw.species} as Mon,value:null,error:error instanceof Error?error.message:String(error)};}
 }),[boss,highest,right,index,enemyValues]);
 useEffect(()=>setEnemySlot(index),[index,boss.id]);
 const pcMatchup=useMemo(()=>{const enemy=enemies[enemySlot]?.value;return enemy?{enemy,field,allyValues,allyConditions,enemyConditions:enemyConditions[enemySlot]}:undefined;},[enemies,enemySlot,field,allyValues,allyConditions,enemyConditions]);
 const rows=useMemo(()=>open?readinessRows(team.map(m=>m?.value??null),enemies.map(m=>m.value),field,incoming,{allies:ids.map(id=>allyConditions[id]),enemies:enemies.map((_,i)=>enemyConditions[i])}):[],[open,team,enemies,field,incoming,ids,allyConditions,enemyConditions]);
 const sources=incoming?enemies:team,targets=incoming?team:enemies;
 const sourceSlot=incoming?enemySlot:allySlot;
 const activeSlot=sources[sourceSlot]?.value?sourceSlot:sources.findIndex(p=>p?.value);
 const active=sources[activeSlot];
 return <details className="readiness-panel" onToggle={e=>setOpen(e.currentTarget.open)}>
  <summary><span className="readiness-heading-icon"><LayoutGrid size={18}/></span><strong>Battle Readiness</strong><b className="readiness-summary-badge">6 × 6</b><ChevronDown className="readiness-chevron" size={18}/></summary>
  {open&&<div className="readiness-body">
   {!team.some(m=>m?.value)&&<p role="status">Importez votre équipe ou ajoutez des Pokémon avec « Modifier l’équipe ».</p>}
   {[...team,...enemies].filter(m=>m?.error).map((m,i)=><p className="error-text" key={i}>{frenchSpecies(m!.mon.species)} : {m!.error}</p>)}
   <div className="readiness-team-tools"><button type="button" onClick={()=>setEditSlot(editSlot===null?allySlot:null)}><ArrowLeftRight size={15}/>Modifier l'équipe / PC</button><button type="button" className="readiness-clear-team" disabled={!ids.some(Boolean)} onClick={()=>{setIds(Array.from({length:6},()=>''));setEditSlot(null);}}><X size={14}/>Vider l'équipe</button></div>
   <div className="readiness-team-selectors">{[{label:'Votre équipe',members:team,enemy:false},{label:'Équipe adverse',members:enemies,enemy:true}].map(group=><div className="readiness-team-strip" role="group" aria-label={group.label} key={group.label}><strong>{group.label}</strong><div>{Array.from({length:6},(_,i)=>{const p=group.members[i],selected=group.enemy?enemySlot===i:allySlot===i;return <div key={i} className={'readiness-team-slot'+(dragSlot===i&&!group.enemy?' is-dragging':'')} title={!group.enemy&&p?'Glisser pour réordonner':undefined} draggable={!group.enemy&&!!p} onDragStart={e=>{if(group.enemy||!p)return;e.dataTransfer.setData('application/x-radical-readiness-slot',String(i));e.dataTransfer.effectAllowed='move';setDragSlot(i);}} onDragOver={e=>{if(!group.enemy&&dragSlot!==null){e.preventDefault();e.dataTransfer.dropEffect='move';}}} onDrop={e=>{if(group.enemy||dragSlot===null)return;e.preventDefault();const value=e.dataTransfer.getData('application/x-radical-readiness-slot');if(/^[0-5]$/.test(value))setIds(moveReadinessSlot(ids,Number(value),i));setDragSlot(null);}} onDragEnd={()=>setDragSlot(null)}><button type="button" disabled={!p?.value} aria-pressed={selected} aria-label={p?frenchSpecies(p.mon.species):'Emplacement vide'} onClick={()=>{if(group.enemy){setEnemySlot(i);setIncoming(true);}else{setAllySlot(i);setIncoming(false);}}}>{p?<><Portrait species={p.mon.species}/><span>{frenchSpecies(p.mon.species)}</span></>:<span>-</span>}</button>{!group.enemy&&!!p&&<button type="button" className="readiness-slot-clear" aria-label={'Libérer l’emplacement '+(i+1)+' : '+frenchSpecies(p.mon.species)} title="Libérer cet emplacement" onClick={e=>{e.stopPropagation();setIds(replaceReadinessSlot(ids,i,''));if(editSlot===i)setEditSlot(null);}}><X size={13}/></button>}{!group.enemy&&<div className="readiness-slot-tools"><GripVertical size={13} aria-hidden="true"/><button type="button" aria-label={'Remplacer le Pokémon '+(i+1)} title="Échanger avec le PC" onClick={()=>setEditSlot(i)}><ArrowLeftRight size={13}/></button></div>}</div>;})}</div></div>)}</div>
   {editSlot!==null&&<ReadinessTeamEditor matchup={pcMatchup} mons={mons} ids={ids} slot={editSlot} onSlot={setEditSlot} onChange={setIds} onClose={()=>setEditSlot(null)}/>}
   <p className="readiness-direction">{incoming?'Leurs attaques contre votre équipe':'Vos attaques contre l’équipe adverse'} · {boss.title}</p>
   {active?.value&&<div className="readiness-matchup"><ReadinessAttacker value={active.value}/><div className="readiness-scroll" role="region" aria-label="Comparaison des six Pokémon" tabIndex={0}><div className="readiness-attack-list">{rows.filter(row=>row.source===activeSlot).map((row,rowIndex)=><div className="readiness-attack-row" key={rowIndex}><div className="readiness-move-name"><CalculatorHint kind="moves" value={row.move}><strong>{calculatorLabel('moves',row.move)}</strong></CalculatorHint></div><div className="readiness-move-targets">{row.cells.map((cell,column)=>{
     const ally=incoming?team[column]:team[row.source],enemy=incoming?enemies[row.source]:enemies[column];
     return <ReadinessTargetCard key={column} target={targets[column]?.value??null} species={targets[column]?.mon.species} cell={cell} incoming={incoming} speed={speedAdvantage(ally?.value,enemy?.value,field)} onClick={()=>{if(ally?.value&&enemy?.value)onPair(ally.value,enemy.value,incoming?row.source:column);}}/>;
    })}</div></div>)}{!rows.some(r=>r.source===activeSlot)&&<p>Aucune attaque renseignée pour ce Pokémon.</p>}</div></div></div>}
   <details className="calculator-help"><summary>À propos des résultats</summary><p className="readiness-legend">* Le jet maximal atteint les PV actuels, si l’attaque touche ; Fermeté et Ceinture Force peuvent empêcher le K.-O. Les jauges suivent le réglage Crit du duel ; les alertes de critique mortel sont vérifiées même quand Crit est décoché. Les protections à 1 PV ne couvrent pas les dégâts de fin de tour. Cette grille compare les dégâts directs et ne prédit pas les actions adverses. </p></details>
  </div>}
 </details>;
}

function ReadinessAttacker({value}:{value:Fighter}){
 let types:string[]=[];try{types=pokemon(value).types;}catch{}
 const labels:Record<string,string>={Normal:'Normal',Fire:'Feu',Water:'Eau',Electric:'Électrik',Grass:'Plante',Ice:'Glace',Fighting:'Combat',Poison:'Poison',Ground:'Sol',Flying:'Vol',Psychic:'Psy',Bug:'Insecte',Rock:'Roche',Ghost:'Spectre',Dragon:'Dragon',Dark:'Ténèbres',Steel:'Acier',Fairy:'Fée'};
 return <aside className="readiness-attacker-card"><Portrait species={value.mon.species}/><div><h3>{frenchSpecies(value.mon.species)}</h3><div className="readiness-types">{types.filter(Boolean).map(type=><span key={type} data-type={type}>{labels[type]??type}</span>)}</div><p>Niv. {value.mon.level} · {value.mon.nature}</p><CalculatorHint kind="abilities" value={value.mon.ability}><span>{calculatorLabel('abilities',value.mon.ability)}</span></CalculatorHint>{value.mon.item&&<div className="readiness-held-item"><ItemSprite name={value.mon.item}/><CalculatorHint kind="items" value={value.mon.item}><span>{calculatorLabel('items',value.mon.item)}{value.itemUsed?' (retiré)':''}</span></CalculatorHint></div>}</div></aside>;
}
export function ReadinessTargetCard({target,species,cell,incoming,speed,onClick}:{target:Fighter|null;species?:string;cell:CalcLine|null;incoming:boolean;speed?:ReturnType<typeof speedAdvantage>;onClick:()=>void}){
 if(!species)return <div className="readiness-target-card readiness-empty"><span>Emplacement vide</span></div>;
 const max=cell?.maxPct??0,min=cell?.minPct??0;
 const {remaining,uncertain,lethal,tone}=hpGauge(min,max,currentHpPercent(target),cell?.risk?.survivalPercent);
 const possible=!!cell&&!cell.error&&!cell.status&&!!target&&cell.max>=target.hp&&!cell.risk?.selectedProtection;
 const guarded=cell?.risk?.selectedProtection??cell?.ko.includes('survie');
 return <button type="button" className={'readiness-target-card'+(possible?' readiness-ko':'')} disabled={!target||!cell} onClick={onClick} title={cell?.error??(cell?cell.min+'–'+cell.max+' PV · '+cell.ko:'Calcul indisponible')} aria-label={species+' : '+(cell?.error??(cell?min.toFixed(1)+' à '+max.toFixed(1)+' % de dégâts':'indisponible'))}>
  <Portrait species={species}/><span className="readiness-target-info"><strong>{frenchSpecies(species)}{speed&&<span className={`readiness-speed ${speed.winner}`} role="img" aria-label={speed.label} title={speed.label}>{speed.winner==='tie'?<Equal size={14}/>:<Zap size={14}/>}</span>}</strong>{cell&&!cell.error&&!cell.status&&<span className={`readiness-hp-track tone-${tone} ${lethal?'is-lethal':''}`} aria-hidden="true"><i className={tone+'-fill'} style={{width:remaining+'%'}}/><i className="readiness-hp-range" style={{left:remaining+'%',width:uncertain+'%'}}/></span>}<small className={possible?(incoming?'readiness-threat':'readiness-finish'):''}>{!cell?'Indisponible':cell.error?'Non résolu':cell.status?'Effet de statut':(guarded?'Survie à 1 PV · ':possible?'K.-O. possible · ':'')+min.toFixed(1)+'–'+max.toFixed(1)+' %'}</small><KoRiskSummary risk={cell?.risk} compact/></span>
 </button>;
}

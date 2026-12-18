import {TypeBadge} from './TypeBadge'
import {CalculatorHint,Effect} from './CalculatorHint'
import React,{useState} from 'react'
import {ArrowLeftRight,X,Zap,Equal} from 'lucide-react'
import {ReadinessHeading,ReadinessStrips} from './ReadinessStrips'
import {speedComparison,hpGauge} from './damageDisplay'
import {calculatorLabel} from './calculatorLabels'
import './boss-calc.css'
import './battle-readiness.css'
import './calculator-setup.css'
import './calculator-reference.css'

export const moveName=name=>calculatorLabel('moves',name)||name
export function MoveHint({name,children,hiddenType,showType=true}){
 const variable=name==='Hidden Power'||name==='Secret Power'
 const type=variable?(hiddenType||'Inconnu'):undefined
 return name?<CalculatorHint kind="moves" value={name} moveType={type}>{children??moveName(name)}{variable&&showType&&<span className="er-power-type">{hiddenType?<TypeBadge type={hiddenType}/>:'Type inconnu'}</span>}</CalculatorHint>:null
}
const range=({menu,result,minHits,hp,hitCount,minHp,maxDamageHp,powerBoostChance,previewDiffers})=>{
 const first=menu.min+'–'+menu.max+' PV · '+menu.minPct+'–'+menu.maxPct+' %'
 if(minHits){
  const total=min=>min+'-'+maxDamageHp+' PV ('+Math.floor(min*100/hp)+'-'+Math.floor(maxDamageHp*100/hp)+' %)'
  const count=minHits===hitCount?hitCount:minHits+' \u00e0 '+hitCount
  if(hitCount===1)return first
  return '1er coup '+first+' \u00b7 '+count+' coups : '+total(minHp)+(minHits===hitCount?'':' \u00b7 '+hitCount+' coups : '+total(result.fullSeriesMin))
 }
 if(previewDiffers)return 'Menu '+first+' / Combat estim\u00e9 '+minHp+'-'+maxDamageHp+' PV'
 if(powerBoostChance)return first+' · 30 % de chances de doubler la puissance'
 return hitCount>1?'1er coup : '+first+' · Total estimé : '+minHp+'–'+maxDamageHp+' PV':first
}
const valid=l=>Number.isFinite(l?.max)
const info=l=>l?.error|| (l?.status?'Effet de statut':'Indisponible')
function Gauge({line:l,small=false}){
 const scale=l.hp/l.maxHp
 const {remaining,uncertain,lethal,tone}=hpGauge(l.min,l.max,100*scale,l.sash?100/l.maxHp:0)
 const Fill=small?'i':'span'
 return <span className={(small?'readiness-hp-track tone-'+tone:'compat-damage-bar')+(lethal?' is-lethal':'')} style={{display:'block'}} aria-hidden="true">
  <Fill className={tone+'-fill'} style={{width:remaining+'%'}}/><i className={small?'readiness-hp-range':''} style={{left:remaining+'%',width:uncertain+'%'}}/>
 </span>
}
export function PriorityBadge({line}){
 if(!(line?.priority>0))return null
 const via=line.prioritySources?.join(', ')
 const title='Priorit\u00e9 +'+line.priority+(via?' via '+via:' (attaque)')
 return <span className={'er-priority'+(via?' boosted':'')} title={title} aria-label={title} role="img"><Zap size={12} fill="currentColor"/>+{line.priority}</span>
}
export function Results({title,lines=[],enemy=false}){
 return <section className="compat-damage"><h2>{title}</h2>
 {[...lines].sort((a,b)=>(b.max??-1)-(a.max??-1)).map((l,i)=><div className="compat-damage-row" key={i}>
 <span className="calculator-setup-move"><strong><MoveHint name={l.name} hiddenType={l.hiddenType}/>{enemy&&<PriorityBadge line={l}/>}</strong></span>
 <div title={valid(l)?[l.result.weights?l.minHp+'-'+l.maxDamageHp+' PV':l.result.rolls?.join(' / ')||'Immunité',...l.applied,...l.warnings].join(' · '):info(l)}>
 {valid(l)?<><Gauge line={l}/><small>{range(l)}{l.sash?' · Survie à 1 PV':l.ko?' · K.O. '+(l.minHits?'si le premier touche ':'')+(l.ko<.0001?'< 0,01':Number((100*l.ko).toFixed(2)))+' %':''}</small></>:<small>{info(l)}</small>}</div></div>)}
 {!lines.length&&<div className="compat-damage-row placeholder">Sélectionnez les Pokémon et leurs attaques.</div>}</section>
}
export function ReadinessAbilities({mon,primary,innates,levels}){
 return <div className="er-readiness-abilities">
  <strong><Effect value={primary}/></strong>
  {(mon.innates??innates??[]).map((name,i)=>{
   if(!name||name==='-------')return null
   const locked=!mon.trainer&&mon.level<levels[i]
   return <div key={i} className={locked?'er-locked':undefined}>
    <Effect value={name}/>{locked&&<small title="Talent verrouillé"> 🔒 Niv. {levels[i]}</small>}
   </div>
  })}
 </div>
}

export function EliteReadiness({party,foes,update,selected,setSelected,editor,ranking,editSlot,setEditSlot,matrix,engine,art,display,ability,species,battle,trainer}){
 const [ranked,setRanked]=useState(false)
 const [incoming,setIncoming]=useState(false)
 const [pi,di]=selected, active=incoming?foes[di]:party[pi],targets=incoming?party:foes
 const ids=Array.from({length:6},(_,i)=>party[i]?.uid||'')
 function setIds(next){
  const team=next.map(id=>party.find(p=>p.uid===id)).filter(Boolean)
  update(team);setSelected([Math.max(0,team.indexOf(party[pi])),di])
 }
 const title=id=>{try{return <MoveHint name={engine.lookupMove(id).name} hiddenType={active.hiddenType}/>}catch{return String(id)}}
 return <details className="readiness-panel" open>
 <ReadinessHeading/>
 <div className="readiness-body">
 <div className="readiness-team-tools">
 <button onClick={()=>{setRanked(false);setEditSlot(editSlot===null||ranked?(party.length<6?party.length:pi):null)}}><ArrowLeftRight size={15}/>Modifier l'équipe / PC</button>
 <button type="button" aria-expanded={ranked&&editSlot!==null} onClick={()=>{setRanked(true);setEditSlot(ranked&&editSlot!==null?null:party.length<6?party.length:pi)}}>Meilleurs du PC</button>
 <button className="readiness-clear-team" disabled={!party.length} onClick={()=>{setRanked(false);setIds([]);setEditSlot(0)}}><X size={14}/>Vider l'équipe</button></div>
 <ReadinessStrips team={party} enemies={foes} allySlot={pi} enemySlot={di} ids={ids} setIds={setIds}
 editSlot={editSlot} setEditSlot={setEditSlot} setAllySlot={i=>setSelected([i,di])} setEnemySlot={i=>setSelected([pi,i])}
 setIncoming={setIncoming} name={display} portrait={art} enabled={()=>true}/>
 {editSlot!==null&&(ranked?ranking:editor)}
 <p className="readiness-direction">{incoming?'Leurs attaques contre votre équipe':'Vos attaques contre l’équipe adverse'} · {trainer.name}</p>
 {active&&<div className="readiness-matchup"><aside className="readiness-attacker-card">{art(active)}<div>
 <h3>{display(active)}</h3><div className="readiness-types">{species.get(active.key)?.types.map(t=><span data-type={t} key={t}>{t}</span>)}</div>
 <p>Niv. {active.level??'—'} · {active.nature}</p>
 <ReadinessAbilities mon={active} primary={ability(active)} innates={species.get(active.key)?.innates}
  levels={engine.data['game-rules'].playerInnateUnlockLevels[battle.field.difficulty]??[]}/>
 <div className="readiness-held-item"><Effect item value={active.item}/></div></div></aside>
 <div className="readiness-scroll" role="region" aria-label="Comparaison des six Pokémon" tabIndex={0}><div className="readiness-attack-list">
 {active.moves.filter(Boolean).map((id,k)=><div className="readiness-attack-row" key={k}>
 <div className="readiness-move-name"><strong>{title(id)}{incoming&&<PriorityBadge line={matrix[pi]?.[di]?.incoming?.[k]??engine.data.moves.find(m=>m.id===id||m.name===id)}/>}</strong></div>
 <div className="readiness-move-targets">{Array.from({length:6},(_,i)=>{
 const t=targets[i]
 if(!t)return <div key={i} className="readiness-target-card readiness-empty"><span>Emplacement vide</span></div>
 const pair=incoming?[i,di]:[pi,i],cell=matrix[pair[0]]?.[pair[1]]
 const l=(incoming?cell?.incoming:cell?.outgoing)?.[k]
 const ko=l?.ko>0, speeds=cell?.x?.speeds??cell?.y?.speeds?.slice().reverse()
 const speed=speeds&&speedComparison(...speeds,battle.field.trick)
 return <button key={i} className={'readiness-target-card'+(ko?' readiness-ko':'')} onClick={()=>setSelected(pair)} title={l?.error||cell?.warnings.join(' · ')}>
 {art(t)}<span className="readiness-target-info"><strong>{display(t)}{speed&&<span className={'readiness-speed '+speed.winner} title={speed.label}>{speed.winner==='tie'?<Equal size={14}/>:<Zap size={14}/>}</span>}</strong>
 {incoming&&l?.priority!==matrix[pi]?.[di]?.incoming?.[k]?.priority&&<PriorityBadge line={l}/>}{valid(l)&&<Gauge small line={l}/>}<small className={ko?(incoming?'readiness-threat':'readiness-finish'):''}>{valid(l)?(l.sash?'Survie à 1 PV · ':ko?'K.O. possible · ':'')+range(l):info(l)}</small></span></button>
 })}</div></div>)}
 {!active.moves.length&&<p>Aucune attaque renseignée pour ce Pokémon.</p>}
 </div></div></div>}
 <details className="calculator-help"><summary>À propos des résultats</summary><p className="readiness-legend">Dégâts en pourcentage des PV restants si l’attaque touche. Les jauges indiquent les PV après le coup. Le symbole de vitesse compare les Pokémon à priorité égale.</p></details>
 </div></details>
}

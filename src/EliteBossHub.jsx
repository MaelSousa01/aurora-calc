import {BossTypes,eliteTypeTeam} from './BossTypes'
import {resolveTeam} from './eliteBattle.mjs'
import {Effect,Innates} from './CalculatorHint'
import React,{useState} from 'react'
import {ArrowRight,ChevronDown,Check,Search} from 'lucide-react'
import {MoveHint,PriorityBadge} from './EliteReadiness'
import {TypePill} from './BossHub'

export function EliteBossHub({engine,trainer,routes,choose,trainers,opts,art,species,display,openCalc,level,settings,storageKey}){
 const [query,setQuery]=useState(''),[expanded,setExpanded]=useState(trainer.id)
 const [completed,setCompleted]=useState(()=>{try{return JSON.parse(localStorage.getItem(storageKey))||[]}catch{return []}})
 const [showDone,setShowDone]=useState(true)
 const chosen=opts.difficulty==='easy'?'ace':opts.difficulty
 const members=t=>resolveTeam(t,chosen).team
 const visible=(query.trim()?routes.flatMap(g=>g.list):trainers).filter(t=>[t.name,t.route,t.room,t.class,...members(t).map(m=>m.name)].join(' ').toLowerCase().includes(query.trim().toLowerCase())&&(showDone||!completed.includes(t.id)))
 const next=visible.find(t=>!completed.includes(t.id))
 function mark(id){
  const list=completed.includes(id)?completed.filter(x=>x!==id):[...completed,id]
  try{localStorage.setItem(storageKey,JSON.stringify(list))}catch{return window.alert('Impossible de conserver le suivi des combats.')}
  setCompleted(list)
 }
 const team=t=>members(t).map((m,i)=><React.Fragment key={i}>{art({...m,key:m.species})}</React.Fragment>)
 return <div className="boss-hub">
 <div className="boss-toolbar panel"><label className="search"><Search size={16}/><input placeholder="Dresseur, lieu ou Pokémon…" value={query} onChange={e=>{setQuery(e.target.value)}}/></label>
 <div className="boss-filter-actions">
 <button className="secondary" aria-pressed={showDone} onClick={()=>setShowDone(!showDone)}>{showDone?'Masquer':'Afficher'} les combats terminés</button></div></div>
 {settings}
 <div className="progress-caption">{completed.length} combat(s) marqué(s) terminé(s) · {visible.length} résultats</div>
 {next&&<button className="upcoming-fight panel" onClick={()=>{choose(next.id);setExpanded(next.id);document.getElementById('fight-'+next.id)?.scrollIntoView({block:'center'})}}>
 <span className="upcoming-kicker">Prochain combat</span><strong>{next.name}</strong><span className="upcoming-location">{next.route}</span><span className="upcoming-team">{team(next)}</span>
 <span className="upcoming-action">Afficher la préparation <ArrowRight size={14}/></span></button>}
 <div className="fight-list"><section className="fight-stage"><header className="fight-stage-heading"><div><span>Elite Redux</span><h2>{query.trim()?'Résultats de recherche':trainer.route}</h2></div></header>
 <div className="fight-stage-list">{visible.map((t,index)=>{
 const open=expanded===t.id, done=completed.includes(t.id)
 return <section id={'fight-'+t.id} key={t.id} className={'fight-row'+(open?' expanded':'')+(done?' completed':'')+(next===t?' upcoming':'')}>
 <button className="fight-summary" aria-expanded={open} onClick={()=>{if(!open)choose(t.id);setExpanded(open?null:t.id)}}>
 <span className="fight-index">{done?<Check size={17}/>:String(index+1).padStart(2,'0')}</span>
 <div className="fight-label"><h3>{t.name}{t.double&&<small>Double</small>}</h3><p>{[t.route,t.room,t.class,t.rematch?'Revanche':''].filter(Boolean).join(' · ')}</p></div>
 <span className="cap-badge">Niv. {level??'—'}</span><div className="team-strip">{team(t)}</div><ChevronDown size={17} className={open?'rotated':''}/></button>
 {open&&<div className="fight-body"><div className="fight-controls">
 <button className="secondary" onClick={()=>mark(t.id)}><Check size={14}/>{done?'Marquer à faire':'Marquer terminé'}</button>
 <button className="primary" onClick={()=>openCalc(t,0)}>Ouvrir le calculateur <ArrowRight size={14}/></button></div>
 {resolveTeam(t,chosen).fallback&&<p className="battle-effect">Variante indisponible · Équipe Ace affichée</p>}
 {chosen==='hell'&&t.hellSkills?.length>0&&<p className="battle-effect">{t.hellSkills.map(x=>x.skill).join(' · ')}</p>}
 <BossTypes team={eliteTypeTeam(members(t),species,engine,display)} chart={engine.data['type-chart']}/>
 <div className="boss-detail-grid er-team-grid">{members(t).map((m,i)=>{
 const sp=species.get(m.species)
 const priority=mv=>{
  const user={...m,key:m.species,ability:m.abilityId,trainer:true,hiddenType:m.hiddenPowerType,level:level||16}
  try{return engine.damage(user,{key:'SPECIES_MEW',level:user.level,nature:'Hardy',ability:0,innates:[]},mv,opts)}
  catch{return engine?.data.moves.find(x=>x.name===mv)}
 }
 return <article className="boss-detail-card" key={i}><div className="boss-card-heading">{art({...m,key:m.species})}<div>
 <h3>{display(m)}</h3><small>Niveau {level??'—'}</small><div className="types">{sp?.types.map(type=><TypePill key={type} type={type}/>)}</div></div>
 <button className="calc-shortcut" onClick={()=>openCalc(t,i)}>Calc <ArrowRight size={12}/></button></div>
 <dl>{[['Talent',<Effect value={m.ability}/>],['Objet',<Effect item value={m.item||'Aucun'}/>],['Nature',m.nature],['Innés',<Innates names={m.innates}/>]].map(([label,v])=><div key={label}><dt>{label}</dt><dd>{v}</dd></div>)}</dl>
 <ul className="boss-moves">{m.moves.map((mv,j)=><li key={j}><MoveHint name={mv} hiddenType={m.hiddenPowerType}/><PriorityBadge line={priority(mv)}/></li>)}</ul></article>
 })}</div></div>}</section>
 })}</div></section></div>

 </div>
}

import React,{useEffect,useMemo,useState} from 'react'
import {prepare,matchup} from './eliteBattle.mjs'
import {Zap} from 'lucide-react'
import {PcMatchupDetails} from './ReadinessTeamEditor'
import {speedComparison} from './damageDisplay'

export function pcPool(roster,party,pcOnly=true){
 return roster.filter(p=>(!pcOnly||p.location==='box')&&!p.dead&&!p.isEgg&&p.box!==25&&!party.some(m=>m.uid===p.uid))
}

export function evaluateReplacement(p,{engine,trainer,party,opts,override,edits,di,editSlot}){
 const unknown={p,score:-Infinity}
 try{
  const team=party.slice()
  const slot=Math.min(editSlot,team.length)
  team[slot]=p
  const battle=prepare(trainer,team,opts,override)
  const foe=battle.foes[di]
  const duel=matchup(engine,battle.players[slot],{...foe,...edits[foe.uid]},{...battle.field,playerTeam:battle.players,enemyTeam:battle.foes.map(f=>({...f,...edits[f.uid]}))})
  if(!duel.outgoing?.length||!duel.incoming?.length||[...duel.outgoing,...duel.incoming].some(l=>l.error))return unknown
  const attack=duel.outgoing.filter(l=>Number.isFinite(l.min)).sort((a,b)=>b.min-a.min||b.max-a.max)[0]
  const threat=duel.incoming.filter(l=>Number.isFinite(l.max)).sort((a,b)=>b.max-a.max)[0]
  const score=(attack?.min??0)-(threat?.max??0)
  const speeds=attack?.speeds??threat?.speeds?.slice().reverse()
  const speed=speeds&&speedComparison(...speeds,battle.field.trick)
  const faster=speed?.winner==='ally'
  const favorable=faster&&score>0
  const priorityThreat=duel.incoming.some(l=>l.priority>0&&l.priority>(attack?.priority??0))
  return {p,score,attack,threat,faster,favorable,speedLabel:speed?.label,priorityThreat,risk:duel.incoming.some(l=>l.ko>0),level:battle.level}
 }catch{return unknown}
}
const fold=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
const line=l=>l&&({move:l.name,minPct:l.min,maxPct:l.max,risk:{normal:{protection:l.sash?'Survie a 1 PV':null}}})

export function ElitePcRanking({roster,party,engine,trainer,opts,override,edits,di,editSlot,setEditSlot,display,art,add,target,children}){
 const [done,setDone]=useState(null),[query,setQuery]=useState(''),[pcOnly,setPcOnly]=useState(false),[positive,setPositive]=useState(false)
 const job=useMemo(()=>({pool:pcPool(roster,party,false),party,engine,trainer,opts,override,edits,di,editSlot}),[roster,party,engine,trainer,opts,override,edits,di,editSlot])
 useEffect(()=>{
  let timer,i=0
  const rows=[]
  function step(){
   const end=Math.min(i+8,job.pool.length)
   while(i<end)rows.push(evaluateReplacement(job.pool[i++],job))
   if(i<job.pool.length)timer=setTimeout(step,0)
   else setDone({job,rows:rows.sort((a,b)=>b.score-a.score||Number(b.faster)-Number(a.faster)||Number(a.risk)-Number(b.risk))})
  }
  timer=setTimeout(step,0)
  return ()=>clearTimeout(timer)
 },[job])
 const results=done?.job===job?done.rows:null
 const location=p=>p.location==='box'?'Boîte '+p.box:'Équipe'
 const rows=(results??job.pool.map(p=>({p}))).filter(({p,favorable})=>
  (!pcOnly||p.location==='box')&&(!positive||!results||favorable)&&
  fold(display(p)+' '+(p.nickname??'')+' '+location(p)).includes(fold(query)))
 const count=rows.filter(r=>r.favorable).length
 const selected=party[editSlot]
 return <section className="readiness-pc-panel" aria-label="Échanger avec le PC">
  <div className="readiness-pc-heading"><strong>Remplacer {selected?display(selected):"l'emplacement "+(editSlot+1)}</strong>
   <button type="button" onClick={()=>setEditSlot(null)}>Fermer</button></div>
  <div className="readiness-pc-actions">
   <label>Emplacement<select aria-label="Emplacement à remplacer" value={editSlot} onChange={e=>setEditSlot(+e.target.value)}>
    {Array.from({length:6},(_,i)=><option key={i} value={i}>{i+1} · {party[i]?display(party[i]):'Vide'}</option>)}
   </select></label>
   <input aria-label="Rechercher dans le PC" placeholder="Nom, surnom ou boîte…" value={query} onChange={e=>setQuery(e.target.value)}/>
   <label><input type="checkbox" checked={pcOnly} onChange={e=>setPcOnly(e.target.checked)}/>PC uniquement</label>
  </div>
  <div className="pc-matchup-summary" role="status"><strong>Contre {target&&display(target)}</strong>
   <span>{results?count+' avantage'+(count>1?'s':'')+' vitesse + dégâts':'Comparaison en cours…'}</span>
   <label><input type="checkbox" checked={positive} disabled={!results} onChange={e=>setPositive(e.target.checked)}/>Avantages uniquement</label>
  </div>
  <div className="readiness-pc-grid">{rows.map(r=>{
   const {p,favorable,risk,faster}=r,known=Number.isFinite(r.score)
   return <button type="button" className={'readiness-pc-candidate'+(favorable?' is-favorable':'')+(risk?' has-ko-risk':'')}
    key={p.uid} title={display(p)+' · Niv. '+p.level+' · '+location(p)} onClick={()=>add(p)}>
    <span className="pc-candidate-header">{art(p)}<span className="pc-candidate-identity"><strong>{display(p)}</strong>
     {known&&<small className={'pc-matchup-speed'+(faster?' has-speed':'')} title={r.speedLabel}><Zap size={13}/>{faster?'Rapide +':'Rapide -'}</small>}
    </span></span>
    {results&&<PcMatchupDetails value={{known,normalKo:risk,priorityThreat:r.priorityThreat,outgoing:line(r.attack),incoming:line(r.threat)}}/>}
   </button>
  })}</div>
  {!rows.length&&<p role="status">{positive&&results?'Aucun Pokémon ne remplit les deux critères contre cet adversaire.':'Aucun Pokémon vivant disponible pour cette recherche.'}</p>}
  {children}
 </section>
}

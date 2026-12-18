import React,{useEffect,useMemo,useState} from 'react'
import {prepare,matchup} from './eliteBattle.mjs'
import {moveName} from './EliteReadiness'

export function pcPool(roster,party){
 return roster.filter(p=>p.location==='box'&&!p.dead&&!p.isEgg&&p.box!==25&&!party.some(m=>m.uid===p.uid))
}

export function evaluateReplacement(p,{engine,trainer,party,opts,override,edits,di,editSlot}){
 const unknown={p,score:-Infinity}
 try{
  const team=party.slice()
  team[editSlot]=p
  const battle=prepare(trainer,team,opts,override)
  const foe=battle.foes[di]
  const duel=matchup(engine,battle.players[editSlot],{...foe,...edits[foe.uid]},{...battle.field,playerTeam:battle.players,enemyTeam:battle.foes.map(f=>({...f,...edits[f.uid]}))})
  if(!duel.outgoing?.length||!duel.incoming?.length||[...duel.outgoing,...duel.incoming].some(l=>l.error))return unknown
  const attack=duel.outgoing.filter(l=>Number.isFinite(l.min)).sort((a,b)=>b.min-a.min||b.max-a.max)[0]
  const threat=duel.incoming.filter(l=>Number.isFinite(l.max)).sort((a,b)=>b.max-a.max)[0]
  const score=(attack?.min??0)-(threat?.max??0)
  return {p,score,attack,threat,risk:duel.incoming.some(l=>l.ko>0),level:battle.level}
 }catch{return unknown}
}
const range=l=>l?l.min.toFixed(1)+'–'+l.max.toFixed(1)+' %':'0 %'

export function ElitePcRanking({roster,party,engine,trainer,opts,override,edits,di,editSlot,setEditSlot,display,art,add,target}){
 const [done,setDone]=useState(null),[box,setBox]=useState(''),[positive,setPositive]=useState(false)
 const job=useMemo(()=>({pool:pcPool(roster,party),party,engine,trainer,opts,override,edits,di,editSlot}),[roster,party,engine,trainer,opts,override,edits,di,editSlot])
 useEffect(()=>{
  let timer,i=0
  const rows=[]
  function step(){
   const end=Math.min(i+8,job.pool.length)
   while(i<end)rows.push(evaluateReplacement(job.pool[i++],job))
   if(i<job.pool.length)timer=setTimeout(step,0)
   else setDone({job,rows:rows.sort((a,b)=>b.score-a.score||Number(a.risk)-Number(b.risk))})
  }
  timer=setTimeout(step,0)
  return ()=>clearTimeout(timer)
 },[job])
 const rows=done?.job===job?done.rows.filter(r=>(!box||r.p.box===+box)&&(!positive||r.score>0)):null
 return <section className="panel er-pc-ranking">
  <div className="section-heading"><h3>Meilleurs du PC contre {target&&display(target)}</h3><button onClick={()=>setEditSlot(null)}>Fermer</button></div>
  <div className="row">
   <label>Emplacement <select value={editSlot} onChange={e=>setEditSlot(+e.target.value)}>{Array.from({length:Math.min(6,party.length+1)},(_,i)=><option key={i} value={i}>{i+1} · {party[i]?display(party[i]):'Place libre'}</option>)}</select></label>
   <label>Boîte <select value={box} onChange={e=>setBox(e.target.value)}><option value="">Toutes</option>{[...new Set(job.pool.map(p=>p.box))].sort((a,b)=>a-b).map(n=><option key={n}>{n}</option>)}</select></label>
   <label><input type="checkbox" checked={positive} onChange={e=>setPositive(e.target.checked)}/> Avantage uniquement</label>
  </div>
  <p>Classement par dégâts minimums infligés moins dégâts maximums reçus, en % des PV. Clique pour ajouter ou remplacer.</p>
  <div className="er-pc-grid">{!rows?'Calcul en cours…':!rows.length?'Aucun Pokémon disponible pour cette sélection.':rows.map(({p,score,attack,threat,risk,level},i)=>
   <button key={p.uid} onClick={()=>add(p)}>{art(p)}<span><strong>{Number.isFinite(score)&&('#'+(i+1)+' · ')}{display(p)}</strong> · Niv. {p.level} · Boîte {p.box}
    {Number.isFinite(score)?<><small>Adversaire niv. {level}</small>
     <small className="er-dealt">Inflige {range(attack)} {attack&&moveName(attack.name)}</small>
     <small className="er-received">Reçoit {range(threat)} {threat&&moveName(threat.name)}</small>
     {risk&&<strong className="er-received">K.O. possible</strong>}</>:<small>Calcul incomplet</small>}
   </span></button>)}</div>
 </section>
}

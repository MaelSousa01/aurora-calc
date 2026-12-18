import React from 'react'
import {Shield,Swords} from 'lucide-react'
import {TypeBadge} from './TypeBadge'
import {calculatorLabel} from './calculatorLabels'
import './boss-types.css'

export function rankBossTypes(team,chart){
 const types=Object.keys(chart).filter(t=>t!=='Stellar'&&t!=='Mystery')
 const results=types.map(type=>{
  const hits=[],worst=[],targets=[]
  for(const mon of team){
   const moves=mon.moves.filter(m=>chart[m.type]).map(m=>({
    label:mon.name+' · '+calculatorLabel('moves',m.name),factor:m.factor?.(type)??chart[m.type][type]??1
   }))
   hits.push(...moves)
   if(moves.length)worst.push(Math.max(...moves.map(m=>m.factor)))
   const factor=mon.factor(type)
   if(Number.isFinite(factor))targets.push({label:mon.name,factor})
  }
  const avg=xs=>xs.reduce((sum,n)=>sum+n,0)/xs.length
  return {type,hits,targets,danger:avg(worst)+avg(hits.map(h=>h.factor)),
   safe:hits.filter(h=>h.factor<1).length,weak:hits.filter(h=>h.factor>1).length,
   strong:targets.filter(h=>h.factor>1).length,blocked:targets.filter(h=>!h.factor).length,
   resisted:targets.filter(h=>h.factor<1).length,damage:avg(targets.map(h=>h.factor))}
 })
 return {
  defense:results.filter(x=>x.hits.length).sort((a,b)=>a.danger-b.danger||a.weak-b.weak||b.safe-a.safe).slice(0,3),
  offense:results.filter(x=>x.targets.length).sort((a,b)=>b.strong-a.strong||a.blocked-b.blocked||a.resisted-b.resisted||b.damage-a.damage).slice(0,3)
 }
}

const catalogs=new WeakMap()
export function eliteTypeTeam(team,species,engine,display){
 const chart=engine.data['type-chart']
 if(!catalogs.has(engine))catalogs.set(engine,new Map(engine.data.abilities.map(a=>[a.name,a])))
 const catalog=catalogs.get(engine)
 return team.map(m=>{
  const abilities=[...m.innates,m.ability].map(name=>catalog.get(name)).filter(Boolean)
  const types=[...new Set([...(species.get(m.species)?.types??[]),...abilities.map(a=>a.addsType).filter(Boolean)])]
  const has=name=>abilities.some(a=>a.name===name)
  const moves=m.moves.flatMap(name=>{
   let move
   try{move=engine.lookupMove(name)}catch{return []}
   if(!move||move.category==='status')return []
   let type=move.effect==='Hidden Power'?m.hiddenPowerType:move.type
   if(!type)return []
   const rule=abilities.flatMap(a=>a.calc?.moveType??[]).find(r=>
    (!r.if?.moveType||r.if.moveType.includes(type))&&(!r.if?.moveFlag||r.if.moveFlag.some(f=>move.flags?.includes(f))))
   type=rule?.becomes??type
   return [{name,type,factor:t=>{
    const f=chart[type]?.[t]??1
    if(!f&&(move.effect==='Ignore Type Immunity'||(has('Scrappy')&&t==='Ghost'&&['Fighting','Normal'].includes(type))))return 1
    return has('Normalize')&&f>0&&f<1?1:f
   }}]
  })
  return {name:display(m),moves,factor:type=>{
   if(!types.length)return null
   if(type==='Ground'&&(m.item==='Air Balloon'||abilities.some(a=>a.flags?.includes('levitate'))))return 0
   if(abilities.some(a=>a.calc?.absorb?.some(r=>r.absorbs&&r.if?.moveType?.includes(type)&&Object.keys(r.if).length===1)))return 0
   const value=types.reduce((v,t)=>v*(chart[type]?.[t]??1),1)
   return has('Wonder Guard')&&value<=1?0:value
  }}
 })
}

export function BossTypes({team,chart}){
 const {defense,offense}=rankBossTypes(team,chart)
 return <section className="boss-type-guide" aria-label="Types conseillés">
  {[defense,offense].map((rows,index)=><div className="boss-type-group" key={index}>
   <h4>{index?<Swords size={16}/>:<Shield size={16}/>}{index?'Pour attaquer':'Pour encaisser'}</h4>
   {!rows.length&&<small>Données insuffisantes</small>}
   {rows.map((r,i)=>{
    const entries=index?r.targets:r.hits
    return <details key={r.type}><summary>
     <b>{i+1}</b><TypeBadge type={r.type}/>
     <span>{index?r.strong+'/'+entries.length+' super efficaces':r.safe+'/'+entries.length+' résistées ou annulées'}</span>
     <small>{index?r.blocked+' immunités':r.weak+' faiblesses'}</small>
    </summary>
    {entries.map(({label,factor},k)=><div className="boss-factor" key={k}>{label}<b data-good={index?factor>1:factor<1}>×{String(factor).replace('.',',')}</b></div>)}
    </details>
   })}
  </div>)}
  <small>Défense sur un seul type, hors attaques de statut. Classement par efficacité des types, sans simulation des dégâts. Clique sur un type pour voir le détail.</small>
 </section>
}

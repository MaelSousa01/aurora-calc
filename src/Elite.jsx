import {ElitePcRanking} from './ElitePcRanking'
import {Effect,EliteHints,Innates} from './CalculatorHint'
import React,{useEffect,useMemo,useState} from 'react'
import {CollectionGrid,CollectionCard} from './CollectionGrid'
import {groupRoutes,rivalVariants} from './eliteRoutes.mjs'
import {ArrowRight,Upload,X} from 'lucide-react'
import dex from './data/collection-dex.json'
import {frenchSpecies} from './names'
import {profiles} from './gameProfiles'
import {natures} from './elite.mjs'
import {fromSave,prepare,matchup} from './eliteBattle.mjs'
import './pokemon-detail.css'
import './collection-build.css'
import './elite.css'
import {EliteReadiness,Results,MoveHint,PriorityBadge} from './EliteReadiness'
import {EliteBossHub} from './EliteBossHub'
import {TypePill} from './BossHub'
const profile=profiles.eliteRedux
const key=profile.storageKey
const read=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}}
const unique=a=>[...new Set(a.filter(Boolean))].sort()
const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
function Select({label,value,choices,onChange,empty,hiddenType}){
 const select=<select value={value??''} onChange={e=>onChange(e.target.value)}>
 {empty&&<option value="">{empty}</option>}{choices.map(x=><option key={x.id??x} value={x.id??x}>{x.name??x}</option>)}</select>
 const move=label.startsWith('Attaque ')?choices.find(c=>c.id===value)?.name:null
 if(move)return <label>{label}<MoveHint name={move} hiddenType={hiddenType}>{select}</MoveHint></label>
 const name=label==='Talent'?choices.find(c=>c.id===value)?.name:label==='Objet'?value:null
 return <label>{label}{name?<Effect value={name} item={label==='Objet'}>{select}</Effect>:select}</label>
}
function Num({label,value,min=0,max=100,onChange,placeholder}){
 return <label>{label}<input type="number" min={min} max={max} value={value??''} placeholder={placeholder}
 onChange={e=>onChange(e.target.value===''?null:Math.min(max,Math.max(min,Math.trunc(+e.target.value))))}/></label>
}
let pending
export default function EliteTools(props){
 const [engine,setEngine]=useState(),[error,setError]=useState('')
 useEffect(()=>{(pending??=profile.load()).then(setEngine).catch(e=>{pending=null;setError(e.message)})},[])
 return engine?<Desk engine={engine} {...props}/>:<p role="status">{error||'Chargement des données Elite Redux…'}</p>
}
function Portrait({s,base}){
 const [failed,setFailed]=useState('')
 if(!s)return null
 if(failed===s.key)return <span className="er-type" title={s.types.join(' / ')}>{s.types.map(t=>t.slice(0,3)).join(' · ')}</span>
 return <img alt="" loading="lazy" src={base+s.sprite} onError={()=>setFailed(s.key)}/>
}
export function Desk(props){return <EliteHints data={props.engine.data}><EliteDesk {...props}/></EliteHints>}
function EliteDesk({engine,save,tab,onTab,refresh,busy}){
 const {data}=engine,g=data['game-rules']
 const deathKey=key+'-deaths-'+save.trainerId+'-'+save.secretId
 const [deaths,setDeaths]=useState(()=>read(deathKey)??{})
 const identity=p=>[p.trainerId,p.secretId,p.personality].join('-')
 const roster=useMemo(()=>fromSave(save,data).map(p=>({...p,dead:p.box===25||!!deaths[identity(p)]})),[save,data,deaths])
 const [party,setParty]=useState(()=>roster.filter(p=>p.location==='party'&&!p.isEgg&&!p.dead))
 const [term,setTerm]=useState(''),[filter,setFilter]=useState('all'),[detail,setDetail]=useState(null)
 useEffect(()=>{
  if(!detail)return
  const onKey=e=>{if(e.key==='Escape')setDetail(null)}
  window.addEventListener('keydown',onKey)
  return ()=>window.removeEventListener('keydown',onKey)
 },[detail])
 const [opts,setOpts]=useState({difficulty:save?.difficulty??'ace',badges:save?.badges??0,evs:save?!save.evsDisabled:true})
 const option=(k,v)=>setOpts(o=>({...o,[k]:v}))
 const [error,setError]=useState(''),[query,setQuery]=useState(''),[tag,setTag]=useState(''),[box,setBox]=useState('')
 const [tid,setTid]=useState(null)
 const [override,setOverride]=useState(null),[selected,setSelected]=useState([0,0]),[edits,setEdits]=useState({})
 const [editSlot,setEditSlot]=useState(null)
 const [pi,di]=selected
 const species=useMemo(()=>new Map(data.species.map(s=>[s.key,s])),[data])
 const [allRivals,setAllRivals]=useState(false)
 const routes=useMemo(()=>groupRoutes(allRivals?data.trainers:rivalVariants(data.trainers,save)),[data.trainers,save,allRivals])
 const branch={Treecko:'Arcko',Torchic:'Poussifeu',Mudkip:'Gobou'}[save.starterChoice]
 const candidate=data.species.find(s=>s.id===save.probableStarterId)
 const starterText=branch?('Choix initial : '+branch+(candidate?' · Starter probable : '+frenchSpecies(candidate.name):'')):'Réimportez la sauvegarde pour détecter le starter'

 const area=routes.find(group=>group.list.some(t=>t.id===tid))??routes[0]
 const trainers=area.list
 const trainer=trainers.find(t=>t.id===tid)??trainers[0]
 const battle=useMemo(()=>trainer?prepare(trainer,party,opts,override):null,[trainer,party,opts,override])
 const foes=useMemo(()=>battle?.foes.map(p=>({...p,...edits[p.uid]}))??[],[battle,edits])
 const matrix=useMemo(()=>tab==='calc'&&battle?.level?battle.players.map(p=>foes.map(d=>matchup(engine,p,d,{...battle.field,playerTeam:battle.players,enemyTeam:foes}))):[],[battle,foes,engine,tab])
 const cell=matrix[pi]?.[di]
 function selectFight(id,index=0){setTid(id);setSelected([0,index]);setEdits({});setEditSlot(null)}
 const results=data.species.filter(s=>(!tag||s.tags?.includes(tag))&&norm(s.name).includes(norm(query)))
 const moves=useMemo(()=>new Map(data.moves.map(m=>[m.id,m])),[data])
 const update=setParty
 function add(p){
   if(editSlot!==null&&tab==='calc'&&!p.dead&&!p.isEgg){
    const next=party.slice(),slot=Math.min(editSlot,next.length),old=next.findIndex(x=>x.uid===p.uid)
    if(old>=0){if(slot===next.length){setSelected([old,di]);setEditSlot(null);return}next[old]=next[slot]}
    next[slot]=p;update(next);setSelected([slot,di]);setEditSlot(null);setError('');return
   }
   if(p.dead||p.isEgg)return
   if(party.length>=6)return setError('Équipe complète. Retire un Pokémon pour libérer une place.')
   if(party.some(x=>x.uid===p.uid))return setError('Ce Pokémon est déjà dans ton équipe.')
   setError('');setSelected([party.length,di]);update([...party,p])
 }
 function edit(i,values){update(party.map((p,j)=>i===j?{...p,...values}:p))}
 const art=p=><span className="portrait"><Portrait s={species.get(p.key)} base={g.spriteBase}/></span>
 function editor(p,enemy){
   if(!p)return null;if(!p.level)return <section className="panel">Ajoute un Pokémon pour déterminer le niveau adverse.</section>
   const s=species.get(p.key)
   if(!s||p.problem)return <p className="warn">{p.problem||'Espèce inconnue'}</p>
   const change=values=>enemy?setEdits({...edits,[p.uid]:{...edits[p.uid],...values}}):edit(pi,values)
   let mon
   try{mon=engine.build(p,{...opts,hell:opts.difficulty==='hell'})}catch(e){return <p className="warn">{e.message}</p>}
   const learn=data.learnsets[s.id]
   const available=learn?Array.from(new Set([...learn.level.map(x=>x[1]),...learn.other])).map(id=>moves.get(id)).filter(Boolean).sort((a,b)=>a.name.localeCompare(b.name)):[]
   return <div className="elite-build">
   <div className="compat-creature">{art(p)}<div className="compat-creature-info"><strong>{display(p)}</strong><small>Niveau {p.level}</small><div className="types">{s.types.map(type=><TypePill key={type} type={type}/>)}</div></div></div>
   <div className="row er-attributes">{!enemy&&<>
   <Num label="Niveau" min={1} value={p.level} onChange={v=>change({level:v||1,hp:null})}/>
   <Select label="Nature" value={p.nature} choices={natures} onChange={nature=>change({nature})}/>
   <Select label="Talent" value={p.ability} choices={s.abilityIds.map((id,i)=>({id,name:s.abilities[i]})).filter(x=>x.id)} onChange={v=>change({ability:+v})}/>
   <Select label="Objet" empty="Aucun" value={p.item} choices={unique(data.items.map(x=>x.name))} onChange={item=>change({item})}/>
   </>}{enemy&&<>
   <div>Niveau<strong>{p.level}</strong></div>
   <div>Nature<strong>{p.nature}</strong></div>
   <div>Talent<strong><Effect value={ability(p)}/></strong></div>
   <div>Objet<strong><Effect item value={p.item||'Sans objet'}/></strong></div>
   </>}
   </div><p><Innates names={mon.active.filter(a=>a.slot).reverse().map(a=>a.name)}/> {mon.locked.map(n=><span className="muted" key={n}>🔒 <Effect value={n}/> </span>)}</p>
   <div className="er-forms">{!enemy&&data.species.filter(x=>x.megaOf?.some(m=>m.from===s.id)||s.megaOf?.some(m=>m.from===x.id)).map(x=><button key={x.key} onClick={()=>change({key:x.key,name:x.name,ability:x.abilityIds[0],innates:undefined,hp:null})}>⇄ {x.name}</button>)}</div>
   <div className="compat-hp"><span>PV actuels</span><input aria-label="Curseur PV" type="range" min="0" max={mon.stats.hp} value={mon.hp} onChange={e=>change({hp:+e.target.value})}/><input aria-label="Pourcentage PV" type="number" min="0" max="100" value={Math.round(100*(mon.hp)/mon.stats.hp)} onChange={e=>change({hp:Math.round(Math.min(100,Math.max(0,+e.target.value))*mon.stats.hp/100)})}/><span>%</span><input aria-label="PV" type="number" min="0" max={mon.stats.hp} value={mon.hp} onChange={e=>change({hp:Math.min(mon.stats.hp,Math.max(0,+e.target.value))})}/><span>/ {mon.stats.hp}</span></div><div className="row">
   <Select label="Statut" empty="Aucun" choices={['burn','frostbite','bleed','paralysis','poison','sleep']} value={p.status} onChange={status=>change({status})}/>
   {['screen','tailwind'].map((k,i)=><label key={k}><input type="checkbox" checked={!!p[k]} onChange={e=>change({[k]:e.target.checked})}/>{['Mur','Vent arrière'][i]}</label>)}</div>
   <div className="compat-stat-tiles">{['hp','atk','def','spa','spd','spe'].map((k,i)=><div key={k}><span>{['PV','Atq','Déf','Atq S','Déf S','Vit'][i]}</span><strong>{mon.stats[k]}</strong>
   {i>0&&<select aria-label={'Boost '+k} value={p.stages?.[k]??0} onChange={e=>change({stages:{...p.stages,[k]:+e.target.value}})}>{Array.from({length:13},(_,j)=><option key={j} value={j-6}>{j>6?'+':''}{j-6}</option>)}</select>}</div>)}</div>
   <div className="er-extra">{p.moves.some(x=>[237,290,'Hidden Power','Secret Power'].includes(x))&&<Select label="Type de Hidden Power / Secret Power" empty="Inconnu" choices={Object.keys(data['type-chart'])} value={p.hiddenType} onChange={hiddenType=>change({hiddenType})}/>}
 <details><summary>Conditions des talents</summary>
 <div className="row">
 {mon.active.some(x=>['Multi-Headed','Hand Barnacles','Hydra','3 > 1'].includes(x.name))&&<Select label="Nombre de têtes" choices={[2,3]} value={p.heads} empty="Inconnu" onChange={v=>change({heads:+v})}/>}
 <Num label="Tour depuis l’entrée" value={p.turn??1} min={1} onChange={turn=>change({turn})}/>
 <Num label="Alliés KO" value={p.fainted??0} max={5} onChange={fainted=>change({fainted})}/>
 <Num label="Répétitions" value={p.repeats??0} onChange={repeats=>change({repeats})}/>
 <Select label="Sexe" empty="Inconnu" choices={['♂','♀']} value={p.gender} onChange={gender=>change({gender})}/>
 {mon.active.some(x=>x.name==='Color Spectrum')&&<Select label="Type actuel" empty="Inconnu" value={p.currentType} choices={Object.keys(data['type-chart'])} onChange={currentType=>change({currentType})}/>}
 {Object.entries({priorityUsed:'Priorit\u00e9 morsure / tranche consomm\u00e9e',confused:'Confus',enraged:'Enragé',consumed:'Objet consommé',flashFire:'Flash Fire actif',allyLost:'Allié KO au tour précédent',allyPlusMinus:'Allié Plus ou Minus',allyRatKing:'Allié Rat King',hit:'Déjà touché',switching:'En retrait',electricUsed:'Attaque Électrik déjà utilisée'}).map(([k,label])=><label key={k}><input type="checkbox" checked={!!p[k]} onChange={e=>change({[k]:e.target.checked})}/>{label}</label>)}
 </div></details>
 {enemy?<p>{p.moves.map((name,i)=><React.Fragment key={i}>{i>0?' · ':''}<MoveHint name={name} hiddenType={p.hiddenType}/><PriorityBadge line={cell?.incoming?.[i]??data.moves.find(m=>m.name===name)}/></React.Fragment>)}</p>:<><div className="row">{[0,1,2,3].map(i=>{
    const cur=moves.get(p.moves[i])
    return <Select key={i} hiddenType={p.hiddenType} label={'Attaque '+(i+1)} empty={p.moves[i]&&!cur?'Inconnue '+p.moves[i]:'Choisir'} choices={cur&&!available.includes(cur)?[cur,...available]:available} value={p.moves[i]||''} onChange={v=>{const list=p.moves.slice();list[i]=+v;change({moves:list})}}/>
   })}</div>{!learn&&<p>Capacités inconnues</p>}
   {opts.evs&&<details><summary>EV</summary><div className="row">{Object.keys(mon.stats).map(k=><Num key={k} label={k} max={252} value={p.evs?.[k]??0} onChange={v=>change({evs:{...p.evs,[k]:v||0}})}/>)}</div></details>}</>}
   </div></div>
 }
 const notice=error&&<p className="alert error" role="alert">{error}</p>
 const display=p=>frenchSpecies(p.name)||p.name
 const ability=p=>{const sp=species.get(p.key);return sp?.abilities[sp.abilityIds.indexOf(p.ability)]||'Non résolu'}
 function toggle(p){
  if(p.box===25||!window.confirm((p.dead?'Remettre en vie ':'Déclarer mort ')+display(p)+' ?'))return
  const next={...deaths,[identity(p)]:!p.dead}
  try{localStorage.setItem(deathKey,JSON.stringify(next))}catch{return setError('Mémorial non enregistré.')}
  setDeaths(next);setDetail(null)
  if(!p.dead){setParty(party.filter(x=>x.uid!==p.uid));setSelected([0,0])}
 }
 if(tab==='collection'){
  const shown=roster.filter(p=>norm([p.name,p.nickname,display(p)].join(' ')).includes(norm(term))&&
   (filter==='all'||(filter==='party'&&p.location==='party')||(filter==='alive'&&!p.dead)||(filter==='dead'&&p.dead)))
  return <>{notice}<CollectionGrid count={shown.length} query={term} setQuery={setTerm} filter={filter} setFilter={setFilter}
   caption={save.trainerName+' · Elite Redux · Niv. max '+save.levelCap+' · '+starterText}>
   {shown.length?<div className="mon-grid">{shown.map(p=><CollectionCard key={p.uid} location={p.location==='party'?'Équipe':'Boîte '+p.box} level={p.level}
    title={p.nickname||display(p)} subtitle={display(p)+(p.isEgg?' · Œuf':'')} portrait={<div className="sprite">{art(p)}</div>}
    types={<span className="types">{species.get(p.key)?.types.map(t=><span key={t} style={{color:dex.colors[t],background:dex.colors[t]+'26'}}>{t}</span>)}</span>}
    nature={p.nature} ability={ability(p)} item={p.item} dead={p.dead} locked={p.box===25} open={()=>setDetail(p)} toggle={()=>toggle(p)}/>)}</div>:<p>Aucun Pokémon dans cette sélection.</p>}
  </CollectionGrid>
  {detail&&<div className="overlay pokemon-overlay" onClick={()=>setDetail(null)}><section className="detail panel pokemon-sheet collection-pokemon-sheet" role="dialog" aria-modal="true" aria-label={display(detail)} onClick={e=>e.stopPropagation()}>
    <header className="collection-detail-header"><div><span>MA COLLECTION</span><h2>{display(detail)}</h2></div><button autoFocus className="collection-close" aria-label="Fermer la fiche" onClick={()=>setDetail(null)}><X size={22}/></button></header>
   <div className="collection-detail-content"><section className="collection-build-card">
   <div className="collection-section-title"><h3>Équipe et PC</h3><span className="build-format">Niv. {detail.level}</span></div>
    <div className="sprite large">{art(detail)}</div><p>{detail.nature} · <Effect value={ability(detail)}/> · {detail.item?<Effect item value={detail.item}/>:'Aucun objet'}</p>
    <p>Talents innés · <Innates names={species.get(detail.key)?.innates}/></p>

    <p>IV · {Object.entries(detail.ivs).map(([k,v])=>k+' '+v).join(' / ')}</p>
    {detail.problem&&<p>{detail.problem}</p>}
    {!detail.dead&&!detail.isEgg&&<button className="secondary" onClick={()=>{if(!party.some(x=>x.uid===detail.uid)){if(party.length>=6){setDetail(null);return setError('Équipe complète. Libérez une place dans le calculateur.')}add(detail)}else setSelected([party.findIndex(x=>x.uid===detail.uid),0]);setEditSlot(null);setDetail(null);onTab('calc')}}>Ouvrir dans le calculateur</button>}
  </section><section className="collection-machines">
  <div className="collection-section-title"><h3>Attaques actuelles</h3><span className="machine-count">{detail.moves.length} / 4</span></div>
  <div className="collection-machine-scroll"><table className="collection-machine-table"><thead><tr><th>Attaque</th><th>Type</th><th>Puissance</th><th>PP</th></tr></thead>
  <tbody>{detail.moves.map((id,i)=>{const m=moves.get(id);return <tr key={i}><td>{m?<MoveHint name={m.name} hiddenType={detail.hiddenType} showType={false}/>:'#'+id}</td><td>{m&&(m.effect==='Hidden Power'?(detail.hiddenType?<TypePill type={detail.hiddenType}/>:'Inconnu'):<TypePill type={m.type}/>)}</td><td>{m?.power||'—'}</td><td>{m?.pp??'—'}</td></tr>})}</tbody></table></div>
  </section></div></section></div>}</>
 }
 const picker=<section className="panel er-route-picker">
 <label>Route ou lieu<select value={area.route} onChange={e=>selectFight(routes.find(g=>g.route===e.target.value).list[0].id)}>
 {routes.map(({route,list})=><option key={route} value={route}>{route} ({list.length})</option>)}</select></label>
 <label>Dresseur<select value={trainer.id} onChange={e=>selectFight(Number(e.target.value))}>
 {trainers.map(t=><option key={t.id} value={t.id}>{t.label}</option>)}</select></label>
 <button className="secondary" disabled={busy} onClick={refresh}><Upload size={17}/>Actualiser la sauvegarde</button>
 <div className="er-starter"><span>{starterText}{save.rivalName?' · Rival : '+save.rivalName:''}</span>
 {branch&&save.rivalName&&<label><input type="checkbox" checked={allRivals} onChange={e=>{
  setAllRivals(e.target.checked)
  if(!e.target.checked&&!rivalVariants([trainer],save).length)selectFight(rivalVariants(trainers,save).find(t=>t.boss==='rival')?.id??null)
 }}/>Toutes les variantes du rival</label>}</div>
 </section>
 const filters=<div className="row">
 <Select label="Difficulté" choices={['easy','ace','elite','hell']} value={opts.difficulty} onChange={v=>{option('difficulty',v);setEdits({});setSelected([0,0])}}/>
 <Num label="Badges" max={8} value={opts.badges} onChange={v=>option('badges',v??0)}/>
 <label><input type="checkbox" checked={opts.evs} onChange={e=>option('evs',e.target.checked)}/> Activer les EV</label>
 <Num label="Niveau adverse" min={1} value={override} placeholder={battle?.auto??'—'} onChange={setOverride}/><button onClick={()=>setOverride(null)}>Auto · {battle?.auto??'—'}</button>
 <b>Elite Redux · Plafond {save.levelCap}</b></div>
 const ranking=<ElitePcRanking {...{engine,trainer,party,roster,opts,override,edits,di,editSlot,setEditSlot,display,art,add}} target={foes[di]}/>
 const partyEditor=<div className="elite-roster panel">
 <div className="section-heading"><h3>Emplacement {editSlot+1} · Équipe et PC</h3><button onClick={()=>setEditSlot(null)} aria-label="Fermer"><X size={16}/></button></div>
 {save&&<><Select label="Sauvegarde" empty="Équipe et PC" value={box} onChange={setBox} choices={Array.from({length:26},(_,i)=>({id:i+1,name:'Boîte '+(i+1)}))}/>
 <div className="row">{roster.filter(p=>!box||p.box===+box).map(p=><button key={p.uid} disabled={p.dead||p.isEgg} onClick={()=>add(p)}>{art(p)}{display(p)} · {p.level} {p.dead?'† Mort':p.isEgg?'Œuf':''}</button>)}</div></>}
 <div className="row"><label>Pokémon<input placeholder="Nom ou forme" value={query} onChange={e=>setQuery(e.target.value)}/></label><Select label="Forme" empty="Toutes" choices={['redux','regional','mega','primal']} value={tag} onChange={setTag}/>
 <Select label={results.length+' résultats'} empty="Ajouter à l’équipe" choices={results} value="" onChange={id=>{const s=results.find(x=>x.id===+id);if(s)add({uid:crypto.randomUUID(),key:s.key,name:s.name,ability:s.abilityIds[0],moves:[],level:battle?.auto??save?.levelCap??1,nature:'Hardy',evs:{}})}}/></div>
 </div>
 if(tab==='bosses')return <>{picker}<EliteBossHub engine={engine} key={trainer.id} {...{trainers,opts,art,species,display,trainer,routes}} choose={selectFight} level={battle?.level} storageKey={deathKey+'-wins'}
 settings={<div className="elite-settings panel">{filters}</div>} openCalc={(t,i)=>{selectFight(t.id,i);onTab('calc')}}/></>
 const left=party[pi],right=foes[di]
 const reset=()=>{setOpts({difficulty:save.difficulty,badges:save.badges,evs:!save.evsDisabled});setOverride(null);setEdits({});setSelected([0,0]);setParty(roster.filter(p=>p.location==='party'&&!p.dead&&!p.isEgg));setEditSlot(null)}
 return <>{picker}{notice}<div className="calculator calc-compat elite-calculator">
 {battle&&<EliteReadiness {...{party,foes,update,selected,setSelected,editSlot,setEditSlot,matrix,engine,art,display,ability,species,battle,trainer}} editor={partyEditor} ranking={ranking}/>}
 {cell&&<div className="duel-speed-line"><div className={cell.first===-1?"compat-speed opponent-first":"compat-speed"}><strong>{cell.x&&cell.y?(cell.first?(cell.first>0?party[pi].name:foes[di].name)+' agit en premier':'Égalité de vitesse'):'Ordre indéterminé'}</strong><span>Vitesse {cell.x?.speeds.join(' / ')??'—'}</span></div></div>}
 {cell?.warnings.length>0&&<p className="fineprint">{cell.warnings.join(' · ')}</p>}
 <div className="compat-damage-columns"><Results title="Vos attaques" lines={cell?.outgoing}/><Results title={right?'Attaques de '+display(right):'Attaques adverses'} enemy lines={cell?.incoming}/></div>
 <div className="compat-panels">
 <section className="compat-panel"><div className="compat-panel-title"><h2>Votre Pokémon</h2></div>
 <select aria-label="Votre Pokémon" value={pi} onChange={e=>setSelected([+e.target.value,di])}>{party.map((p,i)=><option key={p.uid} value={i}>{display(p)} · Niv. {p.level}</option>)}</select>
 {left?editor(left,false):<p>Ajoutez un Pokémon depuis Battle Readiness.</p>}</section>
 <section className="compat-panel compat-field"><div className="compat-field-toolbar"><div className="compat-field-caption"><h2>Conditions du combat</h2><button onClick={()=>setOpts({difficulty:opts.difficulty,badges:opts.badges,evs:opts.evs})}>Réinitialiser le terrain</button></div>
  <div className="row">{['weather','terrain'].map((k,i)=><Select key={k} label={i?'Terrain':'Météo'} empty="Aucun" value={battle?.field[k]} choices={i?['electric','grassy','psychic','misty','toxic']:['rain','sun','sand','hail','fog']} onChange={v=>option(k,v)}/>)}
 {['crit','trick','permanent','spread'].map((k,i)=><label key={k}><input type="checkbox" checked={!!battle?.field[k]} onChange={e=>option(k,e.target.checked)}/>{['Critique','Distorsion','Météo permanente','Cibles multiples'][i]}</label>)}</div>
 <details className="compat-extra"><summary>Paramètres Elite Redux</summary>{filters}</details>
  {battle?.fallback&&<p className="warn">Équipe {opts.difficulty} inconnue. Équipe Ace affichée.</p>}
 {battle?.skills.length>0&&<p>Hell · {battle.skills.map(x=>x.skill+' ('+x.target+')').join(' · ')}</p>}
 {battle?.warnings.length>0&&<p className="warn">Non simulé · {battle.warnings.join(' · ')}</p>}
 {cell&&<details className="compat-extra"><summary>Détail des meilleurs jets</summary> {[cell.x,cell.y].map((r,i)=>r&&<p key={i}>{r.name} · {r.result.weights?r.minHp+'-'+r.maxDamageHp+' PV (total)':r.result.rolls?.length>16?r.result.rolls[0]+'–'+r.result.rolls.at(-1)+' ('+r.result.rolls.length+' combinaisons)':r.result.rolls?.join(' / ')??'Immunité'} · Talents appliqués · {r.applied.join(', ')||'Aucun'}</p>)}</details>}
 </div></section>
 <section className="compat-panel"><div className="compat-panel-title"><h2>Adversaire</h2></div>
 <select aria-label="Pokémon adverse" value={di} onChange={e=>setSelected([pi,+e.target.value])}>{foes.map((p,i)=><option key={p.uid} value={i}>{display(p)} · Niv. {p.level??'—'}</option>)}</select>
 {editor(right,true)}</section>
 </div>
 <div className="compat-footer"><button onClick={()=>onTab('bosses')}>Retour aux boss</button><span>Elite Redux · {trainer?.name} · Calcul expérimental</span><button onClick={reset}>Réinitialiser le duel</button></div>
 <small className="fineprint">Effets conditionnels et attaques multiples partiellement pris en charge · {profile.credits}</small></div></>
}

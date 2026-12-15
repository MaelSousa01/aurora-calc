import React,{useEffect,useMemo,useState} from 'react'
import {profiles} from './gameProfiles'
import {natures} from './elite.mjs'
import {fromSave,prepare,matchup} from './eliteBattle.mjs'
import './elite.css'
const profile=profiles.eliteRedux
const key=profile.storageKey
const read=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}}
const unique=a=>[...new Set(a.filter(Boolean))].sort()
const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
function Select({label,value,choices,onChange,empty}){
 return <label>{label}<select value={value??''} onChange={e=>onChange(e.target.value)}>
 {empty&&<option value="">{empty}</option>}{choices.map(x=><option key={x.id??x} value={x.id??x}>{x.name??x}</option>)}</select></label>
}
function Num({label,value,min=0,max=100,onChange,placeholder}){
 return <label>{label}<input type="number" min={min} max={max} value={value??''} placeholder={placeholder}
 onChange={e=>onChange(e.target.value===''?null:Math.min(max,Math.max(min,Math.trunc(+e.target.value))))}/></label>
}
let pending
export default function Elite(){
 const [engine,setEngine]=useState(),[error,setError]=useState('')
 useEffect(()=>{(pending??=profile.load()).then(setEngine).catch(e=>{pending=null;setError(e.message)})},[])
 return <div className="er"><header><a href="#">← Radical Red</a><strong>AURORA <em>CALC</em></strong><span>ELITE REDUX　2.65.5</span></header>
 {engine?<Desk engine={engine}/>:<p>{error||'Chargement du Pokédex…'}</p>}</div>
}
function Portrait({s,base}){
 const [failed,setFailed]=useState('')
 if(!s)return null
 if(failed===s.key)return <span className="er-type" title={s.types.join(' / ')}>{s.types.map(t=>t.slice(0,3)).join(' · ')}</span>
 return <img alt="" loading="lazy" src={base+s.sprite} onError={()=>setFailed(s.key)}/>
}
function Desk({engine}){
 const {data}=engine,g=data['game-rules']
 const [save,setSave]=useState(()=>read(key))
 const roster=useMemo(()=>save?fromSave(save,data):[],[save,data])
 const [party,setParty]=useState(()=>save?roster.filter(p=>p.location==='party'&&!p.isEgg):read(key+'-manual')??[])
 const [opts,setOpts]=useState({difficulty:save?.difficulty??'ace',badges:save?.badges??0,evs:save?!save.evsDisabled:true})
 const option=(k,v)=>setOpts(o=>({...o,[k]:v}))
 const [error,setError]=useState(''),[query,setQuery]=useState(''),[tag,setTag]=useState(''),[box,setBox]=useState('')
 const [search,setSearch]=useState(''),[map,setMap]=useState(''),[boss,setBoss]=useState(''),[tid,setTid]=useState(null)
 const [override,setOverride]=useState(null),[selected,setSelected]=useState([0,0]),[edits,setEdits]=useState({})
 const [pi,di]=selected
 const species=useMemo(()=>new Map(data.species.map(s=>[s.key,s])),[data])
 const order=[...g.gymOrder,...g.eliteFourOrder]
 const rank=t=>order.includes(t.name)?order.indexOf(t.name):100
 const trainers=data.trainers.filter(t=>(!map||t.map===map)&&(!boss||t.boss===boss)&&norm(t.name+' '+t.class).includes(norm(search))).sort((a,b)=>rank(a)-rank(b))
 const trainer=trainers.find(t=>t.id===tid)??trainers[0]
 const battle=useMemo(()=>trainer?prepare(trainer,party,opts,override):null,[trainer,party,opts,override])
 const foes=useMemo(()=>battle?.foes.map(p=>({...p,...edits[p.uid]}))??[],[battle,edits])
 const matrix=useMemo(()=>battle?.level?battle.players.map(p=>foes.map(d=>matchup(engine,p,d,battle.field))):[],[battle,foes,engine])
 const cell=matrix[pi]?.[di];useEffect(()=>{setSelected([0,0]);setEdits({})},[trainer?.id])
 const results=data.species.filter(s=>(!tag||s.tags?.includes(tag))&&norm(s.name).includes(norm(query)))
 const moves=useMemo(()=>new Map(data.moves.map(m=>[m.id,m])),[data])
 const update=arr=>{setParty(arr);if(!save)try{localStorage.setItem(key+'-manual',JSON.stringify(arr))}catch{setError('Stockage local indisponible')}}
 function add(p){
   if(party.length>=6)return setError('Équipe complète. Retire un Pokémon pour libérer une place.')
   if(party.some(x=>x.uid===p.uid))return setError('Ce Pokémon est déjà dans ton équipe.')
   setError('');setSelected([party.length,di]);update([...party,p])
 }
 function edit(i,values){update(party.map((p,j)=>i===j?{...p,...values}:p))}
 async function load(file){
   if(!file)return
   try{
    const buffer=await file.arrayBuffer()
    const {eliteReduxSections}=await import('./eliteSave')
    if(!eliteReduxSections(new DataView(buffer))){
      const {readSave}=await import('./parser')
      readSave(buffer,file.name)
      window.dispatchEvent(new CustomEvent('rr-import',{detail:file}))
      location.hash='';return
    }
    const next=profile.readSave(buffer)
    localStorage.setItem(key,JSON.stringify(next));setSave(next)
    setParty(fromSave(next,data).filter(p=>p.location==='party'&&!p.isEgg))
    setOpts({difficulty:next.difficulty,badges:next.badges,evs:!next.evsDisabled})
    setOverride(null);setSelected([0,0]);setEdits({});setError('')
   }catch(e){setError(e.message)}
 }
 const art=p=><Portrait s={species.get(p.key)} base={g.spriteBase}/>
 function editor(p,enemy){
   if(!p)return null;if(!p.level)return <section>Ajoute un Pokémon pour déterminer le niveau adverse.</section>
   const s=species.get(p.key)
   if(!s||p.problem)return <p className="warn">{p.problem||'Espèce inconnue'}</p>
   const change=values=>enemy?setEdits({...edits,[p.uid]:{...edits[p.uid],...values}}):edit(pi,values)
   let mon
   try{mon=engine.build(p,{...opts,hell:opts.difficulty==='hell'})}catch(e){return <p className="warn">{e.message}</p>}
   const learn=data.learnsets[s.id]
   const available=learn?Array.from(new Set([...learn.level.map(x=>x[1]),...learn.other])).map(id=>moves.get(id)).filter(Boolean).sort((a,b)=>a.name.localeCompare(b.name)):[]
   return <section><small>{enemy?'ADVERSAIRE':'MON ÉQUIPE'}　/　NIV. {p.level}</small>
   <h3>{art(p)}{s.name} <em>{s.types.join(' · ')}</em></h3>
   <div className="row">{!enemy&&<>
   <Num label="Niveau" min={1} value={p.level} onChange={v=>change({level:v||1,hp:null})}/>
   <Select label="Nature" value={p.nature} choices={natures} onChange={nature=>change({nature})}/>
   <Select label="Talent" value={p.ability} choices={s.abilityIds.map((id,i)=>({id,name:s.abilities[i]})).filter(x=>x.id)} onChange={v=>change({ability:+v})}/>
   <Select label="Objet" empty="Aucun" value={p.item} choices={unique(data.items.map(x=>x.name))} onChange={item=>change({item})}/>
   </>}{enemy&&<b>{p.nature} · {p.item||'Sans objet'} · {s.abilities[s.abilityIds.indexOf(p.ability)]??data.abilities.find(x=>x.id===p.ability)?.name??p.ability}</b>}
   </div><p>{mon.active.filter(a=>a.slot).reverse().map(a=>a.name).join(' · ')} {mon.locked.map(n=><span className="muted" key={n}>🔒 {n} </span>)}</p>
   {!enemy&&data.species.filter(x=>x.megaOf?.some(m=>m.from===s.id)||s.megaOf?.some(m=>m.from===x.id)).map(x=><button key={x.key} onClick={()=>change({key:x.key,name:x.name,ability:x.abilityIds[0],innates:undefined,hp:null})}>⇄ {x.name}</button>)}
   <div className="row"><Num label={'PV / '+mon.stats.hp} max={mon.stats.hp} value={p.hp} placeholder={mon.stats.hp} onChange={hp=>change({hp})}/>
   <Select label="Statut" empty="Aucun" choices={['burn','frostbite','bleed','paralysis','poison','sleep']} value={p.status} onChange={status=>change({status})}/>
   {['screen','tailwind'].map((k,i)=><label key={k}><input type="checkbox" checked={!!p[k]} onChange={e=>change({[k]:e.target.checked})}/>{['Mur','Vent arrière'][i]}</label>)}</div>
   <div className="row">{Object.entries(mon.stats).map(([k,v])=>k==='hp'?null:<Num key={k} label={k.toUpperCase()+' '+v} min={-6} max={6} value={p.stages?.[k]??0} onChange={n=>change({stages:{...p.stages,[k]:n??0}})}/>)}</div>
   {p.moves.some(x=>x===237||x==='Hidden Power')&&<Select label="Type de Hidden Power" empty="Inconnu" choices={Object.keys(data['type-chart'])} value={p.hiddenType} onChange={hiddenType=>change({hiddenType})}/>}
 <details><summary>Conditions des talents</summary>
 <div className="row">
 {mon.active.some(x=>['Multi-Headed','Hand Barnacles','Hydra','3 > 1'].includes(x.name))&&<Select label="Nombre de têtes" choices={[2,3]} value={p.heads} empty="Inconnu" onChange={v=>change({heads:+v})}/>}
 <Num label="Tour depuis l’entrée" value={p.turn??1} min={1} onChange={turn=>change({turn})}/>
 <Num label="Alliés KO" value={p.fainted??0} max={5} onChange={fainted=>change({fainted})}/>
 <Num label="Répétitions" value={p.repeats??0} onChange={repeats=>change({repeats})}/>
 <Select label="Sexe" empty="Inconnu" choices={['♂','♀']} value={p.gender} onChange={gender=>change({gender})}/>
 {mon.active.some(x=>x.name==='Color Spectrum')&&<Select label="Type actuel" empty="Inconnu" value={p.currentType} choices={Object.keys(data['type-chart'])} onChange={currentType=>change({currentType})}/>}
 {Object.entries({confused:'Confus',enraged:'Enragé',consumed:'Objet consommé',flashFire:'Flash Fire actif',allyLost:'Allié KO au tour précédent',allyPlusMinus:'Allié Plus ou Minus',allyRatKing:'Allié Rat King',hit:'Déjà touché',switching:'En retrait',electricUsed:'Attaque Électrik déjà utilisée'}).map(([k,label])=><label key={k}><input type="checkbox" checked={!!p[k]} onChange={e=>change({[k]:e.target.checked})}/>{label}</label>)}
 </div></details>
 {enemy?<p>{p.moves.join(' · ')}</p>:<><div className="row">{[0,1,2,3].map(i=>{
    const cur=moves.get(p.moves[i])
    return <Select key={i} label={'Attaque '+(i+1)} empty={p.moves[i]&&!cur?'Inconnue '+p.moves[i]:'Choisir'} choices={cur&&!available.includes(cur)?[cur,...available]:available} value={p.moves[i]||''} onChange={v=>{const list=p.moves.slice();list[i]=+v;change({moves:list})}}/>
   })}</div>{!learn&&<p>Capacités inconnues</p>}
   {opts.evs&&<details><summary>EV</summary><div className="row">{Object.keys(mon.stats).map(k=><Num key={k} label={k} max={252} value={p.evs?.[k]??0} onChange={v=>change({evs:{...p.evs,[k]:v||0}})}/>)}</div></details>}</>}
   </section>
 }
 return <main><div className="row title"><div><small>PRÉPARATION DE COMBAT</small><h1>{trainer?.name??'Aucun dresseur'} <em>{trainer?.map}</em></h1></div>
 <label className="import">Importer une sauvegarde<input hidden type="file" accept=".sav,.srm" onChange={e=>{load(e.target.files[0]);e.target.value=''}}/></label></div>
 {error&&<p className="warn" role="alert">{error}</p>}
 <section><div className="row">
 <Select label="Difficulté" choices={['easy','ace','elite','hell']} value={opts.difficulty} onChange={v=>{option('difficulty',v);setEdits({});setSelected([0,0])}}/>
 <Num label="Badges" max={8} value={opts.badges} onChange={v=>option('badges',v??0)}/>
 <label><input type="checkbox" checked={opts.evs} onChange={e=>option('evs',e.target.checked)}/> Activer les EV</label>
 <Num label="Niveau adverse" min={1} value={override} placeholder={battle?.auto??'—'} onChange={setOverride}/><button onClick={()=>setOverride(null)}>Auto · {battle?.auto??'—'}</button>
 {save&&<b>{save.trainerName} · Plafond {save.levelCap} · PC {save.pc.length}</b>}</div>
 <div className="row"><label>Recherche<input placeholder="Nom du dresseur" value={search} onChange={e=>setSearch(e.target.value)}/></label>
 <Select label="Lieu" empty="Tous les lieux" choices={unique(data.trainers.map(t=>t.map))} value={map} onChange={setMap}/>
 <Select label="Catégorie" empty="Tous les combats" choices={unique(data.trainers.map(t=>t.boss))} value={boss} onChange={setBoss}/>
 <Select label={'Dresseur · '+trainers.length} choices={trainers} value={trainer?.id} onChange={v=>{setTid(+v);setSelected([0,0])}}/></div>
 {battle?.fallback&&<p className="warn">Équipe {opts.difficulty} inconnue. Équipe Ace affichée.</p>}
 {battle?.skills.length>0&&<p>Hell · {battle.skills.map(x=>x.skill+' ('+x.target+')').join(' · ')}</p>}
 {battle?.warnings.length>0&&<p className="warn">Non simulé · {battle.warnings.join(' · ')}</p>}
 <div className="row">{['weather','terrain'].map((k,i)=><Select key={k} label={i?'Terrain':'Météo'} empty="Aucun" value={battle?.field[k]} choices={i?['electric','grassy','psychic','misty','toxic']:['rain','sun','sand','hail','fog']} onChange={v=>option(k,v)}/>)}
 {['crit','trick','permanent','spread'].map((k,i)=><label key={k}><input type="checkbox" checked={!!battle?.field[k]} onChange={e=>option(k,e.target.checked)}/>{['Critique','Distorsion','Météo permanente','Cibles multiples'][i]}</label>)}</div>
 </section>
 <section><div className="row"><h2>Mon équipe · {party.length}/6</h2>
 {party.map((p,i)=><div className="slot" key={p.uid}><button className={pi===i?'on':''} onClick={()=>setSelected([i,di])}>{art(p)}{p.name} · {p.level}</button><button aria-label={'Retirer '+p.name} onClick={()=>{update(party.filter((_,j)=>i!==j));setSelected([0,di]);setError('')}}>×</button></div>)}</div>
 <details open={!party.length||undefined}><summary>Ajouter depuis le PC ou le Pokédex</summary>
 {save&&<><Select label="Sauvegarde" empty="Équipe et PC" value={box} onChange={setBox} choices={Array.from({length:26},(_,i)=>({id:i+1,name:'Boîte '+(i+1)}))}/>
 <div className="row">{roster.filter(p=>!box||p.box===+box).map(p=><button key={p.uid} disabled={p.dead||p.isEgg} onClick={()=>add(p)}>{p.name} · {p.level} {p.dead?'† Mort':p.isEgg?'Œuf':''}</button>)}</div></>}
 <div className="row"><label>Pokémon<input placeholder="Nom ou forme" value={query} onChange={e=>setQuery(e.target.value)}/></label><Select label="Forme" empty="Toutes" choices={['redux','regional','mega','primal']} value={tag} onChange={setTag}/>
 <Select label={results.length+' résultats'} empty="Ajouter à l’équipe" choices={results} value="" onChange={id=>{const s=results.find(x=>x.id===+id);if(s)add({uid:crypto.randomUUID(),key:s.key,name:s.name,ability:s.abilityIds[0],moves:[],level:battle?.auto??save?.levelCap??1,nature:'Hardy',evs:{}})}}/></div>
 <p>Pour un ajout manuel, choisis les attaques et ajuste le niveau, la nature et les EV.</p></details></section>
 {battle&&<><section><h2>Duels · {trainer.double?'Double':'Simple'} · Niveau {battle.level??'—'}</h2>
 <p><strong style={{color:"#85e8d2"}}>Ton attaque</strong> / <strong style={{color:"#ffb4a2"}}>Riposte adverse</strong> · % des PV restants · KO si l’attaque touche · ▲ agit en premier · IA indisponible</p>
 <div className="scroll"><table><thead><tr><th>Équipe</th>{foes.map((p,j)=><th key={j}><button onClick={()=>setSelected([pi,j])}>{art(p)}{p.name}</button></th>)}</tr></thead>
 <tbody>{matrix.map((row,i)=><tr key={i}><th>{art(party[i])}{party[i].name}</th>{row.map((c,j)=><td key={j}><button className={c===cell?'on':''} onClick={()=>setSelected([i,j])}>
 {[c.x,c.y].map((r,k)=><span key={k}>{r?<>{c.first===(k?-1:1)?'▲ ':''}{r.name}<br/>{r.min.toFixed(1)}–{r.max.toFixed(1)} % · KO {Number((r.ko*100).toFixed(2))}%{r.sash?' · Ceinture Force':''}</>:'—'}</span>)}
 {c.warnings.length>0&&<small>⚠ Incomplet</small>}</button></td>)}</tr>)}</tbody></table></div>
 {!party.length&&<p>Ajoute un Pokémon pour calculer les duels.</p>}
 {cell&&<><p>{cell.x&&cell.y?(cell.first?(cell.first>0?party[pi].name:foes[di].name)+' agit en premier':'Égalité de vitesse'):'Ordre indéterminé'} · Vitesse {cell.x?.speeds.join(' / ')??'—'}</p>
 {[cell.x,cell.y].map((r,i)=>r&&<p key={i}>{r.name} · {r.result.rolls?.length>16?r.result.rolls[0]+'–'+r.result.rolls.at(-1)+' ('+r.result.rolls.length+' combinaisons)':r.result.rolls?.join(' / ')??'Immunité'} · Talents appliqués · {r.applied.join(', ')||'Aucun'}</p>)}
 {cell.warnings.length>0&&<p className="warn">{cell.warnings.join(' · ')}</p>}</>}
 </section><div className="edit">{editor(party[pi],false)}{editor(foes[di],true)}</div></>}
 <footer>Calcul expérimental · Effets conditionnels et attaques multiples partiellement pris en charge · {profile.credits}</footer></main>
}

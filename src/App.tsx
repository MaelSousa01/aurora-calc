import {CollectionGrid,CollectionCard} from './CollectionGrid'
import {readGameSave} from './readGameSave';
import type {readEliteSave} from './eliteSave';
import './calculator-import.css';
import {restoreReadinessMember} from './readinessRestore';
import './revive.css';
import {savedCalculatorBoss} from './calculatorNavigation';
import {completedCombats,saveVictories} from './saveProgression';
import {CombatPicker} from './CombatPicker';
import {isDoubleBattle} from './rivalStarter';
import {partnerUpBoss} from './partnerUpLevels';
import {currentPartnerCap} from './partnerUpCap';


import {archiveBattlesForSave} from './saveSessions';
import {Suspense,lazy,useEffect,useRef,useState} from 'react';
import {Activity,ArrowDownToLine,Box,History,ArrowRight,Search,Shield,Skull,Swords,Upload,X} from 'lucide-react';
import {alive,declareDead,reviveMon,inDeathBox,emptyState,key,mergeRoster,type Mon,type Player,type State} from './model';
import type {Boss} from './engine';
import dex from './data/collection-dex.json';
import {download,loadState,STORAGE_KEY,validateState,captureBackup,restoreBackup,downloadText,replaceCampaign} from './storage';

import {defaultAccess} from './accessDefaults';
import {frenchSpecies} from './names';
const MonDetail=lazy(()=>import('./CollectionPokemonDetail').then(m=>({default:m.CollectionPokemonDetail})));
const BossHub=lazy(()=>import('./BossHub').then(m=>({default:m.BossHub})));
const Calculator=lazy(()=>import('./Calculator').then(m=>({default:m.Calculator})));


const Battle=lazy(()=>import('./Battle').then(m=>({default:m.Battle})));

const loading=<div className="page-loading" role="status" aria-live="polite"><div className="page-loading-card"><span className="page-loading-emblem"><img src={import.meta.env.BASE_URL+"suicune-emblem.png"} alt=""/></span><strong>Préparation de votre aventure</strong><span>Chargement des données du combat…</span><span className="page-loading-track" aria-hidden="true"><i/></span></div></div>;
type Tab='collection'|'bosses'|'calc'|'battle'|'history';
const loaded=loadState();
function Sprite({mon,large=false}:{mon:Pick<Mon,'species'|'speciesId'>;large?:boolean}){const[index,setIndex]=useState(0);useEffect(()=>setIndex(0),[mon.species]);const slug=mon.species.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9-]/g,'');const id=mon.speciesId||(dex.spriteIds as Record<string,number>)[mon.species];const urls=[`https://play.pokemonshowdown.com/sprites/gen5/${slug}.png`,`https://play.pokemonshowdown.com/sprites/dex/${slug}.png`,...(id?[`https://raw.githubusercontent.com/JwowSquared/Radical-Red-Pokedex/master/graphics/species/front/${id}.png`]:[])];return <div className={`sprite ${large?'large':''}`}>{index>=urls.length?<Box size={large?42:28}/>:<img key={`${slug}-${index}`} alt={mon.species} loading="lazy" src={urls[index]} onError={()=>setIndex(i=>i+1)}/>}</div>}
function Types({species}:{species:string}){return <span className="types">{((dex.species as Record<string,string[]>)[species]??[]).map(t=><span key={t} style={{background:(dex.colors as Record<string,string>)[t]+'26',color:(dex.colors as Record<string,string>)[t]}}>{t}</span>)}</span>}
function Empty({title,children}:{title:string;children?:React.ReactNode}){return <div className="empty"><Box size={38}/><h3>{title}</h3><p>{children}</p></div>}
const EliteTools=lazy(()=>import('./Elite.jsx'))
const eliteKey='elite-redux-2655-v1'
const activeKey='aurora-active-game'
type EliteSave=ReturnType<typeof readEliteSave>
function previousElite():EliteSave|null{
 try{
  const raw=localStorage.getItem(eliteKey)
  if(!raw||localStorage.getItem(activeKey)==='radical-red'||(!localStorage.getItem(activeKey)&&loaded.state.rosters?.A))return null
  const save=JSON.parse(raw)
  return save?.game==='elite-redux'&&Array.isArray(save.team)&&Array.isArray(save.pc)?save:null
 }catch{return null}
}
export default function App(){
 const [elite,setElite]=useState(previousElite)
 const [revision,setRevision]=useState(0)
 function activate(save:EliteSave|null){
  setElite(save);setRevision(n=>n+1);setSelected(null);setPendingDeath(null);setReviveNotice('')
  if(!!elite!==!!save){setQuery('');setFilter('all');setTab('collection')}
  try{localStorage.setItem(activeKey,save?'elite-redux':'radical-red')}catch{setError('Jeu actif non mémorisé.')}
 }
 const[state,setState]=useState<State>(loaded.state),[error,setError]=useState(loaded.error??''),[storageBlocked,setStorageBlocked]=useState(!!loaded.error),[tab,setTab]=useState<Tab>('collection'),[query,setQuery]=useState(''),[filter,setFilter]=useState('all'),[selected,setSelected]=useState<Mon|null>(null),[pendingDeath,setPendingDeath]=useState<Mon|null>(null),[busy,setBusy]=useState(false),[bossId,setBossId]=useState(()=>savedCalculatorBoss('A')),[bossQuery,setBossQuery]=useState(''),[a,setA]=useState(''),[b,setB]=useState('');
 const [saveStatus,setSaveStatus]=useState<'saved'|'error'|'pending'>('pending');
 const [partnerUp,setPartnerUp]=useState(false);

 const [reviveNotice,setReviveNotice]=useState('');
 const player:Player='A';
 const importRequest=useRef(0);
 const [catalog,setCatalog]=useState<typeof import('./battleCatalog').battleCatalog>();
 useEffect(()=>{if(elite||catalog||!['bosses','calc','battle'].includes(tab))return;let active=true;import('./battleCatalog').then(m=>{if(active){setCatalog(m.battleCatalog);setBossId(id=>id||m.battleCatalog.defaultBossId);}}).catch(()=>{if(active)setError('Le catalogue de combats n’a pas pu être chargé. Réessayez après avoir actualisé la page.');});return()=>{active=false;};},[tab,catalog,elite]);
 const [calcIndex,setCalcIndex]=useState(0);const [calcRequest,setCalcRequest]=useState<string>();const [calcBuild,setCalcBuild]=useState<Mon|undefined>();const [calcAlly,setCalcAlly]=useState<string|undefined>();
 useEffect(()=>{window.scrollTo({top:0,behavior:'auto'});},[tab]);
 const input=useRef<HTMLInputElement>(null),restore=useRef<HTMLInputElement>(null),newSave=useRef<HTMLInputElement>(null);const roster=state.rosters[player];const combatOptions=catalog?.availableCombats(completedCombats(state.bossWins?.[player]??[],roster?.progression,roster?.inventory),roster?.starterChoice)??[];const boss=tab==='calc'?catalog?.selectAvailableCombat(completedCombats(state.bossWins?.[player]??[],roster?.progression,roster?.inventory),roster?.starterChoice,bossId)?.boss:catalog?.bosses.find(b=>b.id===bossId);const living=alive(state,player);const highest=Math.max(1,...(roster?.mons??[]).map(m=>m.level));const partnerCap=currentPartnerCap(highest,completedCombats(state.bossWins?.[player]??[],roster?.progression,roster?.inventory));const displayedBoss=boss&&partnerUp?partnerUpBoss(boss,partnerCap):boss;
 useEffect(()=>{if(elite||storageBlocked)return;try{localStorage.setItem(STORAGE_KEY,JSON.stringify(state));setSaveStatus('saved');}catch{setSaveStatus('error');setError('La sauvegarde automatique a échoué. Exportez votre suivi JSON avant de fermer.');}},[state,storageBlocked,elite]);
 useEffect(()=>{if(elite||!catalog||tab!=='battle'&&tab!=='calc')return;const selected=catalog.selectAvailableCombat(completedCombats(state.bossWins?.[player]??[],roster?.progression,roster?.inventory),roster?.starterChoice,bossId);if(selected&&selected.boss.id!==bossId){setBossId(selected.boss.id);setCalcIndex(0);setCalcBuild(undefined);}},[elite,tab,bossId,state.bossWins,player,catalog,roster?.starterChoice,roster?.progression,roster?.inventory]);
 const shown=(roster?.mons??[]).filter(m=>{const dead=!!state.deaths[key(player,m.id)];return `${m.species} ${frenchSpecies(m.species)} ${m.nickname} ${m.location}`.toLowerCase().includes(query.toLowerCase())&&(filter==='all'||filter==='alive'&&!dead||filter==='dead'&&dead||filter==='party'&&m.location.startsWith('Équipe'));});
 async function importSave(file?:File,fresh=false){if(!file)return;const request=++importRequest.current;setBusy(true);setError('');try{if(!/\.(sav|srm)$/i.test(file.name))throw new Error('Sélectionnez un fichier .sav ou .srm.');const buffer=await file.arrayBuffer();if(request!==importRequest.current)return;

 const result=await readGameSave(buffer,file.name)
 if(request!==importRequest.current)return
 if(result.game==='elite-redux'){
   const save=result.save
   if(fresh&&localStorage.getItem(eliteKey)&&!window.confirm('Remplacer la sauvegarde Elite Redux de cet appareil et réinitialiser son mémorial ?'))return
   localStorage.setItem(eliteKey,JSON.stringify(save))
   if(fresh){const id=eliteKey+'-deaths-'+save.trainerId+'-'+save.secretId;localStorage.removeItem(id);localStorage.removeItem(id+'-wins')}
   activate(save)
   return
 }
 const r=result.save;if(storageBlocked){if(!window.confirm('Le suivi local est illisible. Télécharger le contenu brut puis le remplacer par cette sauvegarde ?'))return;if(loaded.raw!==undefined)downloadText('radical-link-recuperation-brute.json',loaded.raw);}r.importRevision=crypto.randomUUID();if(fresh&&!window.confirm('Démarrer une nouvelle sauvegarde Radical Red ? La sauvegarde Radical Red actuelle, les morts, les boss terminés et les sessions locales seront supprimés et remplacés par ce fichier. Votre fichier .sav reste intact.'))return;const next=mergeRoster(fresh?emptyState():state,player,r);if(fresh)replaceCampaign(next);const archived=fresh?0:archiveBattlesForSave(localStorage,player);if(archived)next.journal.unshift({at:new Date().toISOString(),text:`Réimport : ${archived} sessions de combat archivées pour utiliser les nouvelles données du .sav.`});activate(null);setState(next);setCalcBuild(undefined);setStorageBlocked(false);if(fresh){setCalcAlly(undefined);setCalcIndex(0);setBossId(catalog?.defaultBossId??'');setQuery('');setFilter('all');setSelected(null);setPendingDeath(null);}}catch(e){if(request===importRequest.current)setError(e instanceof Error?e.message:String(e));}finally{if(request===importRequest.current){setBusy(false);if(input.current)input.current.value='';if(newSave.current)newSave.current.value='';}}}
 async function restoreState(file?:File){if(!file)return;try{const next=validateState(JSON.parse(await file.text()));const count=Object.values(next.rosters).reduce((n,r)=>n+(r?.mons.length??0),0);if(!window.confirm(`Restaurer ce suivi : ${count} Pokémon, ${Object.keys(next.deaths).length} morts enregistrées ? Le suivi et les réglages actuels seront remplacés. Une copie du suivi actuel sera téléchargée avant le remplacement.`))return;if(storageBlocked&&loaded.raw!==undefined)downloadText('radical-link-recuperation-brute.json',loaded.raw);else download('radical-link-avant-restauration.json',captureBackup(state));const campaign=restoreBackup(next);++importRequest.current;setState(campaign);setStorageBlocked(false);setSaveStatus('saved');setError('');setCalcBuild(undefined);setCalcAlly(undefined);setCalcRequest(crypto.randomUUID());setSelected(null);setPendingDeath(null);setBossId('');setTab('collection');}catch(e){setError(String(e));}finally{if(restore.current)restore.current.value='';}}

 function restoreMon(mon:Mon){try{const next=reviveMon(state,player,mon.id);setState(next);setError('');try{const result=restoreReadinessMember(localStorage,player,mon.id,alive(next,player));setReviveNotice(result==='full'?'Pokémon remis vivant. L’équipe Battle Readiness est complète : utilisez « Modifier l’équipe / PC » pour l’ajouter.':'Pokémon remis vivant et disponible dans Battle Readiness.');}catch{setError('Pokémon remis vivant ; l’équipe du calculateur n’a pas pu être actualisée. Utilisez « Modifier l’équipe / PC » pour le sélectionner.');}}catch(e){setError(e instanceof Error?e.message:String(e));}}
 const navigation:[Tab,string,typeof Box][]=[['collection','Ma collection',Box],['bosses','Préparer un boss',Swords],['calc','Calculateur',Swords],['battle','Combat en cours',Activity],['history','Historique',History]];
 return <div className={tab==='calc'?'shell calc-active':tab==='battle'?'shell battle-active':tab==='bosses'?'shell bosses-active':'shell'}><aside className="sidebar"><a className="brand" href="#"><span className="brand-mark"><img src={import.meta.env.BASE_URL+"suicune-emblem.png"} alt="Suicune" width="38" height="38"/></span><span>AURORA<span className="brand-light">CALC</span></span></a><div className="run-label">VOTRE AVENTURE</div><nav>{navigation.filter(([id])=>id!=='battle'&&id!=='history').map(([id,label,Icon])=><button key={id} className={tab===id?'active':''} aria-current={tab===id?'page':undefined} onClick={()=>setTab(id)}><Icon size={19}/>{label}</button>)}</nav><div className="sidebar-bottom"><button className="header-import" type="button" disabled={busy} onClick={()=>input.current?.click()}><Upload size={16}/>{busy?'Lecture…':elite||roster?'Actualiser .sav':'Importer .sav'}</button><button className="header-new-save" type="button" disabled={busy} onClick={()=>newSave.current?.click()}>Nouvelle sauvegarde</button><div className="config"><span className="status-dot"/>{elite?<>Elite Redux <b>2.65.5</b><div>{elite.difficulty} · {elite.badges} badge(s)</div><div>Plafond · Niv. {elite.levelCap}</div></>:<>Radical Red <b>4.1</b><div>Default · Minimal Grinding</div><div>Rencontres aléatoires · Scaled</div></>}</div><div className="private"><Shield size={15}/>Vos sauvegardes restent sur cet appareil</div></div></aside>
 <div className="workspace">{!elite&&saveStatus==='error'&&<header className="topbar"><div className="top-actions"><button className="secondary" disabled={storageBlocked} onClick={()=>download('radical-link-suivi.json',captureBackup(state))}>Exporter maintenant</button><button className="secondary" onClick={()=>{setSaveStatus('pending');setState(s=>({...s}));}}>Réessayer</button></div></header>}
 <main>{!elite&&(tab==='bosses'||tab==='calc')&&<div className="partner-up-controls"><label><input type="checkbox" checked={partnerUp} onChange={e=>setPartnerUp(e.target.checked)}/>Partner Up</label>{partnerUp&&<small>{tab==='calc'?"Boss ajusté au cap actuel "+partnerCap:"Niveaux ajustés au cap actuel "+partnerCap}</small>}</div>}{(tab==='battle'||tab==='history')&&<div className="page-heading"><div className="heading-row"><div><h1>{tab==='battle'?'Un tour à la fois.':'La mémoire de votre run.'}</h1><p>{tab==='battle'?'Suivez les faits observés et comparez les dégâts plausibles.':'Les imports et les morts restent enregistrés sur cet appareil.'}</p></div><button className="secondary" disabled={storageBlocked} onClick={()=>download('radical-link-suivi.json',captureBackup(state))}><ArrowDownToLine size={16}/>Exporter le suivi</button></div></div>}
 {!elite&&storageBlocked&&loaded.raw!==undefined&&<div className="alert" role="status">Le suivi original est conservé. <button className="secondary" onClick={()=>downloadText('radical-link-recuperation-brute.json',loaded.raw!)}>Télécharger le contenu brut</button></div>}{!elite&&reviveNotice&&<p className="revive-notice" role="status">{reviveNotice}</p>}{error&&<div className="alert error" role="alert">{error}<button aria-label="Fermer" onClick={()=>setError('')}><X size={16}/></button></div>}
 <input hidden type="file" accept=".sav,.srm" ref={input} onChange={e=>importSave(e.target.files?.[0])}/><input hidden type="file" accept=".sav,.srm" ref={newSave} onChange={e=>importSave(e.target.files?.[0],true)}/><input hidden type="file" accept=".json" ref={restore} onChange={e=>restoreState(e.target.files?.[0])}/>
 {elite?<Suspense fallback={loading}><EliteTools key={revision} save={elite} tab={tab} onTab={setTab} refresh={()=>input.current?.click()} busy={busy}/></Suspense>:<>
 {tab==='collection'&&<><CollectionGrid count={shown.length} query={query} setQuery={setQuery} filter={filter} setFilter={setFilter} caption={roster?'Radical Red · '+roster.trainer:'AUCUN IMPORT'}>{shown.length?<div className="mon-grid">{shown.map(m=><CollectionCard key={m.id} location={m.location} level={m.level} title={m.nickname||frenchSpecies(m.species)}
 subtitle={frenchSpecies(m.species)+(m.egg?' · Œuf':'')} portrait={<Sprite mon={m}/>} types={<Types species={m.species}/>}
 nature={m.nature} ability={m.ability||''} item={m.item||''} dead={!!state.deaths[key(player,m.id)]} locked={inDeathBox(m)}
 open={()=>setSelected(m)} toggle={()=>state.deaths[key(player,m.id)]?restoreMon(m):setPendingDeath(m)}/>)}</div>:<Empty title={roster?'Aucun Pokémon dans cette sélection':'Votre aventure commence ici'}>{roster?'Modifiez votre recherche ou vos filtres.':'Importez un fichier .sav ou .srm. Radical Red et Elite Redux sont détectés automatiquement.'}</Empty>}</CollectionGrid>
 </>}
 <Suspense fallback={loading}>{!catalog&&['bosses','calc','battle'].includes(tab)&&loading}
 {tab==='bosses'&&catalog&&<BossHub currentCap={partnerCap} key={(partnerUp?'partner':'normal')+'-'+partnerCap} partnerUp={partnerUp} automatic={saveVictories(roster?.progression,roster?.inventory)} starterChoice={roster?.starterChoice} mons={living} highest={highest} done={completedCombats(state.bossWins?.[player]??[],roster?.progression,roster?.inventory)} onDone={id=>setState(s=>{const wins=s.bossWins?.[player]??[];return {...s,bossWins:{...s.bossWins,[player]:wins.includes(id)?wins.filter(x=>x!==id):[...wins,id]}};})} onSelect={b=>setBossId(b.id)} onCalc={(b,i,ally)=>{setCalcBuild(undefined);setBossId(b.id);setCalcIndex(i);setCalcAlly(ally);setCalcRequest(crypto.randomUUID());setTab('calc');}}/>}
 {tab==='calc'&&catalog&&<><section className="panel calculator-combat-picker"><div className="calculator-save-refresh"><button type="button" className="secondary" disabled={busy} onClick={()=>input.current?.click()}><Upload size={17}/>{busy?'Lecture de la sauvegarde…':'Actualiser la sauvegarde'}</button></div><CombatPicker options={combatOptions} value={boss?.id??''} onChange={id=>{setBossId(id);setCalcIndex(0);setCalcBuild(undefined);}}/>{boss&&isDoubleBattle(boss)&&<div className="calculator-combat-meta"><span className="calc-double-badge">Combat double</span></div>}</section>{boss?<Calculator key={player+'-'+bossId+'-'+partnerUp+'-'+partnerCap+'-'+(roster?.importRevision??roster?.importedAt??'')} selectionRequest={calcRequest} saveRevision={roster?.importRevision??roster?.importedAt??''} mons={living} boss={displayedBoss!} index={boss.id===bossId?calcIndex:0} highest={highest} player={player} allyId={calcAlly} buildOverride={calcBuild} back={()=>setTab('bosses')}/>:<p className="fineprint">Tous les combats sont terminés. Vous pouvez en remettre un à faire dans Préparer un boss.</p>}</>}
 {tab==='battle'&&catalog&&<Battle done={completedCombats(state.bossWins?.[player]??[],roster?.progression,roster?.inventory)} key={`${player}-${bossId}-${roster?.importedAt??'none'}`} player={player} boss={displayedBoss} mons={living} highest={highest} onBoss={id=>setBossId(id)}/>}
 </Suspense>
 {tab==='history'&&<section className="panel"><div className="section-heading"><h2>Journal de la campagne</h2><button className="secondary" onClick={()=>restore.current?.click()}>Restaurer un suivi</button></div>{state.journal.length?state.journal.map((e,i)=><div className="journal" key={i}><History size={17}/><div><p>{e.text}</p><small>{new Date(e.at).toLocaleString('fr-FR')}</small></div></div>):<Empty title="Votre journal est encore vide"/>}<div className="danger-zone"><p>Une nouvelle campagne efface le suivi local et les morts. Exportez le suivi pour pouvoir le conserver.</p><button className="secondary" onClick={()=>{if(window.confirm('Effacer tout le suivi local et commencer une nouvelle campagne ?')){setState(emptyState());setStorageBlocked(false);}}}>Nouvelle campagne</button></div></section>}
 </>} </main></div>
 {selected&&<Suspense fallback={<p role="status">Ouverture de la fiche…</p>}><MonDetail mon={selected} close={()=>setSelected(null)}/></Suspense>}
 {pendingDeath&&<div className="overlay"><div className="confirm panel" role="dialog" aria-modal="true" aria-labelledby="death-title"><Skull size={30}/><h2 id="death-title">Déclarer {pendingDeath.nickname||pendingDeath.species} mort ?</h2><p>Il sera exclu des recommandations, même après réimportation d’une ancienne sauvegarde.</p><div className="actions"><button className="secondary" onClick={()=>setPendingDeath(null)}>Annuler</button><button className="danger-button" onClick={()=>{setState(s=>declareDead(s,player,pendingDeath.id,false));setPendingDeath(null);}}>Confirmer la mort</button></div></div></div>}
 </div>;
}

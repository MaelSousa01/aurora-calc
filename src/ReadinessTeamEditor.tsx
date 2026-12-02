import {Zap} from 'lucide-react';
import {evaluatePcCandidate,type PcMatchup,type PcMatchupContext} from './pcMatchup';
import {calculatorLabel} from './calculatorLabels';
import {useEffect,useMemo,useState} from 'react';
import type {Mon} from './model';
import {Portrait} from './BossHub';
import {frenchSpecies} from './names';
import {initialReadinessTeam,moveReadinessSlot,replaceReadinessSlot} from './readinessTeam';

function matchupScore(value?:PcMatchup){
 if(!value?.known)return -Infinity;
 // Conservative outgoing roll minus the worst incoming roll; speed and KO risk break ties.
 return (value.dealtMin??0)-(value.receivedMax??0);
}
function compareCandidates(a:Mon,b:Mon,results:Map<string,PcMatchup>|null){
 const x=results?.get(a.id),y=results?.get(b.id);
 return matchupScore(y)-matchupScore(x)
  ||Number(!!y?.faster)-Number(!!x?.faster)
  ||Number(!!x?.normalKo)-Number(!!y?.normalKo)
  ||Number(!!x?.criticalKo)-Number(!!y?.criticalKo)
  ||(y?.dealtMin??0)-(x?.dealtMin??0)
  ||(x?.receivedMax??0)-(y?.receivedMax??0)
  ||frenchSpecies(a.species).localeCompare(frenchSpecies(b.species),'fr');
}
export function ReadinessTeamEditor({mons,ids,slot,onSlot,onChange,onClose,matchup}:{matchup?:PcMatchupContext;mons:Mon[];ids:string[];slot:number;onSlot:(i:number)=>void;onChange:(ids:string[])=>void;onClose:()=>void}){
 const [query,setQuery]=useState(''),[pcOnly,setPcOnly]=useState(false),[advantagesOnly,setAdvantagesOnly]=useState(false);
 const pool=useMemo(()=>mons.filter(m=>!ids.includes(m.id)),[mons,ids]);
 const job=useMemo(()=>({pool,matchup}),[pool,matchup]);
 const [completed,setCompleted]=useState<{job:typeof job;results:Map<string,PcMatchup>}|null>(null);
 useEffect(()=>{if(!matchup)return;let cancelled=false,offset=0,timer:ReturnType<typeof setTimeout>;const results=new Map<string,PcMatchup>();const step=()=>{if(cancelled)return;for(let i=0;i<8&&offset<pool.length;i++,offset++){const mon=pool[offset];results.set(mon.id,evaluatePcCandidate(mon,matchup));}if(offset<pool.length)timer=setTimeout(step,0);else setCompleted({job,results});};timer=setTimeout(step,0);return()=>{cancelled=true;clearTimeout(timer);};},[job]);
 const results=completed?.job===job?completed.results:null;
 const selected=mons.find(m=>m.id===ids[slot]);const fold=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('fr');
 const candidates=pool.filter(m=>(!pcOnly||!m.location.startsWith('Équipe'))&&fold(frenchSpecies(m.species)+' '+m.nickname+' '+m.location).includes(fold(query))&&(!advantagesOnly||!results||results.get(m.id)?.favorable)).sort((a,b)=>compareCandidates(a,b,results));
 const favorableCount=candidates.filter(m=>results?.get(m.id)?.favorable).length;
 return <section className="readiness-pc-panel" aria-label="Échanger avec le PC"><div className="readiness-pc-heading"><strong>Remplacer {selected?frenchSpecies(selected.species):"l'emplacement "+(slot+1)}</strong><button type="button" onClick={onClose}>Fermer</button></div><div className="readiness-pc-actions"><label>Emplacement<select aria-label="Emplacement à remplacer" value={slot} onChange={e=>onSlot(Number(e.target.value))}>{ids.map((id,i)=><option key={i} value={i}>{i+1} · {frenchSpecies(mons.find(m=>m.id===id)?.species??'Vide')}</option>)}</select></label><input aria-label="Rechercher dans le PC" placeholder="Nom, surnom ou boîte…" value={query} onChange={e=>setQuery(e.target.value)}/><label><input type="checkbox" checked={pcOnly} onChange={e=>setPcOnly(e.target.checked)}/>PC uniquement</label></div><div className="readiness-pc-actions"><button type="button" disabled={slot===0} onClick={()=>{onChange(moveReadinessSlot(ids,slot,slot-1));onSlot(slot-1);}}>Déplacer à gauche</button><button type="button" disabled={slot===5} onClick={()=>{onChange(moveReadinessSlot(ids,slot,slot+1));onSlot(slot+1);}}>Déplacer à droite</button><button type="button" disabled={!ids[slot]} onClick={()=>onChange(replaceReadinessSlot(ids,slot,''))}>Libérer cet emplacement</button><button type="button" onClick={()=>onChange(initialReadinessTeam(mons))}>Reprendre l'équipe de la sauvegarde</button></div>{matchup&&<div className="pc-matchup-summary" role="status"><strong>Contre {frenchSpecies(matchup.enemy.mon.species)}</strong><span>{results?favorableCount+' avantage'+(favorableCount>1?'s':'')+' vitesse + dégâts':'Comparaison en cours…'}</span><label><input type="checkbox" checked={advantagesOnly} disabled={!results} onChange={e=>setAdvantagesOnly(e.target.checked)}/>Avantages uniquement</label></div>}<div className="readiness-pc-grid">{candidates.map(mon=>{const result=results?.get(mon.id);return <button type="button" className={'readiness-pc-candidate'+(result?.favorable?' is-favorable':'')+(result?.known&&(result.normalKo||result.criticalKo)?' has-ko-risk':'')} key={mon.id} title={`${frenchSpecies(mon.species)} · Niv. ${mon.level} · ${mon.location}`} onClick={()=>{onChange(replaceReadinessSlot(ids,slot,mon.id));onClose();}}><span className="pc-candidate-header"><Portrait species={mon.species}/><span className="pc-candidate-identity"><strong>{frenchSpecies(mon.species)}</strong>{result?.known&&<small className={'pc-matchup-speed'+(result.faster?' has-speed':'')} title={result.speedLabel}><Zap size={13}/>{result.faster?'Rapide +':'Rapide −'}</small>}</span></span>{result&&<PcMatchupDetails value={result}/>}</button>;})}</div>{!candidates.length&&<p role="status">{advantagesOnly&&results?'Aucun Pokémon ne remplit les deux critères contre cet adversaire.':'Aucun Pokémon vivant disponible pour cette recherche.'}</p>}</section>;
}

function pcRange(min=0,max=0){const low=min.toFixed(1),high=max.toFixed(1);return low===high?low:low+'–'+high;}
export function PcMatchupDetails({value}:{value:PcMatchup}){
 if(!value.known)return <small className="pc-matchup-uncertain" title={value.error}>Calcul indisponible</small>;
 return <span className="pc-matchup-compact"><span className="dealt" title={value.outgoing?calculatorLabel('moves',value.outgoing.move):'Aucun dégât direct'}>Inflige <b>{pcRange(value.dealtMin,value.dealtMax)} %</b></span><span className="received" title={value.incoming?calculatorLabel('moves',value.incoming.move):'Aucun dégât direct'}>Reçoit <b>{pcRange(value.receivedMin,value.receivedMax)} %</b></span>{(value.normalKo||value.criticalKo)&&<small className="risk" title={value.normalKo?'K.-O. possible sur coup normal':'Critique mortel possible'}>⚠ K.-O.</small>}{value.priorityThreat&&<small className="priority" title="Priorité adverse à vérifier">Priorité</small>}{value.outgoing?.risk?.normal.protection&&<small className="priority" title={value.outgoing.risk.normal.protection}>Survie à 1 PV</small>}</span>;
}

import {useEffect,useRef} from 'react';
import {predictIncoming} from './aiSwitch';
import {type Conditions} from './tactics';
import {IncomingExplanation} from './EnemyPrediction';
import type {Actor} from './tactics';
import {Portrait} from './BossHub';
import {frenchSpecies} from './names';
export function ReplacementPicker({allies,enemies,bench,reserve,onChoose,finished,conditions,usableParty}:{allies:Actor[];enemies:Actor[];bench:Actor[];reserve:Actor[];onChoose:(side:'ally'|'enemy',slot:number,key:string)=>void;finished:boolean;conditions?:Conditions;usableParty?:number}){
 const predictions=conditions?predictIncoming(reserve,allies,enemies,conditions,usableParty):[];
 const side=enemies.some(a=>a.unit.hp<=0)?'enemy':'ally',active=side==='enemy'?enemies:allies,candidates=side==='enemy'?reserve:bench,slot=active.findIndex(a=>a.unit.hp<=0);
 const suggested=side==='enemy'?candidates.find(a=>a.key===predictions.find(p=>!p.faints)?.key)??candidates[0]:candidates[0];
 const chosenKey=useRef<string|null>(null),choiceKey=[side,slot,active[slot]?.key,suggested?.key].join('|');
 useEffect(()=>{chosenKey.current=null;},[choiceKey]);
 useEffect(()=>{const keydown=(event:KeyboardEvent)=>{const target=event.target as HTMLElement|null;if(finished||slot<0||!suggested||chosenKey.current===choiceKey||event.key!=='Enter'||event.repeat||event.isComposing||event.ctrlKey||event.altKey||event.metaKey||event.shiftKey||target?.isContentEditable||target?.closest('button,select,input,textarea,a,summary,[role="dialog"]'))return;event.preventDefault();chosenKey.current=choiceKey;onChoose(side,slot,suggested.key);};window.addEventListener('keydown',keydown);return()=>window.removeEventListener('keydown',keydown);});

 return <section className="replacement-picker" aria-label="Choisir les remplaçants après K.-O."><header><span className="mini-label">{finished?'FIN DU COMBAT':'APRÈS LE K.-O.'}</span><h2>{finished?'Toute l’équipe adverse est K.-O.':'Qui entre sur le terrain ?'}</h2><p>{finished?'Le carnet est conservé. Vous pouvez revenir sur le dernier tour si nécessaire.':'Vérifiez l’entrant proposé, puis Entrée, ou cliquez sur un autre Pokémon. Cette entrée ne consomme pas de tour.'}</p>{!finished&&slot>=0&&suggested&&<p className="fineprint"><b>Entrée : {frenchSpecies(suggested.mon.species)}</b> · choix prérempli à confirmer dans le jeu</p>}</header>{!finished&&conditions&&enemies.some(e=>e.unit.hp<=0)&&<IncomingExplanation rows={predictions} actors={[...reserve,...enemies]}/>} {!finished&&(['enemy','ally'] as const).map(side=>{const active=side==='ally'?allies:enemies,candidates=side==='ally'?bench:reserve;return active.map((a,slot)=>a.unit.hp<=0&&<div className="replacement-slot" key={a.key}><strong>{frenchSpecies(a.mon.species)} est K.-O. · {side==='enemy'?'Adversaire entrant':'Votre remplaçant'}</strong>{candidates.length?<div className="replacement-choices">{candidates.map(c=><button type="button" className={side==='enemy'&&c.key===suggested?.key?'is-suggested':undefined} key={c.key} onClick={()=>onChoose(side,slot,c.key)}><Portrait species={c.mon.species}/><span><b>{frenchSpecies(c.mon.species)}</b><small>Niv. {c.mon.level} · {c.unit.hp} PV{c.unit.status?' · '+c.unit.status:''}</small></span><span aria-hidden="true">→</span></button>)}</div>:<p className="error-text">Aucun remplaçant disponible de ce côté.</p>}</div>);})}</section>;
}

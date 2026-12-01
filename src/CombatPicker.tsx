import {useId,useState} from 'react';
import {ChevronDown,UserRound} from 'lucide-react';
import type {Boss} from './engine';
import './combat-picker.css';
type Option={boss:Boss;label:string};
export const combatPageSize=10;
export function combatPage(options:Option[],query:string,page:number){const matches=options.filter(o=>o.label.toLocaleLowerCase('fr').includes(query.toLocaleLowerCase('fr')));const pages=Math.max(1,Math.ceil(matches.length/combatPageSize));const current=Math.max(0,Math.min(page,pages-1));return {rows:matches.slice(current*combatPageSize,(current+1)*combatPageSize),pages,current,total:matches.length};}
export function trainerPortrait(label:string){
 const names=['falkner','bugsy','brock','misty','surge','erika','sabrina','koga','blaine','giovanni','lorelei','bruno','agatha','lance','archer','ariana','brendan','may','whitney','morty','chuck','jasmine','pryce','clair','chuck','brawly','wattson','flannery','norman','winona','tate','liza','juan','roxanne','wallace','steven','cynthia','brycen','cheren','roxie'];
 const text=label.toLowerCase(),name=names.find(n=>new RegExp('\\b'+n+'\\b').test(text));
 const sprite=name==='surge'?'ltsurge':name??(/rival|blue|gary/.test(text)?'blue':/rocket/.test(text)?'rocketgrunt':/youngster/.test(text)?'youngster':/lass/.test(text)?'lass':/hiker/.test(text)?'hiker':/bug catcher/.test(text)?'bugcatcher':/ace trainer/.test(text)?'acetrainer':/scientist/.test(text)?'scientist':null);
 return sprite?`https://play.pokemonshowdown.com/sprites/trainers/${sprite}.png`:null;
}
function TrainerHead({label}:{label:string}){const [failed,setFailed]=useState('');const url=trainerPortrait(label);return <span className="combat-trainer-head" aria-hidden="true">{url&&failed!==url?<img src={url} alt="" loading="lazy" onError={()=>setFailed(url)}/>:<UserRound size={28}/>}</span>;}
export function CombatPicker({options,value,onChange}:{options:Option[];value:string;onChange:(id:string)=>void}){
 const [open,setOpen]=useState(false),[query,setQuery]=useState(''),[page,setPage]=useState(0),id=useId();const selected=options.find(o=>o.boss.id===value),view=combatPage(options,query,page);
 return <div className="combat-picker" onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget as Node|null))setOpen(false);}} onKeyDown={e=>{if(e.key==='Escape'){setOpen(false);document.getElementById(id+'-trigger')?.focus();}}}>
  <span className="combat-picker-label">Combat</span><button type="button" id={id+'-trigger'} className="combat-picker-trigger" aria-label="Combat du calculateur" aria-haspopup="listbox" aria-expanded={open} aria-controls={open?id:undefined} disabled={!options.length} onClick={()=>{if(!open){setQuery('');setPage(Math.floor(Math.max(0,options.findIndex(o=>o.boss.id===value))/combatPageSize));}setOpen(!open);}}>{selected&&<TrainerHead label={selected.label}/>}<span>{selected?.label??'Tous les combats sont terminés'}</span><ChevronDown size={18}/></button>
  {open&&<div className="combat-picker-popover"><input autoFocus aria-label="Rechercher un combat" placeholder="Dresseur ou lieu…" value={query} onChange={e=>{setQuery(e.target.value);setPage(0);}}/><div role="listbox" id={id} aria-label="Combats disponibles">{view.rows.map(o=><button type="button" role="option" aria-selected={o.boss.id===value} key={o.boss.id} onClick={()=>{onChange(o.boss.id);setOpen(false);document.getElementById(id+'-trigger')?.focus();}}><TrainerHead label={o.label}/><span>{o.label}</span></button>)}</div>{!view.total&&<p>Aucun combat trouvé.</p>}<div className="combat-picker-pages"><button type="button" aria-disabled={view.current===0} onClick={()=>{if(view.current>0)setPage(view.current-1);}}>Précédents</button><span>{view.current+1} / {view.pages}</span><button type="button" aria-disabled={view.current+1>=view.pages} onClick={()=>{if(view.current+1<view.pages)setPage(view.current+1);}}>Suivants</button></div></div>}
 </div>;
}

import {ItemSprite} from './ItemSprite'
import {createContext,useContext,useMemo,useEffect,useId,useRef,useState,type ReactNode} from 'react';
import {createPortal} from 'react-dom';
import {calculatorInfo} from './calculatorLabels';
import './calculator-reference.css'
type Entry={name:string;description:string;type?:string;category?:string;power?:number;accuracy?:number;pp?:number;priority?:number}
type Catalog={abilities:Entry[];items:Entry[];moves:Entry[]}
const normalize=(s:string)=>s.toLowerCase().replace(/[^a-z0-9]/g,'')
function index(entries:Entry[]){
 const result=new Map<string,Entry>()
 for(const entry of entries){
  if(!entry.name)continue
  const key=normalize(entry.name)
  if(!result.get(key)?.description)result.set(key,entry)
 }
 return result
}
const EliteDescriptions=createContext<Record<keyof Catalog,Map<string,Entry>>|null>(null)
export function EliteHints({data,children}:{data:Catalog;children:ReactNode}){
 const value=useMemo(()=>({abilities:index(data.abilities),items:index(data.items),moves:index(data.moves??[])}),[data])
 return <EliteDescriptions.Provider value={value}>{children}</EliteDescriptions.Provider>
}
export function Effect({value,item=false,children}:{value?:string;item?:boolean;children?:ReactNode}){
 if(!value||['Aucun','None','Non résolu','Sans objet','-'].includes(value))return <>{children??value}</>
 return <CalculatorHint kind={item?'items':'abilities'} value={value}>{item?<span className="elite-held-item"><ItemSprite key={value} name={value}/>{children??value}</span>:children??value}</CalculatorHint>
}
export function Innates({names=[]}:{names?:string[]}){
 return <>{names.map((name,i)=><span key={i}>{i>0?' · ':''}<Effect value={name}/></span>)}</>
}
export function CalculatorHint({kind,value,children,moveType}:{moveType?:string;kind:'moves'|'abilities'|'items';value:string;children:ReactNode}){
 const [position,setPosition]=useState<{left:number;width:number;maxHeight:number;top?:number;bottom?:number}|null>(null),id=useId();
 const tooltip=useRef<HTMLSpanElement>(null),timer=useRef<ReturnType<typeof setTimeout>|undefined>(undefined);
 const elite=useContext(EliteDescriptions)
 const entry=elite?.[kind].get(normalize(value))
 const category=entry?.category==='physical'?'Physique':entry?.category==='special'?'Spéciale':'Statut'
 const moveDetails=entry?[moveType??entry.type,category,'Puissance '+(entry.power||'—'),'Précision '+(entry.accuracy?entry.accuracy+' %':'—'),entry.pp+' PP','Priorité '+(entry.priority??0)].join(' · '):'Attaque · Elite Redux'
 const info=elite?{
  name:value,details:kind==='moves'?moveDetails:(kind==='items'?'Objet':'Talent')+' · Elite Redux 2.65.5',
  description:entry?.description||'Description indisponible dans les données Elite Redux.',
  source:'elite-redux' as const,reference:undefined
 }:calculatorInfo(kind,value);
 const keep=()=>{clearTimeout(timer.current);};
 const close=()=>{keep();timer.current=setTimeout(()=>setPosition(null),140);};
 const open=(element:HTMLElement)=>{keep();const r=element.getBoundingClientRect(),width=Math.min(420,window.innerWidth-24),below=window.innerHeight-r.bottom-20,above=r.top-20,down=below>=Math.min(360,window.innerHeight*.6)||below>=above;setPosition({left:Math.max(12,Math.min(window.innerWidth-width-12,r.left+r.width/2-width/2)),width,maxHeight:Math.max(80,down?below:above),...(down?{top:r.bottom+8}:{bottom:window.innerHeight-r.top+8})});};
 useEffect(()=>()=>clearTimeout(timer.current),[]);
 useEffect(()=>{if(!position)return;const dismiss=(e:Event)=>{if(e.target instanceof Node&&tooltip.current?.contains(e.target))return;keep();setPosition(null);};window.addEventListener('scroll',dismiss,true);window.addEventListener('resize',dismiss);return ()=>{window.removeEventListener('scroll',dismiss,true);window.removeEventListener('resize',dismiss);};},[position]);
 return <span className="calculator-hint" tabIndex={0} aria-label={info.name} aria-describedby={position?id:undefined} onMouseEnter={e=>open(e.currentTarget)} onMouseLeave={close} onFocus={e=>{if(!tooltip.current?.contains(e.target))open(e.currentTarget);}} onBlur={e=>{if(!tooltip.current?.contains(e.relatedTarget as Node|null))close();}} onKeyDown={e=>{if(e.key==='Escape'){keep();setPosition(null);}}}>{children}{position&&createPortal(<span ref={tooltip} id={id} role="tooltip" className="calculator-tooltip" style={position} onMouseEnter={keep} onMouseLeave={close}><strong>{info.name}</strong>{info.details&&<small>{info.details}</small>}{info.source==='smogon'&&<small><a href={info.sourceUrl} target="_blank" rel="noopener noreferrer">Smogon / Pokémon Showdown · anglais</a></small>}<span lang={info.source==='smogon'||info.source==='elite-redux'?'en':undefined}>{info.description}</span>{info.source==='smogon'&&<small className="calculator-description-note">Règles officielles ; les particularités de Radical Red peuvent différer. Le calcul reste basé sur RR 4.1.</small>}{info.reference&&info.source!=='radical-red'&&<span className="calculator-rr-reference"><b>Référence Radical Red 4.1</b>{info.reference}</span>}{info.source==='radical-red'&&<small>Source : Radical Red 4.1 — description disponible pour cet élément spécifique.</small>}{info.source==='pokedex'&&<small>Texte du jeu : description mécanique Smogon indisponible.</small>}</span>,document.body)}</span>;
}

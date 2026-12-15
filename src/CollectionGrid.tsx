import {Effect} from './CalculatorHint'
import {ArrowRight,Skull} from 'lucide-react'
import {Search} from 'lucide-react'
import type {ReactNode} from 'react'
export function CollectionGrid({count,query,setQuery,filter,setFilter,caption,children}:{count:number;query:string;setQuery:(s:string)=>void;filter:string;setFilter:(s:string)=>void;caption:string;children:ReactNode}){
 return <section className="collection"><div className="section-heading"><h2>Votre collection <span>{count}</span></h2><label className="search"><Search size={16}/><input placeholder="Rechercher un Pokémon…" value={query} onChange={e=>setQuery(e.target.value)}/></label></div><div className="filters">{[['all','Tous les Pokémon'],['party','Équipe'],['alive','En vie'],['dead','Mémorial']].map(([id,label])=><button className={filter===id?'chosen':''} onClick={()=>setFilter(id)} key={id}>{label}</button>)}<span className="filter-note">{caption}</span></div>{children}</section>
}

type CardProps={
 location:string;level:number;title:string;subtitle:string;portrait:ReactNode;types:ReactNode
 nature:string;ability:string;item:string;dead:boolean;locked:boolean;open:()=>void;toggle:()=>void
}
export function CollectionCard({location,level,title,subtitle,portrait,types,nature,ability,item,dead,locked,open,toggle}:CardProps){
 return <article className={'mon-card'+(dead?' dead':'')}>
  <div className="mon-top"><span className="location">{location}</span><span className="level">Niv. {level}</span></div>
  <button className="mon-main" onClick={open}>{portrait}<div><h3>{title}</h3><p>{subtitle}</p>{types}</div></button>
  <div className="mon-details"><div><span>Nature</span><b>{nature}</b></div><div><span>Talent</span><b><Effect value={ability||'Non résolu'}/></b></div><div><span>Objet</span><b><Effect item value={item||'Aucun'}/></b></div></div>
  <div className="card-footer"><button onClick={open}>Voir la fiche <ArrowRight size={13}/></button>
   {dead?<button className="revive-button" disabled={locked} title={locked?'Encore en boîte 25 : déplacez-le dans le jeu puis réimportez la sauvegarde.':'Annuler la déclaration de mort de ce Pokémon'} onClick={toggle}>Remettre vivant</button>:<button className="death-button" onClick={toggle}><Skull size={13}/>Déclarer mort</button>}
  </div>
 </article>
}

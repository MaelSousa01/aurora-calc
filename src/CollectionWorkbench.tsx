import {useEffect,useState,type ReactNode} from 'react';
import {Box,ExternalLink,Skull} from 'lucide-react';
import type {Mon,Death,Player} from './model';
import {key} from './model';
import dex from './data/collection-dex.json';
import {frenchSpecies} from './names';
import {portraitSources} from './pokemonSprites';
import {calculatorLabel} from './calculatorLabels';
import {CalculatorHint} from './CalculatorHint';
import {ItemSprite} from './ItemSprite';
function CollectionPortrait({species}:{species:string}){
 const [index,setIndex]=useState(0);useEffect(()=>setIndex(0),[species]);const urls=portraitSources(species);
 return <span className="workbench-portrait">{index<urls.length?<img key={urls[index]} src={urls[index]} alt={frenchSpecies(species)} loading="lazy" onError={()=>setIndex(i=>i+1)}/>:<Box size={30}/>}</span>;
}
const stats=[['hp','PV'],['atk','Attaque'],['def','Défense'],['spa','Atq. Spé.'],['spd','Déf. Spé.'],['spe','Vitesse']] as const;
const typeLabels:Record<string,string>={Normal:'Normal',Fire:'Feu',Water:'Eau',Electric:'Électrik',Grass:'Plante',Ice:'Glace',Fighting:'Combat',Poison:'Poison',Ground:'Sol',Flying:'Vol',Psychic:'Psy',Bug:'Insecte',Rock:'Roche',Ghost:'Spectre',Dragon:'Dragon',Dark:'Ténèbres',Steel:'Acier',Fairy:'Fée'};
export function CollectionWorkbench({mons,deaths,player,onDetails,onDeath,renderBuilds}:{mons:Mon[];deaths:Record<string,Death>;player:Player;onDetails:(mon:Mon)=>void;onDeath:(mon:Mon)=>void;renderBuilds:(mon:Mon)=>ReactNode}){
 const [selectedId,setSelectedId]=useState(mons[0]?.id),[tab,setTab]=useState<'details'|'moves'|'builds'>('details');
 const selected=mons.find(m=>m.id===selectedId)??mons[0];
 if(!selected)return null;
 const groups=new Map<string,Mon[]>();for(const mon of mons){const place=mon.location.split('·')[0].trim();const rows=groups.get(place)??[];rows.push(mon);groups.set(place,rows);}
 const dead=!!deaths[key(player,selected.id)];
 const types=(dex.species as Record<string,string[]>)[selected.species]??[];
 return <div className="collection-workbench">
  <aside className="workbench-list-panel" aria-label="Liste de vos Pokémon"><div className="workbench-list-caption"><span>Pokémon</span><b>{mons.length}</b></div><div className="workbench-list">{[...groups].map(([place,group])=><section className="workbench-group" key={place}><h3>{place}<span>{group.length}</span></h3>{group.map(mon=><button type="button" key={mon.id} aria-pressed={selected.id===mon.id} className={'workbench-mon-row'+(deaths[key(player,mon.id)]?' is-dead':'')} onClick={()=>setSelectedId(mon.id)}><CollectionPortrait species={mon.species}/><span><strong>{frenchSpecies(mon.species)}</strong><small>{mon.nickname&&mon.nickname!==mon.species?mon.nickname+' · ':''}Niv. {mon.level}</small></span>{deaths[key(player,mon.id)]&&<Skull size={15} aria-label="Décédé"/>}</button>)}</section>)}</div></aside>
  <section className="workbench-detail-panel" aria-label={'Fiche de '+frenchSpecies(selected.species)}>
   <header className="workbench-mon-head"><CollectionPortrait species={selected.species}/><div className="workbench-identity"><span className="workbench-place">{selected.location}</span><h2>{frenchSpecies(selected.species)}</h2><p>{selected.nickname&&selected.nickname!==selected.species?selected.nickname+' · ':''}Niveau {selected.level}</p><div className="workbench-types">{types.map(type=><span key={type} style={{color:(dex.colors as Record<string,string>)[type],background:(dex.colors as Record<string,string>)[type]+'24'}}>{typeLabels[type]??type}</span>)}</div></div><div className="workbench-head-actions"><button type="button" className="secondary" onClick={()=>onDetails(selected)}><ExternalLink size={16}/>Ouvrir la fiche</button>{dead?<span className="workbench-dead"><Skull size={15}/>Décédé</span>:<button type="button" className="workbench-death-button" onClick={()=>onDeath(selected)}><Skull size={15}/>Déclarer mort</button>}</div></header>
   <div className="workbench-tabs" role="tablist" aria-label="Fiche du Pokémon">{([['details','Détails'],['moves','Attaques'],['builds','Builds & objets']] as const).map(([value,label])=><button key={value} type="button" role="tab" aria-selected={tab===value} aria-controls={'workbench-'+value} id={'workbench-tab-'+value} onClick={()=>setTab(value)}>{label}</button>)}</div>
   <div className="workbench-tab-content" role="tabpanel" id={'workbench-'+tab} aria-labelledby={'workbench-tab-'+tab}>
    {tab==='details'&&<><div className="workbench-facts"><div><span>Nature</span><strong>{selected.nature}</strong></div><div><span>Talent</span><CalculatorHint kind="abilities" value={selected.ability}><strong>{calculatorLabel('abilities',selected.ability)||'Non résolu'}</strong></CalculatorHint></div><div><span>Objet tenu</span><div className="workbench-item">{selected.item&&<ItemSprite name={selected.item}/>}<CalculatorHint kind="items" value={selected.item}><strong>{calculatorLabel('items',selected.item)||'Aucun'}</strong></CalculatorHint></div></div><div><span>PV actuels</span><strong>{selected.currentHP===null?'Non stockés au PC':`${selected.currentHP} / ${selected.stats.hp}`}</strong></div></div><section className="workbench-stat-section"><h3>Statistiques importées</h3><div className="workbench-stats">{stats.map(([stat,label])=><div key={stat}><span>{label}</span><strong>{selected.stats[stat]}</strong><small>IV {selected.ivs[stat]}</small></div>)}</div></section><div className="workbench-inline-note">Sélectionnez un Pokémon dans la liste pour consulter ses attaques, ses builds Smogon et l’emplacement des objets et CT.</div></>}
    {tab==='moves'&&<section className="workbench-moves"><h3>Attaques actuelles</h3><div>{selected.moves.filter(Boolean).map((move,i)=><article key={i}><CalculatorHint kind="moves" value={move}><strong>{calculatorLabel('moves',move)}</strong></CalculatorHint><small>{selected.movePP?.[i]===null||selected.movePP?.[i]===undefined?'PP restants non disponibles':`${selected.movePP[i]}${selected.movePPMax?.[i]!==undefined?' / '+selected.movePPMax[i]:''} PP`}</small></article>)}</div>{!selected.moves.some(Boolean)&&<p>Aucune attaque importée pour ce Pokémon.</p>}</section>}
    {tab==='builds'&&renderBuilds(selected)}
   </div>
  </section>
 </div>;
}

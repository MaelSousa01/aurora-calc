import smogon from './data/smogon-descriptions.json';
import smogonSource from './data/smogon-descriptions-source.json';
import french from './data/calculator-fr.json';
import reference from './data/move-reference.json';
import native from './data/native.json';
import {resolveRRMove,rrMoveFacts} from './rrMoveCatalog';
import {canonicalItem} from './itemNames';
import {canonicalAbility} from './abilityNames';
type Kind='moves'|'abilities'|'items';
type Entry={name:string;description:string};
const fold=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const catalogs=french as Record<Kind,Record<string,Entry>>;
const indexes=Object.fromEntries(Object.entries(catalogs).map(([kind,entries])=>[kind,new Map(Object.entries(entries).map(([en,entry])=>[fold(en),entry]))])) as Record<Kind,Map<string,Entry>>;
const reverse=Object.fromEntries(Object.entries(catalogs).map(([kind,entries])=>[kind,new Map([...Object.entries(entries).map(([en])=>[fold(en),en] as const),...Object.entries(entries).map(([en,entry])=>[fold(entry.name),en] as const)])])) as Record<Kind,Map<string,string>>;
export function calculatorCanonical(kind:Kind,value:string){const en=reverse[kind].get(fold(value))??value;return kind==='moves'?resolveRRMove(en)??en:kind==='items'?canonicalItem(en):canonicalAbility(en);}
const engineName=(kind:Kind,value:string)=>kind==='moves'?resolveRRMove(value)??value:kind==='items'?canonicalItem(value):canonicalAbility(value);
export function calculatorLabel(kind:Kind,value:string){return indexes[kind].get(fold(engineName(kind,value)))?.name??value;}
const abilityIds=new Map(Object.entries(native.catalogs.abilities).map(([id,name])=>[fold(canonicalAbility(name)),id]));
const rrItems=new Map(Object.values(reference.items).map(item=>[fold(item.name),item.description]));
const rrAbilityText=reference.abilities as Record<string,{description:string}>;
export function calculatorInfo(kind:Kind,value:string){
 const canonical=engineName(kind,calculatorCanonical(kind,value)),entry=indexes[kind].get(fold(canonical));
 const facts=kind==='moves'?rrMoveFacts(canonical):undefined;
 const rrText=kind==='moves'?facts?.description:kind==='items'?rrItems.get(fold(canonical)):rrAbilityText[abilityIds.get(fold(canonical))??'']?.description;
 const mechanic=(smogon[kind] as Record<string,{description:string;line?:number}>)[fold(canonical)];
 const source=mechanic?'smogon':rrText?'radical-red':entry?.description?'pokedex':undefined;
 const sourceUrl=mechanic?`${smogonSource.repository}/blob/${smogonSource.commit}/data/text/${kind}.ts${mechanic.line?'#L'+mechanic.line:''}`:undefined;
 return {source,sourceUrl,name:calculatorLabel(kind,value)||({'moves':'Attaque','abilities':'Aucun talent','items':'Aucun objet'}[kind]),description:mechanic?.description||rrText||entry?.description||(value?'Description française indisponible pour cet élément de Radical Red.':'Aucun élément sélectionné.'),reference:rrText,details:facts?`${['Physique','Spéciale','Statut'][facts.split]} · Puissance ${facts.power>1?facts.power:'—'} · Précision ${facts.accuracy?facts.accuracy+' %':'—'} · ${facts.pp} PP`:undefined};
}

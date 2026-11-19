import * as rr from 'rr-damage-calc';
import reference from './data/move-reference.json';
import native from './data/native.json';
import effects from './data/rr41-move-effects.json';

const gen=rr.Generations.get(9);
export const moveKey=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
/** RR 4.1 uses both display names and short save names for the same numeric ID. */
const equivalents:Record<string,string>={
 'Drain Kiss':'Draining Kiss','Disarm Cry':'Disarming Voice',
 'Flower Guard':'Flower Shield','Prism Laser':'Prismatic Laser','Crafty Guard':'Crafty Shield',
 'Inferno Parade':'Infernal Parade','Soupercell Slam':'Supercell Slam'
};
export const rrMoveNames=[...gen.moves].map(m=>m.name).concat('Metal Bash','Leech Fang');
const exact=new Map(rrMoveNames.map(n=>[moveKey(n),n]));
const aliases=new Map(exact);
const records=Object.values(reference.moves);
for(const m of records){
 if(m.ID>=848||m.name==='Placeholder')continue;
 const canonical=exact.get(moveKey(equivalents[m.name]??m.name));if(!canonical)continue;
 aliases.set(moveKey(m.name),canonical);
 const short=(native.catalogs.moves as Record<string,string>)[String(m.ID)];if(short)aliases.set(moveKey(short),canonical);
}
for(const alias of ['Dolls Eyes','Doll Eyes','Dollseyes'])aliases.set(moveKey(alias),'Baby-Doll Eyes');
aliases.set(moveKey('Clang. Soul'),'Clangorous Soul');
export function resolveRRMove(value:string):string|null{
 const name=value.trim().replace(/^HP /i,'Hidden Power ');const found=aliases.get(moveKey(name));if(found)return found;
 const words=name.split(/[\s-]+/).map(moveKey);if(words.some(w=>!w))return null;
 const matches=rrMoveNames.filter(n=>{const w=n.split(/[\s-]+/).map(moveKey);return w.length===words.length&&words.every((p,i)=>w[i].startsWith(p));});
 return matches.length===1?matches[0]:null;
}
const rawFacts=new Map<string,typeof records[number]>();
for(const m of records.filter(m=>m.ID<848&&m.name!=='Placeholder')){rawFacts.set(moveKey(m.name),m);const short=(native.catalogs.moves as Record<string,string>)[String(m.ID)];if(short)rawFacts.set(moveKey(short),m);}
const canonicalFacts=new Map(records.filter(m=>m.ID<848&&m.name!=='Placeholder').map(m=>[moveKey(resolveRRMove(m.name)??m.name),m]));
export function rrMoveFacts(name:string){const m=rawFacts.get(moveKey(name))??canonicalFacts.get(moveKey(resolveRRMove(name)??name));return m?{...m,effect:effects.effects[m.ID],priority:m.priority>127?m.priority-256:m.priority}:undefined;}
const nativeTypes:Record<number,string>={0:'Normal',1:'Fighting',2:'Flying',3:'Poison',4:'Ground',5:'Rock',6:'Bug',7:'Ghost',8:'Steel',9:'???',10:'Fire',11:'Water',12:'Grass',13:'Electric',14:'Psychic',15:'Ice',16:'Dragon',17:'Dark',23:'Fairy'};
const bases:Record<string,string>={'Metal Bash':'Tackle','Leech Fang':'Leech Life'};
function overrides(name:string){const m=rrMoveFacts(name);return m?{name:resolveRRMove(name)??name,type:nativeTypes[m.type],category:['Physical','Special','Status'][m.split],priority:m.priority,...(m.power>1?{basePower:m.power}:{}),accuracy:m.accuracy}:{};}
export interface RRMoveData {name:string;id:string;basePower:number;type:string;category:string;priority?:number;accuracy?:number;multihit?:number|[number,number];multiaccuracy?:boolean;target?:string;flags?:Record<string,number|boolean>;}
export function rrMoveData(name:string):RRMoveData|undefined{
 const resolved=resolveRRMove(name);if(!resolved)return undefined;
 const base=gen.moves.get(rr.toID(bases[resolved]??resolved));
 return base?{...base,...overrides(resolved),id:rr.toID(resolved)} as RRMoveData:undefined;
}
/** Preserve the fork's mechanics; align ordinary move metadata to the RR 4.1 reference. */
export function createRRMove(name:string,options:ConstructorParameters<typeof rr.Move>[2]={}){
 const resolved=resolveRRMove(name);if(!resolved)throw new Error(`Attaque RR non reconnue : ${name}`);
 return new rr.Move(9,bases[resolved]??resolved,{...options,overrides:{...overrides(resolved),...((options?.overrides??{}) as Record<string,unknown>)}});
}
export function nativeMoveKind(id:number):'ordinary'|'placeholder'|'transformed'{return id>=848?'transformed':(reference.moves as Record<string,{name:string}>)[String(id)]?.name==='Placeholder'?'placeholder':'ordinary';}
export const requiresReadiedAttack=(name:string)=>['Thunderclap','Sucker Punch'].includes(resolveRRMove(name)??name);
export const conditionalMoveNote=(name:string)=>requiresReadiedAttack(name)?'Réussit seulement si la cible prépare une attaque offensive et n’a pas encore agi.':undefined;

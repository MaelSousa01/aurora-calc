import {rrMoveData} from './rrMoveCatalog';
type StrategicMove={basePower:number;multihit?:number|[number,number];willCrit?:boolean;name:string;category:string;type:string;};
const cache=new Map<string,{hits:number;alwaysCrit:boolean;power:number}>();
export function strategicTraits(name:string,ability='',defenderAbility=''){
 const key=[name,ability,defenderAbility].join('|');const cached=cache.get(key);if(cached)return cached;
 const move=rrMoveData(name) as unknown as StrategicMove|undefined;
 const hits=Array.isArray(move?.multihit)?ability==='Skill Link'?move.multihit[1]:move.multihit[0]:move?.multihit??1;
 const traits={hits,alwaysCrit:!!move?.willCrit,power:(move?.basePower??0)*hits*(move?.willCrit&&!['Battle Armor','Shell Armor'].includes(defenderAbility)?1.5:1)};cache.set(key,traits);return traits;
}

import type {Mon} from './model';
/** Lightweight key: using cached analyses must not load the battle engine. */
export function learningSignature(mon:Mon){return JSON.stringify([mon.species,mon.level,mon.moves,mon.nature,mon.ability,mon.item,mon.ivs]);}

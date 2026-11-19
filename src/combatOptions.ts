import {fightGroups} from './duel';
export function availableCombats(done:string[]){return fightGroups.filter(g=>!done.includes(g.id)).flatMap(g=>g.variants.map(b=>({boss:b,label:`${g.name} · ${g.location}${b.subtitle?' · '+b.subtitle:''}`})));}

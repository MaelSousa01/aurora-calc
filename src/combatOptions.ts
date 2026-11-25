import {rivalVariants,type StarterChoice} from './rivalStarter';
import {fightGroups} from './duel';
export function availableCombats(done:string[],choice?:StarterChoice){return fightGroups.filter(g=>!done.includes(g.id)).flatMap(g=>rivalVariants(g.variants,choice).map(b=>({boss:b,label:`${g.name} · ${g.location}${b.subtitle?' · '+b.subtitle:''}`})));}
export function selectAvailableCombat(done:string[],choice:StarterChoice|undefined,requestedId:string){
 const options=availableCombats(done,choice),direct=options.find(o=>o.boss.id===requestedId);
 if(direct)return direct;
 const group=fightGroups.find(g=>g.variants.some(b=>b.id===requestedId));
 return options.find(o=>group?.variants.some(b=>b.id===o.boss.id))??options[0];
}

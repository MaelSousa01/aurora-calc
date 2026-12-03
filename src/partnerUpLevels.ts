import type {Boss} from './engine';

function originalLevel(level:string,highest:number){
 if(/^\d+$/.test(level.trim()))return Number(level);
 if(/highest|player.*(?:max|level)/i.test(level)){
  const delta=level.match(/-\s*(\d+)/);
  return Math.max(1,highest-Number(delta?.[1]??0));
 }
 throw new Error(`Niveau de boss non résolu : ${level}`);
}

/** Partner Up raises boss members below the duo's highest level minus two. */
export function partnerUpBoss(boss:Boss,ownHighest:number,partnerHighest:number):Boss{
 const duoHighest=Math.max(ownHighest,partnerHighest);
 return {...boss,pokemon:boss.pokemon.map(mon=>{
  const normalLevel=originalLevel(mon.level,ownHighest);
  return {...mon,level:String(Math.min(100,Math.max(normalLevel,duoHighest-2)))};
 })};
}

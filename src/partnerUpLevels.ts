import type {Boss} from './engine';

function originalLevel(level:string,highest:number){
 if(/^\d+$/.test(level.trim()))return Number(level);
 if(/highest|player.*(?:max|level)/i.test(level)){
  const delta=level.match(/-\s*(\d+)/);
  return Math.max(1,highest-Number(delta?.[1]??0));
 }
 throw new Error(`Niveau de boss non résolu : ${level}`);
}

/** Both players use the fight's level cap in this run. */
export function partnerUpBoss(boss:Boss,levelCap:number):Boss{
 return {...boss,levelCap,pokemon:boss.pokemon.map(mon=>{
  const normalLevel=originalLevel(mon.level,levelCap);
  return {...mon,level:String(Math.min(100,Math.max(normalLevel,levelCap-2)))};
 })};
}

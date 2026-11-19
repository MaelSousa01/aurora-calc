import {learningDecision,naturalMoveValue} from './moveLearning';
import type {Mon} from './model';
import {evolutionAdvice,moveFacts,sacrifices,type LearningStep} from './advice';
import {moveScore,resolveMove} from './engine';
import learn from './data/learnsets.json';
import dex from './data/types.json';
const entries=learn.species as Record<string,{l?:number[][]}>,names=learn.moves as Record<string,string>;
const evolutions=dex.evolutions as Record<string,{to:string;how:string}[]>;
const utility=(name:string)=>/^(Recover|Roost|Slack Off|Synthesis|Moonlight|Strength Sap|Wish|Spore|Thunder Wave|Will-O-Wisp|Toxic|Protect|Detect|Stealth Rock|Sticky Web|Encore|Taunt|Baby-Doll Eyes)$/i.test(name);
const value=naturalMoveValue;
export interface EvolutionStage {species:string;fromLevel:number;toLevel:number;transition?:{to:string;how:string;when:string;wait:{move:string;level:number;reason:string}[]};learning:LearningStep[];}
export interface EvolutionPlan {path:string[];stages:EvolutionStage[];finalMoves:string[];reason:string;}
export function evolutionPlan(mon:Mon):EvolutionPlan{
 const route=evolutionAdvice(mon).find(r=>r.recommended),path=route?.path??[mon.species];let set=[...mon.moves],level=mon.level;const stages:EvolutionStage[]=[];
 for(let i=0;i<path.length;i++){
  const species=path[i],to=path[i+1],e=to?evolutions[species]?.find(e=>e.to===to):undefined;
  const required=Number(e?.how.match(/^at Lv (\d+)$/i)?.[1]??0);const at=to?Math.max(level,required||level):100;
  const form={...mon,species,level:at},learning:LearningStep[]=[];
  const future=[...(entries[species]?.l??[])].filter(([,l])=>(l>level&&l<=at)||(i>0&&l===0)).sort((a,b)=>a[1]-b[1]);
  for(const [id,l]of future){const raw=names[id],move=resolveMove(raw),known=move&&set.some(s=>resolveMove(s)===move),ranked=[...set].sort((a,b)=>value(form,a)-value(form,b)),worst=ranked[0];
   const result=learningDecision({...form,level:Math.max(level,l)},set,raw);set=result.moves;
   learning.push({...result.step,level:Math.max(level,l),sourceSpecies:species});
  }
  const finalMoves=new Set(path.slice(i+1).flatMap(p=>(entries[p]?.l??[]).map(([id])=>resolveMove(names[id]))));
  const wait=(entries[species]?.l??[]).filter(([,l])=>l>at).map(([id,l])=>({move:resolveMove(names[id])??names[id],level:l})).filter(m=>!finalMoves.has(m.move)&&!sacrifices(m.move)&&(utility(m.move)||value(form,m.move)>=60)).sort((a,b)=>value(form,b.move)-value(form,a.move)).slice(0,3).sort((a,b)=>a.level-b.level).map(m=>({...m,reason:'Apprentissage naturel de la pré-évolution absent des learnsets naturels suivants. Le rappel et les CT peuvent modifier ce choix ; leur accès n’est pas supposé.'}));
  stages.push({species,fromLevel:level,toLevel:at,learning,...(e?{transition:{to:e.to,how:e.how,when:required?`Évoluer à partir du niveau ${Math.max(level,required)}.`:`Évoluer dès que cette condition est remplie : ${e.how}.`,wait}}:{})});level=at;
 }
 return {path,stages,finalMoves:set,reason:route?.reason??'Parcours naturel de la forme actuelle. Les décisions sont une heuristique globale sans accès supposé aux CT ni au rappel.'};
}

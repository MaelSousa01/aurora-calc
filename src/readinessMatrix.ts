import {calculateLines,type Fighter,type DuelField,type CalcLine} from './duel';
export interface ReadinessRow{source:number;move:string;cells:(CalcLine|null)[];}
/** One calculation per pairing; a row always retains all six target slots. */
export function readinessRows(team:(Fighter|null)[],enemies:(Fighter|null)[],field:DuelField,incoming=false):ReadinessRow[]{
 const sources=incoming?enemies:team,targets=incoming?team:enemies;
 return sources.flatMap((source,index)=>{
  if(!source)return [];
  const moves=source.mon.moves.filter(Boolean);
  const matchups=Array.from({length:6},(_,i)=>{
   const target=targets[i];if(!target)return null;
   try{return calculateLines(source,target,field,incoming).lines;}
   catch(error){return moves.map(move=>({move,min:0,max:0,minPct:0,maxPct:0,ko:'',description:'',status:false,error:error instanceof Error?error.message:String(error)}));}
  });
  return moves.map((move,slot)=>({source:index,move,cells:matchups.map(lines=>lines?.[slot]??null)}));
 });
}

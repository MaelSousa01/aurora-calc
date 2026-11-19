/** Finite distributions, explicit random choices and deterministic replay. */
export interface Weighted<T> {value:T;probability:number;}
export interface ChanceEvent {key:string;options:Weighted<number>[];}
export type ChanceSource=(event:ChanceEvent)=>number;
export function distribution(values:number[]):Weighted<number>[]{const counts=new Map<number,number>();for(const n of values)counts.set(n,(counts.get(n)??0)+1);return [...counts].map(([value,n])=>({value,probability:n/values.length}));}
export function draw(rng:ChanceSource,key:string,options:Weighted<number>[]):number{
 const valid=options.filter(o=>o.probability>0);const total=valid.reduce((n,o)=>n+o.probability,0);
 if(!valid.length||!Number.isFinite(total)||Math.abs(total-1)>1e-9)throw new Error('Distribution invalide : '+key);
 return valid.length===1?valid[0].value:rng({key,options:valid});
}
export const coin=(rng:ChanceSource,key:string,p:number)=>!!draw(rng,key,[{value:1,probability:Math.max(0,Math.min(1,p))},{value:0,probability:1-Math.max(0,Math.min(1,p))}]);
export function seededChance(seed:number):ChanceSource{let state=seed>>>0;return event=>{state=(state+0x6D2B79F5)>>>0;let x=Math.imul(state^(state>>>15),1|state);x^=x+Math.imul(x^(x>>>7),61|x);let u=((x^(x>>>14))>>>0)/4294967296;for(const option of event.options){u-=option.probability;if(u<0)return option.value;}return event.options.at(-1)!.value;};}
export class ChanceBranch extends Error {constructor(readonly event:ChanceEvent){super('choice');}}
/** Unvisited probability remains explicit. It is never redistributed onto successful leaves. */
export function enumerateChance<T>(run:(rng:ChanceSource)=>T,limit=256,completionSamples=0,seed=1):{outcomes:Weighted<T>[];unexplored:number;executions:number;sampledMass:number}{
 const pending:{path:{key:string;value:number}[];mass:number}[]=[{path:[],mass:1}],outcomes:Weighted<T>[]=[];let executions=0;
 while(pending.length&&executions<limit){pending.sort((a,b)=>b.mass-a.mass);const next=pending.shift()!;let index=0;executions++;
  try{const value=run(event=>{const choice=next.path[index++];if(!choice)throw new ChanceBranch(event);if(choice.key!==event.key)throw new Error('Replay aléatoire incohérent');return choice.value;});outcomes.push({value,probability:next.mass});}
  catch(error){if(!(error instanceof ChanceBranch))throw error;for(const choice of error.event.options)if(choice.probability>0)pending.push({path:[...next.path,{key:error.event.key,value:choice.value}],mass:next.mass*choice.probability});}
 }
 const missing=Math.max(0,pending.reduce((n,p)=>n+p.mass,0));
 // Preserve exact leaves; sample only the remaining probability mass, conditional on
 // the unexplored prefixes. This avoids discarding known rare lethal branches.
 if(missing>0&&completionSamples>0){const rng=seededChance(seed);const choices=pending.map((p,value)=>({value,probability:p.mass/missing}));
  for(let i=0;i<completionSamples;i++){const prefix=pending[draw(rng,'frontier',choices)];let index=0;const value=run(event=>{const choice=prefix.path[index++];if(!choice)return rng(event);if(choice.key!==event.key)throw new Error('Replay aléatoire incohérent');return choice.value;});outcomes.push({value,probability:missing/completionSamples});executions++;}
  return {outcomes,unexplored:0,executions,sampledMass:missing};
 }
 return {outcomes,unexplored:missing,executions,sampledMass:0};
}
export function wilson(successes:number,trials:number):[number,number]{if(!trials)return [0,1];const z=1.959963984540054,p=successes/trials,d=1+z*z/trials,c=(p+z*z/(2*trials))/d,r=z*Math.sqrt(p*(1-p)/trials+z*z/(4*trials*trials))/d;return [Math.max(0,c-r),Math.min(1,c+r)];}

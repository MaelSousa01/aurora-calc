export type DirectKo='none'|'possible'|'all-rolls';
export interface DamageRisk{min:number;max:number;ko:DirectKo;rollChance?:number;protection?:string;}
export interface KoRisk{normalEndHp?:number;criticalEndHp?:number;normal:DamageRisk;critical:DamageRisk;selectedCritical:boolean;selectedProtection?:string;survivalPercent?:number;accuracy?:number;conditional?:string;}
/** Conditional on the move hitting. No invented critical-hit or accuracy probability. */
export function damageRisk(min:number,max:number,hp:number,protection?:string,rolls?:unknown):DamageRisk{
 const protectedHit=max>=hp&&!!protection;
 const ko:DirectKo=protectedHit||max<hp||max===0?'none':min>=hp?'all-rolls':'possible';
 const flat=Array.isArray(rolls)&&rolls.length>1&&rolls.every(v=>typeof v==='number'&&Number.isFinite(v));
 return {min,max,ko,...(protectedHit?{protection}:{}),...(flat&&!protectedHit?{rollChance:(rolls as number[]).filter(v=>v>=hp).length/(rolls as number[]).length}:{} )};
}

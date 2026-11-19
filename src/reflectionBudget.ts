/** User-facing budgets for full-team probabilistic projections. The legacy
 * tactical/duel profiles remain independent for backwards compatibility. */
export type ReflectionMode='fast'|'balanced'|'deep'|'expert'|'unlimited';
export interface ReflectionProfile {label:string;milliseconds:number|null;simulations:number;trials:number;trialMilliseconds:number;turnMilliseconds:number;maxDepth:number;maxNodes:number;maxTransitions:number;chanceLimit:number;}
export const reflectionProfiles:Record<ReflectionMode,ReflectionProfile>={
 fast:{label:'Rapide · 5 s',milliseconds:5000,simulations:80000,trials:36,trialMilliseconds:1600,turnMilliseconds:100,maxDepth:2,maxNodes:36,maxTransitions:240,chanceLimit:32},
 balanced:{label:'Standard · 30 s',milliseconds:30000,simulations:500000,trials:120,trialMilliseconds:5000,turnMilliseconds:220,maxDepth:3,maxNodes:80,maxTransitions:600,chanceLimit:48},
 deep:{label:'Approfondi · 2 min',milliseconds:120000,simulations:2000000,trials:480,trialMilliseconds:12000,turnMilliseconds:350,maxDepth:4,maxNodes:160,maxTransitions:1400,chanceLimit:80},
 expert:{label:'Expert · 10 min',milliseconds:600000,simulations:10000000,trials:2400,trialMilliseconds:24000,turnMilliseconds:650,maxDepth:6,maxNodes:360,maxTransitions:3200,chanceLimit:128},
 unlimited:{label:'Sans limite · arrêt manuel',milliseconds:null,simulations:Number.MAX_SAFE_INTEGER,trials:Number.MAX_SAFE_INTEGER,trialMilliseconds:24000,turnMilliseconds:650,maxDepth:6,maxNodes:360,maxTransitions:3200,chanceLimit:128},
};
export function isReflectionMode(value:unknown):value is ReflectionMode{return typeof value==='string'&&Object.prototype.hasOwnProperty.call(reflectionProfiles,value);}
export function legacyMode(mode:ReflectionMode):'balanced'|'deep'{return mode==='fast'||mode==='balanced'?'balanced':'deep';}

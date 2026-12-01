import type {Fighter} from './duel';
import {resolveRRMove} from './rrMoveCatalog';
/** Confirmed self-boosts already represented in battleEffects.ts; no turn simulation here. */
const boosts:Record<string,Record<string,number>>={'Swords Dance':{atk:2},'Nasty Plot':{spa:2},'Calm Mind':{spa:1,spd:1},'Bulk Up':{atk:1,def:1},'Dragon Dance':{atk:1,spe:1},'Quiver Dance':{spa:1,spd:1,spe:1},'Agility':{spe:2},'Iron Defense':{def:2},'Work Up':{atk:1,spa:1},'Coil':{atk:1,def:1,accuracy:1}};
export interface SetupState{base:Record<string,number>;counts:Record<string,number>}
export function isSetupMove(move:string){const name=resolveRRMove(move)??move;return name==='Belly Drum'||!!boosts[name];}
export function setupCount(f:Fighter,move:string){return f.setup?.counts[resolveRRMove(move)??move]??0;}
export function refreshSetup(f:Fighter):Fighter{
 if(!f.setup)return f;
 const counts=Object.fromEntries(Object.entries(f.setup.counts).filter(([move])=>f.mon.moves.some(m=>resolveRRMove(m)===move)));
 const stages={...f.setup.base},factor=f.mon.ability==='Contrary'?-1:f.mon.ability==='Simple'?2:1;
 for(const [move,count]of Object.entries(counts))for(const [stat,amount]of Object.entries(boosts[move]??{}))stages[stat]=(stages[stat]??0)+amount*count*factor;
 for(const stat of Object.keys(stages))stages[stat]=Math.max(-6,Math.min(6,stages[stat]));
 if(counts['Belly Drum'])stages.atk=f.mon.ability==='Contrary'?-6:6;
 return {...f,setup:{base:{...f.setup.base},counts},boosts:stages};
}
export function setSetupCount(f:Fighter,move:string,count:number):Fighter{
 const name=resolveRRMove(move)??move;if(!isSetupMove(name)||!Number.isInteger(count)||count<0||count>(name==='Belly Drum'?1:6))return f;
 return refreshSetup({...f,setup:{base:{...(f.setup?.base??f.boosts)},counts:{...f.setup?.counts,[name]:count}}});
}
export function validateSetup(f:Fighter){
 if(!f||f.setup===undefined)return;
 if(!f.setup||typeof f.setup.base!=='object'||!f.setup.base||typeof f.setup.counts!=='object'||!f.setup.counts||Object.entries(f.setup.base).some(([k,v])=>!['atk','def','spa','spd','spe','accuracy','evasion'].includes(k)||!Number.isInteger(v)||v< -6||v>6)||Object.entries(f.setup.counts).some(([m,n])=>!isSetupMove(m)||!Number.isInteger(n)||n<0||n>(m==='Belly Drum'?1:6)))throw new Error('Compteurs de placement invalides.');
}
export function boostedCalculatorStat(stat:number,stage=0){const n=Math.max(-6,Math.min(6,stage));return Math.floor(stat*(n>=0?(2+n)/2:2/(2-n)));}

import type {Mon} from './model';
export const initialReadinessTeam=(mons:Mon[])=>Array.from({length:6},(_,i)=>mons.filter(m=>m.location.startsWith('Équipe'))[i]?.id??'');
export function normalizeReadinessTeam(ids:string[],mons:Mon[]):string[]{const valid=new Set(mons.map(m=>m.id)),seen=new Set<string>();return Array.from({length:6},(_,i)=>{const id=ids[i]??'';if(!valid.has(id)||seen.has(id))return '';seen.add(id);return id;});}
export function moveReadinessSlot(ids:string[],from:number,to:number):string[]{if(!Number.isInteger(from)||!Number.isInteger(to)||from<0||to<0||from>=ids.length||to>=ids.length)return ids;const next=[...ids],[id]=next.splice(from,1);next.splice(to,0,id);return next;}
export function replaceReadinessSlot(ids:string[],slot:number,id:string):string[]{if(!Number.isInteger(slot)||slot<0||slot>=ids.length)return ids;const next=[...ids],other=id?next.indexOf(id):-1;if(other>=0&&other!==slot)next[other]=next[slot];next[slot]=id;return next;}

import {applyDeathBox,emptyState,type State} from './model';
import {profiles} from './gameProfiles';
export const STORAGE_KEY=profiles.radicalRed.storageKey;
const sessionKey=(k:string)=>k==='rr-policy-observations-v1'||k.startsWith('rr-calculator-v1-')||k.startsWith('rr-battle-v2-');
type Store=Pick<Storage,'length'|'key'|'getItem'|'setItem'|'removeItem'>;
/** Replace the campaign only after the new ROM save has been parsed and the
 * user has confirmed. Preserve unrelated browser storage and roll back on error. */
export function replaceCampaign(state:State,storage:Store=localStorage){
 const previous=new Map<string,string|null>([[STORAGE_KEY,storage.getItem(STORAGE_KEY)]]);
 for(let i=0;i<storage.length;i++){const k=storage.key(i);if(k&&sessionKey(k))previous.set(k,storage.getItem(k));}
 try{storage.setItem(STORAGE_KEY,JSON.stringify(state));for(const k of previous.keys())if(k!==STORAGE_KEY)storage.removeItem(k);}
 catch(error){for(const[k,v]of previous)try{if(v===null)storage.removeItem(k);else storage.setItem(k,v);}catch{}throw error;}
}
export function captureBackup(state:State,storage:Store=localStorage):State {const localSessions:Record<string,string>={};for(let i=0;i<storage.length;i++){const k=storage.key(i);if(k&&sessionKey(k)){const v=storage.getItem(k);if(v!==null)localSessions[k]=v;}}return {...state,localSessions};}
export function restoreSessions(state:State,storage:Store=localStorage){const sessions=state.localSessions??{};for(const[k,v]of Object.entries(sessions)){if(!sessionKey(k)||typeof v!=='string')throw new Error('Session de sauvegarde non reconnue.');JSON.parse(v);}const previous=new Map(Object.keys(sessions).map(k=>[k,storage.getItem(k)]));try{for(const[k,v]of Object.entries(sessions))storage.setItem(k,v);}catch(e){for(const[k,v]of previous){try{if(v===null)storage.removeItem(k);else storage.setItem(k,v);}catch{}}throw e;}}
export function validateState(value:unknown):State{
 if(!value||typeof value!=='object')throw new Error('Suivi invalide.');const s=value as State;
 if(s.version!==1||!s.rosters||!s.deaths||!Array.isArray(s.pairs)||!Array.isArray(s.journal))throw new Error('Format de suivi non reconnu.');
 for(const [p,r]of Object.entries(s.rosters)){if(!['A','B'].includes(p)||!r||!Array.isArray(r.mons)||!Number.isInteger(r.trainerId))throw new Error('Dresseur invalide.');for(const m of r.mons){if(!m.id||typeof m.id!=='string'||!m.species||!Number.isInteger(m.level)||m.level<1||m.level>100||!Array.isArray(m.moves)||!m.ivs||!m.stats)throw new Error('Pokémon invalide dans le suivi.');if(m.movePP&&(!Array.isArray(m.movePP)||m.movePP.length!==m.moves.length||m.movePP.some(pp=>pp!==null&&(!Number.isInteger(pp)||pp<0||pp>99))))throw new Error('PP invalides dans le suivi.');}}
 for(const [k,d]of Object.entries(s.deaths)){if(!k||!d||!['A','B'].includes(d.player)||typeof d.name!=='string')throw new Error('Registre des morts invalide.');}
 for(const p of s.pairs)if(typeof p.a!=='string'||typeof p.b!=='string')throw new Error('Paire invalide.');
 if(s.localSessions){if(typeof s.localSessions!=='object'||Array.isArray(s.localSessions))throw new Error('Sessions invalides.');for(const[k,v]of Object.entries(s.localSessions)){if(!sessionKey(k)||typeof v!=='string')throw new Error('Session non reconnue.');JSON.parse(v);}}
 return applyDeathBox(s);
}
export function loadState(storage?:Pick<Storage,'getItem'>):{state:State;error?:string;raw?:string}{let raw:string|null=null;try{raw=(storage??localStorage).getItem(STORAGE_KEY);return {state:raw?validateState(JSON.parse(raw)):emptyState()};}catch{return {state:emptyState(),raw:raw??undefined,error:'Le suivi local est illisible. Téléchargez le contenu brut avant de remplacer le suivi.'};}}
/** Preserve exact bytes of unreadable JSON instead of exporting an empty fallback. */
export function downloadText(name:string,text:string){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:'application/json'}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);}
/** Transactional replacement of campaign AND its sessions; reject before writing. */
export function restoreBackup(value:unknown,storage:Store=localStorage):State{
 const next=validateState(value);const snapshot=new Map<string,string>();
 for(let i=0;i<storage.length;i++){const k=storage.key(i);if(k&&(k===STORAGE_KEY||sessionKey(k))){const v=storage.getItem(k);if(v!==null)snapshot.set(k,v);}}
 const {localSessions,...campaign}=next;
 try{replaceCampaign(campaign,storage);restoreSessions(next,storage);return campaign;}
 catch(error){const current:string[]=[];for(let i=0;i<storage.length;i++){const k=storage.key(i);if(k&&(k===STORAGE_KEY||sessionKey(k)))current.push(k);}for(const k of current)try{storage.removeItem(k);}catch{}for(const[k,v]of snapshot)try{storage.setItem(k,v);}catch{}throw error;}
}
export function download(name:string,value:unknown){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(value,null,2)],{type:'application/json'}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);}

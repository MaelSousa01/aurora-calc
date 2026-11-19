import {DECISION_MODEL} from './battleState';
import type {ModalObservation} from './modalObservation';
import type {Board,ObservationRow} from './tactics';
import type {Action} from './tactics';
import {actionKey} from './sequenceActions';
export type PredictionClassification='enemy-policy'|'normal-rng'|'damage-model'|'effect-model'|'unsupported-mechanic'|'uncertain-observation'|'unexplored-branch';
export interface PredictionError {classification?:PredictionClassification;actor:string;field:string;predicted:unknown;observed:unknown;kind:'variation'|'unexpected-action'|'state';}
export interface BattleEvent {id:string;session:string;at:string;model:string;kind:'start'|'turn'|'correction'|'replacement'|'result'|'learning';data:unknown;}
const FALLBACK='rr-battle-audit-v1';
export function strategyReview(before:Board,after:Board,recommended:Action[],rows:ObservationRow[]){
 const actual=rows.filter(r=>r.side==='ally').map(r=>actionKey(r.action)).sort(),expected=recommended.map(actionKey).sort();
 const followedRecommendation=JSON.stringify(actual)===JSON.stringify(expected);
 const newKOs=Object.entries(after.units).filter(([key,u])=>key.startsWith('a-')&&u.hp<=0&&(before.units[key]?.hp??0)>0).map(([key])=>key);
 return {followedRecommendation,newKOs,requiresReview:followedRecommendation&&newKOs.length>0,
  note:'Un K.-O. après un conseil déclenche une revue ; il ne prouve pas à lui seul une erreur stratégique. Les aléas et erreurs de mécanique restent classés séparément.'};
}
export function predictionErrors(initial:ModalObservation|undefined,conditional:ModalObservation|undefined,rows:ObservationRow[],board:Board):PredictionError[]{
 const errors:PredictionError[]=[];
 for(const row of rows){const expected=initial?.actions.find(a=>a.actor===row.action.actor);
  if(row.side==='enemy'&&expected&&['kind','move','target','switchTo'].some(k=>(expected as unknown as Record<string,unknown>)[k]!==((row.action as unknown as Record<string,unknown>)[k]))){
   const support=initial?.responseSupport,possible=support?.actions.some(r=>r.probability>0&&actionKey(r.action)===actionKey(row.action));
   errors.push({actor:row.action.actor,field:'action',predicted:expected,observed:row.action,kind:possible?'variation':'unexpected-action',classification:possible?'normal-rng':support&&!support.complete?'unexplored-branch':'enemy-policy'});
  }
 }
 for(const [key,forecast] of Object.entries(conditional?.units??{})){
  const unit=board.units[key];if(!unit)continue;
  for(const field of ['hp','status','boosts','used','heldItem','lostItem','abilityOverride','originalAbility','flashFire','pp','substituteHP','sleepTurns','confusionTurns','tauntTurns','toxicTurns']){
   const before=field==='hp'?forecast.hp:(forecast.unit as unknown as Record<string,unknown>|undefined)?.[field],after=(unit as unknown as Record<string,unknown>)[field];
   if(JSON.stringify(before)!==JSON.stringify(after)){
    const support=conditional?.support,range=support?.units[key];
    const possible=field==='hp'?!!range&&typeof after==='number'&&range.hpValues.includes(after):range?.values[field]?.some(v=>JSON.stringify(v)===JSON.stringify(after));
    const unsupported=conditional?.uncertainties?.some(w=>/non résolu|non reconnu|couverture partielle/i.test(w));
    const classification:PredictionClassification=field==='hp'&&(unit.estimated||(unit.uncertainty??0)>0)?'uncertain-observation':unsupported?'unsupported-mechanic':possible?'normal-rng':!support?.complete?'unexplored-branch':field==='hp'?'damage-model':'effect-model';
    errors.push({actor:key,field,predicted:before,observed:after,kind:field==='hp'?'variation':'state',classification});
   }
  }
 }return errors;
}
function openJournal():Promise<IDBDatabase>{return new Promise((resolve,reject)=>{const request=indexedDB.open('radical-link-combats',1);request.onupgradeneeded=()=>{const db=request.result;if(!db.objectStoreNames.contains('events')){const store=db.createObjectStore('events',{keyPath:'id'});store.createIndex('session','session');}};request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);});}
export async function appendBattleEvent(session:string,kind:BattleEvent['kind'],data:unknown):Promise<BattleEvent>{
 const event:BattleEvent={id:crypto.randomUUID(),session,at:new Date().toISOString(),kind,model:DECISION_MODEL,data:structuredClone(data)};
 if(typeof indexedDB==='undefined'){const rows=JSON.parse(localStorage.getItem(FALLBACK)??'[]');rows.push(event);localStorage.setItem(FALLBACK,JSON.stringify(rows));return event;}
 const db=await openJournal();try{await new Promise<void>((resolve,reject)=>{const tx=db.transaction('events','readwrite');tx.objectStore('events').add(event);tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error??new Error('Journal non enregistré'));});}finally{db.close();}return event;
}
export async function readBattleEvents():Promise<BattleEvent[]>{
 if(typeof indexedDB==='undefined')return JSON.parse(localStorage.getItem(FALLBACK)??'[]');
 const db=await openJournal();try{return await new Promise((resolve,reject)=>{const request=db.transaction('events').objectStore('events').getAll();request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);});}finally{db.close();}
}

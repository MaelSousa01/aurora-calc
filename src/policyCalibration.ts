import {maximumHP} from './engine';
import type {BattleState} from './battleState';
import type {Action,Actor,ObservationRow} from './tactics';
import type {Weighted} from './chance';
import {effectiveActor} from './advancedState';
import {activeItem} from './battleEffects';
import {resolveMove} from './engine';
export interface PolicySample {id:string;context:string;action:string;}
const STORAGE='rr-policy-observations-v1';
let samples:PolicySample[]=[],signature='',activeSignature='',revision=0;
const sampleIndex=new Map<string,{total:number;actions:Map<string,number>}>();
export function loadPolicySamples():PolicySample[]{try{const rows=JSON.parse(localStorage.getItem(STORAGE)??'[]');return Array.isArray(rows)?rows.filter(r=>typeof r.id==='string'&&typeof r.context==='string'&&typeof r.action==='string'):[];}catch{return [];}}
export function installPolicySamples(rows:PolicySample[]){const next=JSON.stringify(rows);if(next!==signature){signature=next;samples=structuredClone(rows);sampleIndex.clear();for(const r of samples){let group=sampleIndex.get(r.context);if(!group){group={total:0,actions:new Map()};sampleIndex.set(r.context,group);}group.total++;group.actions.set(r.action,(group.actions.get(r.action)??0)+1);}const groups=new Map<string,number>();for(const r of rows)groups.set(r.context,(groups.get(r.context)??0)+1);const active=JSON.stringify(rows.filter(r=>(groups.get(r.context)??0)>=8));if(active!==activeSignature){activeSignature=active;revision++;}}return String(revision);}
export const calibrationSignature=()=>String(revision);
const build=(a:Actor)=>[a.mon.species,effectiveActor(a).mon.ability,activeItem(a),effectiveActor(a).mon.moves,a.mon.level,a.mon.nature,a.mon.ivs,a.mon.evs];
const situation=(a:Actor)=>[build(a),a.unit.status,a.unit.boosts,a.unit.choiceLock,Math.min(3,Math.floor(4*a.unit.hp/Math.max(1,maximumHP(a.mon)))),a.unit.hp===maximumHP(a.mon),a.unit.substituteHP,a.unit.turnsActive===0,a.unit.protectStreak,a.unit.perishTurns,a.unit.yawnTurns];
export function policyContext(s:BattleState,actor:Actor){
 return JSON.stringify([situation(actor),s.allies.map(situation),s.reserve.filter(a=>a.unit.hp>0).map(situation),s.conditions]);
}
export function observedActionKey(s:BattleState,a:Action){const actors=[...s.allies,...s.enemies,...s.bench,...s.reserve];return JSON.stringify([a.kind,resolveMove(a.move)??a.move,actors.find(x=>x.key===a.target)?.mon.species,actors.find(x=>x.key===a.switchTo)?.mon.species]);}
/** Shrink observations towards the reference policy. Eight matching observations
 * are required; even then feasible rare branches retain positive support. */
export function calibratedChoices(rows:Weighted<Action>[],s:BattleState,actor:Actor){
 if(samples.length<8||rows.length<2)return {rows,observations:0};
 const context=policyContext(s,actor),known=sampleIndex.get(context);
 if(!known||known.total<8||rows.length<2)return {rows,observations:0};
 const keys=rows.map(r=>observedActionKey(s,r.value)),counts=keys.map(k=>known.actions.get(k)??0);
 const raw=rows.map((r,i)=>32*r.probability+counts[i]/Math.max(1,keys.filter(k=>k===keys[i]).length));
 const total=raw.reduce((n,p)=>n+p,0);
 return {rows:rows.map((r,i)=>({...r,probability:.98*raw[i]/total+.02*r.probability})),observations:known.total};
}
export function recordPolicySamples(s:BattleState,rows:ObservationRow[],prefix:string){
 const previous=loadPolicySamples();
 for(const row of rows){if(row.side!=='enemy'||row.action.kind==='other'||row.after.hp<=0&&row.actionSource!=='manual')continue;const actor=s.enemies.find(a=>a.key===row.action.actor);if(!actor)continue;const id=prefix+'|'+actor.key;const value={id,context:policyContext(s,actor),action:observedActionKey(s,row.action)};const i=previous.findIndex(r=>r.id===id);if(i<0)previous.push(value);else previous[i]=value;}
 localStorage.setItem(STORAGE,JSON.stringify(previous));installPolicySamples(previous);
}
export function removePolicySamples(prefixes:string[]){const rows=loadPolicySamples().filter(r=>!prefixes.some(p=>r.id.startsWith(p+'|')));localStorage.setItem(STORAGE,JSON.stringify(rows));installPolicySamples(rows);}

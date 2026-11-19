import type {Actor,RecordTurn} from './tactics';
import {freshUnit} from './combat';
import {savedUnit} from './movePP';
import {maximumHP} from './engine';
import {policyContext,observedActionKey,loadPolicySamples,installPolicySamples,type PolicySample} from './policyCalibration';
export interface LearningApproval {at:string;selected:string[];realBattle:true;}
export function learningCandidates(turns:RecordTurn[]){return turns.flatMap((turn,index)=>turn.observations.flatMap((row,i)=>row.side==='enemy'&&row.action.kind!=='other'&&!(row.forced&&!row.forced.acted)?[{id:index+':'+i,turn:index+1,row,defaultSelected:row.actionSource==='manual'}]:[]));}
/** Reconstruct each PRE-turn context; never calibrate on the final board. */
export function approvedBattleSamples(session:string,turns:RecordTurn[],actors:Actor[],selected:string[]):PolicySample[]{
 const approved=new Set(selected);
 return learningCandidates(turns).filter(c=>approved.has(c.id)).flatMap(c=>{
  const t=turns[c.turn-1],before=t.before;
  const restored=actors.map(a=>({...a,unit:structuredClone(before.units[a.key]??(a.key.startsWith('a-')?savedUnit(a.mon):freshUnit(maximumHP(a.mon))))}));
  const allies=before.allies.map(key=>restored.find(a=>a.key===key)).filter((a):a is Actor=>!!a);
  const enemies=before.enemies.map(i=>restored.find(a=>a.key==='e-'+i)).filter((a):a is Actor=>!!a);
  const actor=enemies.find(a=>a.key===c.row.action.actor);if(!actor||actor.unit.hp<=0)return [];
  const state={allies,enemies,bench:restored.filter(a=>a.key.startsWith('a-')&&!before.allies.includes(a.key)&&a.unit.hp>0),reserve:restored.filter(a=>a.key.startsWith('e-')&&!enemies.some(e=>e.key===a.key)&&a.unit.hp>0),conditions:before.conditions};
  const action=c.row.pivotStayed?{...c.row.action,switchTo:undefined}:c.row.action;
  return [{id:session+'|'+t.at+'|'+actor.key,context:policyContext(state,actor),action:observedActionKey(state,action)}];
 });
}
export function commitBattleLearning(session:string,turns:RecordTurn[],actors:Actor[],selected:string[]){
 const rows=approvedBattleSamples(session,turns,actors,selected);
 const next=[...loadPolicySamples().filter(r=>!r.id.startsWith(session+'|')),...rows];
 // One write; replaying confirmation replaces the session rather than duplicating it.
 localStorage.setItem('rr-policy-observations-v1',JSON.stringify(next));installPolicySamples(next);return rows.length;
}

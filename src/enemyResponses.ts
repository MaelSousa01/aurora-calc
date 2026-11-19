import {sampleJointActions,actionKey} from './sequenceActions';
import type {Action,Actor} from './tactics';
/** Reserve an attack/stay line and the identified switches before filling the bounded sample. */
export function sampleEnemyResponses(lists:Action[][],limit:number,actors:Actor[],preferred:Action[]=[]){
 const cap=Math.max(1,limit),sample=sampleJointActions(lists,cap,actors);
 if(!sample.rows.length||!preferred.length||!sample.truncated)return sample;
 const key=(row:Action[])=>row.map(actionKey).join(';');
 const rows:Action[][]=[],seen=new Set<string>();
 const add=(row:Action[])=>{if(rows.length>=cap||new Set(row.flatMap(a=>a.switchTo?[a.switchTo]:[])).size!==row.filter(a=>a.switchTo).length)return;const k=key(row);if(!seen.has(k)){rows.push(row);seen.add(k);}};
 const baseline=sample.rows.find(row=>row.every(a=>a.kind!=='switch'))??lists.map(list=>list.find(a=>a.kind!=='switch')??list[0]);
 add(baseline);
 for(const action of preferred)add(baseline.map(a=>a.actor===action.actor?action:a));
 for(const row of sample.rows)add(row);
 return {...sample,rows};
}

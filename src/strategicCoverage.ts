import type {BattleState} from './battleState';
import type {Actor,Conditions} from './tactics';
import {aiDamage} from './aiDamage';
import {actsBefore} from './turnOrder';
import {damageState} from './combatMechanics';
import {remainingPP} from './movePP';
import {rrMoveData} from './rrMoveCatalog';
import {effectiveActor} from './advancedState';
const cache=new Map<string,number>();
const attacks=(a:Actor)=>effectiveActor(a).mon.moves.filter(m=>rrMoveData(m)?.category!=='Status'&&remainingPP(a,m)!==0);
/** Heuristic coverage of the ENTIRE remaining enemy party. It values the last
 * healthy answer to a later threat, using actual damage/speed thresholds rather
 * than a species list or an arbitrary reward for switching. Not a probability. */
function matchup(a:Actor,b:Actor,c:Conditions){
 const mine=attacks(a),theirs=attacks(b),key=JSON.stringify([damageState(a),damageState(b),mine,theirs,c]);
 const known=cache.get(key);if(known!==undefined)return known;
 const outgoing=mine.map(m=>({m,d:aiDamage(a,b,m,c)})).filter(r=>!r.d.calculationFailed&&r.d.min>0);
 const incoming=theirs.map(m=>({m,d:aiDamage(b,a,m,c)})).filter(r=>!r.d.calculationFailed).sort((x,y)=>y.d.criticalMax-x.d.criticalMax)[0];
 let value=0;
 for(const attack of outgoing){const first=actsBefore(a,b,attack.m,incoming?.m??'',c),hits=Math.ceil(b.unit.hp/attack.d.min),received=incoming?.d.criticalMax??0;
  const survive=received?Math.floor((a.unit.hp-1)/received):100;
  const win=hits<=survive+(first?1:0);
  value=Math.max(value,win?.7+.3*Math.min(1,a.unit.hp/Math.max(1,received*hits)):Math.min(.65,.4*survive/Math.max(1,hits)+.25*attack.d.min/Math.max(1,b.unit.hp)));
 }
 if(cache.size>=4096)cache.delete(cache.keys().next().value!);cache.set(key,value);return value;
}
export function strategicCoverage(s:BattleState){
 const own=[...s.allies,...s.bench].filter(a=>a.unit.hp>0),foes=[...s.enemies,...s.reserve].filter(a=>a.unit.hp>0);
 if(!foes.length)return 1;if(!own.length)return 0;
 const values=foes.map(f=>Math.max(0,...own.map(a=>matchup(a,f,s.conditions))));
 return .5*Math.min(...values)+.5*values.reduce((n,v)=>n+v,0)/values.length;
}

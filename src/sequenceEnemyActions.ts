import {scoreEnemy} from './aiPrediction';
import {actionKey} from './sequenceActions';
import {possibleActions,type Actor,type Conditions} from './tactics';
/** Keep overlapping decision intervals and unresolved actions; never use the player's chosen move. */
export function sequenceEnemyActions(enemy:Actor,allies:Actor[],enemies:Actor[],reserve:Actor[],conditions:Conditions,rngPolicy:'reference'|'adverse'='reference'){
 const raw=possibleActions(enemy,allies,enemies,reserve,true),decision=scoreEnemy(enemy,allies,enemies,conditions,reserve);
 const floor=Math.max(-Infinity,...decision.choices.map(c=>c.scoreMin));
 const repeatedProtection=(c:typeof decision.choices[number])=>rngPolicy==='reference'&&c.action.kind==='protect'&&(enemy.unit.protectStreak??0)>=2&&c.scoreMax<floor;
 const viable=new Set(decision.choices.filter(c=>!repeatedProtection(c)&&(c.unresolved||c.scoreMax>=floor)).map(c=>actionKey(c.action)));
 // Missing score coverage must not erase an otherwise legal action.
 const scored=new Set(decision.choices.map(c=>actionKey(c.action)));
 const actions=raw.filter(a=>!scored.has(actionKey(a))||viable.has(actionKey(a)));
 return {conditional:decision.choices.some(repeatedProtection),actions:actions.length?actions:raw,filtered:actions.length?raw.length-actions.length:0};
}

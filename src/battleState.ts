import type {Actor,Conditions} from './tactics';
export const DECISION_MODEL='rr41-expectimax-13-native-score-context';
export interface BattleState {allies:Actor[];enemies:Actor[];bench:Actor[];reserve:Actor[];conditions:Conditions;}
function stable(value:unknown):unknown{if(Array.isArray(value))return value.map(stable);if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).filter(([,v])=>v!==undefined).sort(([a],[b])=>a.localeCompare(b)).map(([k,v])=>[k,stable(k==='turnsActive'?Math.min(5,Number(v)):v)]));return value;}
const actorState=(a:Actor)=>[a.key,a.mon.species,a.mon.level,a.mon.nature,a.mon.ability,a.mon.item,a.mon.moves,a.mon.ivs,a.mon.evs,a.mon.stats,a.mon.currentStatus,a.unit];
/** Exact HP, PP, items, status and reserves: no HP bucketing at lethal thresholds. */
export function stateKey(s:BattleState){return JSON.stringify(stable([DECISION_MODEL,s.allies.map(actorState),s.enemies.map(actorState),s.bench.map(actorState),s.reserve.map(actorState),s.conditions]));}
/** Keep the previous sampling format for paired benchmarks across engine
 * revisions. Cache identities stay versioned, random seeds do not change just
 * because a release number changed. No HP/PP/state information is removed. */
export function chanceStateKey(s:BattleState){return JSON.stringify(stable(['rr41-expectimax-6',s.allies.map(actorState),s.enemies.map(actorState),s.bench.map(actorState),s.reserve.map(actorState),s.conditions]));}
export function positionKey(s:BattleState){return stateKey(s);}
export function hasLoss(s:BattleState){return [...s.allies,...s.bench].some(a=>a.unit.hp<=0);}
export function won(s:BattleState){return !hasLoss(s)&&[...s.enemies,...s.reserve].every(a=>a.unit.hp<=0);}
export function battleWon(s:BattleState){return [...s.enemies,...s.reserve].every(a=>a.unit.hp<=0)&&[...s.allies,...s.bench].some(a=>a.unit.hp>0);}
export function battleLost(s:BattleState){return [...s.allies,...s.bench].every(a=>a.unit.hp<=0);}
export function battleFinished(s:BattleState){return battleWon(s)||battleLost(s);}

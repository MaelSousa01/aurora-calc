import {compareSingleLeads,compareDoubleLeads} from './openingBattle';
import {rank,fieldFor,resolveMove,type Boss} from './engine';
import type {Mon} from './model';
import {rrMoveData} from './rrMoveCatalog';
export function leadCount(boss:Boss){return fieldFor(boss).gameType==='Doubles'?2:1;}
/** Assign distinct allies to the documented opening opponents. No full doubles simulation. */
export function openingPair<T>(candidates:T[],count:number,score:(candidate:T,enemy:number)=>number):T[]{
 if(count===1){return [...candidates].filter(c=>Number.isFinite(score(c,0))).sort((a,b)=>score(b,0)-score(a,0)).slice(0,1);}
 let pair:T[]=[],best=-Infinity;
 for(const a of candidates)for(const b of candidates){if(a===b)continue;const x=score(a,0),y=score(b,1);if(!Number.isFinite(x)||!Number.isFinite(y))continue;const value=x+y+Math.min(x,y)*.25;if(value>best){best=value;pair=[a,b];}}
 return pair;
}
/** Initial hints and the detailed opening comparison share the decision engine.
 * Collections larger than six receive an explicitly bounded candidate screen;
 * the user's selected six are always compared together. */
export function proposeLeads(mons:Mon[],boss:Boss,highest:number){
 const candidates=rank(mons.filter(m=>!m.egg&&m.currentHP!==0),boss,highest);
 const shortlist=candidates.slice(0,6),selected=shortlist.map(c=>c.mon);
 if(selected.length<leadCount(boss)||!boss.pokemon.length)return [];
 const comparison=leadCount(boss)===2?compareDoubleLeads(selected,boss,highest):compareSingleLeads(selected,boss,highest);
 return (comparison.pairs[0]?.ids??[]).map(id=>candidates.find(c=>c.mon.id===id)!).filter(Boolean);
}

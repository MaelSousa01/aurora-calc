import {matchup,fieldFor,type Boss,type Matchup} from './engine';
import type {Mon} from './model';
export interface CombatUnit {hp:number;status:string;used:boolean;boosts:Record<string,number>;estimated?:boolean;}
export const freshUnit=(hp:number):CombatUnit=>({hp,status:'',used:false,boosts:{}});
export function remainingHP(max:number,percent:number){return Math.max(0,Math.min(max,Math.round(max*Math.max(0,Math.min(100,percent))/100)));}
export function receivedHP(hp:number,damage:number){return Math.max(0,hp-Math.max(0,damage));}
export function liveMatch(mon:Mon,enemy:Mon,boss:Boss,a:CombatUnit,e:CombatUnit){return matchup({...mon,item:a.used?'':mon.item},{...enemy,item:e.used?'':enemy.item},fieldFor(boss),a.hp,e.hp,a.status,e.status,a.boosts,e.boosts);}
export function actionAdvice(m:Matchup,hp:number,enemyHP:number,trick=false){
 const attacks=m.out.filter(x=>!x.error&&!x.status&&x.max>0);
 const threats=m.incoming.filter(x=>!x.error&&!x.status);
 const priority=Math.max(-99,...threats.map(t=>t.priority));
 const ranked=attacks.map(move=>{const first=move.priority>priority||move.priority===priority&&(trick?m.speed<m.enemySpeed:m.speed>m.enemySpeed);const ko=move.min>=enemyHP&&!move.guard;const critical=Math.max(0,...threats.map(t=>t.criticalMax));return {move,first,ko,critical,score:(first&&ko?10000:0)+(critical<hp?1000:0)+Math.min(100,move.min/Math.max(1,enemyHP)*100)};}).sort((a,b)=>b.score-a.score);
 return ranked[0];
}

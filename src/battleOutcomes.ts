import {battleFinished,battleWon,hasLoss,type BattleState} from './battleState';
import {maximumHP} from './engine';
import type {VictoryEstimate} from './probabilisticTeam';
import {wilson} from './chance';
import type {TrialStop} from './trialDiagnostics';
export interface BattleTrialResult {stop?:TrialStop;partySize:number;valid:boolean;perfect:boolean;victory:boolean;finished:boolean;deaths:number;health:number;resources:number;turns:number;}
export function trialResult(s:BattleState,turns:number,valid=true):BattleTrialResult{
 const own=[...s.allies,...s.bench];
 return {partySize:own.length,valid,perfect:valid&&battleWon(s)&&!hasLoss(s),victory:valid&&battleWon(s),finished:valid&&battleFinished(s),deaths:own.filter(a=>a.unit.hp<=0).length,
  health:own.reduce((n,a)=>n+100*a.unit.hp/maximumHP(a.mon),0),resources:own.reduce((n,a)=>n+(a.unit.used||a.unit.lostItem?0:1)+Object.values(a.unit.pp??{}).reduce<number>((p,v)=>p+(typeof v==='number'?v:0),0)/100,0),turns};
}
export function addBattleOutcomes(base:VictoryEstimate,rows:BattleTrialResult[]):VictoryEstimate{
 const completedBattles=rows.filter(r=>r.finished).length,battleWins=rows.filter(r=>r.victory).length;
 const mean=(field:'deaths'|'health'|'resources'|'turns')=>rows.length?rows.reduce((n,r)=>n+r[field],0)/rows.length:0;
 return {...base,completedBattles,battleWins,battleLosses:completedBattles-battleWins,globalUnresolved:rows.length-completedBattles,
  battleWinEstimate:rows.length?battleWins/rows.length:null,battleWinInterval:[wilson(battleWins,rows.length)[0],wilson(battleWins+rows.length-completedBattles,rows.length)[1]],meanDeaths:mean('deaths'),meanDeathsUpper:rows.length?rows.reduce((n,r)=>n+(r.finished?r.deaths:r.partySize),0)/rows.length:0,meanHealth:mean('health'),meanResources:mean('resources'),meanTurns:mean('turns')};
}
/** Compare equally sampled openings lexicographically. Confidence bounds are
 * conservative for incomplete trajectories; they are not ROM guarantees. */
export function compareBattleEstimates(a:VictoryEstimate,b:VictoryEstimate){
 for(const delta of [a.interval[0]-b.interval[0],(a.battleWinEstimate??0)-(b.battleWinEstimate??0),(b.meanDeathsUpper??b.meanDeaths??0)-(a.meanDeathsUpper??a.meanDeaths??0),(a.meanHealth??0)-(b.meanHealth??0),(a.meanResources??0)-(b.meanResources??0),(b.meanTurns??0)-(a.meanTurns??0)])if(Math.abs(delta)>1e-10)return delta;
 return 0;
}

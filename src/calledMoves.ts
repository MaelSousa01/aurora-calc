import {statusRules} from './statusRules';
import {chargeMoves} from './effectRegistry';
import {calledMoves,forbiddenPool} from './advancedStatus';
import {resolveMove} from './engine';
import {rrMoveData,rrMoveNames,rrMoveFacts,nativeMoveKind} from './rrMoveCatalog';
import type {Action,Actor,Conditions} from './tactics';
const excluded=new Set(['Struggle','Chatter','Sketch','Mimic','Transform','Instruct','After You','Quash','Helping Hand','Follow Me','Rage Powder','Protect','Detect','Endure','Counter','Mirror Coat','Metal Burst','Belch','Celebrate','Hold Hands','Happy Hour','Revival Blessing','Destiny Bond','Focus Punch','Shell Trap','Bide','Sky Drop',...calledMoves]);
export function calledMoveOptions(source:Actor,target:Actor|undefined,name:string,all:Actor[],c:Conditions,pending:Action[]=[]):string[]{
 const valid=(moves:string[])=>[...new Set(moves.map(resolveMove).filter((m):m is string=>!!m&&!excluded.has(m)))];
 if(name==='Nature Power')return [c.terrain==='Electric'?'Thunderbolt':c.terrain==='Grassy'?'Energy Ball':c.terrain==='Misty'?'Moonblast':c.terrain==='Psychic'?'Psychic':'Tri Attack'];
 if(name==='Forbidden Spell')return [...forbiddenPool];
 if(name==='Sleep Talk')return source.unit.status==='slp'?valid(source.mon.moves).filter(m=>!statusRules(m).nosleeptalk&&!chargeMoves[m]):[];
 if(name==='Assist')return valid(all.filter(a=>a.key!==source.key&&a.key.startsWith('a-')===source.key.startsWith('a-')).flatMap(a=>a.mon.moves)).filter(m=>!statusRules(m).noassist);
 if(name==='Metronome')return valid(rrMoveNames.filter(m=>!!rrMoveData(m)&&!!rrMoveFacts(m)&&nativeMoveKind(rrMoveFacts(m)!.ID)==='ordinary'&&statusRules(m).metronome));
 if(name==='Mirror Move')return valid(target?.unit.lastMove?[target.unit.lastMove]:[]);
 if(name==='Copycat')return valid(c.lastMove?[c.lastMove]:[]);
 if(name==='Me First'){const move=pending.find(a=>a.actor===target?.key&&a.kind==='attack')?.move;return valid(move?[move]:[]);}
 return [];
}
export function randomStatusOptions(name:string){return name==='Acupressure'?['atk','def','spa','spd','spe','acc','eva']:[];}

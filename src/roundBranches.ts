import {forcedMoves} from './effectRegistry';
import {calledMoves} from './advancedStatus';
import {calledMoveOptions,randomStatusOptions} from './calledMoves';
import {battleTypes} from './advancedState';
import {rrMoveData} from './rrMoveCatalog';
import dex from './data/types.json';
import {simulateRound,type Action,type Actor,type Conditions,type Outcome,type TransitionChoices} from './tactics';
/** Forced replacements are scenarios, never a freely chosen player action. */
export function simulateRoundBranches(allies:Actor[],enemies:Actor[],bench:Actor[],c:Conditions,actions:Action[],response:Action[],miss=false,favorable=false,limit=24,damageRoll?:TransitionChoices['damageRoll']):Outcome[]{
 let choices:TransitionChoices[]=[{damageRoll}],truncated=false;
 for(const a of [...actions,...response])if(forcedMoves.has(a.move)){
  const side=a.target?.startsWith('a-')??!a.actor.startsWith('a-'),active=side?allies:enemies;
  const targets=bench.filter(b=>b.key.startsWith('a-')===side&&b.unit.hp>0&&!active.some(x=>x.key===b.key));
  if(targets.length){const next=choices.flatMap(choice=>targets.map(b=>({...choice,forced:{...choice.forced,[a.actor]:b.key}})));if(next.length>limit)truncated=true;choices=next.slice(0,limit);}
 }
 const all=[...allies,...enemies,...bench];
 for(const action of [...actions,...response]){
  const actor=all.find(a=>a.key===action.actor);if(!actor)continue;const target=all.find(a=>a.key===action.target)??(actor.key.startsWith('a-')?enemies:allies)[0];
  const options=calledMoves.has(action.move)?calledMoveOptions(actor,target,action.move,all,c,[...actions,...response]):randomStatusOptions(action.move).filter(s=>(actor.unit.boosts[s]??0)<6);
  if(options.length){const field=calledMoves.has(action.move)?'called':'randomStat';const next=choices.flatMap(choice=>options.map(option=>({...choice,[field]:{...choice[field],[actor.key]:option}})));if(next.length>limit)truncated=true;choices=next.slice(0,limit);}
  if(action.move==='Conversion 2'){
   const attack=actor.unit.lastReceivedType??rrMoveData(target?.unit.lastMove??'')?.type;
   const types=Object.keys(dex.matchup).filter(t=>!battleTypes(actor).includes(t)&&attack&&((dex.matchup as Record<string,Record<string,number>>)[attack]?.[t]??1)<1);
   if(types.length){const next=choices.flatMap(choice=>types.map(type=>({...choice,randomType:{...choice.randomType,[actor.key]:type}})));if(next.length>limit)truncated=true;choices=next.slice(0,limit);}
  }
 }
 return choices.map(choice=>{const out=simulateRound(allies,enemies,bench,c,actions,response,miss,favorable,choice);if(truncated)out.warnings.push('Résultats aléatoires / remplacements forcés : limite de branches atteinte, couverture partielle.');return out;});
}

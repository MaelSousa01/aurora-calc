import type {Mon} from './model';
import {fighter,type Fighter} from './duel';
/** A persisted simulation is only reusable for the import it was built from.
 * Identity alone does not detect changed moves, held item, ability, level or HP. */
export function importedCalculatorFighter(saved:Fighter|null,mons:Mon[],previousRevision:string|undefined,currentRevision:string){
 if(!saved)return null;
 const current=mons.find(m=>m.id===saved.mon.id);
 if(previousRevision===currentRevision&&current)return saved;
 const mon=current??mons[0];
 return mon?fighter(mon):null;
}

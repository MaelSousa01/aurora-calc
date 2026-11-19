import {buildPokemon} from './engine';
import type {TurnForecast} from './turnForecast';
import {startObservation} from './switchObservation';
import {isPivotMove} from './effectRegistry';
import type {Action,Actor,ObservationRow} from './tactics';
/** Fill only untouched action fields; observed HP/status/item data always wins. */
export function prefillEnemyActions(rows:ObservationRow[],response:Action[],pool:Actor[]=[]):ObservationRow[]{return rows.map(row=>{if(row.forced||row.side!=='enemy'||row.action.move||row.actionSource==='manual')return row;const action=response.find(a=>a.actor===row.action.actor);if(action&&(action.kind==='switch'||isPivotMove(action.move))){const actor=pool.find(a=>a.key===row.action.actor);if(!actor||!pool.some(a=>a.key===action.switchTo))return row;return {...startObservation(actor,row.slot,row.side,action,pool),actionSource:'forecast'};}return action&&action.kind!=='other'?{...row,action:{...action},actionSource:'forecast'}:row;});}

/** Prefill one normal max-enemy/min-ally scenario; never replace an observation. */
export function prefillObservedHP(rows:ObservationRow[],forecast:TurnForecast|undefined,pool:Actor[]):ObservationRow[]{
 const data=forecast?.observation;if(!data)return rows;
 return rows.map(row=>{
  if(row.hpSource||row.forced||row.actionSource==='manual'||row.effectsEdited?.includes('hp'))return row;
  const expected=data.actions.find(a=>a.actor===row.action.actor);if(!expected||['kind','move','target','switchTo','result'].some(k=>(expected as unknown as Record<string,unknown>)[k]!==((row.action as unknown as Record<string,unknown>)[k])))return row;
  const key=(row.action.kind==='switch'||isPivotMove(row.action.move)&&!row.pivotStayed)?row.action.switchTo:row.action.actor;
  const actor=pool.find(a=>a.key===key),predicted=key?data.units[key]:undefined;if(!actor||!predicted)return row;
  const hp=Math.max(0,Math.min(buildPokemon(actor.mon).maxHP(),predicted.hp));
  return {...row,hpSource:'forecast',after:{...row.after,hp},...(row.side==='enemy'?{percent:Math.round(hp/buildPokemon(actor.mon).maxHP()*100)}:{})};
 });
}

/** Fill every predicted state field independently; explicit corrections remain authoritative. */
export function prefillObservedState(rows:ObservationRow[],forecast:TurnForecast|undefined,pool:Actor[]):ObservationRow[]{
 const data=forecast?.observation;if(!data)return rows;
 const matches=(row:ObservationRow)=>{const expected=data.actions.find(a=>a.actor===row.action.actor);return !!expected&&!row.forced&&['kind','move','target','switchTo','result'].every(k=>(expected as unknown as Record<string,unknown>)[k]===(row.action as unknown as Record<string,unknown>)[k]);};
 // A shared prediction cannot be applied to observations describing a different joint turn.
 if(rows.some(r=>!matches(r)))return rows;
 return rows.map(row=>{
  const key=(row.action.kind==='switch'||isPivotMove(row.action.move)&&!row.pivotStayed)?row.action.switchTo:row.action.actor;
  const actor=pool.find(a=>a.key===key),predicted=key?data.units[key]:undefined;if(!actor||!predicted)return row;
  const after=structuredClone(row.after),edited=new Set(row.effectsEdited??[]),fields:string[]=[];
  if(predicted.unit)for(const field of new Set([...Object.keys(after),...Object.keys(predicted.unit)])){
   if(['hp','estimated','uncertainty'].includes(field)||edited.has(field))continue;
   (after as unknown as Record<string,unknown>)[field]=structuredClone((predicted.unit as unknown as Record<string,unknown>)[field]);fields.push(field);
  }
  const manualHP=row.hpSource==='manual'||edited.has('hp');
  if(!manualHP)after.hp=Math.max(0,Math.min(buildPokemon(actor.mon).maxHP(),predicted.hp));
  return {...row,after,forecastFields:fields,...(!manualHP?{hpSource:'forecast' as const,...(row.side==='enemy'?{percent:Math.round(after.hp/buildPokemon(actor.mon).maxHP()*100)}:{})}:{})};
 });
}

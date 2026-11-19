import {isPivotMove} from './effectRegistry';
import {buildPokemon} from './engine';
import type {Action,Actor,ObservationRow,Unit} from './tactics';
function state(actor:Actor,entering:boolean):Unit{return {...structuredClone(actor.unit),...(entering?{movesUsed:[],charging:undefined,confusionTurns:0,recharge:0,yawnTurns:0,perishTurns:undefined,encoreTurns:0,disableTurns:0,torment:false,ingrain:false,curse:false,nightmare:false,trapped:false,boosts:{},substituteHP:0,destinyBond:false,lastMove:'',choiceLock:'',protectedLast:false,tauntTurns:0,seedSource:'',toxicTurns:1}:{recharge:0,yawnTurns:Math.max(0,(actor.unit.yawnTurns??0)-1),perishTurns:actor.unit.perishTurns===undefined?undefined:Math.max(0,actor.unit.perishTurns-1),encoreTurns:Math.max(0,(actor.unit.encoreTurns??0)-1),disableTurns:Math.max(0,(actor.unit.disableTurns??0)-1),confusionTurns:Math.max(0,(actor.unit.confusionTurns??0)-1),toxicTurns:actor.unit.status==='tox'?Math.min(15,(actor.unit.toxicTurns??1)+1):1})};}
export function startObservation(actor:Actor,slot:number,side:'ally'|'enemy',action:Action,pool:Actor[]):ObservationRow{
 const entrant=(action.kind==='switch'||isPivotMove(action.move))?pool.find(a=>a.key===action.switchTo):undefined,target=entrant??actor;
 const after=state(target,!!entrant);if(action.kind!=='switch'&&action.kind!=='other')after.destinyBond=action.move==='Destiny Bond'&&actor.unit.lastMove!=='Destiny Bond';
 return {slot,side,action:{...action},after,...(side==='enemy'?{percent:Math.round(target.unit.hp/buildPokemon(target.mon).maxHP()*100)}:{})};
}
export function selectEntrant(row:ObservationRow,actor:Actor,key:string,pool:Actor[]):ObservationRow{
 const entrant=pool.find(a=>a.key===key);if(!entrant||entrant.unit.hp<=0||entrant.key===actor.key)throw new Error('Choisissez un entrant vivant distinct du sortant.');
 if((row.action.kind==='switch'||isPivotMove(row.action.move))&&row.action.switchTo===key)return row;
 return {...row,hpSource:undefined,forecastFields:undefined,pivotStayed:false,actionSource:'manual',action:isPivotMove(row.action.move)?{...row.action,switchTo:key}:{actor:actor.key,kind:'switch',move:'Switch',switchTo:key},effectsEdited:undefined,after:state(entrant,true),...(row.side==='enemy'?{percent:Math.round(entrant.unit.hp/buildPokemon(entrant.mon).maxHP()*100)}:{})};
}
export function leaveSwitchDraft(row:ObservationRow,actor:Actor):Unit{return (row.action.kind==='switch'||!!row.action.switchTo)?state(actor,false):row.after;}

/** A forced arrival is an observation, independent of the outgoing Pokémon's action. */
export function toggleForced(row:ObservationRow,actor:Actor,enabled:boolean):ObservationRow{
 if(enabled===!!row.forced)return row;
 if(enabled)return {...row,actionSource:'manual',forced:{outgoing:structuredClone(row.action.switchTo?actor.unit:row.after),acted:row.action.kind!=='other'&&row.action.kind!=='switch'},action:row.action.kind==='switch'?{actor:actor.key,kind:'other',move:'Autre / aucun changement'}:{...row.action,switchTo:undefined},after:state(actor,false),effectsEdited:undefined};
 return {...row,forced:undefined,after:structuredClone(row.forced!.outgoing),effectsEdited:undefined,...(row.side==='enemy'?{percent:Math.round(row.forced!.outgoing.hp/buildPokemon(actor.mon).maxHP()*100)}:{})};
}
export function selectForcedEntrant(row:ObservationRow,actor:Actor,key:string,pool:Actor[]):ObservationRow{
 const entrant=pool.find(a=>a.key===key);if(!row.forced||!entrant||entrant.unit.hp<=0||key===actor.key)throw new Error('Choisissez un entrant vivant distinct du sortant.');
 if(row.forced.to===key)return row;
 return {...row,forced:{...row.forced,to:key},after:state(entrant,true),effectsEdited:undefined,...(row.side==='enemy'?{percent:Math.round(entrant.unit.hp/buildPokemon(entrant.mon).maxHP()*100)}:{})};
}

export function observationReady(row:ObservationRow):boolean{
 if(row.forced)return !!row.forced.to&&(!row.forced.acted||!!row.action.move&&row.action.kind!=='other'&&row.action.kind!=='switch');
 return !!row.action.move&&(!(row.action.kind==='switch'||isPivotMove(row.action.move)&&!row.pivotStayed)||!!row.action.switchTo);
}

export function setPivotStayed(row:ObservationRow,actor:Actor,stayed:boolean):ObservationRow{
 return {...row,pivotStayed:stayed,actionSource:'manual',action:{...row.action,switchTo:undefined},after:state(actor,false),effectsEdited:undefined,...(row.side==='enemy'?{percent:Math.round(actor.unit.hp/buildPokemon(actor.mon).maxHP()*100)}:{})};
}

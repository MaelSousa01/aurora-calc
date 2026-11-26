import {rrMoveFacts} from './rrMoveCatalog';
import {resolveMove} from './engine';
import {buildPokemon} from './engine';
import type {Actor,Conditions} from './tactics';
export interface AdvancedUnit {
 lastConsumedItem?:string;lostItem?:boolean;movesPermanent?:boolean;abilityOverride?:string;originalAbility?:string;typesOverride?:string[];statsOverride?:Record<string,number>;movesOverride?:string[];originalMoves?:string[];copiedPP?:Record<string,number|null>;transformed?:boolean;appearance?:string;
 focusEnergy?:number;laserFocus?:number;lockOn?:{target:string;turns:number};identified?:boolean;miracleEye?:boolean;attractedTo?:string;stockpileBoosts?:{def:number;spd:number};stockpile?:number;chargeElectric?:number;magicCoat?:boolean;snatching?:boolean;imprison?:boolean;grudge?:boolean;aquaRing?:boolean;healBlock?:number;embargo?:number;magnetRise?:number;telekinesis?:number;powder?:boolean;tarShot?:boolean;octolock?:string;electrified?:boolean;itemSuppressed?:boolean;lastReceivedType?:string;powerTrick?:boolean;gender?:'M'|'F'|'N';
}
export function battleTypes(a:Actor):string[]{return a.unit.typesOverride??buildPokemon(a.mon).types;}
export function isGrounded(a:Actor,c?:Conditions){const item=a.unit.used||a.unit.itemSuppressed||a.unit.embargo||a.mon.ability==='Klutz'?'':a.unit.heldItem??a.mon.item;return !!c?.gravityTurns||!!a.unit.ingrain||item==='Iron Ball'||!battleTypes(a).includes('Flying')&&a.mon.ability!=='Levitate'&&!(a.unit.magnetRise||a.unit.telekinesis)&&item!=='Air Balloon';}
export function materialize(a:Actor){if(a.unit.abilityOverride!==undefined){a.unit.originalAbility??=a.mon.ability;a.mon.ability=a.unit.abilityOverride;}if(a.unit.movesOverride){a.unit.originalMoves??=[...a.mon.moves];a.mon.moves=[...a.unit.movesOverride];}}
export function clearAdvanced(a:Actor){const permanent=a.unit.movesPermanent?a.unit.movesOverride:undefined;if(a.unit.originalAbility!==undefined)a.mon.ability=a.unit.originalAbility;if(a.unit.originalMoves)a.mon.moves=[...a.unit.originalMoves];if(a.unit.copiedPP)a.unit.pp={...a.unit.copiedPP};
 for(const key of ['abilityOverride','originalAbility','typesOverride','statsOverride','movesOverride','originalMoves','copiedPP','transformed','appearance','focusEnergy','laserFocus','lockOn','identified','miracleEye','attractedTo','stockpile','stockpileBoosts','chargeElectric','magicCoat','snatching','imprison','grudge','aquaRing','healBlock','embargo','magnetRise','telekinesis','powder','tarShot','octolock','electrified','itemSuppressed','lastReceivedType','powerTrick'] as const)delete a.unit[key];
 if(permanent){a.unit.movesOverride=[...permanent];a.mon.moves=[...permanent];}
}
/** Confusion is a typeless 40-power physical self-hit: no STAB, item/contact or critical trigger. */
export function confusionDamage(a:Actor,maxRoll=true){const p=buildPokemon(a.mon),stage=(s:string)=>{const n=a.unit.boosts[s]??0;return n>=0?(2+n)/2:2/(2-n);};
 const atk=(a.unit.statsOverride?.atk??p.rawStats.atk)*stage('atk'),def=(a.unit.statsOverride?.def??p.rawStats.def)*stage('def');
 const base=Math.floor(Math.floor(Math.floor(2*a.mon.level/5+2)*40*Math.max(1,atk)/Math.max(1,def))/50)+2;
 return Math.max(1,Math.floor(base*(maxRoll?1:.85)));
}

export function receiveHealingWish(a:Actor,c:Conditions,slot:number){const g=a.key.startsWith('a-')?c.allies:c.enemies;const wish=g.healingWish?.find(w=>w.slot===slot);if(!wish||a.unit.hp<=0)return;if(a.unit.hp===buildPokemon(a.mon).maxHP()&&!a.unit.status&&!wish.lunar)return;a.unit.hp=buildPokemon(a.mon).maxHP();a.unit.status='';a.unit.sleepTurns=0;if(wish.lunar){a.unit.pp??={};a.mon.moves.forEach((move,i)=>{a.unit.pp![resolveMove(move)??move]=a.mon.movePPMax?.[i]??rrMoveFacts(move)?.pp??null;});}g.healingWish=g.healingWish?.filter(w=>w!==wish);}

export function effectiveActor(a:Actor):Actor{return {...a,mon:{...a.mon,moves:a.unit.movesOverride??a.mon.moves,ability:a.unit.abilityOverride??a.mon.ability}};}

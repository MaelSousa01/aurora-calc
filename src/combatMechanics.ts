import {maximumHP} from './engine';
import {battleTypes} from './advancedState';
import {phaseMultiplier} from './effectRegistry';
import {rrMoveData,createRRMove} from './rrMoveCatalog';
import * as rr from 'rr-damage-calc';
import {GEN,buildPokemon,resolveMove,speed} from './engine';
import {activeItem,afterDamage,tacticalPokemon,changeStage} from './battleEffects';
import type {Actor} from './tactics';
const gen=rr.Generations.get(GEN);
export interface MechanicsMove {name:string;category:string;type:string;basePower:number;priority?:number;critRatio?:number;multihit?:number|[number,number];multiaccuracy?:boolean;flags?:Record<string,boolean>;target?:string;willCrit?:boolean;makesContact?:boolean;isSound?:boolean;isPunch?:boolean;breaksProtect?:boolean;}
export const mechanicsMove=(name:string)=>rrMoveData(name) as unknown as MechanicsMove|undefined;
export function hitCount(source:Actor,name:string,adverse:boolean,double:boolean){const m=mechanicsMove(name);if(!m)return 1;if(Array.isArray(m.multihit)){if(source.mon.ability==='Skill Link')return m.multihit[1];return adverse?m.multihit[1]:activeItem(source)==='Loaded Dice'?Math.max(m.multihit[0],m.multihit[1]-1):m.multihit[0];}if(m.multihit)return m.multiaccuracy&&!adverse&&source.mon.ability!=='Skill Link'?1:m.multihit;if(source.mon.ability==='Parental Bond'&&!(double&&['allAdjacent','allAdjacentFoes'].includes(m.target??'')))return 2;return 1;}
export function bypassesSubstitute(source:Actor,name:string){const m=mechanicsMove(name);return source.mon.ability==='Infiltrator'||!!m?.isSound||!!m?.flags?.sound;}
const resistBerries=new Set(['Occa Berry','Passho Berry','Wacan Berry','Rindo Berry','Yache Berry','Chople Berry','Kebia Berry','Shuca Berry','Coba Berry','Payapa Berry','Tanga Berry','Charti Berry','Kasib Berry','Haban Berry','Colbur Berry','Babiri Berry','Roseli Berry','Chilan Berry']);
interface HitRange {rolls:number[];min:number;max:number;type:string;category:string;consumedBerry?:string;}
const hitCache=new Map<string,HitRange>();let hitCacheHits=0;
export function hitCacheInfo(){return {size:hitCache.size,hits:hitCacheHits};}
export const damageState=(a:Actor,hp:unknown=a.unit.hp)=>[a.mon.species,a.mon.level,a.mon.nature,a.mon.ability,a.mon.ivs,a.mon.evs,a.mon.stats,activeItem(a),hp,a.unit.status,a.unit.boosts,a.unit.flashFire,a.unit.substituteHP,a.unit.berryBlocked,a.unit.charging,a.unit.typesOverride,a.unit.statsOverride,a.unit.abilityOverride,a.unit.chargeElectric,a.unit.tarShot,a.unit.identified,a.unit.miracleEye,a.unit.laserFocus,a.unit.focusEnergy,a.unit.magnetRise,a.unit.telekinesis,a.unit.stockpile];
// These ordinary moves have no HP-dependent base power. Keep exact HP for every
// other move; HP thresholds relevant to abilities and guards remain in the key.
const fixedPowerCache=new Set(['Tackle','Psybeam','Electroweb','Thunder Punch','Bite','Snarl','Mud Shot','Ancient Power','Incinerate','Headbutt','Rock Tomb','Struggle Bug','Constrict','Quick Attack','Nuzzle','Fake Out','First Impression','Aurora Beam','Absorb','Bubble','Razor Leaf','Sucker Punch','Pluck','Ominous Wind','Last Resort','Dragon Rage','U-turn','Iron Head','Spark','Flame Wheel','Aerial Ace','Water Pulse','Wing Attack','Bullet Punch','Rock Smash','Bug Bite','Leech Life','Drain Punch','Mach Punch','Ice Punch','Thunderbolt','Body Slam','Rock Slide','Double Kick']);
const hpPhase=(a:Actor)=>{const max=maximumHP(a.mon);return [a.unit.hp===max,a.unit.hp*2<=max,a.unit.hp*3<=max,a.unit.hp*4<=max];};
/** Cache only raw fixed-power ranges across known HP phases. Exact HP remains
 * in state identities and all KO/AI thresholds are recomputed by the caller. */
export function rangeCacheHP(a:Actor,move:string){return fixedPowerCache.has(resolveMove(move)??move)?hpPhase(a):a.unit.hp;}
export function singleHitRange(source:Actor,target:Actor,name:string,field:rr.FieldOptions,index:number,critical:boolean,modifiers:{power?:number;ion?:boolean;mudSport?:boolean;waterSport?:boolean;lucky?:boolean;future?:boolean}={}){
 const resolved=resolveMove(name);if(!resolved)throw new Error(`Attaque non reconnue : ${name}`);
 const cacheKey=JSON.stringify([damageState(source,fixedPowerCache.has(resolved)?hpPhase(source):source.unit.hp),damageState(target,fixedPowerCache.has(resolved)?hpPhase(target):target.unit.hp),resolved,field,index,critical,modifiers]);const cached=hitCache.get(cacheKey);if(cached){hitCacheHits++;return cached;}
 const meta=mechanicsMove(name)!,p=tacticalPokemon(source);let targetTypes=battleTypes(target);if(target.unit.identified&&['Normal','Fighting'].includes(meta.type))targetTypes=targetTypes.filter(t=>t!=='Ghost');if(target.unit.miracleEye&&meta.type==='Psychic')targetTypes=targetTypes.filter(t=>t!=='Dark');const q=tacticalPokemon({...target,unit:{...target.unit,typesOverride:targetTypes.length?targetTypes:['???']}});
 if(target.unit.berryBlocked&&resistBerries.has(activeItem(target)))q.item='Berry Juice';
 if((target.unit.substituteHP??0)>0&&!bypassesSubstitute(source,name)&&resistBerries.has(activeItem(target)))q.item='';
 if(source.mon.ability==='Parental Bond')p.ability=!meta.multihit&&index>1?'Parental Bond (Child)':'';
 const overrides:Record<string,unknown>={multihit:1,multiaccuracy:false};const phase=phaseMultiplier(resolved,target.unit.charging?.invulnerable);if(phase>1)overrides.basePower=meta.basePower*phase;
 if(['Triple Axel','Triple Kick'].includes(resolved)){overrides.name=resolved+' — frappe';overrides.basePower=20*index;}
 if(target.unit.magnetRise||target.unit.telekinesis){if(!((field as unknown as {isGravity?:boolean}).isGravity))q.ability='Levitate';}
 let type=source.unit.electrified||modifiers.ion&&meta.type==='Normal'?'Electric':meta.type;overrides.type=type;if(type==='Ground'&&(target.unit.magnetRise||target.unit.telekinesis)&&!(field as unknown as {isGravity?:boolean}).isGravity&&resolved!=='Thousand Arrows')return {rolls:[0],min:0,max:0,type,category:meta.category};if(resolved==='Spit Up'){if(!source.unit.stockpile)return {rolls:[0],min:0,max:0,type,category:meta.category};overrides.basePower=100*source.unit.stockpile;}const factor=(modifiers.power??1)*(type==='Electric'&&source.unit.chargeElectric?2:1)*(type==='Electric'&&modifiers.mudSport?1/3:1)*(type==='Fire'&&modifiers.waterSport?1/3:1);if(meta.basePower>1&&factor!==1)overrides.basePower=Math.max(1,Math.floor(Number(overrides.basePower??meta.basePower)*factor));
 const critStage=(source.unit.focusEnergy??0)+Math.max(0,(meta.critRatio??1)-1)+(activeItem(source)==='Scope Lens'||activeItem(source)==='Razor Claw'?1:0)+(source.mon.ability==='Super Luck'?1:0);const forcedCrit=!!source.unit.laserFocus||critStage>=3;
 const move=createRRMove(resolved,{hits:1,isCrit:!modifiers.lucky&&(critical||forcedCrit||!!meta.willCrit),overrides});
 const result=rr.calculate(GEN,p,q,move,new rr.Field(field));const actual=result as unknown as {move?:{type:string;category:string};rawDesc:{defenderItem?:string}};
 let [min,max]=result.range();const raw=(result as unknown as {damage:number|number[]|number[][]}).damage;let rolls=typeof raw==='number'?[raw]:Array.isArray(raw)?raw.flat():[min];if(target.unit.tarShot&&type==='Fire'){min*=2;max*=2;rolls=rolls.map(n=>n*2);}const value={rolls,min,max,type:actual.move?.type??meta.type,category:actual.move?.category??meta.category,consumedBerry:actual.rawDesc.defenderItem?.endsWith('Berry')?actual.rawDesc.defenderItem:undefined};if(hitCache.size>=12000)hitCache.delete(hitCache.keys().next().value!);hitCache.set(cacheKey,value);return value;
}
export interface Strike {damage:number;substituteDamage:number;guarded:boolean;}
/** Apply one hit, discarding overflow through Substitute. Items may trigger between hits. */
export function applyStrike(source:Actor,target:Actor,name:string,n:number,type:string,category:string,berry?:string,stochastic=false):Strike{
 if(target.unit.hp<=0)return {damage:0,substituteDamage:0,guarded:false};
 if(n>0&&(target.unit.substituteHP??0)>0&&!bypassesSubstitute(source,name)){const dealt=Math.min(n,target.unit.substituteHP!);target.unit.substituteHP=Math.max(0,target.unit.substituteHP!-n);if(!stochastic&&name==='Power-Up Punch')changeStage(source,'atk',1,false);if(!stochastic&&['Flame Charge','Rapid Spin'].includes(name))changeStage(source,'spe',1,false);return {damage:0,substituteDamage:dealt,guarded:false};}
 const max=maximumHP(target.mon);const sturdy=target.mon.ability==='Sturdy'&&!['Mold Breaker','Teravolt','Turboblaze'].includes(source.mon.ability),sash=activeItem(target)==='Focus Sash';
 const guarded=n>=target.unit.hp&&(target.unit.enduring||target.unit.hp===max&&(sturdy||sash));
 const dealt=Math.min(target.unit.hp,guarded?Math.max(0,target.unit.hp-1):Math.max(0,n));target.unit.hp-=dealt;
 const heldBefore=activeItem(target);afterDamage(source,target,name,dealt,guarded&&!target.unit.enduring,type,berry,stochastic);
 const meta=mechanicsMove(name),contact=!!meta?.makesContact||!!meta?.flags?.contact;
 const noContact=source.mon.ability==='Long Reach'||activeItem(source)==='Protective Pads'||activeItem(source)==='Punching Glove'&&(!!meta?.flags?.punch||!!meta?.isPunch);
 if(dealt>0&&contact&&!noContact&&source.mon.ability!=='Magic Guard'){let n=0;if(heldBefore==='Rocky Helmet')n+=Math.max(1,Math.floor(maximumHP(source.mon)/6));if(['Rough Skin','Iron Barbs'].includes(target.mon.ability))n+=Math.max(1,Math.floor(maximumHP(source.mon)/8));source.unit.hp=Math.max(0,source.unit.hp-n);}

 if(dealt>0)target.unit.lastReceivedType=type;if(target.unit.hp<=0&&target.unit.grudge&&target.key.startsWith('a-')!==source.key.startsWith('a-')){source.unit.pp??={};source.unit.pp[resolveMove(name)??name]=0;}
 if(target.unit.hp<=0&&target.unit.destinyBond&&source.key.startsWith('a-')!==target.key.startsWith('a-'))source.unit.hp=0;
 return {damage:dealt,substituteDamage:0,guarded};
}
export interface ReceivedHit {source:string;damage:number;category:string;}
export function retaliation(name:string,hits:ReceivedHit[],foes:Actor[],source?:Actor):{target:Actor;damage:number}|undefined{
 const expected=name==='Counter'?'Physical':name==='Mirror Coat'?'Special':null;
 const hit=[...hits].reverse().find(h=>h.damage>=0&&(!expected||h.category===expected));if(!hit)return;
 const target=foes.find(a=>a.key===hit.source&&a.unit.hp>0);if(!target)return;
 const types=buildPokemon(target.mon).types;if(name==='Counter'&&types.includes('Ghost')&&source?.mon.ability!=='Scrappy'||name==='Mirror Coat'&&types.includes('Dark'))return;
 return {target,damage:Math.max(1,Math.floor(hit.damage*(name==='Metal Burst'?1.5:2)))};
}
export interface Redirect {key:string;powder:boolean;}
export function redirectedTarget(source:Actor,chosen:Actor,name:string,all:Actor[],redirects:Redirect[]):Actor{
 const move=mechanicsMove(name);if(!move||['allAdjacent','allAdjacentFoes','all','self','allies','allySide'].includes(move.target??'')||['Stalwart','Propeller Tail'].includes(source.mon.ability)||name==='Snipe Shot')return chosen;
 const opponents=source.key.startsWith('a-')!==chosen.key.startsWith('a-');
 if(opponents)for(const redirect of [...redirects].reverse()){const target=all.find(a=>a.key===redirect.key&&a.unit.hp>0);if(!target||target.key.startsWith('a-')!==chosen.key.startsWith('a-'))continue;if(redirect.powder&&(buildPokemon(source.mon).types.includes('Grass')||source.mon.ability==='Overcoat'||activeItem(source)==='Safety Goggles'))continue;return target;}
 if(['Mold Breaker','Teravolt','Turboblaze'].includes(source.mon.ability))return chosen;
 const ability=move.type==='Water'?'Storm Drain':move.type==='Electric'?'Lightning Rod':'';if(!ability)return chosen;
 const candidates=all.filter(a=>a.unit.hp>0&&a.key!==source.key&&a.mon.ability===ability).sort((a,b)=>speed(tacticalPokemon(b),{})-speed(tacticalPokemon(a),{})||Number(a.key.startsWith('a-'))-Number(b.key.startsWith('a-')));return candidates[0]??chosen;
}

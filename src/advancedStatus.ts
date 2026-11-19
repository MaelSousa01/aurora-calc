import {canTakeItem,heldItem as held} from './itemTransfer';
export {canTakeItem} from './itemTransfer';
import {activeItem,changeStage,inflictStatus,triggerItem,tacticalPokemon} from './battleEffects';
import {battleTypes,isGrounded,materialize} from './advancedState';
import {buildPokemon,resolveMove} from './engine';
import {rrMoveData,rrMoveFacts} from './rrMoveCatalog';
import {remainingPP} from './movePP';
import type {Actor,Conditions} from './tactics';
import dex from './data/types.json';

export {advancedNames,advancedTarget} from './advancedRegistry';
export const calledMoves=new Set(['Metronome','Mirror Move','Sleep Talk','Nature Power','Assist','Copycat','Me First','Forbidden Spell']);
export const forbiddenPool=['Shell Smash','Healing Wish','Dark Hole','Tail Glow','Roar of Time','Quiver Dance','No Retreat','Soul Robbery'];
export const knownStolenBerries=new Set(['Oran Berry','Sitrus Berry','Lum Berry','Persim Berry','Leppa Berry','Pecha Berry','Rawst Berry','Cheri Berry','Chesto Berry','Aspear Berry','Liechi Berry','Ganlon Berry','Petaya Berry','Apicot Berry','Salac Berry','Lansat Berry','Occa Berry','Passho Berry','Wacan Berry','Rindo Berry','Yache Berry','Chople Berry','Kebia Berry','Shuca Berry','Coba Berry','Payapa Berry','Tanga Berry','Charti Berry','Kasib Berry','Haban Berry','Colbur Berry','Babiri Berry','Roseli Berry','Chilan Berry']);
const unchangeable=new Set(['Multitype','RKS System','Stance Change','Schooling','Shields Down','Disguise','Comatose','Battle Bond','Power Construct','Ice Face','Gulp Missile','Zero to Hero','Tera Shift','Tera Shell','Teraform Zero']);
export function abilityChange(a:Actor,ability:string){if(unchangeable.has(a.mon.ability)||activeItem(a)==='Ability Shield')return false;a.unit.originalAbility??=a.mon.ability;a.unit.abilityOverride=ability;materialize(a);return true;}
function give(a:Actor,item:string){a.unit.heldItem=item;a.unit.used=false;a.unit.lostItem=false;a.unit.choiceLock='';}
function heal(a:Actor,n:number){if(!a.unit.healBlock)a.unit.hp=Math.min(buildPokemon(a.mon).maxHP(),a.unit.hp+Math.max(0,Math.floor(n)));}
export function consumeBerry(a:Actor,force=false){const item=held(a);if(!/Berry$/.test(item)||a.unit.berryBlocked||a.mon.ability==='Klutz'||a.unit.itemSuppressed)return false;
 const before=a.unit.used;if(force){if(item==='Oran Berry')heal(a,10);else if(item==='Sitrus Berry')heal(a,buildPokemon(a.mon).maxHP()/4);else if(['Figy Berry','Wiki Berry','Mago Berry','Aguav Berry','Iapapa Berry'].includes(item))heal(a,buildPokemon(a.mon).maxHP()/3);else if(item==='Lum Berry'){a.unit.status='';a.unit.confusionTurns=0;}else if(item==='Persim Berry')a.unit.confusionTurns=0;else if(item==='Leppa Berry'){const move=a.mon.moves.find(m=>remainingPP(a,m)===0);if(move){a.unit.pp??={};a.unit.pp[resolveMove(move)??move]=Math.min(10,rrMoveFacts(move)?.pp??10);}}else{const cure:Record<string,string>={'Pecha Berry':'psn','Rawst Berry':'brn','Cheri Berry':'par','Chesto Berry':'slp','Aspear Berry':'frz'};if(a.unit.status===cure[item]||item==='Pecha Berry'&&a.unit.status==='tox')a.unit.status='';const stats:Record<string,string>={'Liechi Berry':'atk','Ganlon Berry':'def','Petaya Berry':'spa','Apicot Berry':'spd','Salac Berry':'spe'};if(stats[item])changeStage(a,stats[item],1,false);if(item==='Lansat Berry')a.unit.focusEnergy=2;}a.unit.lastConsumedItem=item;a.unit.used=true;return true;}triggerItem(a);return !before&&a.unit.used;
}
export interface AdvancedContext {all:Actor[];allies:Actor[];foes:Actor[];c:Conditions;ally:boolean;warnings:Set<string>;randomStat?:string;randomType?:string;}
/** Deterministic effects; turn-queue operations and random calls are dispatched by tactics.ts. */
export function applyAdvanced(source:Actor,target:Actor,name:string,x:AdvancedContext){const {c,allies,foes,warnings}=x,max=buildPokemon(source.mon).maxHP(),g=x.ally?c.allies:c.enemies;
 const boost=(a:Actor,stages:Record<string,number>,external=false)=>{for(const [s,n]of Object.entries(stages))changeStage(a,s,n,external);};
 switch(name){
 case 'Focus Energy':source.unit.focusEnergy=2;break;
 case 'Laser Focus':source.unit.laserFocus=2;break;
 case 'Dragon Cheer':target.unit.focusEnergy=battleTypes(target).includes('Dragon')?2:1;break;
 case 'Mind Reader':case 'Lock-On':source.unit.lockOn={target:target.key,turns:2};break;
 case 'Foresight':case 'Odor Sleuth':target.unit.identified=true;break;
 case 'Miracle Eye':target.unit.miracleEye=true;break;
 case 'Attract':case 'Captivate':{const a=source.unit.gender,b=target.unit.gender;if(!a||!b){if(name==='Attract'&&target.key.startsWith('a-'))target.unit.attractedTo=source.key;warnings.add(name+' : sexes non confirmés, branches conditionnelles non résolues.');break;}if(a==='N'||b==='N'||a===b||target.mon.ability==='Oblivious')break;if(name==='Attract'){target.unit.attractedTo=source.key;if(activeItem(target)==='Mental Herb'){target.unit.used=true;target.unit.attractedTo=undefined;}}else boost(target,{spa:-2},true);break;}
 case 'Stockpile':if((source.unit.stockpile??0)<3){source.unit.stockpile=(source.unit.stockpile??0)+1;const before={def:source.unit.boosts.def??0,spd:source.unit.boosts.spd??0};boost(source,{def:1,spd:1});source.unit.stockpileBoosts={def:(source.unit.stockpileBoosts?.def??0)+(source.unit.boosts.def??0)-before.def,spd:(source.unit.stockpileBoosts?.spd??0)+(source.unit.boosts.spd??0)-before.spd};}break;
 case 'Swallow':{const n=source.unit.stockpile??0;if(n){heal(source,max*[0,.25,.5,1][n]);source.unit.boosts.def=(source.unit.boosts.def??0)-(source.unit.stockpileBoosts?.def??n);source.unit.boosts.spd=(source.unit.boosts.spd??0)-(source.unit.stockpileBoosts?.spd??n);source.unit.stockpile=0;source.unit.stockpileBoosts=undefined;}break;}
 case 'Charge':boost(source,{spd:1});source.unit.chargeElectric=2;break;
 case 'Spite':if(target.unit.lastMove){const m=resolveMove(target.unit.lastMove)??target.unit.lastMove,pp=remainingPP(target,m);if(typeof pp==='number'){target.unit.pp??={};target.unit.pp[m]=Math.max(0,pp-(target.key.startsWith('a-')?5:2));}warnings.add('Spite : plage de réduction 2–5 PP de la description RR, branche prudente retenue.');}break;
 case 'Trick':case 'Switcheroo':if(canTakeItem(source)&&canTakeItem(target,source)){const mine=held(source),theirs=held(target);give(source,theirs);give(target,mine);}break;
 case 'Bestow':if(!held(target)&&held(source)&&canTakeItem(source)){give(target,held(source));give(source,'');}break;
 case 'Corrosive Gas':for(const a of [...allies,...foes].filter(a=>a.key!==source.key))if(canTakeItem(a,source)){give(a,'');a.unit.lostItem=true;}break;
 case 'Recycle':if(!held(source)&&(source.unit.lastConsumedItem||source.unit.used&&!source.unit.lostItem)){source.unit.heldItem=source.unit.lastConsumedItem??source.mon.item;source.unit.used=false;triggerItem(source);}break;
 case 'Stuff Cheeks':if(consumeBerry(source,true))boost(source,{def:2});break;
 case 'Teatime':for(const a of [...allies,...foes])consumeBerry(a,true);break;
 case 'Role Play':if(!unchangeable.has(target.mon.ability))abilityChange(source,target.mon.ability);break;
 case 'Skill Swap':{const a=source.mon.ability,b=target.mon.ability;if(!unchangeable.has(a)&&!unchangeable.has(b)&&activeItem(source)!=='Ability Shield'&&activeItem(target)!=='Ability Shield'){abilityChange(source,b);abilityChange(target,a);}break;}
 case 'Worry Seed':abilityChange(target,'Insomnia');if(target.mon.ability==='Insomnia'&&target.unit.status==='slp')target.unit.status='';break;
 case 'Gastro Acid':abilityChange(target,'');break;
 case 'Simple Beam':abilityChange(target,'Simple');break;
 case 'Entrainment':if(!unchangeable.has(source.mon.ability))abilityChange(target,source.mon.ability);break;
 case 'Imprison':source.unit.imprison=true;break;
 case 'Grudge':source.unit.grudge=true;break;
 case 'Magic Coat':source.unit.magicCoat=true;break;
 case 'Snatch':source.unit.snatching=true;break;
 case 'Aqua Ring':source.unit.aquaRing=true;break;
 case 'Heal Block':target.unit.healBlock=5;break;
 case 'Embargo':target.unit.embargo=5;break;
 case 'Magnet Rise':if(!c.gravityTurns)source.unit.magnetRise=5;break;
 case 'Telekinesis':if(!c.gravityTurns&&!target.unit.ingrain&&!['Diglett','Dugtrio','Palossand','Sandygast'].includes(target.mon.species))target.unit.telekinesis=3;break;
 case 'Powder':target.unit.powder=true;break;
 case 'Electrify':target.unit.electrified=true;break;
 case 'Tar Shot':boost(target,{spe:-1},true);target.unit.tarShot=true;break;
 case 'Toxic Thread':inflictStatus(source,target,'psn',c);boost(target,{spe:-1},true);break;
 case 'Octolock':target.unit.trapped=true;target.unit.octolock=source.key;break;
 case 'Venom Drench':for(const a of foes)if(['psn','tox'].includes(a.unit.status))boost(a,{atk:-1,spa:-1,spe:-1},true);break;
 case 'Coaching':boost(target,{atk:1,def:1});break;
 case 'Decorate':boost(target,{atk:2,spa:2});break;
 case 'Aromatic Mist':boost(target,{spd:1});break;
 case 'Gear Up':case 'Magnetic Flux':for(const a of allies)if(['Plus','Minus'].includes(a.mon.ability))boost(a,name==='Gear Up'?{atk:1,spa:1}:{def:1,spd:1});break;
 case 'Flower Shield':case 'Rototiller':for(const a of [...allies,...foes])if(battleTypes(a).includes('Grass')&&(name==='Flower Shield'||isGrounded(a,c)))boost(a,name==='Flower Shield'?{def:1}:{atk:1,spa:1});break;
 case 'Teeter Dance':for(const a of [...allies,...foes])if(a.key!==source.key&&a.mon.ability!=='Own Tempo'&&!a.unit.substituteHP){a.unit.confusionTurns=4;triggerItem(a);}break;
 case 'Acupressure':{const stat=x.randomStat;if(stat&&['atk','def','spa','spd','spe','acc','eva'].includes(stat)&&(source.unit.boosts[stat]??0)<6)boost(source,{[stat]:2});else warnings.add('Acupressure : résultat aléatoire non fixé.');break;}
 case 'Purify':if(target.unit.status){target.unit.status='';target.unit.sleepTurns=0;heal(source,max/2);}break;
 case 'Psycho Shift':if(source.unit.status&&inflictStatus(source,target,source.unit.status,c)){source.unit.status='';source.unit.sleepTurns=0;}break;
 case 'Power Trick':{source.unit.statsOverride??={};const p=tacticalPokemon(source);source.unit.statsOverride.atk=p.rawStats.def;source.unit.statsOverride.def=p.rawStats.atk;source.unit.powerTrick=!source.unit.powerTrick;break;}
 case 'Guard Split':case 'Power Split':case 'Speed Swap':{const p=tacticalPokemon(source),q=tacticalPokemon(target),keys=name==='Guard Split'?['def','spd']:name==='Power Split'?['atk','spa']:['spe'];source.unit.statsOverride??={};target.unit.statsOverride??={};for(const k of keys){const a=p.rawStats[k as 'atk'],b=q.rawStats[k as 'atk'];source.unit.statsOverride[k]=name==='Speed Swap'?b:Math.floor((a+b)/2);target.unit.statsOverride[k]=name==='Speed Swap'?a:Math.floor((a+b)/2);}break;}
 case 'Reflect Type':source.unit.typesOverride=[...battleTypes(target)];break;
 case 'Soak':case 'Magic Powder':target.unit.typesOverride=[name==='Soak'?'Water':'Psychic'];break;
 case 'Trick-or-Treat':case "Forest's Curse":{const type=name==='Trick-or-Treat'?'Ghost':'Grass';target.unit.typesOverride=[...new Set([...battleTypes(target),type])];break;}
 case 'Camouflage':source.unit.typesOverride=[c.terrain==='Electric'?'Electric':c.terrain==='Grassy'?'Grass':c.terrain==='Misty'?'Fairy':c.terrain==='Psychic'?'Psychic':'Normal'];break;
 case 'Conversion 2':{const type=source.unit.lastReceivedType??rrMoveData(target.unit.lastMove??'')?.type;if(type&&x.randomType&&((dex.matchup as Record<string,Record<string,number>>)[type]?.[x.randomType]??1)<1)source.unit.typesOverride=[x.randomType];else warnings.add('Conversion 2 : dernier type reçu ou résultat aléatoire non confirmé.');break;}
 case 'Mimic':case 'Sketch':if(target.unit.lastMove&&!calledMoves.has(target.unit.lastMove)&&!['Mimic','Sketch','Transform','Struggle'].includes(target.unit.lastMove)&&!source.unit.transformed){const m=resolveMove(target.unit.lastMove);if(m&&!source.mon.moves.includes(m)){source.unit.originalMoves??=[...source.mon.moves];if(name==='Sketch')source.unit.movesPermanent=true;source.unit.movesOverride=source.mon.moves.map(v=>resolveMove(v)===name?m:v);source.unit.pp??={};source.unit.pp[m]=name==='Mimic'?5:rrMoveFacts(m)?.pp??5;materialize(source);}}break;
 case 'Transform':if(!source.unit.transformed&&!target.unit.transformed&&!target.unit.substituteHP){const p=tacticalPokemon(target);source.unit.originalMoves??=[...source.mon.moves];source.unit.copiedPP={...source.unit.pp};source.unit.movesOverride=[...target.mon.moves];source.unit.pp=Object.fromEntries(target.mon.moves.map(m=>[resolveMove(m)??m,5]));source.unit.statsOverride=Object.fromEntries(['atk','def','spa','spd','spe'].map(k=>[k,p.rawStats[k as 'atk']]));source.unit.typesOverride=[...battleTypes(target)];source.unit.boosts={...target.unit.boosts};source.unit.appearance=target.unit.appearance??target.mon.species;source.unit.transformed=true;abilityChange(source,target.mon.ability);materialize(source);}break;
 case 'Memento':boost(target,{atk:-2,spa:-2},true);source.unit.hp=0;break;
 case 'Lucky Chant':g.luckyChantTurns=5;break;
 case 'Crafty Shield':g.craftyGuard=true;break;
 case 'Mat Block':if((source.unit.turnsActive??0)===0)g.matBlock=true;break;
 case 'Magic Room':c.magicRoomTurns=c.magicRoomTurns?0:5;break;
 case 'Wonder Room':c.wonderRoomTurns=c.wonderRoomTurns?0:5;break;
 case 'Gravity':c.gravityTurns=5;for(const a of [...allies,...foes]){a.unit.magnetRise=0;a.unit.telekinesis=0;if(a.unit.charging?.invulnerable==='air')a.unit.charging=undefined;}break;
 case 'Mud Sport':c.mudSportTurns=5;break;
 case 'Water Sport':c.waterSportTurns=5;break;
 case 'Ion Deluge':c.ionDeluge=true;break;
 case 'Fairy Lock':c.fairyLockTurns=2;break;
 case 'Court Change':{const a=c.allies,b=c.enemies;for(const k of ['rocks','spikes','toxicSpikes','stickyWeb','reflect','reflectTurns','lightScreen','lightScreenTurns','auroraVeil','auroraVeilTurns','tailwind','tailwindTurns','safeguardTurns','mistTurns','luckyChantTurns'] as const){const v=a[k];(a as unknown as Record<string,unknown>)[k]=b[k];(b as unknown as Record<string,unknown>)[k]=v;}break;}
 case 'Tidy Up':boost(source,{atk:1,spe:1});for(const g of [c.allies,c.enemies]){g.rocks=false;g.spikes=0;g.toxicSpikes=0;g.stickyWeb=false;}for(const a of [...allies,...foes])a.unit.substituteHP=0;break;
 case 'Healing Wish':case 'Lunar Dance':{const slot=allies.findIndex(a=>a.key===source.key);(g.healingWish??=[]).push({slot,lunar:name==='Lunar Dance'});source.unit.hp=0;break;}
 case 'Revival Blessing':warnings.add('Revival Blessing : résurrection exclue par les règles Nuzlocke ; aucun mort restauré.');break;
 default:return false;
 }return true;
}

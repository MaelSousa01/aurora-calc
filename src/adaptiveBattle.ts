import {rrMoveFacts} from './rrMoveCatalog';
import {resolveMove} from './engine';
import {chargeMoves,rechargeMoves} from './effectRegistry';
import type {Actor,Conditions,Ground,Unit} from './tactics';
export interface BattleEffectScope {actors:Actor[];showAll:boolean;conditions?:Conditions;}
const unpredictable=new Set(['Metronome','Assist','Copycat','Mirror Move','Me First','Nature Power','Forbidden Spell','Transform','Mimic','Sketch']);
const names=(a:Actor)=>[...new Set([...(a.unit.movesOverride??a.mon.moves),a.unit.lastMove??''].map(m=>resolveMove(m)??m))];
const living=(actors:Actor[])=>actors.filter(a=>a.unit.hp>0);
const has=(actors:Actor[],moves:string[])=>living(actors).some(a=>names(a).some(m=>moves.includes(m)));
const any=(actors:Actor[])=>living(actors).some(a=>names(a).some(m=>unpredictable.has(m)));
const ability=(actors:Actor[],abilities:string[])=>living(actors).some(a=>abilities.includes(a.unit.abilityOverride??a.mon.ability));
const item=(a:Actor)=>a.unit.used?'':a.unit.heldItem??a.mon.item;
const confusingBerry=(a:Actor)=>{const dislikes:Record<string,string[]>={'Figy Berry':['Modest','Timid','Bold','Calm'],'Wiki Berry':['Adamant','Jolly','Impish','Careful'],'Mago Berry':['Brave','Quiet','Relaxed','Sassy'],'Aguav Berry':['Naughty','Rash','Naive','Lax'],'Iapapa Berry':['Lonely','Mild','Hasty','Gentle']};return dislikes[item(a)]?.includes(a.mon.nature)??false;};
const description=(actors:Actor[],pattern:RegExp)=>living(actors).some(a=>names(a).some(m=>pattern.test(rrMoveFacts(m)?.description??'')));
const ownMoves:Record<string,string[]>={substituteHP:['Substitute','Shed Tail','Baton Pass'],destinyBond:['Destiny Bond'],ingrain:['Ingrain','Baton Pass'],aquaRing:['Aqua Ring','Baton Pass'],imprison:['Imprison'],grudge:['Grudge'],focusEnergy:['Focus Energy','Dragon Cheer','Baton Pass'],laserFocus:['Laser Focus'],chargeElectric:['Charge'],stockpile:['Stockpile','Swallow','Spit Up'],magnetRise:['Magnet Rise','Baton Pass']};
const foeMoves:Record<string,string[]>={tauntTurns:['Taunt'],yawnTurns:['Yawn'],encoreTurns:['Encore'],encoreMove:['Encore'],disableTurns:['Disable'],disabledMove:['Disable'],torment:['Torment'],nightmare:['Nightmare'],curse:['Curse','Baton Pass'],trapped:['Mean Look','Block','Spider Web','Octolock','Anchor Shot','Spirit Shackle','Thousand Waves','Jaw Lock','Bind','Wrap','Fire Spin','Whirlpool','Sand Tomb','Magma Storm','Infestation','Snap Trap','Thunder Cage'],healBlock:['Heal Block','Psychic Noise'],embargo:['Embargo'],telekinesis:['Telekinesis'],tarShot:['Tar Shot'],identified:['Foresight','Odor Sleuth'],miracleEye:['Miracle Eye']};
function family(scope:BattleEffectScope,a:Actor){return {friends:scope.actors.filter(b=>b.key.startsWith('a-')===a.key.startsWith('a-')),foes:scope.actors.filter(b=>b.key.startsWith('a-')!==a.key.startsWith('a-'))};}
export function unitEffectVisible(scope:BattleEffectScope|undefined,a:Actor,u:Unit,key:string):boolean{
 if(!scope||scope.showAll)return true;
 if(key==='gender'){const active=!!u.attractedTo||!!a.unit.attractedTo;return active||any(scope.actors)||has(scope.actors,['Attract','Captivate']);}
 if(key==='perishTurns'&&u.perishTurns!==undefined)return true;
 if((u as unknown as Record<string,unknown>)[key]||(a.unit as unknown as Record<string,unknown>)[key])return true;
 const {friends,foes}=family(scope,a),self=[a],all=scope.actors;
 if(any(all))return true;
 if(key==='charging')return names(a).some(m=>!!chargeMoves[m]);
 if(key==='recharge')return names(a).some(m=>rechargeMoves.has(m));
 if(key==='perishTurns')return has(all,['Perish Song']);
 if(key==='speedStage'){return !!u.boosts.spe||!!a.unit.boosts.spe||description(all,/speed/i)||ability(all,['Speed Boost','Moody','Weak Armor','Steam Engine','Motor Drive','Rattled'])||!!scope.conditions?.[a.key.startsWith('a-')?'allies':'enemies'].stickyWeb;}
 if(key==='boosts'){return Object.values(u.boosts).some(n=>!!n)||Object.values(a.unit.boosts).some(n=>!!n)||description(all,/rais(?:e|es|ing)|lower(?:s|ed|ing)?|stat boost/i)||ability(all,['Intimidate','Download','Intrepid Sword','Dauntless Shield','Defiant','Competitive','Speed Boost','Moody','Weak Armor','Berserk','Anger Point','Moxie','Grim Neigh','Chilling Neigh','Opportunist','Stamina','Justified','Rattled'])||all.some(b=>['Weakness Policy','Liechi Berry','Ganlon Berry','Petaya Berry','Apicot Berry','Salac Berry','Throat Spray','Electric Seed','Grassy Seed','Misty Seed','Psychic Seed'].includes(item(b)));}
 if(key==='confusionTurns')return description(foes,/confus/i)||has([...foes,...friends.filter(b=>b.key!==a.key)],['Teeter Dance'])||has(foes,['Swagger','Flatter'])||has(self,['Outrage','Thrash','Petal Dance','Raging Fury'])||confusingBerry(a);
 if(key==='sleepTurns')return statusVisible(scope,a,u,'slp');
 if(key==='substituteHP')return has(self,['Substitute'])||has(friends,['Shed Tail','Baton Pass']);
 if(key==='focusEnergy')return has(self,['Focus Energy'])||has(friends,['Dragon Cheer','Baton Pass'])||item(a)==='Lansat Berry';
 if(ownMoves[key]&&has(self,ownMoves[key]))return true;
 if(foeMoves[key]&&has(foes,foeMoves[key]))return true;
 if(key==='disableTurns'||key==='disabledMove')return ability(foes,['Cursed Body']);
 if(key==='trapped')return ability(foes,['Shadow Tag','Arena Trap','Magnet Pull']);
 return false;
}
export function statusVisible(scope:BattleEffectScope|undefined,a:Actor,u:Unit,status:string):boolean{
 if(!status||!scope||scope.showAll||u.status===status||a.unit.status===status)return true;
 const {foes}=family(scope,a);
 if(['psn','tox'].includes(status)&&scope.conditions?.[a.key.startsWith('a-')?'allies':'enemies'].toxicSpikes)return true;
 if(any(scope.actors)||has(foes,['Psycho Shift','Dire Claw','Tri Attack','Fling']))return true;
 if(status==='slp')return has([a],['Rest'])||has(foes,['Yawn','Spore','Sleep Powder','Hypnosis','Sing','Lovely Kiss','Grass Whistle','Dark Void','Dark Hole','Relic Song'])||description(foes,/sleep|asleep/i)||ability(foes,['Effect Spore'])||(a.unit.abilityOverride??a.mon.ability)==='Comatose';
 if(status==='psn'||status==='tox')return item(a)==='Toxic Orb'||has(foes,['Toxic','Poison Powder','Poison Gas','Toxic Thread','Toxic Spikes','Poison Fang','Baneful Bunker','Mortal Spin'])||description(foes,/poison(?:ing|s|ed)?(?:\s|\.)/i)||ability(foes,['Poison Point','Poison Touch','Toxic Chain','Toxic Debris','Effect Spore']);
 if(status==='brn')return item(a)==='Flame Orb'||has(foes,['Will-O-Wisp','Scald','Scorching Sands','Burning Bulwark'])||description(foes,/burn|scorch/i)||ability(foes,['Flame Body']);
 if(status==='par')return has(foes,['Thunder Wave','Glare','Stun Spore','Nuzzle'])||description(foes,/paraly[sz]/i)||ability(foes,['Static','Effect Spore']);
 if(status==='frz')return description(foes,/freez|frostbite|frozen/i);
 return false;
}
const groundMoves:Record<string,string[]>={rocks:['Stealth Rock','Stone Axe'],spikes:['Spikes','Ceaseless Edge'],toxicSpikes:['Toxic Spikes'],stickyWeb:['Sticky Web'],seeded:['Leech Seed'],reflect:['Reflect'],lightScreen:['Light Screen'],tailwind:['Tailwind']};
export function groundEffectVisible(scope:BattleEffectScope|undefined,c:Conditions,side:'allies'|'enemies',key:keyof Ground):boolean{
 if(!scope||scope.showAll||c[side][key])return true;
 const own=scope.actors.filter(a=>a.key.startsWith('a-')===(side==='allies')),opponents=scope.actors.filter(a=>!own.includes(a));
 if(key==='seeded'&&own.some(a=>!!a.unit.seedSource))return true;
 const sources=['rocks','spikes','toxicSpikes','stickyWeb','seeded'].includes(key)?opponents:own;
 const swapped=has(scope.actors,['Court Change'])&&(!!c[side==='allies'?'enemies':'allies'][key]||has(scope.actors,groundMoves[key]??[])||key==='toxicSpikes'&&ability(scope.actors,['Toxic Debris']));
 return any(scope.actors)||swapped||has(sources,groundMoves[key]??[])||key==='toxicSpikes'&&ability(opponents,['Toxic Debris']);
}
const conditions:Record<string,string[]>={magicRoomTurns:['Magic Room'],wonderRoomTurns:['Wonder Room'],gravityTurns:['Gravity'],mudSportTurns:['Mud Sport'],waterSportTurns:['Water Sport'],fairyLockTurns:['Fairy Lock'],trickRoom:['Trick Room']};
export function conditionVisible(scope:BattleEffectScope|undefined,c:Conditions,key:string){return !scope||scope.showAll||!!(c as unknown as Record<string,unknown>)[key]||any(scope.actors)||has(scope.actors,conditions[key]??[]);}
const weatherSources:Record<string,{moves:string[];abilities:string[]}>={Sun:{moves:['Sunny Day'],abilities:['Drought','Orichalcum Pulse']},Rain:{moves:['Rain Dance'],abilities:['Drizzle']},Sand:{moves:['Sandstorm'],abilities:['Sand Stream','Sand Spit']},Snow:{moves:['Snowscape','Chilly Reception'],abilities:['Snow Warning']},Hail:{moves:['Hail'],abilities:[]},'Harsh Sunshine':{moves:[],abilities:['Desolate Land']},'Heavy Rain':{moves:[],abilities:['Primordial Sea']},'Strong Winds':{moves:[],abilities:['Delta Stream']}};
const terrainSources:Record<string,{moves:string[];abilities:string[]}>={Electric:{moves:['Electric Terrain'],abilities:['Electric Surge','Hadron Engine']},Grassy:{moves:['Grassy Terrain'],abilities:['Grassy Surge','Seed Sower']},Misty:{moves:['Misty Terrain'],abilities:['Misty Surge']},Psychic:{moves:['Psychic Terrain'],abilities:['Psychic Surge']}};
export function environmentOptions(scope:BattleEffectScope|undefined,c:Conditions,key:'weather'|'terrain'){
 const entries=key==='weather'?weatherSources:terrainSources;
 return ['',...Object.entries(entries).filter(([name,s])=>!scope||scope.showAll||c[key]===name||any(scope.actors)||has(scope.actors,s.moves)||ability(scope.actors,s.abilities)).map(([name])=>name),...(c[key]&&!entries[c[key]]?[c[key]]:[])];
}
export function fieldControlsVisible(scope:BattleEffectScope|undefined,c:Conditions){
 return environmentOptions(scope,c,'weather').length>1||environmentOptions(scope,c,'terrain').length>1||['trickRoom',...Object.keys(conditions)].some(k=>conditionVisible(scope,c,k))||(['allies','enemies'] as const).some(side=>(['rocks','spikes','toxicSpikes','stickyWeb','seeded','reflect','lightScreen','tailwind'] as const).some(key=>groundEffectVisible(scope,c,side,key)))||!!c.future?.length||!!c.unresolvedEffects?.length;
}

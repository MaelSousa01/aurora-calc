import {resolveRRMove} from './rrMoveCatalog';
/** RR descriptions take precedence over vanilla differences (notably Sand Attack, Skull Bash and Roar of Time). */
export const extraBoosts:Record<string,Record<string,number>>={
 Meditate:{atk:1},Sharpen:{atk:1},Harden:{def:1},Withdraw:{def:1},'Defense Curl':{def:1},Barrier:{def:2},'Acid Armor':{def:2},Amnesia:{spd:2},Growth:{spa:1},'Tail Glow':{spa:3},'Cosmic Power':{def:1,spd:1},'Defend Order':{def:1,spd:1},Howl:{atk:1},'Rock Polish':{spe:2},Autotomize:{spe:2},'Hone Claws':{atk:1,acc:1},'Cotton Guard':{def:3},'Shift Gear':{atk:1,spe:2},'Double Team':{eva:1},Minimize:{eva:2},'Take Heart':{spa:1,spd:1},Geomancy:{spa:2,spd:2,spe:2},'Victory Dance':{atk:1,def:1,spe:1},'No Retreat':{atk:1,def:1,spa:1,spd:1,spe:1},'Clangorous Soul':{atk:1,def:1,spa:1,spd:1,spe:1},'Fillet Away':{atk:2,spa:2,spe:2}
};
export const extraDrops:Record<string,Record<string,number>>={
 Growl:{atk:-1},'Tail Whip':{def:-1},Leer:{def:-1},'Sand Attack':{atk:-1},Smokescreen:{atk:-1},Screech:{def:-2},Charm:{atk:-2},'Feather Dance':{atk:-2},'Fake Tears':{spd:-2},'Metal Sound':{spd:-2},Tickle:{atk:-1,def:-1},'Baby-Doll Eyes':{atk:-1},'Play Nice':{atk:-1},'Noble Roar':{atk:-1,spa:-1},'Tearful Look':{atk:-1,spa:-1},Confide:{spa:-1},'Eerie Impulse':{spa:-2},'Sweet Scent':{eva:-2},Kinesis:{acc:-1},'Cotton Spore':{spe:-2}
};
export const extraStatuses:Record<string,string>={Sing:'slp','Lovely Kiss':'slp','Grass Whistle':'slp','Dark Void':'slp','Poison Powder':'psn','Poison Gas':'psn','Stun Spore':'par'};
export const weatherMoves:Record<string,string>={'Rain Dance':'Rain','Sunny Day':'Sun',Sandstorm:'Sand',Snowscape:'Snow','Hail':'Hail'};
export const terrainMoves:Record<string,string>={'Electric Terrain':'Electric','Grassy Terrain':'Grassy','Misty Terrain':'Misty','Psychic Terrain':'Psychic'};
export const pivotMoves=new Set(['U-turn','Volt Switch','Flip Turn','Parting Shot','Baton Pass','Teleport','Chilly Reception','Shed Tail']);
export const isPivotMove=(name:string)=>pivotMoves.has(resolveRRMove(name)??name);
export const forcedMoves=new Set(['Roar','Whirlwind','Dragon Tail','Circle Throw','Roar of Time']);
export const isForcedMove=(name:string)=>forcedMoves.has(resolveRRMove(name)??name);
export const rechargeMoves=new Set(['Hyper Beam','Giga Impact','Blast Burn','Hydro Cannon','Frenzy Plant','Prismatic Laser','Rock Wrecker','Meteor Assault','Eternabeam']);
export const rechargeUnlessKO=new Set(['Blast Burn','Hydro Cannon','Frenzy Plant']);
export const chargeMoves:Record<string,{invulnerable?:string;boosts?:Record<string,number>}>= {
 Fly:{invulnerable:'air'},Bounce:{invulnerable:'air'},Dig:{invulnerable:'ground'},Dive:{invulnerable:'water'},'Phantom Force':{invulnerable:'vanish'},'Shadow Force':{invulnerable:'vanish'},'Solar Beam':{},'Solar Blade':{},'Sky Attack':{},'Razor Wind':{},'Skull Bash':{boosts:{atk:1,def:1}},'Meteor Beam':{boosts:{spa:1}},'Electro Shot':{boosts:{spa:1}},Geomancy:{}
};
export function canHitPhase(name:string,phase:string,sourceAbility:string,targetAbility:string){if(sourceAbility==='No Guard'||targetAbility==='No Guard')return true;return (phase==='air'?['Gust','Twister','Thunder','Hurricane','Smack Down','Sky Uppercut','Thousand Arrows']:phase==='ground'?['Earthquake','Magnitude','Fissure']:phase==='water'?['Surf','Whirlpool']:[]).includes(name);}
export function phaseMultiplier(name:string,phase?:string){return phase==='air'&&['Gust','Twister'].includes(name)||phase==='ground'&&['Earthquake','Magnitude'].includes(name)||phase==='water'&&['Surf','Whirlpool'].includes(name)?2:1;}

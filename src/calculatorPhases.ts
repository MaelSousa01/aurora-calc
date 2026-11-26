import {pokemon,initialAbilityOn,type Fighter,type DuelField,type Side} from './duel';
import {entryDamage,emptyGround,type Actor,type Conditions,type Ground} from './tactics';
import {enterHazards,activeItem,triggerItem,inflictStatus,changeStage} from './battleEffects';
import {isGrounded,battleTypes} from './advancedState';
export interface PhaseEvent{label:string;before:number;after:number;detail?:string;}
export interface PhaseResult{value:Fighter;field:DuelField;events:PhaseEvent[];}
function ground(s:Side):Ground{return {...emptyGround(),rocks:!!s.isSR,spikes:s.spikes??0,stickyWeb:!!s.isStickyWeb,toxicSpikes:s.toxicSpikes??0,seeded:!!s.isSeeded};}
function context(field:DuelField):Conditions{return {weather:field.weather??'',terrain:field.terrain??'',trickRoom:!!field.trickRoom,gravityTurns:field.isGravity?1:0,allies:ground(field.attackerSide),enemies:ground(field.defenderSide)};}
function actor(f:Fighter,side:'left'|'right',field:DuelField,opponent?:Fighter|null):Actor{return {key:side==='left'?'a-0':'e-0',mon:{...f.mon,moves:[...f.mon.moves]},unit:{hp:f.hp,status:f.status,used:!!f.itemUsed,boosts:{...f.boosts},typesOverride:f.types.length?[...f.types]:undefined,itemSuppressed:!!field.isMagicRoom,toxicTurns:f.toxicTurns??1,berryBlocked:!!opponent&&opponent.hp>0&&['Unnerve','As One (Glastrier)','As One (Spectrier)'].includes(opponent.mon.ability)}};}
function updated(f:Fighter,a:Actor):Fighter{return {...f,hp:a.unit.hp,status:a.unit.status,boosts:{...a.unit.boosts},itemUsed:a.unit.used,toxicTurns:a.unit.toxicTurns,abilityOn:f.mon.ability==='Unburden'&&a.unit.used&&!f.itemUsed?true:f.abilityOn};}
function itemStep(a:Actor,events:PhaseEvent[]){const before=a.unit.hp,used=a.unit.used,status=a.unit.status;triggerItem(a);if(before!==a.unit.hp||used!==a.unit.used||status!==a.unit.status)events.push({label:'Objet déclenché',before,after:a.unit.hp,detail:a.unit.used&&!used?'Objet consommé':''});}
export function simulateEntry(f:Fighter,side:'left'|'right',field:DuelField,opponent?:Fighter|null):PhaseResult{
 const value=structuredClone(f),next=structuredClone(field),events:PhaseEvent[]=[];if(f.entryApplied)throw Error('Entrée déjà appliquée : sélectionnez à nouveau le Pokémon ou réinitialisez le duel.');
 const a=actor(value,side,next,opponent),c=context(next),g=side==='left'?c.allies:c.enemies;
 if(a.unit.hp<=0)return {value,field:next,events:[{label:'Pokémon déjà K.-O. : aucune entrée',before:0,after:0}]};
 if(Object.values(a.unit.boosts).some(Boolean))events.push({label:'Changements de statistiques remis à zéro à l’entrée',before:a.unit.hp,after:a.unit.hp});a.unit.boosts={};
 for(const [label,part]of [['Piège de Roc',{...g,spikes:0}],['Picots',{...g,rocks:false}]] as const){if(a.unit.hp<=0)break;const before=a.unit.hp,n=entryDamage(a,part,c);a.unit.hp=Math.max(0,before-n);if(n)events.push({label,before,after:a.unit.hp});itemStep(a,events);}
 if(a.unit.hp>0){const before=a.unit.hp,speed=a.unit.boosts.spe??0,previousStatus=a.unit.status,previousItem=a.unit.used,toxic=g.toxicSpikes;enterHazards(a,g,c);if(a.unit.used&&!previousItem)events.push({label:'Objet consommé après les pièges de statut',before,after:a.unit.hp});if((a.unit.boosts.spe??0)!==speed)events.push({label:'Toile Gluante',before,after:a.unit.hp,detail:`Vitesse : ${speed} → ${a.unit.boosts.spe??0}`});if(g.toxicSpikes!==toxic)events.push({label:'Pics Toxik absorbés',before,after:a.unit.hp});if(a.unit.status!==previousStatus)events.push({label:'Pics Toxik',before,after:a.unit.hp,detail:a.unit.status==='tox'?'Poison grave':'Poison'});itemStep(a,events);}
 const key=side==='left'?'attackerSide':'defenderSide';next[key]={...next[key],toxicSpikes:g.toxicSpikes??0};
 if(a.unit.hp>0){const weather:Record<string,string>={Drizzle:'Rain',Drought:'Sun','Sand Stream':'Sand','Snow Warning':'Snow','Primordial Sea':'Heavy Rain','Desolate Land':'Harsh Sunshine'};const terrain:Record<string,string>={'Electric Surge':'Electric','Grassy Surge':'Grassy','Psychic Surge':'Psychic','Misty Surge':'Misty'};if(weather[a.mon.ability]){next.weather=weather[a.mon.ability];events.push({label:'Talent de météo à l’entrée',before:a.unit.hp,after:a.unit.hp,detail:next.weather});}if(terrain[a.mon.ability]){next.terrain=terrain[a.mon.ability];events.push({label:'Talent de terrain à l’entrée',before:a.unit.hp,after:a.unit.hp,detail:next.terrain});}}
 const result={...updated(value,a),entryApplied:true,toxicTurns:1,abilityOn:value.mon.ability==='Unburden'&&a.unit.used&&!value.itemUsed?true:initialAbilityOn(value.mon.ability)};if(!events.length)events.push({label:'Aucun piège applicable',before:f.hp,after:result.hp});return {value:result,field:next,events};
}
/** Ordered common residuals, not a net damage sum: stop immediately at zero HP. */
export function simulateEndTurn(f:Fighter,side:'left'|'right',field:DuelField,opponent?:Fighter|null):PhaseResult{
 const a=actor(f,side,field,opponent),c=context(field),g=side==='left'?c.allies:c.enemies,events:PhaseEvent[]=[],max=pokemon(f).maxHP(),ability=a.mon.ability,types=battleTypes(a),item=activeItem(a),magic=ability==='Magic Guard';const n=(div:number)=>Math.max(1,Math.floor(max/div));
 if(f.hp<=0)return {value:structuredClone(f),field:structuredClone(field),events:[{label:'Pokémon déjà K.-O.',before:0,after:0}]};
 itemStep(a,events);
 const effect=(label:string,amount:number)=>{if(a.unit.hp<=0)return;const before=a.unit.hp;a.unit.hp=Math.max(0,Math.min(max,before+amount));if(before!==a.unit.hp)events.push({label,before,after:a.unit.hp});itemStep(a,events);};
 if(c.weather==='Sand'&&!magic&&!types.some(t=>['Rock','Ground','Steel'].includes(t))&&!['Overcoat','Sand Force','Sand Rush','Sand Veil'].includes(ability)&&item!=='Safety Goggles')effect('Tempête de sable',-n(16));
 if(c.weather==='Hail'&&!magic&&!types.includes('Ice')&&!['Ice Body','Overcoat','Snow Cloak'].includes(ability)&&item!=='Safety Goggles')effect('Grêle',-n(16));
 if(['Sun','Harsh Sunshine'].includes(c.weather)&&['Dry Skin','Solar Power'].includes(ability)&&!magic)effect('Talent sous le soleil',-n(8));
 if(['Rain','Heavy Rain'].includes(c.weather)&&['Rain Dish','Dry Skin'].includes(ability))effect('Talent sous la pluie',n(ability==='Dry Skin'?8:16));
 if(['Snow','Hail'].includes(c.weather)&&ability==='Ice Body')effect('Corps Gel',n(16));
 if(c.terrain==='Grassy'&&isGrounded(a,c))effect('Terrain Herbu',n(16));
 if(ability==='Hydration'&&['Rain','Heavy Rain'].includes(c.weather)&&a.unit.hp>0&&a.unit.status){const before=a.unit.hp;a.unit.status='';events.push({label:'Hydratation : statut soigné',before,after:before});}
 if(item==='Leftovers')effect('Restes',n(16));
 if(item==='Black Sludge')effect('Boue Noire',types.includes('Poison')?n(16):magic?0:-n(8));
 if(item==='Sticky Barb'&&!magic)effect('Piquants',-n(8));
 if(ability==='Self Sufficient')effect('Autosuffisant',n(16));
 // No seed recovery is credited without an explicit source; losses remain visible.
 if(g.seeded&&!magic)effect('Vampigraine',-n(8));
 if(['psn','tox'].includes(a.unit.status)){if(ability==='Poison Heal')effect('Soin Poison',n(8));else if(!magic&&!(a.unit.status==='tox'&&ability==='Toxic Boost'))effect(a.unit.status==='tox'?'Poison grave':'Poison',a.unit.status==='tox'?-n(16)*Math.min(15,f.toxicTurns??1):-n(8));}
 if(a.unit.status==='brn'&&!magic&&ability!=='Flare Boost')effect('Brûlure',-n(ability==='Heatproof'?32:16));
 if(a.unit.status==='frz'&&!magic)effect('Gelure',-n(ability==='Thick Fat'?32:16));
 if(a.unit.hp>0&&ability==='Speed Boost'){const before=a.unit.hp;changeStage(a,'spe',1,false);events.push({label:'Turbo : Vitesse +1',before,after:before});}
 if(a.unit.hp>0&&!a.unit.status&&['Toxic Orb','Flame Orb'].includes(item)){const before=a.unit.hp;if(inflictStatus(a,a,item==='Toxic Orb'?'tox':'brn',c))events.push({label:item==='Toxic Orb'?'Orbe Toxique':'Orbe Flamme',before,after:a.unit.hp,detail:'Statut appliqué ; premiers dégâts à la prochaine fin de tour.'});}
 const value=updated(f,a);value.toxicTurns=a.unit.status==='tox'?Math.min(15,a.unit.status===f.status?(f.toxicTurns??1)+(magic?0:1):1):1;if(!events.length)events.push({label:f.hp<=0?'Pokémon déjà K.-O.':'Aucun effet déterministe applicable',before:f.hp,after:value.hp});return {value,field:structuredClone(field),events};
}

import {calculatorFighter} from './calculatorHealth';
import {validateSetup,refreshSetup} from './calculatorSetup';
import {initialReadinessTeam,normalizeReadinessTeam} from './readinessTeam';
import type {Mon,Player} from './model';
import {asBoss,buildPokemon,fieldFor,type Boss} from './engine';
import {initialAbilityOn,types,type Fighter,type DuelField,type Side} from './duel';
import {natures} from './parser';

export const overrideKeys=['species','speciesId','level','nature','ability','item','moves','ivs','evs'] as const;
export type OverrideKey=typeof overrideKeys[number];
export type BuildOverrides=Partial<Pick<Mon,OverrideKey>>;
const individualSideKeys=['isSeeded','isProtected','isHelpingHand'] as const;
type IndividualConditions=Partial<Pick<Side,typeof individualSideKeys[number]>>;
export interface CalculatorSlot {conditions:IndividualConditions;origin:'collection'|'free'|'boss';source:Mon;overrides:BuildOverrides;value:Fighter;conflicts:OverrideKey[];}
export interface CalculatorSession {readinessIds?:string[];selectionRequest?:string;version:2;player:Player;bossId:string;seedIndex:number;index:number;saveRevision:string;leftKey:string|null;allies:Record<string,CalculatorSlot>;enemies:Record<string,CalculatorSlot>;field:DuelField;opponentCleared:boolean;messages:string[];}
export interface CalculatorContext {selectionRequest?:string;player:Player;mons:Mon[];boss:Boss;index:number;highest:number;saveRevision:string;allyId?:string;buildOverride?:Mon;}
const same=(a:unknown,b:unknown)=>JSON.stringify(a)===JSON.stringify(b);
const clone=<T,>(v:T):T=>structuredClone(v);
const statKeys=['hp','atk','def','spa','spd','spe'] as const;
export function validateCalculatorMon(m:Mon){
 if(!m||typeof m.id!=='string'||!m.id||typeof m.species!=='string'||!Number.isInteger(m.level)||m.level<1||m.level>100||!natures.includes(m.nature)||typeof m.ability!=='string'||typeof m.item!=='string'||!Array.isArray(m.moves)||m.moves.length>4||m.moves.some(v=>typeof v!=='string'))throw new Error('Build Pokémon invalide.');
 for(const k of statKeys)if(!Number.isInteger(m.ivs?.[k])||m.ivs[k]<0||m.ivs[k]>31||!Number.isFinite(m.evs?.[k])||m.evs[k]<0||m.evs[k]>255)throw new Error('IV ou EV invalides.');
 if(m.currentHP!==null&&(!Number.isInteger(m.currentHP)||m.currentHP<0)||m.currentStatus!==undefined&&!['','brn','par','psn','tox','slp','frz'].includes(m.currentStatus))throw new Error('PV ou statut importés invalides.');
 for(const k of statKeys)if(!Number.isFinite(m.stats?.[k])||m.stats[k]<0)throw new Error('Statistiques importées invalides.');
 buildPokemon(m);
}
export function calculatorInitialField(boss:Boss,enemy:Mon):DuelField {
 const f=fieldFor(boss),w:Record<string,string>={Drizzle:'Rain',Drought:'Sun','Sand Stream':'Sand','Snow Warning':'Snow','Primordial Sea':'Heavy Rain','Desolate Land':'Harsh Sunshine','Delta Stream':'Strong Winds','Orichalcum Pulse':'Sun'},t:Record<string,string>={'Electric Surge':'Electric','Grassy Surge':'Grassy','Psychic Surge':'Psychic','Misty Surge':'Misty','Hadron Engine':'Electric'};
 return {...f,weather:f.weather??w[enemy.ability]??'',terrain:f.terrain??t[enemy.ability]??'',attackerSide:{},defenderSide:{},trickRoom:/TRICK ROOM/i.test(boss.battleEffect)};
}
function slot(source:Mon,origin:CalculatorSlot['origin']):CalculatorSlot {validateCalculatorMon(source);return {conditions:{},origin,source:clone(source),overrides:{},value:calculatorFighter(source),conflicts:[]};}
function effective(s:CalculatorSlot){return {...clone(s.source),...clone(s.overrides)};}
function normalizeValue(value:Fighter,mon:Mon):Fighter {
 validateSetup(value);validateCalculatorMon(mon);if(!value||!Number.isFinite(value.hp)||!['','brn','par','psn','tox','slp','frz'].includes(value.status)||!value.boosts||typeof value.boosts!=='object'||Object.entries(value.boosts).some(([k,v])=>!['atk','def','spa','spd','spe','accuracy','evasion'].includes(k)||!Number.isInteger(v)||v< -6||v>6)||!Array.isArray(value.types)||value.types.length>2||value.types.some(t=>!types.includes(t))||!Number.isInteger(value.hits)||value.hits<0||value.hits>10||typeof value.crit!=='boolean')throw new Error('Conditions individuelles du calculateur invalides.');
 for(const k of ['abilityOn','itemUsed','entryApplied'] as const)if(value[k]!==undefined&&typeof value[k]!=='boolean')throw new Error('Activation individuelle invalide.');
 if(value.toxicTurns!==undefined&&(!Number.isInteger(value.toxicTurns)||value.toxicTurns<1||value.toxicTurns>15))throw new Error('Compteur de poison invalide.');
 if(value.hpMode!==undefined&&!['full','manual'].includes(value.hpMode))throw new Error('Origine des PV du calculateur invalide.');
 const hpMode=value.hpMode??'full';
 return {...clone(value),mon,hpMode,hp:hpMode==='full'?buildPokemon(mon).maxHP():Math.max(0,Math.min(value.hp,buildPokemon(mon).maxHP()))};
}
function updateSlot(s:CalculatorSlot,value:Fighter):CalculatorSlot {
 const overrides:BuildOverrides={};for(const k of overrideKeys)if(!same(value.mon[k],s.source[k]))Object.assign(overrides,{[k]:clone(value.mon[k])});
 const next={...s,overrides};return {...next,value:normalizeValue({...value,...(value.hp!==s.value.hp&&same(value.mon,s.value.mon)?{hpMode:'manual' as const}:{})},effective(next)),conflicts:s.conflicts.filter(k=>k in overrides)};
}
const enemyMon=(c:CalculatorContext,i:number)=>asBoss(c.boss.pokemon[i]??c.boss.pokemon[0],c.highest);
export function newCalculatorSession(c:CalculatorContext):CalculatorSession {
 const index=Math.max(0,Math.min(c.index,c.boss.pokemon.length-1)),enemy=enemyMon(c,index);
 const s:CalculatorSession={selectionRequest:c.selectionRequest,version:2,player:c.player,bossId:c.boss.id,seedIndex:c.index,index,saveRevision:c.saveRevision,leftKey:null,allies:{},enemies:{[index]:slot(enemy,'boss')},field:calculatorInitialField(c.boss,enemy),opponentCleared:false,messages:[]};
 const candidates=[...c.mons].sort((a,b)=>Number(b.id===c.allyId)-Number(a.id===c.allyId));
 for(const mon of candidates){try{s.allies[mon.id]=slot(mon,'collection');s.leftKey=mon.id;break;}catch(e){s.messages.push(`Pokémon indisponible : ${mon.species} — ${e instanceof Error?e.message:String(e)}`);}}
 if(c.buildOverride){const base=c.mons.find(m=>m.id===c.buildOverride!.id),key=base?.id??'free:'+c.buildOverride.species;const entry=slot(base??c.buildOverride,base?'collection':'free');s.allies[key]=updateSlot(entry,calculatorFighter(c.buildOverride));s.leftKey=key;}
 return s;
}
function importedMovesChanged(s:CalculatorSlot,source:Mon){return s.origin==='collection'&&!!s.overrides.moves&&(!same(s.source.moves,source.moves)||s.conflicts.includes('moves'));}
function rebase(s:CalculatorSlot,source:Mon,newImport:boolean):CalculatorSlot {
 if(newImport&&s.origin==='collection')return slot(source,'collection');
 if(same(s.source,source)&&!newImport&&!importedMovesChanged(s,source))return s;
 const overrides={...s.overrides},conflicts=[...s.conflicts];
 // A changed imported moveset supersedes a previous moveset experiment.
 // Preserve other explicit build overrides and unchanged moveset experiments.
 if(importedMovesChanged(s,source))delete overrides.moves;
 for(const k of overrideKeys)if(k in overrides){if(same(overrides[k],source[k])){delete overrides[k];}else if(!same(source[k],s.source[k])&&!conflicts.includes(k))conflicts.push(k);}
 const next={...s,source:clone(source),overrides,conflicts:conflicts.filter(k=>k in overrides)};
 // Within an import, preserve explicit experiments; a new import above
 // restores collection slots completely from the authoritative save.
 const value=newImport?calculatorFighter(effective(next)):normalizeValue(s.value,effective(next));
 return {...next,value,...(newImport?{conditions:{}}:{})};
}
export function reconcileCalculatorSession(s:CalculatorSession,c:CalculatorContext):CalculatorSession {
 if(s.player!==c.player)return newCalculatorSession(c);
 if(s.bossId!==c.boss.id){const fresh=newCalculatorSession(c);if(s.readinessIds&&s.saveRevision===c.saveRevision)fresh.readinessIds=normalizeReadinessTeam(s.readinessIds,c.mons);return fresh;}
 let changed=false;const newImport=s.saveRevision!==c.saveRevision,allies={...s.allies},enemies={...s.enemies},messages=[...s.messages];let leftKey=s.leftKey;
 for(const [k,v]of Object.entries(allies)){if(v.origin!=='collection')continue;const source=c.mons.find(m=>m.id===v.source.id);if(!source){delete allies[k];changed=true;if(leftKey===k){leftKey=null;messages.push('Le Pokémon sélectionné a disparu ou a été déclaré mort. Sélection invalidée ; un autre Pokémon vivant est choisi s’il est disponible.');}}else{try{if(importedMovesChanged(v,source))messages.push(`Attaques actualisées depuis la sauvegarde pour ${source.nickname||source.species} : ancien essai d’attaques réinitialisé.`);const next=rebase(v,source,newImport);if(next!==v){allies[k]=next;changed=true;}}catch(e){delete allies[k];changed=true;if(leftKey===k)leftKey=null;messages.push(`Pokémon indisponible : ${source.species} — ${e instanceof Error?e.message:String(e)}`);}}}
 if(s.leftKey&&!leftKey){for(const m of c.mons){try{allies[m.id]??=slot(m,'collection');leftKey=m.id;break;}catch{/* The selected invalid build was reported above. */}}}
 for(const [k,v]of Object.entries(enemies)){const i=Number(k);if(!c.boss.pokemon[i]){delete enemies[k];changed=true;continue;}const next=rebase(v,enemyMon(c,i),false);if(next!==v){enemies[k]=next;changed=true;}}
 const readinessIds=newImport?initialReadinessTeam(c.mons):s.readinessIds?normalizeReadinessTeam(s.readinessIds,c.mons):undefined;
 if(newImport){messages.push('Nouvelle sauvegarde : équipe Battle Readiness actualisée ; essais manuels et conditions temporaires des Pokémon importés réinitialisés.');if(leftKey&&allies[leftKey]?.origin==='collection'&&!readinessIds?.includes(leftKey)){leftKey=null;for(const id of readinessIds??[]){if(!id)continue;try{allies[id]??=slot(c.mons.find(m=>m.id===id)!,'collection');leftKey=id;break;}catch(e){messages.push(`Pokémon indisponible : ${e instanceof Error?e.message:String(e)}`);}}}}if(!same(readinessIds,s.readinessIds))changed=true;
 const next=!changed&&!newImport?s:{...s,saveRevision:c.saveRevision,readinessIds,leftKey,allies,enemies,messages:[...new Set(messages)]};
 return applySelectionRequest(next,c);
}
function applySelectionRequest(s:CalculatorSession,c:CalculatorContext):CalculatorSession {
 if(!c.selectionRequest||s.selectionRequest===c.selectionRequest)return s;
 let next=selectCalculatorEnemy(s,c,c.index);const ally=c.mons.find(m=>m.id===c.allyId);if(ally)next=selectCalculatorAlly(next,ally);return {...next,selectionRequest:c.selectionRequest};
}
export function calculatorBoard(s:CalculatorSession){const own=s.leftKey?s.allies[s.leftKey]:undefined,enemy=s.enemies[s.index];return {left:own?.value??null,right:enemy.value,field:{...s.field,attackerSide:{...s.field.attackerSide,...own?.conditions},defenderSide:{...s.field.defenderSide,...enemy.conditions}}};}
export function selectCalculatorAlly(s:CalculatorSession,mon:Mon,origin:'collection'|'free'='collection'):CalculatorSession{
 const key=origin==='free'?'free:'+mon.species:mon.id;return {...s,leftKey:key,allies:{...s.allies,[key]:s.allies[key]??slot(mon,origin)}};
}
export function selectCalculatorEnemy(s:CalculatorSession,c:CalculatorContext,index:number):CalculatorSession{
 if(!Number.isInteger(index)||!c.boss.pokemon[index])throw new Error('Emplacement adverse invalide.');
 return {...s,index,opponentCleared:false,enemies:{...s.enemies,[index]:s.enemies[index]??slot(enemyMon(c,index),'boss')}};
}
export function patchCalculatorSession(s:CalculatorSession,p:Partial<{left:Fighter|null;right:Fighter;field:DuelField;opponentCleared:boolean;readinessIds:string[]}>):CalculatorSession {
 let next={...s};if(p.readinessIds){if(p.readinessIds.length!==6||p.readinessIds.some(id=>typeof id!=='string')||new Set(p.readinessIds.filter(Boolean)).size!==p.readinessIds.filter(Boolean).length)throw new Error('Équipe de comparaison invalide.');next.readinessIds=[...p.readinessIds];}if('left' in p){if(!p.left)next.leftKey=null;else if(next.leftKey){next.allies={...next.allies,[next.leftKey]:updateSlot(next.allies[next.leftKey],p.left)};}}
 if(p.right)next.enemies={...next.enemies,[s.index]:updateSlot(s.enemies[s.index],p.right)};
 if(p.field){const field=clone(validateField(p.field));for(const [side,entriesKey,key]of [['attackerSide','allies',next.leftKey],['defenderSide','enemies',String(next.index)]] as const){
  const conditions:IndividualConditions={};for(const k of individualSideKeys){if(k in field[side])conditions[k]=!!field[side][k];delete field[side][k];}
  if(key!==null&&next[entriesKey][key]&&Object.keys(conditions).length){const current=next[entriesKey][key];next={...next,[entriesKey]:{...next[entriesKey],[key]:{...current,conditions:{...current.conditions,...conditions}}}};}
 }next.field=field;}
if(p.opponentCleared!==undefined)next.opponentCleared=p.opponentCleared;return next;
}
export type BuildFieldPart=number|typeof statKeys[number];
/** Restore just one explicit build override; keep other edits and battle conditions. */
export function resetCalculatorBuildField(s:CalculatorSession,side:'left'|'right',field:OverrideKey,part?:BuildFieldPart):CalculatorSession{
 const key=side==='left'?s.leftKey:String(s.index);if(key===null)return s;
 const entries=side==='left'?s.allies:s.enemies,current=entries[key];if(!current)return s;
 let mon=clone(current.value.mon);
 if(field==='moves'&&part!==undefined){if(typeof part!=='number'||!Number.isInteger(part)||part<0||part>3)throw new Error('Emplacement d’attaque invalide.');const moves=Array.from({length:Math.max(mon.moves.length,part+1)},(_,i)=>mon.moves[i]??'');moves[part]=current.source.moves[part]??'';mon.moves=Array.from({length:4},(_,i)=>moves[i]??'').every((m,i)=>m===(current.source.moves[i]??''))?clone(current.source.moves):moves;while(mon.moves.length>current.source.moves.length&&!mon.moves.at(-1))mon.moves.pop();}
 else if(field==='ivs'&&part!==undefined){if(typeof part!=='string'||!statKeys.includes(part))throw new Error('Statistique invalide.');mon.ivs={...mon.ivs,[part]:current.source.ivs[part]};}
 else if(field==='species'||field==='speciesId'){mon.species=current.source.species;mon.speciesId=current.source.speciesId;}
 else mon={...mon,[field]:clone(current.source[field])};
 const value=refreshSetup({...current.value,mon,...(field==='ability'?{abilityOn:initialAbilityOn(mon.ability)}:{}),...(field==='item'?{itemUsed:false}:{})});
 return {...s,[side==='left'?'allies':'enemies']:{...entries,[key]:updateSlot(current,value)}};
}
export function resetCalculatorSlot(s:CalculatorSession,side:'left'|'right',entryOnly=false):CalculatorSession{
 const key=side==='left'?s.leftKey:String(s.index);if(key===null)return s;const entries=side==='left'?s.allies:s.enemies,current=entries[key];if(!current)return s;
 const next=entryOnly?{...current,conditions:{},value:{...current.value,boosts:{},setup:undefined,types:[],abilityOn:initialAbilityOn(current.value.mon.ability),entryApplied:false}}:slot(current.source,current.origin);
 return {...s,[side==='left'?'allies':'enemies']:{...entries,[key]:next}};
}
function validateField(f:DuelField){
 if(!f||!f.attackerSide||!f.defenderSide)throw new Error('Terrain sauvegardé invalide.');
 const weather=['','Sun','Rain','Sand','Snow','Hail','Harsh Sunshine','Heavy Rain','Strong Winds'],terrain=['','Electric','Grassy','Psychic','Misty'];
 if(f.weather!==undefined&&!weather.includes(f.weather)||f.terrain!==undefined&&!terrain.includes(f.terrain)||f.gameType!==undefined&&!['Singles','Doubles'].includes(f.gameType))throw new Error('Météo ou terrain sauvegardé invalide.');
 for(const [k,v]of Object.entries(f)){if(['attackerSide','defenderSide','weather','terrain','gameType'].includes(k))continue;if(!['trickRoom','isGravity','isMagicRoom','isWonderRoom','isAuraBreak','isDarkAura','isFairyAura','isBeadsOfRuin','isSwordOfRuin','isTabletsOfRuin','isVesselOfRuin'].includes(k)||typeof v!=='boolean')throw new Error('Effet global sauvegardé invalide.');}
 for(const side of [f.attackerSide,f.defenderSide])for(const[k,v]of Object.entries(side)){if(k==='spikes'||k==='toxicSpikes'){if(!Number.isInteger(v)||Number(v)<0||Number(v)>(k==='spikes'?3:2))throw new Error('Pièges sauvegardés invalides.');}else if(!['isSR','isStickyWeb','isReflect','isLightScreen','isAuroraVeil','isTailwind','isSeeded','isProtected','isHelpingHand','isFriendGuard','isForesight','isSteelsurge','isGMaxVineLash','isGMaxWildfire','isGMaxCannonade','isGMaxVolcalith','isSwitching'].includes(k)||typeof v!=='boolean')throw new Error('Effet de camp sauvegardé invalide.');}
 return f;
}
export function restoreCalculatorSession(raw:unknown,c:CalculatorContext):CalculatorSession {
 if(!raw||typeof raw!=='object')return newCalculatorSession(c);const r=raw as CalculatorSession & {left?:Fighter|null;right?:Fighter};
 if(r.player&&r.player!==c.player)return newCalculatorSession(c);
 if(r.bossId!==c.boss.id){const fresh=newCalculatorSession(c);if(r.player===c.player&&r.saveRevision===c.saveRevision&&Array.isArray(r.readinessIds)&&r.readinessIds.every(id=>typeof id==='string'))fresh.readinessIds=normalizeReadinessTeam(r.readinessIds,c.mons);return fresh;}
 const version=(raw as {version?:unknown}).version;if(version!==undefined&&version!==1&&version!==2)throw new Error('Version de brouillon non prise en charge.');
 validateField(r.field);
 if(r.version===2){if(typeof r.saveRevision!=='string'||!Array.isArray(r.messages)||r.messages.some(m=>typeof m!=='string')||!Number.isInteger(r.index)||!c.boss.pokemon[r.index])throw new Error('Métadonnées de session invalides.');if(!r.allies||!r.enemies||!r.enemies[r.index]||r.leftKey!==null&&!r.allies[r.leftKey])throw new Error('Sélection sauvegardée invalide.');
 if(r.readinessIds!==undefined&&(!Array.isArray(r.readinessIds)||r.readinessIds.some(id=>typeof id!=='string')))throw new Error('Équipe de comparaison invalide.');
 const next=clone(r);for(const entry of [...Object.values(next.allies),...Object.values(next.enemies)]){entry.conditions??={};for(const [k,v]of Object.entries(entry.conditions))if(!individualSideKeys.includes(k as typeof individualSideKeys[number])||typeof v!=='boolean')throw new Error('Condition individuelle sauvegardée invalide.');if(!['collection','free','boss'].includes(entry.origin)||!entry.overrides||!Array.isArray(entry.conflicts))throw new Error('Source de build invalide.');for(const k of Object.keys(entry.overrides))if(!overrideKeys.includes(k as OverrideKey))throw new Error('Surcharge inconnue.');entry.value=normalizeValue(entry.value,effective(entry));}
 return reconcileCalculatorSession(next,c);}
 // Version 1 mixed imported data and edits: never infer a hidden override from
 // a stale copy. Recover field and valid selection; explicitly announce reset.
 let next=newCalculatorSession({...c,buildOverride:undefined,selectionRequest:undefined});next.field=clone(r.field);for(const side of [next.field.attackerSide,next.field.defenderSide])for(const k of individualSideKeys)delete side[k];next.messages=['Ancien brouillon migré : données importées actualisées ; anciennes modifications individuelles réinitialisées.'];
 if(r.left){try{validateCalculatorMon(r.left.mon);}catch(e){next.messages.push(`Ancien build écarté : ${e instanceof Error?e.message:String(e)}`);}const current=c.mons.find(m=>m.id===r.left!.mon?.id);if(current)next=selectCalculatorAlly(next,current);else if(r.left.mon?.location==='Simulation libre'){next=selectCalculatorAlly(next,r.left.mon,'free');}}else next.leftKey=null;
 if(Number.isInteger(r.index)&&c.boss.pokemon[r.index])next=selectCalculatorEnemy(next,c,r.index);
 return applySelectionRequest(next,c);
}

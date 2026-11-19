import type {AIRole,ScoredAction} from './aiScoring';
import type {Actor,Conditions} from './tactics';
import {aiDamage,aiGoesFirst} from './aiDamage';
import {activeItem,inflictStatus,usableMove} from './battleEffects';
import {battleTypes} from './advancedState';
import {buildPokemon} from './engine';
import {rrMoveData,rrMoveFacts} from './rrMoveCatalog';

// Native RR 4.1: IncreaseStatusViability 090C5C90, ShouldRecover 090C4C08.
// Counterparts: CFRU b637a27 src/Battle_AI/{ai_positives,ai_negatives,ai_util,ai_advanced}.c.
export const STATUS_RULE_SOURCE='https://github.com/Skeli789/Complete-Fire-Red-Upgrade/tree/b637a27/src/Battle_AI';
export function statusViability(role:AIRole,boost:number,foeCan2HKO:boolean){
 switch(role){case 'attacker':return 0;case 'setup':return foeCan2HKO?0:3;
 case 'status':case 'phazer':return 4+boost;case 'stall':case 'cleric':return 3+boost;
 case 'screens':return 2+boost;case 'hazards':return 3;case 'baton':return boost>=3?1:0;default:return 0;}
}
const moves=(a:Actor,category:string)=>a.mon.moves.filter(m=>rrMoveData(m)?.category===category);
const legalAttacks=(a:Actor)=>a.mon.moves.filter(m=>rrMoveData(m)?.category!=='Status'&&usableMove(a,m));
const maxHP=(a:Actor)=>a.mon.stats.hp??buildPokemon(a.mon).maxHP();
const residual=(a:Actor)=>['brn','psn','tox'].includes(a.unit.status)||!!(a.unit.seedSource||a.unit.curse||a.unit.nightmare);
/** These helpers deliberately leave unported residual/weather and player-prediction branches uncertain. */
export function applyRRStatusRules(r:ScoredAction,a:Actor,b:Actor,c:Conditions,playerBench?:Actor[]){
 const move=r.action.move,role=r.role;
 const full=structuredClone(a);full.unit.hp=maxHP(a);
 const incoming=legalAttacks(b).map(m=>({move:m,d:aiDamage(b,full,m,c)}));
 const highest=Math.max(0,...incoming.map(x=>x.d.estimate));
 const canKO=highest>=a.unit.hp,can2=highest*2>=a.unit.hp;
 const reply=incoming.reduce((best,x)=>x.d.estimate>(best?.d.estimate??-1)?x:best,undefined as typeof incoming[number]|undefined)?.move??'';
 const first=aiGoesFirst(a,b,move,reply,c);
 const add=(id:string,delta:number,label:string)=>{if(!delta)return;r.score+=delta;r.scoreMin+=delta;r.scoreMax+=delta;r.rules.push({id,delta,label,validation:['status','stall'].includes(role)?'observed':'hypothesis',source:STATUS_RULE_SOURCE});};
 const interval=(id:string,upper:number,label:string)=>{if(!upper)return;r.scoreMax+=upper;r.unresolved=true;r.uncertainties.push(label);r.rules.push({id,delta:0,label,validation:'hypothesis',source:STATUS_RULE_SOURCE});};
 const bonus=(boost:number)=>statusViability(role,boost,can2);
 if(rrMoveFacts(move)?.effect===1&&!inflictStatus(a,structuredClone(b),'slp',c))add('rr-sleep-blocked',-10,'Sommeil impossible : malus négatif RR, capacité toujours sélectionnable');
 if(move==='Tailwind'){
  const own=a.key.startsWith('a-')?c.allies:c.enemies;
  if(own.tailwind||c.trickRoom&&(c.trickRoomTurns===undefined||c.trickRoomTurns>1))add('rr-tailwind-active',-10,'Vent Arrière déjà actif ou Distorsion non expirante');
  add('rr-tailwind',bonus(['screens','baton','cleric','phazer'].includes(role)?2:1),'Vent Arrière : IncreaseTailwindViability, rôle simple');
 }
 if(['Roar','Whirlwind'].includes(move)){
  // Positives and negatives are separate ROM passes: an impossible action can
  // receive -10 and still receive the positive helper bonus, just like Imprison.
  const hasReplacement=playerBench?.some(p=>p.unit.hp>0);
  if(c.noSwitch||b.unit.ingrain||b.mon.ability==='Suction Cups'||hasReplacement===false)add('rr-phaze-blocked',-10,'Phazing : réserve absente, ancrage ou Ventouse');
  if(playerBench===undefined)interval('rr-phaze-party',8,'Phazing : réserve non connue.');
  const stored=b.mon.moves.some(m=>['Stored Power','Power Trip'].includes(m)&&usableMove(b,m));
  const usefulBoost=Object.entries(b.unit.boosts).some(([stat,value])=>value>0&&(stored||['spe','acc','eva'].includes(stat)||stat==='atk'&&moves(b,'Physical').length>0||stat==='spa'&&moves(b,'Special').length>0||stat==='def'&&(moves(a,'Physical').length>0||b.mon.moves.includes('Body Press'))||stat==='spd'&&moves(a,'Special').length>0))||!!b.unit.flashFire&&b.mon.moves.some(m=>rrMoveData(m)?.type==='Fire'&&rrMoveData(m)?.category!=='Status');
  const ownDamage=legalAttacks(a).map(m=>aiDamage(a,b,m,c));
  const ownKO=ownDamage.some(d=>d.aiKO),unknownKO=ownDamage.some(d=>d.calculationFailed&&d.max>=b.unit.hp);
  const hazardSide=b.key.startsWith('a-')?c.allies:c.enemies;
  const reason=usefulBoost||role==='phazer'&&(hazardSide.rocks||hazardSide.spikes>0||(hazardSide.toxicSpikes??0)>0);
  const unknownSubstitute=!!b.unit.substituteHP&&move!=='Roar'&&a.mon.ability!=='Infiltrator';
  if(!ownKO&&reason){if(unknownSubstitute)interval('rr-phaze-substitute',role==='phazer'?8:bonus(2),'Phazing : drapeau natif de contournement du clone non capturé ; bonus conditionnel.');else if(unknownKO)interval('rr-phaze-unknown-ko',8,'ShouldPhaze : KO préalable non déterminable.');else add('rr-phaze',role==='phazer'?(canKO?1:8):bonus(2),'ShouldPhaze : pas de KO disponible, boost utile ou hazards du rôle phazer');}
 }
 const lower=['Tail Whip','Leer','Screech'].includes(move)?'def':['Eerie Impulse','Confide'].includes(move)?'spa':null;
 if(lower){
  const ability=b.mon.ability;
  const blocked=['Clear Body','White Smoke','Full Metal Body','Contrary','Defiant','Competitive'].includes(ability)||ability==='Big Pecks'&&lower==='def';
  const canFinish=legalAttacks(a).some(m=>aiDamage(a,b,m,c).aiKO);
  // ROM stage >4 means >-2, NOT merely above the minimum (-6).
  if((b.unit.boosts[lower]??0)>-2&&!blocked&&(lower==='def'?moves(a,'Physical').length:moves(b,'Special').length)&&!(!first&&canFinish))add('rr-stat-drop',bonus(1),'Baisse utile : seuil > -2, couverture et rôle RR');
 }
 if(move==='Focus Energy'){
  if(a.unit.focusEnergy)add('rr-focus-active',-10,'Puissance déjà active : malus négatif RR');
  add('rr-focus',bonus(['Super Luck','Sniper'].includes(a.mon.ability)||['Scope Lens','Razor Claw'].includes(activeItem(a))?2:1),'Puissance : bonus de rôle, renforcé par le talent/objet critique');
 }
 if(move==='Imprison'){
  if(a.unit.imprison)add('rr-imprison-active',-10,'Possessif déjà actif : -10 avant le bonus positif');
  add('rr-imprison',bonus(1),'Possessif : branche de base du helper RR');
  if(b.mon.moves.some(m=>a.mon.moves.includes(m)))interval('rr-imprison-prediction',bonus(3)-bonus(1),'Possessif : +3 au lieu de +1 si la prédiction interne du joueur est partagée ; prédiction non reconstruite.');
 }
 if(move==='Will-O-Wisp'){
  const physical=moves(b,'Physical').length>0,hex=a.mon.moves.some(m=>['Hex','Infernal Parade'].includes(m)&&aiDamage(a,b,m,c).max>0);
  const ability=b.mon.ability;
  const bad=!inflictStatus(a,structuredClone(b),'brn',c)||['Shed Skin','Quick Feet'].includes(ability)||ability==='Magic Guard'&&!hex||ability==='Guts'&&physical||ability==='Flare Boost'&&moves(b,'Special').length>0||ability==='Marvel Scale'&&moves(a,'Physical').length>0||ability==='Natural Cure'&&!!playerBench?.some(p=>p.unit.hp>0)||b.mon.moves.some(m=>['Facade','Psycho Shift'].includes(m));
  if(!bad){
   if(ability==='Synchronize'||ability==='Hydration'&&c.weather==='Rain')interval('rr-burn-context',bonus(3),'Brûlure : synchronisation/météo, branche non résolue.');
   else{const boost=physical||hex?2:1;add('rr-burn',bonus(boost),'Feu Follet : utilité physique/Hex et rôle RR');
    if(incoming.some(x=>rrMoveData(x.move)?.category==='Physical'&&x.d.estimate>=a.unit.hp))interval('rr-burn-prediction',bonus(3)-bonus(boost),'Brûlure : bonus renforcé si la prédiction interne est un coup physique mortel.');}
  }
 }
 if(move==='Rest'){
  // AI_RECOVERY already contributes -10 at full HP; CanRest adds another -10.
  if(a.unit.hp>=maxHP(a)){add('rr-rest-unusable',-10,'Repos impossible à PV pleins : malus supplémentaire');return;}
  if(a.unit.healBlock||a.unit.status==='slp'||['Insomnia','Vital Spirit','Sweet Veil','Comatose'].includes(a.mon.ability))return;
  // OffensiveSetupMoveInMoveset excludes defensive-only moves such as Harden.
  const setup=b.mon.moves.some(m=>usableMove(b,m)&&[10,13,16,50,52,53,56,198,199,208,211,212,142].includes(rrMoveFacts(m)?.effect??-1));
  // RR 090DEF80 temporarily sets HP to max, but 090DEB8C calls the cached
  // GetFinalAIMoveDamage (090DEAC4). Entries computed before the helper remain
  // clipped to the original HP. Recalculating them at full HP changes the AI.
  const tanks=legalAttacks(b).every(m=>aiDamage(b,a,m,c).estimate<Math.floor(maxHP(a)/3));
  const support=['Chesto Berry','Lum Berry'].includes(activeItem(a))||a.mon.moves.some(m=>['Sleep Talk','Snore'].includes(m))||['Shed Skin','Early Bird'].includes(a.mon.ability);
  const amount=maxHP(a)-1; // GetAmountToRecoverBy caps recovery at maxHP-1, not missing HP.
  const recovered=Math.min(maxHP(a),a.unit.hp+amount-(first?0:highest));
  const recoveryBonus=['stall','phazer'].includes(role)?8:bonus(3);
  if(c.weather||c.terrain||residual(a)||a.unit.ingrain||a.unit.aquaRing){interval('rr-rest-residual',recoveryBonus,'Repos : résiduels et météo de la simulation de soin non entièrement transcrits.');return;}
  if(!(tanks&&!setup||support)){
   if(residual(b)&&role==='stall')add('rr-rest-stall',recoveryBonus,'Repos : adversaire sous dégâts résiduels, rôle stall');
   else if(a.unit.status)interval('rr-rest-status-rng',recoveryBonus,'Repos sous statut : porte aléatoire de la ROM non observée.');
   return;
  }
  if(first&&canKO&&highest<recovered||!first&&!canKO&&can2&&!['slp','frz'].includes(b.unit.status)&&highest<recovered)add('rr-recovery',recoveryBonus,'ShouldRecover : survit au soin et échappe au K.-O.');
  else if(first&&can2&&!['slp','frz'].includes(b.unit.status)&&amount>a.unit.hp)interval('rr-recovery-rng',recoveryBonus,'ShouldRecover : branche simulatedRNG[1]&1 non observée, bonus conditionnel.');
 }
 if(rrMoveFacts(move)?.effect===0x2a&&role==='stall'&&!battleTypes(b).includes('Ghost')&&!b.mon.moves.includes('Rapid Spin')&&!b.unit.trapped){
  if(playerBench===undefined){interval('rr-trap-party',7,'Piégeage : réserves adverses inconnues.');return;}
  if(!playerBench.some(p=>p.unit.hp>0)||canKO||!first&&can2)return;
  if(residual(a)||c.weather){interval('rr-trap-secondary',7,'Piégeage : WillFaintFromSecondaryDamage non entièrement transcrit.');return;}
  add('rr-trap',7,'ShouldTrap : stall, remplaçant disponible, survie au seuil RR');
 }
}

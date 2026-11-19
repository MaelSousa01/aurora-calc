import {absorbAbilities,usesDoubleStrategy,RR_AI_SOURCE} from './rrAiEvidence';
import {effectiveActor} from './advancedState';
import {requiresReadiedAttack,rrMoveFacts} from './rrMoveCatalog';
import {buildPokemon,resolveMove} from './engine';
import {activeItem,inflictStatus,supportEffect,usableMove} from './battleEffects';
import {mechanicsMove} from './combatMechanics';
import {possibleActions,type Action,type Actor,type Conditions} from './tactics';
import {AI_REFERENCE,aiDamage,aiGoesFirst,aiSpeed,priority,type AIDamage,type AIRule,type Validation} from './aiDamage';
import {voluntarySwitches,type VoluntarySwitch} from './aiSwitch';

export type AIRole='attacker'|'setup'|'status'|'stall'|'cleric'|'screens'|'hazards'|'phazer'|'baton'|'utility'|'room-attacker'|'room-setter'|'team';
export interface ScoredAction {action:Action;score:number;scoreMin:number;scoreMax:number;rules:AIRule[];uncertainties:string[];damage?:AIDamage;role:AIRole;unresolved?:boolean;conditionalWeight?:number;}
export interface EnemyDecision {actor:string;role:AIRole;choices:ScoredAction[];switches:VoluntarySwitch[];uncertain:boolean;}
export interface EnemyPrediction {decisions:EnemyDecision[];anticipated:Action[];uncertainties:string[];format:'Singles'|'Doubles';}
const has=(a:Actor,names:string[])=>a.mon.moves.some(m=>names.includes(resolveMove(m)??m));
const protections=['Protect','Detect',"King's Shield",'Spiky Shield','Baneful Bunker','Silk Trap','Obstruct','Burning Bulwark'];
const boosting=(a:Actor)=>a.mon.moves.filter(m=>supportEffect(m)?.kind==='boost'||['Power-Up Punch','Flame Charge','Trailblaze'].includes(m)).length;
export function aiRole(a:Actor,double:boolean,c:Conditions,hasBench=true):AIRole {
 const attacks=a.mon.moves.filter(m=>mechanicsMove(m)?.category!=='Status'&&!['Fake Out','Nuzzle'].includes(resolveMove(m)??m)).length;
 const protect=has(a,protections),boosts=boosting(a);
 if(double){
  if(has(a,['Trick Room']))return attacks<=1?'room-setter':'room-attacker';
  if(['Room Service','Iron Ball','Macho Brace'].includes(activeItem(a)))return 'room-attacker';
  if(has(a,['Follow Me','Rage Powder'])||has(a,['Fake Out'])&&(a.mon.ability==='Intimidate'||has(a,['U-turn','Volt Switch','Flip Turn'])))return 'utility';
  if(has(a,['Roar','Whirlwind','Haze','Clear Smog']))return attacks>=3||attacks===2&&protect?'setup':'phazer';
  if(attacks===4||attacks===3&&protect)return 'attacker';
  if(attacks+boosts===3||attacks+boosts===2&&protect)return 'setup';
  if(has(a,['Reflect','Light Screen','Tailwind','Safeguard','Heal Bell','Aurora Veil']))return 'team';return 'utility';
 }
 for(const m of a.mon.moves){if(m==='Baton Pass'&&hasBench)return 'baton';if(['Haze','Clear Smog'].includes(m))return 'phazer';if(['Wish','Heal Bell'].includes(m))return 'cleric';if([0x2a,0x6a].includes(rrMoveFacts(m)?.effect??-1))return 'stall';if(['Choice Band','Choice Specs','Choice Scarf','Assault Vest'].includes(activeItem(a)))return 'attacker';}
 if(has(a,['Reflect','Light Screen','Aurora Veil']))return 'screens';
 const ground=a.key.startsWith('a-')?c.enemies:c.allies;
 if(a.mon.moves.some(m=>m==='Stealth Rock'&&!ground.rocks||m==='Spikes'&&ground.spikes<3||m==='Toxic Spikes'&&(ground.toxicSpikes??0)<2||m==='Sticky Web'&&!ground.stickyWeb))return has(a,['Roar','Whirlwind'])?'phazer':'hazards';
 const direct=a.mon.moves.filter(m=>mechanicsMove(m)?.category!=='Status').length;
 if(direct>=2&&!has(a,['Leech Seed']))return boosts?'setup':a.mon.moves.some(m=>mechanicsMove(m)?.category==='Status')?'status':'attacker';return 'stall';
}
const ladders:Partial<Record<AIRole,number[]>>={
 attacker:[0,9,9,9,9,10,11,11,13,14,16,17,19],setup:[0,4,4,4,4,9,11,11,12,13,15,16,19],
 'room-attacker':[0,3,3,3,3,9,10,10,11,14,15,16,18],
 'room-setter':[0,0,0,0,0,1,2,2,3,4,5,6,18],utility:[0,0,0,0,0,1,1,1,2,3,8,9,18],
 phazer:[0,0,0,0,0,0,4,4,5,6,7,8,18],team:[0,0,0,0,0,0,0,0,0,2,7,9,16]
};
function source(double:boolean){return RR_AI_SOURCE+(double?'doubles/moves-and-targets.md':'singles/move-or-switch.md');}
function strongest(a:Actor,b:Actor,c:Conditions){return a.mon.moves.map(m=>resolveMove(m)??m).filter(m=>mechanicsMove(m)?.category!=='Status'&&usableMove(a,m)).map(move=>({move,d:aiDamage(a,b,move,c)})).sort((x,y)=>y.d.estimate-x.d.estimate||priority(a,y.move)-priority(a,x.move))[0];}
/** Scores are explanatory intervals when an undocumented condition or RNG branch remains. */
export function scoreEnemy(a:Actor,allies:Actor[],enemies:Actor[],c:Conditions,reserve:Actor[]=[],partnerActions:Action[]=[]):EnemyDecision {
 const double=usesDoubleStrategy(allies,enemies),role=aiRole(a,double,c,reserve.length>0);
 const candidates=possibleActions(a,allies,enemies,[],true).filter(x=>x.kind!=='other'||x.move==='Recharge');
 // D1: even spread moves are scored separately against each selectable foe.
 // possibleActions intentionally uses a single execution placeholder for areas;
 // the AI scorer must not inherit that reduction.
 if(double)for(const action of [...candidates])if(action.kind==='attack'&&['allAdjacent','allAdjacentFoes','all'].includes(mechanicsMove(action.move)?.target??''))for(const f of allies.filter(f=>f.unit.hp>0))if(!candidates.some(r=>r.move===action.move&&r.target===f.key))candidates.push({...action,target:f.key});
 // Unknown status moves must stay visible as uncertain, not disappear from the prediction.
 for(const raw of a.mon.moves){const move=resolveMove(raw);if(move&&mechanicsMove(move)?.category==='Status'&&usableMove(a,move,true)&&!candidates.some(x=>x.move===move))for(const b of allies.filter(x=>x.unit.hp>0))candidates.push({actor:a.key,kind:protections.includes(move)?'protect':'support',move,target:b.key});}
 const decisions=candidates.map(action=>{
  const target=allies.find(b=>b.key===action.target)??enemies.find(b=>b.key===action.target)??allies.find(b=>b.unit.hp>0)!;
  const foe=allies.find(b=>b.key===action.target)??allies.find(b=>b.unit.hp>0)!;const md=mechanicsMove(action.move)!;
  const row:ScoredAction={action,score:100,scoreMin:100,scoreMax:100,rules:[],uncertainties:[],role};
  const add=(id:string,label:string,delta:number,validation:Validation='hypothesis')=>{row.score+=delta;row.scoreMin+=delta;row.scoreMax+=delta;row.rules.push({id,label,delta,validation,source:source(double)});};
  const uncertain=(label:string,min?:number,max?:number)=>{row.uncertainties.push(label);const documented=label.startsWith('Malus aléatoire de riposte')||label.startsWith('Bonus de baisse de Vitesse')||label.startsWith('Bonus de K.-O. lent')||label.startsWith('Condition de pivot')||label.startsWith('Dernier Pokémon');if(documented&&min!==undefined&&max!==undefined){row.scoreMin+=min;row.scoreMax+=max;}else row.unresolved=true;};
  const predicted=strongest(foe,a,c),first=aiGoesFirst(a,foe,action.move,predicted?.move??'',c);
  const damage=action.kind==='attack'?aiDamage(a,foe,action.move,c):undefined;row.damage=damage;if(damage)row.uncertainties.push(...damage.uncertainties);
  if(action.kind==='attack'){
   if(damage!.max===0&&!damage!.calculationFailed&&!['Counter','Mirror Coat','Metal Burst','Future Sight'].includes(action.move)){
    // Type immunity (-30) and absorbing ability (-40) are distinct observed doubles scores (D4).
    const absorbed=absorbAbilities[md.type]?.includes(effectiveActor(foe).mon.ability)&&!['Mold Breaker','Teravolt','Turboblaze'].includes(effectiveActor(a).mon.ability);
    add(absorbed?'absorb-immunity':'immune',absorbed?'Talent absorbant : attaque sans effet':'Attaque sans effet',double?(absorbed?-40:-30):-15,double?'observed':'verified');
    if(absorbed&&!double)uncertain('Malus simple contre un talent absorbant : montant RR non validé.');
   }
   else if(!double){const best=strongest(a,foe,c);if(damage!.aiKO&&first&&!foe.unit.destinyBond){add('fast-ko','K.-O. estimé par l’IA et considéré comme plus rapide',9,'verified');if(typeof (md as unknown as {accuracy?:number}).accuracy==='number'&&(md as unknown as {accuracy:number}).accuracy<70)uncertain('Condition de précision du bonus K.-O. non résolue.',-9,0);}
    else if(damage!.aiKO&&!has(a,protections)){if(role==='attacker'||role==='status')add('slow-ko','K.-O. estimé en agissant après',8,'verified');else if(role==='setup'){add('slow-ko','K.-O. estimé après, rôle placement',6,'verified');uncertain('Dernier Pokémon du joueur : bonus de K.-O. lent potentiellement +8.',0,2);}else uncertain('Bonus de K.-O. lent dépendant du rôle et de conditions non résolues.',3,9);}
    else if(best?.move===action.move)add('strongest','Attaque la plus forte selon l’estimation IA',2,'verified');
   }
   if(!double&&damage&&!damage.aiKO){
    const best=strongest(a,foe,c);
    const tied=best&&best.d.estimate>0?a.mon.moves.filter(m=>mechanicsMove(m)?.category!=='Status'&&usableMove(a,m)&&!['Counter','Mirror Coat','Future Sight'].includes(m)&&aiDamage(a,foe,m,c).estimate===best.d.estimate&&priority(a,m)===priority(a,best.move)):[];
    if(tied.length>1&&tied.includes(action.move)){
     const marked=row.rules.find(r=>r.id==='strongest');
     if(marked){row.scoreMin-=marked.delta;marked.validation='hypothesis';}else row.scoreMax+=2;
     row.unresolved=true;row.uncertainties.push('Égalité de dégâts avant le bonus +2 : départage interne RR (précision, contact, recul, puis RNG). Le score ponctuel conserve une convention de calcul ; les bornes incluent les autres gagnants possibles.');
    }
   }
   if(['Counter','Mirror Coat'].includes(action.move)){uncertain('Malus aléatoire de riposte : 50 % des tirages retirent 10 points.',-10,0);if(!predicted)uncertain('Prédiction de l’action du joueur incomplète.',-100,0);}
   if(['U-turn','Volt Switch','Flip Turn'].includes(action.move)&&reserve.length)uncertain('Condition de pivot non entièrement reproduite (bonus ou malus selon le rôle).',-9,9);
   if(!double&&['Bulldoze','Icy Wind','Electroweb','Mud Shot','Rock Tomb','Low Sweep','Drum Beating','Pounce'].includes(action.move)&&aiSpeed(a,c)<=aiSpeed(foe,c)&&!foe.unit.substituteHP&&!['Clear Body','White Smoke','Contrary','Shield Dust'].includes(foe.mon.ability)&&activeItem(foe)!=='Clear Amulet'&&activeItem(foe)!=='Covert Cloak'&&a.mon.ability!=='Sheer Force'&&!a.mon.moves.some(m=>aiDamage(a,foe,m,c).aiKO&&aiGoesFirst(a,foe,m,predicted?.move??'',c)))uncertain('Bonus de baisse de Vitesse appliqué sur un tirage sur deux.',0,3);
  } else {
   const effect=supportEffect(action.move);
   if(action.kind==='protect'){
    if(foe.mon.ability==='Unseen Fist')uncertain('Protection évitée contre Poing Invisible : pénalité exacte non transcrite.');
    else uncertain('Bonus de protection dépendant du danger, des résiduels et du rôle.',0,double?15:9);
    if((a.unit.protectStreak??(a.unit.protectedLast?1:0))>=2)add('repeat-protect','Troisième protection ou suivante',double?-10:-6);
   }else if(effect?.kind==='status'){
    const clone=structuredClone(foe);const works=inflictStatus(a,clone,effect.status!,c);
    if(!works){if(['tox','psn'].includes(effect.status!))add('status-blocked','Poison déjà présent, immunité ou terrain protecteur',double?-20:-10,'verified');else uncertain('Statut bloqué : pénalité exacte non transcrite.');}
    else if(action.move==='Toxic'){if(double)uncertain('Bonus de Toxic dépendant du rôle double : non résolu.',0,11);else add('toxic','Empoisonnement durable',has(a,['Venoshock','Barb Barrage'])||a.mon.ability==='Merciless'?2:1);}
    else if(effect.status==='par'){if(aiSpeed(a,c)>aiSpeed(foe,c))add('already-fast','Déjà plus rapide',double?-4:-2);else uncertain('Paralysie : contrôle de Vitesse selon le rôle.',0,9);if(has(foe,['Rest']))add('rest','L’adversaire connaît Repos',double?-10:-5);}
    else uncertain('Bonus de statut et conditions de rôle partiellement documentés.',0,9);
   }else if(action.move==='Taunt'&&foe.mon.moves.some(m=>mechanicsMove(m)?.category==='Status'&&usableMove(foe,m,true))){if(double)uncertain('Provoc en double : bonus dépendant du rôle et du contrôle de zone.',0,15);else add('taunt','Le joueur connaît une capacité de statut utilisable',8);}
   else if(effect?.kind==='heal'||effect?.kind==='rest'){if(a.unit.hp>=buildPokemon(a.mon).maxHP())uncertain('Soin à PV pleins sans bénéfice : pénalité exacte non transcrite.');else uncertain('Soin : seuils, rôle et tirage non entièrement résolus.',0,double?16:9);}
   else if(effect?.kind==='boost'){const blocked=foe.mon.ability==='Unaware'||(predicted?.d.estimate??0)*(first?1:2)>=a.unit.hp;if(blocked)uncertain('Placement risqué ou ignoré par Inconscient : score exact non connu.',-15,0);else uncertain('Placement possible ; bonus exact / tirage non résolus.',0,9);}
   else uncertain('Règle de cette capacité non entièrement reproduite.',-30,double?19:9);
  }
  if(action.move==='Last Resort'&&(a.mon.moves.length<2||a.mon.moves.filter(m=>(resolveMove(m)??m)!=='Last Resort').some(m=>!a.unit.movesUsed?.includes(resolveMove(m)??m))))add('last-resort-unready','Dernier Recours : autres capacités non utilisées depuis l’entrée',-10,'verified');
  if(action.move==='Fake Out'){if(a.unit.turnsActive===undefined)uncertain('Ancien état : premier tour actif inconnu, Bluff pourrait être indisponible.',double?-40:-18,0);if((a.unit.turnsActive??0)>0)add('late-fakeout','Bluff après le premier tour actif',double?-20:-10,'tested');else add('fakeout','Bluff au premier tour actif',double?(['attacker','setup'].includes(role)?15:['room-attacker','room-setter','team'].includes(role)?17:19):8,'tested');}
  if(requiresReadiedAttack(action.move)&&!predicted)add('sucker','Pas d’attaque du joueur prédite',-10);
  return row;
 });
 if(double){
  // A single damaging winner per target, using the documented role ladder.
  for(const foe of allies.filter(b=>b.unit.hp>0)){
   const attacks=decisions.filter(r=>r.action.kind==='attack'&&r.action.target===foe.key&&r.damage!.max>0&&!['Fake Out','Nuzzle','Counter','Mirror Coat'].includes(r.action.move));
   const points=(r:ScoredAction)=>{const md=mechanicsMove(r.action.move)!;const spread=['allAdjacent','allAdjacentFoes','all'].includes(md.target??'');let total=0;
    for(const f of spread?allies.filter(x=>x.unit.hp>0):[foe]){const d=aiDamage(a,f,r.action.move,c);const handled=partnerActions.some(p=>{const partner=enemies.find(e=>e.key===p.actor);return partner&&p.target===f.key&&aiGoesFirst(partner,f,p.move,strongest(f,partner,c)?.move??'',c)&&aiDamage(partner,f,p.move,c).aiKO;});if(handled||d.max===0)continue;
     // D2: +4 hit; +2 KO, otherwise +1 only for the strongest move.
     let p=4+(d.aiKO&&!f.unit.destinyBond?2:strongest(a,f,c)?.move===r.action.move?1:0);
     const ability=effectiveActor(f).mon.ability,ours=effectiveActor(a).mon.ability;
     const secondaryChance=(rrMoveFacts(r.action.move)?.secondaryEffectChance??0)*(ours==='Serene Grace'?2:1);
     const speedHit=['Bulldoze','Icy Wind','Electroweb','Mud Shot','Rock Tomb','Low Sweep','Drum Beating','Pounce'].includes(r.action.move);
     const usefulSpeedDrop=speedHit&&secondaryChance>=50&&!c.trickRoom&&aiSpeed(a,c)<=aiSpeed(f,c)&&(f.unit.boosts.spe??0)>-6&&!f.unit.substituteHP&&!['Clear Body','White Smoke','Full Metal Body','Contrary','Shield Dust'].includes(ability)&&!['Clear Amulet','Covert Cloak'].includes(activeItem(f))&&ours!=='Sheer Force';
     // Useful >=50% secondaries keep their damage points even on weak hits.
     // Only this confirmed speed-control subset is transcribed; others stay partial.
     if(allies.filter(x=>x.unit.hp>0).length>1&&!d.aiKO&&!usefulSpeedDrop)p-=d.estimate<buildPokemon(f.mon).maxHP()/4?3:d.estimate<buildPokemon(f.mon).maxHP()/3?2:0;
     total+=p;}
    if(['allAdjacent','all'].includes(md.target??'')&&enemies.some(e=>e.key!==a.key&&e.unit.hp>0&&aiDamage(a,e,r.action.move,c).max>0&&!partnerActions.some(p=>p.actor===e.key&&p.kind==='protect')))total-=3;return Math.max(0,Math.min(12,total));};
   const ranked=attacks.map(r=>({r,p:points(r)})).sort((x,y)=>y.p-x.p||(y.r.damage?.estimate??0)-(x.r.damage?.estimate??0));
   const winner=ranked[0];if(winner&&winner.p>0){const bonus=ladders[role]?.[winner.p]??0;winner.r.score+=bonus;winner.r.scoreMin+=bonus;winner.r.scoreMax+=bonus;winner.r.rules.push({id:'double-damage',label:`${winner.p} points de dégâts, rôle ${role}`,delta:bonus,validation:'tested',source:source(true)});}
  }
 }
 for(const r of decisions)if(!r.rules.length&&r.action.kind==='attack')r.uncertainties.push('Aucun bonus documenté appliqué ; d’autres règles peuvent modifier ce score.');
 decisions.sort((x,y)=>y.score-x.score||(y.damage?.estimate??0)-(x.damage?.estimate??0));
 if(double&&decisions.length){
  const top=decisions[0].score,finalists=decisions.filter(r=>r.score===top&&allies.some(a=>a.key===r.action.target));
  const groups=allies.filter(f=>f.unit.hp>0).map(foe=>({foe,rows:finalists.filter(r=>r.action.target===foe.key)})).filter(g=>g.rows.length);
  if(groups.length===2){let weights=[.5,.5];const attacker=['attacker','setup','room-attacker'].includes(role);
   if(attacker&&groups.every(g=>g.rows[0].damage)){
     const values=groups.map(g=>{const r=g.rows[0],partnerDamage=partnerActions.reduce((n,p)=>{const e=enemies.find(e=>e.key===p.actor);return n+(e&&p.target===g.foe.key&&aiGoesFirst(e,g.foe,p.move,strongest(g.foe,e,c)?.move??'',c)?aiDamage(e,g.foe,p.move,c).estimate:0);},0);
      // RR 0x090C7298 / CFRU GetTotalDamageForTargets: for a spread move,
      // BOTH hits use the BASE target's max HP denominator (including the
      // partner hit), with a separate integer division per hit. This peculiar
      // rule is confirmed by RR target traces, not a strategic preference.
      const targets=['allAdjacent','allAdjacentFoes','all'].includes(mechanicsMove(r.action.move)?.target??'')?allies.filter(f=>f.unit.hp>0):[g.foe];
      const percent=targets.reduce((n,f)=>n+Math.floor(aiDamage(a,f,r.action.move,c).estimate*100/buildPokemon(g.foe.mon).maxHP()),0)/100;
      return {ko:Number(r.damage!.estimate+partnerDamage>=g.foe.unit.hp),percent,threat:Number(g.foe.mon.moves.some(m=>aiDamage(g.foe,a,m,c).aiKO))};});
    if(values[0].ko!==values[1].ko)weights=values[0].ko?[1,0]:[0,1];
    else if((values.every(v=>v.ko)||values.every(v=>v.percent>=.5))&&values[0].threat!==values[1].threat)weights=values[0].threat?[1,0]:[0,1];
    else if(values[0].percent!==values[1].percent)weights=values[0].percent>values[1].percent?[.625,.375]:[.375,.625];
   }
   groups.forEach((g,i)=>g.rows.forEach(r=>r.conditionalWeight=weights[i]/g.rows.length));
   decisions.sort((x,y)=>y.score-x.score||(y.conditionalWeight??0)-(x.conditionalWeight??0));
  }
 }
 const switches=voluntarySwitches(a,allies,enemies,reserve,c);return {actor:a.key,role,choices:decisions,switches,uncertain:switches.length>0||decisions.some(r=>r.uncertainties.length>0)||a.mon.moves.some(m=>!resolveMove(m))};
}

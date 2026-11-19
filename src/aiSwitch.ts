import {usesDoubleStrategy,recentEntryGate,RR_AI_SOURCE} from './rrAiEvidence';
import {maximumHP} from './engine';
import {buildPokemon,resolveMove} from './engine';
import {activeItem,passiveRecovery,tacticalPokemon,usableMove} from './battleEffects';
import {canVoluntarySwitch,entryDamage,type Actor,type Conditions} from './tactics';
import {mechanicsMove} from './combatMechanics';
import {aiDamage,aiSpeed,AI_REFERENCE,priority,type AIRule,type Validation,typeEffectiveness} from './aiDamage';
import dex from './data/types.json';
import {effectiveActor} from './advancedState';

export interface IncomingPrediction {key:string;score:number;rules:AIRule[];uncertainties:string[];faints:boolean;tieWeight?:number;}
const chart=dex.matchup as Record<string,Record<string,number>>;
const stat=(a:Actor,s:'atk'|'spa'|'def'|'spd')=>{const p=tacticalPokemon(a);const stage=a.unit.boosts[s]??0;return p.rawStats[s]*(stage>=0?(2+stage)/2:2/(2-stage));};
const reset=(a:Actor):Actor=>({...a,unit:{...a.unit,boosts:{},choiceLock:'',lastMove:'',protectedLast:false}});
/** Defense-only replacement scorer: intentionally no offensive KO bonus (observed cache bug). */
export function predictIncoming(reserve:Actor[],allies:Actor[],enemies:Actor[],c:Conditions,usableParty=allies.filter(a=>a.unit.hp>0).length):IncomingPrediction[]{
 reserve=reserve.map(effectiveActor);allies=allies.map(effectiveActor);enemies=enemies.map(effectiveActor);
 const double=usesDoubleStrategy(allies,enemies);
 const foes=allies.filter(a=>a.unit.hp>0);const active=new Set(enemies.filter(a=>a.unit.hp>0).map(a=>a.key));
 const rows:IncomingPrediction[]=reserve.filter(a=>a.unit.hp>0&&!active.has(a.key)).sort((a,b)=>Number(a.key.slice(2))-Number(b.key.slice(2))).flatMap(raw=>{
  const a=reset(raw),hp=a.unit.hp-entryDamage(a,c.enemies);if(hp<=0||a.unit.status==='slp'&&(a.unit.sleepTurns??0)>0)return [];
  const rules:AIRule[]=[],uncertainties:string[]=[];let score=0,faints=false;
  const add=(id:string,label:string,delta:number,validation:Validation='verified')=>{score+=delta;rules.push({id,label,delta,validation,source:RR_AI_SOURCE+(double?'doubles':'singles')+'/post-ko-switch-in.md'});};
  if(a.unit.status==='slp'&&a.unit.sleepTurns===undefined)uncertainties.push('Réveil inconnu : cette réserve pourrait être exclue.');
  const usable=a.mon.moves.filter(m=>mechanicsMove(m)?.category!=='Status'&&mechanicsMove(m));if(!usable.length){add('no-attack','Aucune attaque offensive connue',-1,'hypothesis');return [{key:a.key,score,rules,uncertainties,faints}];}
  for(const foe of foes){let local=0;const start=rules.length;const moves=foe.mon.moves.filter(m=>mechanicsMove(m)?.category!=='Status'&&mechanicsMove(m));
   const effects=moves.map(m=>typeEffectiveness(mechanicsMove(m)!.type,a,chart));const resists=effects.length>0&&effects.every(n=>n<1);
   const damages=moves.map(m=>({move:m,d:aiDamage(foe,{...a,unit:{...a.unit,hp}},m,c)}));
   const incoming=Math.max(0,...damages.map(r=>r.d.estimate));
   const dies=incoming>=hp;faints=faints||dies;
   const hasPriorityKO=damages.some(r=>priority(foe,r.move)>0&&r.d.estimate>=hp);
   const fast=aiSpeed(a,c)>=aiSpeed(foe,c)&&(!hasPriorityKO||double);
   if(fast)add('speed',`Vitesse ≥ ${foe.mon.species}`,14);
   if(resists)add('resists',`Résiste à toutes les attaques de ${foe.mon.species}`,17);
   else {
    const physical=moves.some(m=>mechanicsMove(m)?.category==='Physical'),special=moves.some(m=>mechanicsMove(m)?.category==='Special');
    const walls=moves.length>0&&(!physical||stat(a,'def')>stat(foe,'atk'))&&(!special||stat(a,'spd')>stat(foe,'spa'));
    if(double&&usableParty>1){if(effects.some(n=>n>1))add('weak',`Faiblesse à une attaque de ${foe.mon.species}`,-1);else if(walls)add('wall',`Défenses supérieures aux statistiques offensives de ${foe.mon.species}`,2);}
    else {const recovery=passiveRecovery(a,c),twoHit=incoming*2>=hp+recovery;
     if(dies)add('ko',`K.-O. estimé à l'entrée face à ${foe.mon.species}`,double?-1:fast?-15:-39,'hypothesis');
     else if(twoHit)add('twohit',`Deux coups estimés de ${foe.mon.species}`,-1);
     else if(walls)add('wall',`Défenses strictement supérieures à ${foe.mon.species}`,2);
     uncertainties.push('Jets défensifs des réserves approximés : le facteur 96 % des anciennes notes reste non vérifié.');
    }
   }
   for(const r of rules.slice(start))local+=r.delta;score-=local;score+=Math.max(0,local);if(local<0)rules.push({id:'floor',label:'Score contre cet actif ramené au plancher zéro',delta:-local,validation:'verified',source:RR_AI_SOURCE+'singles/post-ko-switch-in.md'});
  }
  if(c.enemies.rocks||c.enemies.spikes||c.enemies.toxicSpikes)uncertainties.push('Priorité éventuelle au retrait des pièges non reproduite.');
  uncertainties.push('Offense de la réserve ignorée : comportement du cache observé, pas une garantie universelle.');
  return [{key:a.key,score,rules,uncertainties:[...new Set(uncertainties)],faints}];
 });
 const max=Math.max(...rows.map(r=>r.score));let tied=rows.filter(r=>r.score===max);
 if(!double&&tied.some(r=>!r.faints))tied=tied.filter(r=>!r.faints);
 // Sequential equal-score coin flips, conditional on these being the eligible finalists.
 tied.forEach((r,i)=>r.tieWeight=i===0?2**-(tied.length-1):2**-(tied.length-i));
 return rows.sort((a,b)=>b.score-a.score||(b.tieWeight??0)-(a.tieWeight??0));
}
/** Absorb helper tests best, second, then remaining party slots (finding 4).
 * If the scorer's best/second are tied this order is conditional; callers retain uncertainty. */
export function absorberOrder(rows:IncomingPrediction[],reserve:Actor[]):Actor[]{
 const first=rows.slice(0,2).map(r=>r.key),party=reserve.slice().sort((a,b)=>Number(a.key.slice(2))-Number(b.key.slice(2)));
 return [...first,...party.filter(a=>rows.some(r=>r.key===a.key)&&!first.includes(a.key)).map(a=>a.key)].map(k=>reserve.find(a=>a.key===k)!).filter(Boolean);
}
export interface VoluntarySwitch {action:import('./tactics').Action;reason:string;source:string;validation:Validation;maximumChance:number;uncertainties:string[];preferred?:boolean;trigger?:'absorb'|'locked'|'avoid-ko'|'immunity'|'other';}
/** Estimated player move from visible state, never the action selected in the calculator. */
export function predictedPlayerAttack(foe:Actor,target:Actor,c:Conditions){
 foe=effectiveActor(foe);target=effectiveActor(target);
 const locked=foe.unit.charging?.move??(foe.unit.encoreTurns?foe.unit.encoreMove:undefined)??(['Choice Band','Choice Specs','Choice Scarf'].includes(activeItem(foe))?foe.unit.choiceLock:undefined);
 const moves=[...new Set(foe.mon.moves.map(m=>resolveMove(m)??m))].filter(m=>mechanicsMove(m)?.category!=='Status'&&mechanicsMove(m)&&(!locked||m===(resolveMove(locked)??locked))&&(!!foe.unit.charging||usableMove(foe,m)));
 return moves.map(move=>({move,d:aiDamage(foe,target,move,c),locked:!!locked})).filter(x=>!x.d.calculationFailed).sort((x,y)=>y.d.estimate-x.d.estimate||priority(foe,y.move)-priority(foe,x.move)||y.d.max-x.d.max)[0];
}
export function voluntarySwitches(a:Actor,allies:Actor[],enemies:Actor[],reserve:Actor[],c:Conditions):VoluntarySwitch[]{
 a=effectiveActor(a);allies=allies.map(effectiveActor);enemies=enemies.map(effectiveActor);reserve=reserve.map(effectiveActor);
 if(c.noSwitch||c.fairyLockTurns||!reserve.length||a.unit.hp<=0||!canVoluntarySwitch(a,allies))return [];
 const rankings=predictIncoming(reserve,allies,enemies,c),top=rankings[0];if(!top)return [];
 const eligible=rankings.map(r=>reserve.find(b=>b.key===r.key)!).filter(Boolean),absorbOrder=absorberOrder(rankings,reserve),candidates=rankings.filter(r=>r.score===top.score).map(r=>reserve.find(b=>b.key===r.key)!);
 const double=usesDoubleStrategy(allies,enemies),recent=recentEntryGate(a,allies,enemies);
 const max=maximumHP(a.mon),threats=allies.filter(f=>f.unit.hp>0).map(foe=>({foe,best:predictedPlayerAttack(foe,a,c)}));
 type Reason={target:Actor;reason:string;validation:Validation;preferred:boolean;trigger:NonNullable<VoluntarySwitch['trigger']>};const reasons:Reason[]=[];
 const canKOFirst=(foe:Actor,predicted:string)=>a.mon.moves.some(move=>{const name=resolveMove(move)??move;if(!usableMove(a,name)||mechanicsMove(name)?.category==='Status')return false;const d=aiDamage(a,foe,name,c);return !d.calculationFailed&&d.aiKO&&aiGoesBefore(a,foe,name,predicted,c);});
 const immune=(foe:Actor,target:Actor,move:string)=>{const m=mechanicsMove(move),d=aiDamage(foe,reset(target),move,c);return !!m&&m.category!=='Status'&&(m.basePower??0)>1&&!d.calculationFailed&&d.max===0;};
 const weak=!a.mon.moves.some(m=>usableMove(a,m)&&mechanicsMove(m)?.category!=='Status'&&allies.some(f=>aiDamage(a,f,m,c).estimate>0));
 // Absorbers are a named switch rule. No invented blanket two-turn cooldown.
 if(!recent&&!Object.values(a.unit.boosts).some(n=>n>0)&&!a.unit.substituteHP){
  const absorbs:Record<string,string[]>={Fire:['Flash Fire'],Water:['Water Absorb','Dry Skin','Storm Drain'],Electric:['Volt Absorb','Lightning Rod','Motor Drive'],Grass:['Sap Sipper']};
  for(const t of threats){if(!t.best||t.best.d.estimate<=0||canKOFirst(t.foe,t.best.move))continue;const type=mechanicsMove(t.best.move)?.type??'';
   const absorber=absorbOrder.find(b=>absorbs[type]?.includes(b.mon.ability)&&immune(t.foe,b,t.best!.move));
   if(absorber){reasons.push({target:absorber,reason:`Absorber ${t.best.move}, attaque du joueur estimée sans lire son choix`,validation:'hypothesis',preferred:true,trigger:'absorb'});break;}
  }
 }
 // Timed/residual triggers are documented code hypotheses, not guarantees.
 if(!reasons.length&&((a.unit.perishTurns??99)<=1||a.unit.yawnTurns===1||a.unit.curse||a.unit.nightmare||a.unit.status==='tox'&&(a.unit.toxicTurns??1)>=4)){
  for(const target of candidates)reasons.push({target,reason:'Éviter un effet différé ou des dégâts résiduels croissants',validation:'hypothesis',preferred:true,trigger:'other'});
 }
 // A known lock is stronger evidence than merely repeating the last observed move.
 if(!reasons.length)for(const t of threats){if(!t.best?.locked||t.best.d.estimate<=0)continue;const target=eligible.find(b=>immune(t.foe,b,t.best!.move));if(target){reasons.push({target,reason:`Éviter ${t.best.move}, attaque verrouillée / en préparation : entrant immunisé`,validation:'hypothesis',preferred:true,trigger:'locked'});break;}}
 // Defensive immunity: actual calculated immunity, including ability/item and Mold Breaker.
 if(!reasons.length&&!double&&!a.unit.substituteHP)for(const t of threats){if(!t.best||t.best.d.estimate<=0||canKOFirst(t.foe,t.best.move))continue;const target=eligible.find(b=>immune(t.foe,b,t.best!.move));if(!target)continue;
  const threatened=!double&&allies.length===1&&enemies.length===1&&t.best.d.aiKO&&a.unit.hp>max*.2;
  reasons.push({target,reason:`${threatened?'Éviter le K.-O. prévu':'Anticiper'} sur ${t.best.move} : entrant immunisé`,validation:'hypothesis',preferred:threatened,trigger:threatened?'avoid-ko':'immunity'});break;
 }
 // Resistance switches remain an explicit sensitivity hypothesis, singles only.
 if(!reasons.length&&!double&&allies.length===1&&enemies.length===1&&!a.unit.substituteHP&&a.unit.hp>max*.2){
  for(const t of threats){if(!t.best?.d.aiKO||canKOFirst(t.foe,t.best.move))continue;
   const viable=eligible.filter(b=>{const incoming=aiDamage(t.foe,reset(b),t.best!.move,c),hp=b.unit.hp-entryDamage(b,c.enemies);return !incoming.calculationFailed&&incoming.max<hp&&incoming.max<t.best!.d.max;});
   if(viable.length){const bestScore=Math.max(...rankings.filter(r=>viable.some(b=>b.key===r.key)).map(r=>r.score));
    for(const target of viable.filter(b=>rankings.find(r=>r.key===b.key)?.score===bestScore))reasons.push({target,reason:`Préserver l'actif menacé par ${t.best.move} : réserve survivante et dégâts réduits`,validation:'hypothesis',preferred:true,trigger:'avoid-ko'});
    break;
   }
  }
 }
 // Save-sweeper / adverse matchup sensitivity: unlike the about-to-die rule,
 // this documented hypothesis has no generic 20% HP cutoff. It still requires
 // a bench member that resists/walls and survives the anticipated attack.
 if(!reasons.length&&!double&&allies.length===1&&!a.unit.substituteHP)for(const t of threats){
  if(!t.best||t.best.d.estimate*2<a.unit.hp||canKOFirst(t.foe,t.best.move))continue;
  const safe=eligible.filter(b=>{const r=rankings.find(r=>r.key===b.key),d=aiDamage(t.foe,reset(b),t.best!.move,c);return r?.rules.some(x=>x.id==='resists'||x.id==='wall')&&!d.calculationFailed&&d.max<b.unit.hp-entryDamage(b,c.enemies);});
  if(safe.length){safe.forEach(target=>reasons.push({target,reason:'Match-up défavorable : repli vers une réserve résistante ou défensive',validation:'hypothesis',preferred:false,trigger:'other'}));break;}
 }
 if(!reasons.length&&!recent&&weak)candidates.forEach(target=>reasons.push({target,reason:'Aucune attaque efficace disponible contre les actifs',validation:'hypothesis',preferred:true,trigger:'other'}));
 if(!reasons.length&&((a.mon.ability==='Natural Cure'&&a.unit.status&&a.unit.hp>=max/2)||(a.mon.ability==='Regenerator'&&a.unit.hp<=max/2&&threats.some(t=>t.best?.d.aiKO))))candidates.forEach(target=>reasons.push({target,reason:'Préserver le Pokémon avec son talent de sortie',validation:'hypothesis',preferred:true,trigger:'other'}));
 if(!reasons.length&&a.unit.status==='slp')candidates.forEach(target=>reasons.push({target,reason:'Sommeil : vérification aléatoire de switch',validation:'hypothesis',preferred:false,trigger:'other'}));
 if(!reasons.length&&!recent&&!threats.some(t=>t.best?.d.aiKO)&&candidates.some(b=>rankings.find(r=>r.key===b.key)?.rules.some(x=>x.id==='wall'||x.id==='resists'))&&['Physical','Special'].filter(category=>a.mon.moves.some(m=>mechanicsMove(m)?.category===category)).every(category=>(a.unit.boosts[category==='Physical'?'atk':'spa']??0)<=-3)&&a.mon.moves.some(m=>mechanicsMove(m)?.category!=='Status'))candidates.forEach(target=>reasons.push({target,reason:'Statistique offensive abaissée à -3 ou moins (conditions partielles)',validation:'hypothesis',preferred:true,trigger:'other'}));
 return reasons.map(r=>({action:{actor:a.key,kind:'switch',move:'Switch',switchTo:r.target.key},reason:r.reason,validation:r.validation,preferred:r.preferred,trigger:r.trigger,source:RR_AI_SOURCE+(double?'findings.md#doubles-mid-turn-switch':'singles/move-or-switch.md#4-when-it-switches-out-mid-turn-order-from-cfru-presence-found-in-rom'),maximumChance:.75,uncertainties:['Le switch reste conditionnel ; le moteur peut ignorer sa vérification et ses tirages internes sont inconnus.','Immunité calculée et choix anticipé ne prouvent pas le switch réel. Les règles de switch restent partielles.',...(double?['Absorption double : seuils de points et tirage de cible non transcrits ; déclencheur hypothétique.']:[]),'Best/second des absorbeurs conditionnels aux tirages du scoreur ; pas un classement intégral par score.']}));
}
// Import kept separate to make the actual-vs-AI order distinction explicit.
import {aiGoesFirst as aiGoesBefore} from './aiDamage';

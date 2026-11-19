import {calibrationSignature} from './policyCalibration';
import {refineDecision} from './rrPolicyRules';
import {scoreEnemy,type ScoredAction} from './aiScoring';
import {predictIncoming} from './aiSwitch';
import {aiSpeed} from './aiDamage';
import {type Weighted} from './chance';
import {actionKey} from './sequenceActions';
import {DECISION_MODEL,stateKey,type BattleState} from './battleState';
import type {Action,Actor} from './tactics';
export interface PolicyAction {actions:Action[];probability:number|null;bounds:{lower:number;upper:number};calculationWeight:number;}
export interface EnemyPolicy {
 /** Numeric weights are solely an Expectimax integration convention when incomplete. */
 rows:Weighted<Action[]>[];actions:PolicyAction[];complete:boolean;weightBasis:'sensitivity-model';uncertainties:string[];model:string;
}

export function moveOdds(rows:ScoredAction[]):Weighted<Action>[] {
 let worlds:{scores:number[];probability:number}[]=[{scores:rows.map(r=>r.score),probability:1}];
 for(const [i,row]of rows.entries())for(const [test,deltas]of [ [/Malus aléatoire de riposte/,[-10,0]],[/Bonus de baisse de Vitesse/,[0,3]] ] as const){
  if(!row.uncertainties.some(u=>test.test(u)))continue;
  worlds=worlds.flatMap(w=>deltas.map(delta=>({scores:w.scores.map((n,j)=>n+(j===i?delta:0)),probability:w.probability/2})));
 }
 const odds=new Map<number,number>();
 for(const w of worlds){const best=Math.max(...w.scores),winners=w.scores.flatMap((n,i)=>n===best?[i]:[]);const targetWeighted=winners.every(i=>rows[i].conditionalWeight!==undefined);const sum=winners.reduce((n,i)=>n+(targetWeighted?rows[i].conditionalWeight??0:1),0);
  for(const i of winners)odds.set(i,(odds.get(i)??0)+w.probability*(sum?(targetWeighted?rows[i].conditionalWeight??0:1)/sum:1/winners.length));
 }
 // A scoring gap is not a measured action probability. Under incomplete scoring,
 // reserve a deliberately conservative model-selection mass for feasible alternatives.
 // This is a sensitivity prior, NOT a ROM-derived probability.
 if(rows.some(r=>r.unresolved||r.uncertainties.length)){

  const viable=rows.map((_,i)=>i); // incomplete scoring cannot prove any legal move impossible
  if(viable.length>1){const mass=.25;for(const [i,p] of odds)odds.set(i,p*(1-mass));for(const i of viable)odds.set(i,(odds.get(i)??0)+mass/viable.length);}
 }
 return [...odds].filter(([,p])=>p>0).map(([i,probability])=>({value:rows[i].action,probability}));
}
/** Single entry point shared by display and search. */
export function decideEnemy(a:Actor,s:BattleState,reserve:Actor[]=s.reserve,partnerActions:Action[]=[]){
 return refineDecision(scoreEnemy(a,s.allies,s.enemies,s.conditions,reserve,partnerActions),a,s.allies,s.conditions,s.enemies,s.bench);
}
const cache=new Map<string,EnemyPolicy>();let hits=0;
export const policyCacheInfo=()=>({size:cache.size,hits});
/** No selected player action is accepted by this API: simultaneous decisions cannot leak it. */
export function enemyPolicy(s:BattleState):EnemyPolicy{
 const key=calibrationSignature()+stateKey(s),old=cache.get(key);if(old){hits++;cache.delete(key);cache.set(key,old);return old;}
 const live=s.enemies.filter(e=>e.unit.hp>0).sort((a,b)=>aiSpeed(b,s.conditions)-aiSpeed(a,s.conditions)||a.key.localeCompare(b.key));
 const uncertainties=new Set<string>();let rows:Weighted<Action[]>[]=[{value:[],probability:1}];
 for(const e of live){const next:typeof rows=[];
  for(const prefix of rows){const reserve=s.reserve.filter(r=>!prefix.value.some(a=>a.switchTo===r.key));const d=decideEnemy(e,s,reserve,prefix.value);
   for(const r of d.choices){if(r.unresolved)r.uncertainties.forEach(u=>uncertainties.add(u));for(const u of r.damage?.uncertainties??[])uncertainties.add(u);}
   if(d.choices.some(r=>r.unresolved||r.uncertainties.length))uncertainties.add("IA partielle : 25 % de masse de sensibilité répartie entre alternatives plausibles (hypothèse, non mesurée dans la ROM).");
   let choices=moveOdds(d.choices);if(!choices.length)choices=[{value:{actor:e.key,kind:'other',move:'Aucune action calculable'},probability:1}];
   const switches=d.switches;
   if(switches.length){const asleep=e.unit.status==='slp'&&switches.every(sw=>!sw.preferred),boosted=(e.unit.boosts.atk??0)>=2||(e.unit.boosts.spa??0)>=2||(e.unit.boosts.spe??0)>=2||(e.unit.boosts.eva??0)>=3;
    // The 75% figure is an upper gate, not an empirical switch probability.
    // Unverified triggers get an explicit sensitivity prior, not the full gate.
    const gate=switches.every(sw=>sw.validation==='verified'||sw.validation==='tested')?.75:.25;
    const p=gate*(asleep?(boosted?.25:.5):1);const weights=switches.map(sw=>({value:sw.action,probability:p/switches.length}));choices=[...choices.map(c=>({...c,probability:c.probability*(1-p)})),...weights];uncertainties.add('Conditions de switch partielles : plafond 75 %, hypothèse de sensibilité 25 % pour les déclencheurs non validés ; taux réels inconnus.');
   }
   // Journal observations are evidence for evaluation, never an unverified override of ROM rules.
   for(const choice of choices){
    next.push({value:[...prefix.value,choice.value],probability:prefix.probability*choice.probability});
   }
  }rows=next;
 }
 const merged=new Map<string,Weighted<Action[]>>();for(const row of rows){const k=row.value.map(actionKey).join(';'),known=merged.get(k);if(known)known.probability+=row.probability;else merged.set(k,row);}
 const weighted=[...merged.values()].sort((a,b)=>b.probability-a.probability);
 uncertainties.add('Probabilités globales inconnues : les poids de recherche ne sont pas des fréquences ROM. Une action absente ne peut pas être déclarée impossible avec ce modèle partiel.');
 const result:EnemyPolicy={rows:weighted,actions:weighted.map(r=>({actions:r.value,probability:null,bounds:{lower:0,upper:1},calculationWeight:r.probability})),complete:false,weightBasis:'sensitivity-model',uncertainties:[...uncertainties],model:DECISION_MODEL};if(cache.size>=2048)cache.delete(cache.keys().next().value!);cache.set(key,result);return result;
}
export function incomingOdds(s:BattleState):Weighted<string>[] {
 if(s.conditions.noSwitch){const first=s.reserve.find(a=>a.unit.hp>0);return first?[{value:first.key,probability:1}]:[];}
 const ranked=predictIncoming(s.reserve,s.allies,s.enemies,s.conditions,s.allies.length+s.bench.length),top=ranked[0];if(!top)return [];
 const tied=ranked.filter(r=>r.score===top.score&&r.tieWeight!==undefined);return (tied.length?tied:[top]).map(r=>({value:r.key,probability:r.tieWeight??1}));
}

import {sequenceEnemyActions} from './sequenceEnemyActions';
import {alliedReplacementScenarios} from './alliedReplacements';
import {sampleEnemyResponses} from './enemyResponses';
import {rrMoveFacts} from './rrMoveCatalog';
import {voluntarySwitches} from './aiSwitch';
import {reliabilityWarnings} from './extendedSearch';
import type {Variant} from './advice';
import {asBoss,buildPokemon,type Boss} from './engine';
import {freshUnit} from './combat';
import {savedUnit,remainingPP} from './movePP';
import {openingStates} from './openingState';
import {leadCount} from './leads';
import {reliableDuel} from './teamPriority';
import {possibleActions,victoryScore,type Actor,type Action,type Conditions,type SearchMemory} from './tactics';
import {simulateRoundBranches} from './roundBranches';
import {replacementScenarios} from './reinforcements';
import {sampleJointActions} from './sequenceActions';

export type TeamSearchMode='balanced'|'deep';
export interface SequenceBudget {turns:number;simulations:number;openings:number;extendedOpenings:number;frontier:number;plans:number;responses:number;randomBranches:number;replacements:number;}
export const sequenceProfiles:Record<TeamSearchMode,SequenceBudget>={
 balanced:{turns:250,simulations:30000,openings:12,extendedOpenings:2,frontier:2,plans:12,responses:32,randomBranches:4,replacements:8},
 deep:{turns:250,simulations:100000,openings:30,extendedOpenings:3,frontier:3,plans:20,responses:64,randomBranches:8,replacements:24}
};
/** Same total-combat goal, with the search concentrated on one user-chosen party. */
export const selectedSequenceProfiles:Record<TeamSearchMode,SequenceBudget>={
 balanced:{...sequenceProfiles.balanced,simulations:120000,openings:30,extendedOpenings:4,frontier:3,plans:16,responses:48,randomBranches:8,replacements:16},
 deep:{...sequenceProfiles.deep,simulations:400000,openings:30,extendedOpenings:8,frontier:4,plans:24,responses:96,randomBranches:12,replacements:32}
};
export interface SequenceProgress {completedTrials?:number;elapsedMs?:number;budgetMs?:number|null;opening:number;openings:number;turn:number;depth:number;simulations:number;phase:'screening'|'projection';}
export interface SequenceOptions {openingIds?:string[];calibration?:import('./policyCalibration').PolicySample[];seedOffset?:number;seedStride?:number;resume?:import('./probabilisticTeam').ProbabilityCheckpoint;reflection?:import('./reflectionBudget').ReflectionMode;checkpoint?:(s:TeamSequence)=>void;engine?:'legacy'|'expectimax';milliseconds?:number;probabilityTrials?:number;rngPolicy?:'reference'|'adverse';highest?:number;mode?:TeamSearchMode;budget?:Partial<SequenceBudget>;progress?:(p:SequenceProgress)=>void;}
export interface SequenceTurn {turn:number;actions:Action[];response:Action[];deaths:number;remaining:number;hp:{key:string;hp:number}[];}
export type SequenceCompletion='won'|'won-with-losses'|'lost'|'incomplete'|'unresolved';
export interface SequenceOpening {openingScore?:number;openingAction?:string;probability?:import('./probabilisticTeam').VictoryEstimate;completion?:SequenceCompletion;complete?:boolean;leadIds:string[];turns:number;deaths:number;progress:number;remaining:number;health:number;switches:number;extended:boolean;truncated:boolean;}
export interface TeamSequence {diagnostics?:Partial<Record<import('./trialDiagnostics').TrialStopReason,number>>;strategyTransitions?:number;validationTransitions?:number;checkpoint?:import('./probabilisticTeam').ProbabilityCheckpoint;reflection?:import('./reflectionBudget').ReflectionMode;elapsedMs?:number;budgetMs?:number|null;probability?:import('./probabilisticTeam').VictoryEstimate;rngPolicy?:'reference'|'adverse';assumptions?:string[];aiFilteredActions?:number;earlyStop?:boolean;searchBudget?:SequenceBudget;line?:SequenceTurn[];completion?:SequenceCompletion;complete?:boolean;stopReasons?:string[];damagePolicy?:'enemy-max-player-min';score:number;turns:number;deaths:number;progress:number;health:number;switches:number;simulations:number;warnings:string[];requestedTurns:number;depthReached:number;remaining:number;leadIds:string[];openings:SequenceOpening[];openingsCompared:number;openingCandidates:number;extendedOpenings:number;nodes:number;responseEvaluations:number;responseCandidates:number;statesExplored:number;truncated:boolean;budgetExhausted:boolean;mode:TeamSearchMode;teamsCompared?:number;totalSimulations?:number;}
interface Node {strategicSeen?:string[];stagnation?:number;line?:SequenceTurn[];unresolved?:boolean;unknownPP?:boolean;allies:Actor[];enemies:Actor[];bench:Actor[];reserve:Actor[];conditions:Conditions;turn:number;switches:number;memory:SearchMemory;seen:string[];cycles:number;}
interface Metrics {turns:number;deaths:number;progress:number;remaining:number;health:number;switches:number;score:number;}
export function sequenceValue(s:{deaths:number;progress:number;health:number;switches:number;remaining?:number}){return -s.deaths*10000000+(s.remaining===0?1000000:0)+s.progress*200+s.health-s.switches*30;}
const monSignature=(v:Variant)=>{const m=v.mon;return JSON.stringify([m.species,m.level,m.nature,m.ability,m.item,m.moves,m.movePP,m.currentHP,m.currentStatus,m.sleepTurns,m.ivs,m.evs,m.stats]);};
/** Select a policy again after each observed branch. No resources are reset between opponents. */
export function assessTeamSequence(team:Variant[],boss:Boss,options:number|SequenceOptions={}):TeamSequence{
 const opts=typeof options==='number'?{budget:{turns:options}}:options,mode=opts.mode??'balanced',rngPolicy=opts.rngPolicy??'reference';const assumptions=new Set<string>();
 const budget={...sequenceProfiles[mode],...opts.budget};budget.turns=Math.max(1,Math.min(1000,budget.turns));budget.simulations=Math.max(1,budget.simulations);budget.frontier=Math.max(1,budget.frontier);budget.plans=Math.max(1,budget.plans);budget.responses=Math.max(1,budget.responses);for(const key of ['openings','extendedOpenings','randomBranches','replacements'] as const)budget[key]=Math.max(1,budget[key]);
 const highest=opts.highest??Math.max(...team.map(v=>v.mon.level)),count=Math.min(leadCount(boss),team.length,boss.pokemon.length);
 if(!count)throw new Error('Aucune ouverture calculable.');
 const allEnemies=boss.pokemon.map((raw,i)=>{const mon=asBoss(raw,highest);return {key:'e-'+i,mon,unit:freshUnit(buildPokemon(mon).maxHP())};});
 const warnings=new Set<string>(reliabilityWarnings([...allEnemies,...team.map(v=>({key:'a-'+v.mon.id,mon:v.mon,unit:savedUnit(v.mon)}))]));
 const knownMechanics=warnings.size===0;
 if(team.some(v=>Object.values(savedUnit(v.mon).pp??{}).some(pp=>pp===null)))warnings.add('PP inconnus : les suites utilisant ces attaques restent conditionnelles.');
 let aiFilteredActions=0,simulations=0,nodes=0,responseEvaluations=0,responseCandidates=0,statesExplored=0,truncated=false,budgetExhausted=false;
 const hpCache=new Map<string,number>();const maxHP=(a:Actor)=>{let hp=hpCache.get(a.key);if(hp===undefined){hp=buildPokemon(a.mon).maxHP();hpCache.set(a.key,hp);}return hp;};
 const initialPP=new Map(team.map(v=>['a-'+v.mon.id,savedUnit(v.mon).pp??{}]));
 const metricCache=new WeakMap<Node,Metrics>();
 const positionValue=(s:Node)=>s.allies.filter(a=>a.unit.hp>0).reduce((n,a)=>n+Object.entries(a.unit.boosts).reduce((v,[stat,stage])=>v+stage*(['atk','spa'].includes(stat)?60:stat==='spe'?40:20),0),0)-s.enemies.filter(a=>a.unit.hp>0).reduce((n,a)=>n+Object.values(a.unit.boosts).reduce((v,stage)=>v+stage*30,0),0);

 const measure=(s:Node):Metrics=>{const cached=metricCache.get(s);if(cached)return cached;const own=[...s.allies,...s.bench],foes=[...s.enemies,...s.reserve];const deaths=own.filter(a=>a.unit.hp<=0).length,remaining=foes.filter(a=>a.unit.hp>0).length,health=own.reduce((n,a)=>n+100*a.unit.hp/maxHP(a),0);const progress=allEnemies.reduce((n,a)=>n+100*(a.unit.hp-(foes.find(b=>b.key===a.key)?.unit.hp??0))/maxHP(a),0);const value={turns:s.turn,deaths,progress,remaining,health,switches:s.switches,score:sequenceValue({deaths,progress,health,switches:s.switches,remaining})+positionValue(s)-(s.unresolved?100000000:0)-s.cycles*500-(s.stagnation??0)*5000-s.turn*5-own.reduce((sum,a)=>sum+Object.entries(initialPP.get(a.key)??{}).reduce((n,[move,pp])=>{const left=a.unit.pp?.[move]??a.unit.copiedPP?.[move];return n+(typeof pp==='number'&&typeof left==='number'?Math.max(0,pp-left):0);},0),0)*2};metricCache.set(s,value);return value;};
 const fingerprintCache=new WeakMap<Node,string>();const compact=(a:Actor)=>[a.key,a.mon.ability,a.mon.moves,a.unit];
 const fingerprint=(s:Node)=>{const cached=fingerprintCache.get(s);if(cached)return cached;const value=JSON.stringify({a:s.allies.map(compact),b:s.bench.map(compact),e:s.enemies.map(compact),r:s.reserve.map(compact),c:{...s.conditions,future:s.conditions.future?.map(f=>({...f,snapshot:compact(f.snapshot)}))}},(key,value)=>key==='turnsActive'?Math.min(1,value):value);fingerprintCache.set(s,value);return value;};
 // Detect a repeated battle position even when PP and elapsed-entry counters change.
 // Keep HP, boosts, status, items, delayed effects and effect timers in the identity.
 const strategic=(s:Node)=>JSON.stringify({a:s.allies.map(compact),b:s.bench.map(compact),e:s.enemies.map(compact),r:s.reserve.map(compact),c:s.conditions},(key,value)=>key==='pp'||key==='copiedPP'?undefined:key==='turnsActive'?Math.min(5,value):key==='protectStreak'?Math.min(8,value):value);
 const terminal=(s:Node)=>{const m=measure(s);return !m.remaining||![...s.allies,...s.bench].some(a=>a.unit.hp>0)||s.turn>=budget.turns||s.seen.includes(fingerprint(s))||!!s.conditions.unresolvedEffects?.length||!!s.unresolved||(s.stagnation??0)>=3;};
 const branchClass=(s:Node)=>JSON.stringify([s.allies.map(a=>[a.key,a.unit.status,a.unit.boosts,a.unit.charging,a.unit.perishTurns]),s.enemies.map(a=>[a.key,a.unit.status,a.unit.boosts,a.unit.charging,a.unit.perishTurns]),s.conditions.weather,s.conditions.terrain,s.conditions.trickRoom]);
 function retain(states:Node[],width:number){const unique=[...new Map(states.map(s=>[fingerprint(s),s])).values()].sort((a,b)=>measure(a).score-measure(b).score);if(unique.length<=width)return unique;truncated=true;const chosen=[unique[0]],used=new Set([fingerprint(unique[0])]);
  // Keep a different opponent/active lineup too: immediate damage alone can hide a delayed threat.
  for(const state of unique){if(chosen.length>=width)break;const lineup=branchClass(state);if(!chosen.some(s=>branchClass(s)===lineup)){chosen.push(state);used.add(fingerprint(state));}}
  for(const state of unique){if(chosen.length>=width)break;if(!used.has(fingerprint(state))){chosen.push(state);used.add(fingerprint(state));}}return chosen;
 }
 function step(s:Node,screen=false,lookahead=true):Node[]{
  if(terminal(s))return [s];if(simulations>=budget.simulations){budgetExhausted=truncated=true;return [s];}nodes++;
  const actors=[...s.allies,...s.enemies,...s.bench,...s.reserve];
  const plans=sampleJointActions(s.allies.map(a=>possibleActions(a,s.enemies,s.allies,s.bench)),screen?4:lookahead?budget.plans:Math.min(8,budget.plans),actors);
  const switchOptions=s.enemies.filter(e=>e.unit.hp>0).flatMap(e=>voluntarySwitches(e,s.allies,s.enemies,s.reserve,s.conditions).map(x=>x.action));
  const responses=sampleEnemyResponses(s.enemies.filter(e=>e.unit.hp>0).map(e=>{const plausible=sequenceEnemyActions(e,s.allies,s.enemies,s.reserve,s.conditions,rngPolicy);if(plausible.conditional)assumptions.add('Protections adverses consécutives : le scénario de référence suit le classement IA après deux réussites ; une chaîne plus longue reste possible.');aiFilteredActions+=plausible.filtered;if(plausible.filtered)truncated=true;return [...switchOptions.filter(a=>a.actor===e.key),...plausible.actions];}),screen?12:budget.responses,actors,switchOptions);
  if(plans.truncated||responses.truncated)truncated=true;
  let best:Node[]|undefined,bestScore=-Infinity;const evaluated:{outcomes:Node[];score:number;kind:string}[]=[];
  for(const actions of plans.rows){let complete=true;const outcomes:Node[]=[];
   const uncertain=actions.some(a=>{const accuracy=rrMoveFacts(a.move)?.accuracy;return typeof accuracy==='number'&&accuracy>0&&accuracy<100;})||s.allies.some(a=>a.unit.status==='par'||!!a.unit.confusionTurns||!!a.unit.attractedTo||Number(a.unit.boosts.acc??0)<0)||s.enemies.some(e=>Number(e.unit.boosts.eva??0)>0||e.mon.moves.some(m=>['Confuse Ray','Supersonic','Sweet Kiss','Swagger','Flatter','Teeter Dance','Attract','Thunder Wave','Glare','Stun Spore','Nuzzle'].includes(m)));
   if(uncertain&&rngPolicy==='reference')assumptions.add('Précision et immobilisations aléatoires : actions alliées exécutées dans le scénario de référence ; un échec impose de recalculer.');
   responseCandidates+=responses.total;
   responsesLoop:for(const response of responses.rows){for(const miss of uncertain&&rngPolicy==='adverse'?[false,true]:[false]){
    const remaining=budget.simulations-simulations;if(remaining<=0){complete=false;budgetExhausted=truncated=true;break responsesLoop;}
    if(!miss)responseEvaluations++;
    const variants=simulateRoundBranches(s.allies,s.enemies,[...s.bench,...s.reserve],s.conditions,actions,response,miss,false,Math.min(remaining,screen?2:budget.randomBranches),'enemy-max-player-min');
    for(const out of variants){const noStruggle=actions.some(a=>{const actor=s.allies.find(x=>x.key===a.actor);return a.kind==='other'&&actor&&!actor.unit.charging&&!actor.unit.recharge&&actor.mon.moves.length>0&&actor.mon.moves.every(m=>remainingPP(actor,m)===0);});if(noStruggle)out.warnings.push('PP épuisés : Lutte non simulée, mécanique non résolue ; issue non établie.');simulations++;out.warnings.forEach(w=>warnings.add(w));if(out.warnings.some(w=>/couverture partielle|limite de branches/.test(w)))truncated=true;
     const ownChanges=out.transitions.filter(t=>t.from.startsWith('a-'));const reverse=ownChanges.filter(t=>s.memory.recentSwitches.some(old=>old.from===t.to&&old.to===t.from)).length;
     const incoming=out.enemies.some(e=>e.unit.hp<=0)?replacementScenarios(out.allies,out.enemies,out.enemyBench,out.conditions,budget.replacements):{states:[{allies:out.allies,enemies:out.enemies,reserve:out.enemyBench,conditions:out.conditions,arrivals:[]}],truncated:false};if(incoming.truncated)truncated=true;
     for(const next of incoming.states){const arrivals=next.allies.some(a=>a.unit.hp<=0)?alliedReplacementScenarios({...next,bench:out.bench},budget.replacements):{states:[{...next,bench:out.bench}],truncated:false};if(arrivals.truncated)truncated=true;
      for(const ready of arrivals.states){statesExplored++;const n:Node={...ready,unresolved:s.unresolved||out.warnings.some(w=>/non résolu|non reconn|non calcul|non confirmé/i.test(w)),unknownPP:s.unknownPP||actions.some(a=>a.kind!=='switch'&&a.kind!=='other'&&remainingPP(s.allies.find(x=>x.key===a.actor)!,a.move)===null),turn:s.turn+1,switches:s.switches+ownChanges.length,cycles:s.cycles+reverse,memory:{recentSwitches:[...s.memory.recentSwitches,...ownChanges.map(t=>({from:t.from,to:t.to}))].slice(-4)},seen:[...s.seen,fingerprint(s)].slice(-6)};const key=strategic(n);n.strategicSeen=[...(s.strategicSeen??[]),strategic(s)].slice(-12);n.stagnation=n.strategicSeen.includes(key)?(s.stagnation??0)+1:0;n.line=[...(s.line??[]),{turn:n.turn,actions:structuredClone(actions),response:structuredClone(response),deaths:measure(n).deaths,remaining:measure(n).remaining,hp:[...n.allies,...n.bench,...n.enemies,...n.reserve].map(a=>({key:a.key,hp:a.unit.hp}))}];outcomes.push(n);}}

    }
   }}
   if(!outcomes.length)break;
   if(complete&&perfect(outcomes))return retain(outcomes,budget.frontier);
   const worst=Math.min(...outcomes.map(n=>measure(n).score));
   // A partially evaluated action never replaces an already fully evaluated action.
   if(complete)evaluated.push({outcomes,score:worst,kind:actions.some(a=>a.kind==='support')?'support':actions.some(a=>a.kind==='switch')?'switch':actions.some(a=>a.kind==='attack')?'attack':'protect'});
   if(complete&&worst>bestScore){bestScore=worst;best=outcomes;}
   if(!complete){if(!best)best=outcomes;break;}
  }
  // Compare the position after the following turn, including setup and switch lines.
  // The returned states remain at the current turn: no future observation is committed.
  if(!screen&&lookahead&&best&&evaluated.length>1&&!budgetExhausted){
   const ranked=[...evaluated].sort((a,b)=>b.score-a.score),shortlist=ranked.slice(0,2);
   for(const kind of ['attack','support','switch']){const extra=ranked.find(e=>e.kind===kind&&!shortlist.includes(e));if(extra)shortlist.push(extra);}
   let futureBest=-Infinity,choice=best;
   for(const candidate of shortlist){
    if(simulations>=budget.simulations)break;
    const next=retain(candidate.outcomes,budget.frontier).flatMap(n=>step(n,false,false));
    if(budgetExhausted)break;
    const value=Math.min(...next.map(n=>measure(n).score));
    if(value>futureBest){futureBest=value;choice=candidate.outcomes;}
   }
   best=choice;
  }
  return best?.length?retain(best,budget.frontier):[s];
 }
 const candidates:Variant[][]=count===1?team.map(v=>[v]):team.flatMap(a=>team.filter(b=>a!==b).map(b=>[a,b]));
 const equivalent=new Set<string>();const openings=candidates.sort((a,b)=>b.reduce((n,v,i)=>n+reliableDuel(v.rows[i]),0)-a.reduce((n,v,i)=>n+reliableDuel(v.rows[i]),0)||a.map(v=>v.mon.id).join('|').localeCompare(b.map(v=>v.mon.id).join('|'))).filter(leads=>{const key=leads.map(monSignature).join(';');if(equivalent.has(key))return false;equivalent.add(key);return true;});
 const tested=openings.slice(0,budget.openings);if(tested.length<openings.length)truncated=true;
 const completion=(states:Node[]):SequenceCompletion=>{if(states.some(s=>s.unresolved||s.unknownPP||!!s.conditions.unresolvedEffects?.length))return 'unresolved';if(states.some(s=>![...s.allies,...s.bench].some(a=>a.unit.hp>0)))return 'lost';if(states.some(s=>measure(s).remaining>0&&[...s.allies,...s.bench].some(a=>a.unit.hp>0)))return 'incomplete';const m=measure([...states].sort((a,b)=>measure(a).score-measure(b).score)[0]);return m.remaining>0?'lost':m.deaths?'won-with-losses':'won';};
 const worst=(states:Node[])=>[...states].sort((a,b)=>measure(a).score-measure(b).score)[0];
 const perfect=(states:Node[])=>knownMechanics&&states.length>0&&completion(states)==='won'&&states.every(s=>measure(s).remaining===0&&measure(s).deaths===0);
 let earlyStop=false;
 const results:{leads:Variant[];states:Node[];extended:boolean;cut:boolean}[]=[];
 for(const [i,leads]of tested.entries()){
  if(simulations>=budget.simulations){budgetExhausted=truncated=true;break;}
  opts.progress?.({opening:i+1,openings:tested.length,turn:1,depth:budget.turns,simulations,phase:'screening'});
  const entries=openingStates(leads.map(v=>v.mon),boss,highest);const selected=entries.length<=2?entries:[entries[0],entries[entries.length-1]];if(selected.length<entries.length)truncated=true;
  const states=selected.flatMap(initial=>step({...initial,bench:team.filter(v=>!leads.includes(v)).map(v=>({key:'a-'+v.mon.id,mon:v.mon,unit:savedUnit(v.mon)})),reserve:structuredClone(allEnemies.slice(count)),turn:0,switches:0,cycles:0,memory:{recentSwitches:[]},seen:[]},true));
  results.push({leads,states:retain(states,budget.frontier),extended:false,cut:selected.length<entries.length});
  if(perfect(results[results.length-1].states)){earlyStop=true;break;}
 }
 results.sort((a,b)=>measure(worst(b.states)).score-measure(worst(a.states)).score);
 const extended=results.slice(0,budget.extendedOpenings);
 // Round-robin prevents the first lead from consuming the entire long-projection budget.
 projection:for(let turn=2;!earlyStop&&turn<=budget.turns;turn++)for(const [i,result]of extended.entries()){
  if(result.states.every(terminal))continue;if(simulations>=budget.simulations){budgetExhausted=truncated=true;break;}
  opts.progress?.({opening:i+1,openings:extended.length,turn,depth:budget.turns,simulations,phase:'projection'});
  const next=result.states.flatMap(s=>step(s));result.states=retain(next,budget.frontier);result.extended=true;
  if(perfect(result.states)){earlyStop=true;break projection;}
 }
 if(!results.length)throw new Error('Budget insuffisant pour comparer une ouverture.');
 const ranked=[...(extended.length?extended:results)].sort((a,b)=>Number(completion(b.states)==='won')-Number(completion(a.states)==='won')||measure(worst(b.states)).score-measure(worst(a.states)).score||a.leads.map(v=>v.mon.id).join('|').localeCompare(b.leads.map(v=>v.mon.id).join('|'))),chosen=ranked[0],metrics=measure(worst(chosen.states));
 const summaries=results.map(r=>{const m=measure(worst(r.states));return {completion:completion(r.states),complete:['won','won-with-losses','lost'].includes(completion(r.states)),leadIds:r.leads.map(v=>v.mon.id),turns:m.turns,deaths:m.deaths,progress:m.progress,remaining:m.remaining,health:m.health,switches:m.switches,extended:r.extended,truncated:r.cut||truncated};});
 if(aiFilteredActions)warnings.add('Réponses adverses guidées par les intervalles de scores du modèle IA : actions dominées écartées, alternatives incertaines et switches conservés.');
 if(earlyStop)warnings.add('Recherche arrêtée : victoire complète sans perte trouvée dans les branches retenues.');
 warnings.add(`Simulation vers la fin du combat ; garde-fou de ${budget.turns} tours, comparaison des actions sur deux tours après chaque branche retenue, pas de minimax exhaustif.`);
 if(chosen.states.some(s=>s.seen.includes(fingerprint(s))))warnings.add('Boucle d’états identiques détectée : la suite correspondante a été arrêtée.');
 if(truncated)warnings.add('Compositions, plans, réponses, entrées ou branches limitées : les résultats ne prouvent pas une victoire sans perte.');
 if(budgetExhausted)warnings.add(`Budget de ${budget.simulations} simulations atteint avant la fin de toutes les projections.`);
 if(results.length<openings.length)warnings.add(`${results.length}/${openings.length} ouvertures distinctes comparées ; les autres ne sont pas évaluées.`);
 const stopReasons:string[]=[];if(budgetExhausted)stopReasons.push('budget de calcul atteint');if(chosen.states.some(s=>s.turn>=budget.turns&&measure(s).remaining>0))stopReasons.push('garde-fou de tours atteint');if(chosen.states.some(s=>s.seen.includes(fingerprint(s))))stopReasons.push('boucle d’états');
 if(chosen.states.some(s=>(s.stagnation??0)>=3))stopReasons.push('stagnation : position répétée sans avancée utile');
 const unresolved=chosen.states.some(s=>s.unresolved||s.unknownPP)||reliabilityWarnings(allEnemies).length>0;let resultCompletion=completion(chosen.states);if(unresolved&&resultCompletion!=='incomplete')resultCompletion='unresolved';if(resultCompletion==='unresolved')stopReasons.push('mécanique ou ressource non résolue');
 return {rngPolicy,assumptions:[...assumptions],aiFilteredActions,earlyStop,searchBudget:{...budget},line:worst(chosen.states).line??[],completion:resultCompletion,complete:['won','won-with-losses','lost'].includes(resultCompletion),stopReasons,damagePolicy:'enemy-max-player-min',...metrics,simulations,warnings:[...warnings],requestedTurns:budget.turns,depthReached:Math.max(...chosen.states.map(s=>s.turn)),leadIds:chosen.leads.map(v=>v.mon.id),openings:summaries,openingsCompared:results.length,openingCandidates:openings.length,extendedOpenings:extended.filter(r=>r.extended).length,nodes,responseEvaluations,responseCandidates,statesExplored,truncated,budgetExhausted,mode};
}

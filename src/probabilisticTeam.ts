import {budgetStop,stopCounts,type TrialStop,type TrialStopReason} from './trialDiagnostics';
import {installPolicySamples} from './policyCalibration';
import {maximumHP} from './engine';
import {Expectimax,searchBudgets,leafValue,compareSearchValues} from './expectimax';
import {alliedReplacementScenarios} from './alliedReplacements';
import {trialResult,addBattleOutcomes,compareBattleEstimates,type BattleTrialResult} from './battleOutcomes';
import {reflectionProfiles} from './reflectionBudget';
import {randomTurn,initialEnemyPP} from './probabilisticRound';
import {seededChance,wilson} from './chance';
import {stateKey,positionKey,won,hasLoss,battleFinished,battleWon,type BattleState,DECISION_MODEL} from './battleState';
import {openingStates} from './openingState';
import {leadCount} from './leads';
import {asBoss,buildPokemon,type Boss} from './engine';
import {freshUnit} from './combat';
import {savedUnit} from './movePP';
import {reliableDuel} from './teamPriority';
import {screenOpeningState} from './singleLeadScreen';
import type {Action} from './tactics';
import type {Variant} from './advice';
import type {TeamSequence,SequenceOptions,SequenceTurn,SequenceBudget} from './teamSequence';
export interface VictoryEstimate {battleWinInterval?:[number,number];meanDeathsUpper?:number;completedBattles?:number;battleWins?:number;battleLosses?:number;globalUnresolved?:number;battleWinEstimate?:number|null;meanDeaths?:number;meanHealth?:number;meanResources?:number;meanTurns?:number;model:string;trials:number;wins:number;losses:number;unresolved:number;estimate:number|null;interval:[number,number];policyUncertain:boolean;seed:number;kind:'sampled-policy';}
interface Trial {stop?:TrialStop;line:SequenceTurn[];state:BattleState;verdict:'win'|'loss'|'unresolved';switches:number;}
interface Opening {trainingStop?:TrialStop;outcomes:BattleTrialResult[];leads:Variant[];state:BattleState;states:BattleState[];trials:Trial[];wins:number;losses:number;unresolved:number;screen:number;firstActions:Action[][];spent:number;elapsed:number;verdicts:Trial['verdict'][];winQuality:number;last?:Trial;representative?:Trial;}
export interface ProbabilityCheckpoint {model:string;fingerprint:string;round:number;step:number;openings:Opening[];simulations:number;nodes:number;cacheHits:number;completed:number;policyUncertain:boolean;warnings:string[];elapsed:number;policy?:[string,{actions:Action[]}][];strategyTransitions?:number;validationTransitions?:number;strategyPrepared?:boolean;seedOffset?:number;seedStride?:number;shards?:ProbabilityCheckpoint[];sharedBase?:ProbabilityCheckpoint;}
export function victoryEstimate(wins:number,losses:number,unresolved:number,policyUncertain:boolean,seed=41015):VictoryEstimate{
 const trials=wins+losses+unresolved;
 return {model:DECISION_MODEL,trials,wins,losses,unresolved,estimate:trials?wins/trials:null,interval:[wilson(wins,trials)[0],wilson(wins+unresolved,trials)[1]],policyUncertain,seed,kind:'sampled-policy'};
}
/** Prefer actual comparable evidence to a tactical prior which has already failed,
 * but mark a small sample as provisional; it is not a statistical certificate. */
export function preferObservedLead(best:VictoryEstimate,prior:VictoryEstimate):boolean{
 return best.trials===prior.trials&&best.trials>0&&best.wins>0&&best.losses===0&&prior.wins===0&&prior.losses>0;
}
/** Full fights sample real rolls, not only one favourable terminal trajectory. */
export function assessProbabilisticTeam(team:Variant[],boss:Boss,opts:SequenceOptions={}):TeamSequence{
 team=team.filter(v=>v.mon.currentHP!==0&&!v.mon.egg);
 installPolicySamples(opts.calibration??[]);
 const mode=opts.mode??'balanced',highest=opts.highest??Math.max(...team.map(v=>v.mon.level)),count=Math.min(leadCount(boss),team.length,boss.pokemon.length);
 const fingerprint=JSON.stringify([DECISION_MODEL,team.map(v=>v.mon),boss,highest,mode,opts.calibration??[],opts.openingIds??[]]);
 const resume=opts.resume;if(resume?.shards)throw new Error('Ce point de reprise provient de plusieurs threads ; reprenez avec le même réglage de threads.');
 if(resume&&(resume.model!==DECISION_MODEL||resume.fingerprint!==fingerprint))throw new Error('Le point de reprise ne correspond plus à cette équipe, ce combat ou cette version du moteur.');
 const profile=opts.reflection?reflectionProfiles[opts.reflection]:undefined,started=performance.now();
 const additionalBudget=profile?Math.min(profile.simulations,opts.budget?.simulations??profile.simulations):opts.budget?.simulations??(mode==='deep'?100000:30000),turnLimit=opts.budget?.turns??120,milliseconds=opts.milliseconds??(profile?(profile.milliseconds??Infinity):(mode==='deep'?24000:9000)),trialLimit=opts.probabilityTrials??profile?.trials??(mode==='deep'?96:36);
 const totalBudget=additionalBudget+(resume?.simulations??0);
 const globalExpired=()=>performance.now()-started>=milliseconds||simulations>=totalBudget;
 const enemies=initialEnemyPP(boss.pokemon.map((raw,i)=>{const mon=asBoss(raw,highest);return {key:'e-'+i,mon,unit:freshUnit(maximumHP(mon))};}));
 if(!count)throw new Error('Aucune ouverture calculable.');
 const candidates=count===1?team.map(v=>[v]):team.flatMap(a=>team.filter(b=>a!==b).map(b=>[a,b]));
 const pairs=opts.openingIds?candidates.filter(row=>row.map(v=>v.mon.id).join('|')===opts.openingIds!.join('|')):candidates;
 if(!pairs.length)throw new Error('Aucune ouverture admissible pour les identifiants demandés.');
 pairs.sort((a,b)=>b.reduce((n,v,i)=>n+reliableDuel(v.rows[i]),0)-a.reduce((n,v,i)=>n+reliableDuel(v.rows[i]),0));
 const tested=count===1?pairs:pairs.slice(0,Math.min(opts.budget?.openings??(profile?30:12),pairs.length)),warnings=new Set<string>(),planner=new Expectimax(),policy=new Map<string,{actions:Action[]}>(),strategicPolicy=new Map<string,{actions:Action[]}>();
 let strategyTransitions=resume?.strategyTransitions??0,validationTransitions=resume?.validationTransitions??0,strategyPrepared=resume?.strategyPrepared??false;
 const staged=!!profile;
 if(resume?.policy)for(const [key,value] of resume.policy){policy.set(key,value);strategicPolicy.set(key,value);}
 let simulations=0,nodes=0,cacheHits=0,completed=0,policyUncertain=false,budgetExhausted=false;
 const openings:Opening[]=resume?structuredClone(resume.openings):tested.map(leads=>{const states=openingStates(leads.map(v=>v.mon),boss,highest).map(entry=>({...entry,enemies:initialEnemyPP(entry.enemies),bench:team.filter(v=>!leads.includes(v)).sort((a,b)=>a.mon.id.localeCompare(b.mon.id)).map(v=>({key:'a-'+v.mon.id,mon:v.mon,unit:savedUnit(v.mon)})),reserve:structuredClone(enemies.slice(count))}));const screens=count===1?states.map(screenOpeningState):[];for(const sc of screens)sc.plan.warnings.forEach(w=>warnings.add(w));return {outcomes:[],leads,state:states[0],states,trials:[],wins:0,losses:0,unresolved:0,screen:screens.length?Math.min(...screens.map(sc=>sc.plan.score)):leads.reduce((n,v,i)=>n+reliableDuel(v.rows[i]),0),firstActions:screens.map(sc=>sc.plan.actions),spent:0,elapsed:0,verdicts:[],winQuality:0};});
 openings.sort((a,b)=>b.screen-a.screen||a.leads.map(v=>v.mon.id).join('|').localeCompare(b.leads.map(v=>v.mon.id).join('|')));
 if(resume){
  openings.splice(0,openings.length,...structuredClone(resume.openings));
  for(const o of openings){o.spent=0;o.elapsed=0;}
  simulations=resume.simulations;nodes=resume.nodes;cacheHits=resume.cacheHits;completed=resume.completed;policyUncertain=resume.policyUncertain;resume.warnings.forEach(w=>warnings.add(w));
 }
 const perLeadTransitions=Math.floor(additionalBudget/Math.max(1,openings.length)),perLeadTime=Math.max(0,milliseconds-(profile?performance.now()-started:0))/Math.max(1,openings.length),roundLimit=(resume?.round??0)+Math.floor(trialLimit/Math.max(1,openings.length));
 let activeTraining=false;
 let nextRound=resume?.round??0,nextStep=resume?.step??0;
 let openingStart=0,openingTransitions=0,lastCheckpoint=0,lastCheckpointTrials=-1;
 const publish=(force=false)=>{if(opts.checkpoint&&completed!==lastCheckpointTrials&&(force||performance.now()-lastCheckpoint>=1000)){lastCheckpoint=performance.now();lastCheckpointTrials=completed;opts.checkpoint(snapshot(true));}};
 const expired=(o:Opening)=>globalExpired()||o.spent>=perLeadTransitions||o.elapsed>=perLeadTime;
 const trialStop=(o:Opening)=>budgetStop({globalMs:performance.now()-started,globalLimit:milliseconds,transitions:simulations,transitionLimit:totalBudget,openingMs:o.elapsed+performance.now()-openingStart,openingLimit:perLeadTime,openingTransitions:o.spent+simulations-openingTransitions,openingTransitionLimit:perLeadTransitions,trialMs:performance.now()-openingStart,trialLimit:activeTraining?Math.min(profile?.trialMilliseconds??Infinity,perLeadTime*.3):profile?.trialMilliseconds??Infinity});
 let policyBudgetBlocked=false;
 const plan=(s:BattleState,opening:Opening,initial=false,memory:{from:string;to:string}[]=[],training=false)=>{const key=stateKey(s)+'|'+initial,known=policy.get(key);if(known){cacheHits++;return known;}
  const validate=staged&&!training;
  if(validate&&(totalBudget-simulations<144||perLeadTransitions-opening.spent-(simulations-openingTransitions)<144)){policyBudgetBlocked=true;return {actions:[] as Action[]};}
  const solver=validate?new Expectimax():planner;
  const result=solver.search(s,{...searchBudgets.fast,maxDepth:validate?1:profile?.maxDepth??3,maxNodes:validate?1:profile?.maxNodes??(initial?96:48),maxTransitions:Math.min(validate?144:profile?.maxTransitions??(initial?1200:600),Math.max(1,perLeadTransitions-opening.spent-(simulations-openingTransitions)-1),Math.max(1,totalBudget-simulations)),chanceLimit:validate?16:profile?.chanceLimit??(initial?64:48),plans:12,milliseconds:validate?Infinity:Math.max(1,Math.min(training?Math.max(1,perLeadTime*.3-(performance.now()-openingStart)):Infinity,profile?.turnMilliseconds??(initial?650:350),perLeadTime-opening.elapsed-(performance.now()-openingStart),milliseconds-(performance.now()-started),(profile?.trialMilliseconds??Infinity)-(performance.now()-openingStart)))},memory,initial&&count===1);
  if(training)strategyTransitions+=result.transitions;else validationTransitions+=result.transitions;
  simulations+=result.transitions;nodes+=result.nodes;cacheHits+=result.cacheHits;result.uncertainties.forEach(w=>warnings.add(w));if(result.uncertainties.some(w=>!/échantillonn|Boucle/.test(w)))policyUncertain=true;
  if(policy.size>=8192)policy.delete(policy.keys().next().value!);policy.set(key,{actions:result.actions});if(training)strategicPolicy.set(key,{actions:result.actions});return result;
 };
 // Do not spend the entire budget screening before completing any fight.
 if(openings.some(o=>o.states.length>1)){policyUncertain=true;warnings.add('Égalités de Vitesse à l’entrée : états distincts alternés, pondération ROM non certifiée.');}
 if(openings.length)publish(true);
 for(let round=staged&&!strategyPrepared?-1:resume?.round??0;round<roundLimit;round++){
  activeTraining=round<0;let attempted=false;
  for(let step=round===(resume?.round??0)?(resume?.step??0):0;step<openings.length;step++){
   const i=profile?(step+Math.max(0,round))%openings.length:step,opening=openings[i];
   if(expired(opening))continue;attempted=true;openingStart=performance.now();openingTransitions=simulations;
   let s=structuredClone(opening.states[Math.max(0,round)%opening.states.length]),switches=0;const seed=round<0?937001:41015+(round*(opts.seedStride??resume?.seedStride??1)+(opts.seedOffset??resume?.seedOffset??0))*104729,rng=seededChance(seed),line:SequenceTurn[]=[],seen=new Set<string>(),memory:{from:string;to:string}[]=[];let unresolved=false,invalidMechanics=false,stopReason:TrialStopReason='turn-limit',stopNotes:string[]=[];policyBudgetBlocked=false;
   for(let turn=1;turn<=turnLimit&&!battleFinished(s);turn++){
    const budget=trialStop(opening);if(budget){unresolved=true;stopReason=budget;break;}const key=positionKey(s);if(seen.has(key)){unresolved=true;stopReason='loop';warnings.add('Une trajectoire a bouclé ; elle reste non concluante.');break;}seen.add(key);
    const chosen=round>=0&&line.length===0&&opening.firstActions.length?{actions:opening.firstActions[Math.max(0,round)%opening.states.length]}:plan(s,opening,line.length===0,memory,round<0);if(!chosen.actions.length){unresolved=true;stopReason=policyBudgetBlocked?'policy-budget':'no-action';break;}
    if(round<0&&line.length===0)opening.firstActions[0]=chosen.actions;
    const out=randomTurn(s,chosen.actions,rng);simulations++;if(round<0)strategyTransitions++;else validationTransitions++;out.uncertainties.forEach(w=>warnings.add(w));if(out.uncertainties.length)policyUncertain=true;
    const mechanicsUnknown=out.mechanicsUnknown;s=out.state;
    if(!battleFinished(s)&&s.allies.some(a=>a.unit.hp<=0)&&s.bench.some(a=>a.unit.hp>0)){
     const arrivals=alliedReplacementScenarios(s,16);s=arrivals.states.sort((a,b)=>compareSearchValues(leafValue(b),leafValue(a)))[0]??s;
     if(arrivals.truncated)warnings.add('Remplacements alliés partiellement explorés : choix heuristique entre les arrivées.');
    }
    switches+=chosen.actions.filter(a=>a.kind==='switch'||a.switchTo).length;for(const action of chosen.actions)if(action.switchTo)memory.push({from:action.actor,to:action.switchTo});while(memory.length>3)memory.shift();
    line.push({turn,actions:chosen.actions,response:out.response,deaths:[...s.allies,...s.bench].filter(a=>a.unit.hp<=0).length,remaining:[...s.enemies,...s.reserve].filter(a=>a.unit.hp>0).length,hp:[...s.allies,...s.bench,...s.enemies,...s.reserve].map(a=>({key:a.key,hp:a.unit.hp}))});
    if(mechanicsUnknown){unresolved=invalidMechanics=true;stopReason='mechanic';stopNotes=out.uncertainties.filter(w=>/pas résolu|épuis|non résolu|non reconn|non calcul|couverture partielle/i.test(w));break;}
   }
   if(!invalidMechanics&&battleFinished(s))stopReason=battleWon(s)?'victory':'defeat';
   const stop:TrialStop={reason:stopReason,phase:round<0?'preparation':'validation',turn:line.length,seed,elapsedMs:performance.now()-openingStart,transitions:simulations-openingTransitions,notes:stopNotes,actions:line.at(-1)?.actions,response:line.at(-1)?.response};
   if(round<0){opening.trainingStop=stop;opening.spent+=simulations-openingTransitions;opening.elapsed+=performance.now()-openingStart;continue;}
   const verdict=invalidMechanics?'unresolved':hasLoss(s)?'loss':unresolved?'unresolved':won(s)?'win':'unresolved',trial:Trial={line,state:s,verdict,switches,stop};opening.verdicts.push(verdict);opening.outcomes.push({...trialResult(s,line.length,!invalidMechanics),stop});opening.last=trial;
   if(verdict==='win'){opening.winQuality+=[...s.allies,...s.bench].reduce((h,a)=>h+100*a.unit.hp/maximumHP(a.mon),0)-line.length*2;opening.trials.push(trial);if(opening.trials.length>24)opening.trials.shift();opening.representative=[...opening.trials].sort((a,b)=>a.line.length-b.line.length)[Math.floor(opening.trials.length/2)];}
   opening[verdict==='win'?'wins':verdict==='loss'?'losses':'unresolved']++;completed++;opening.spent+=simulations-openingTransitions;opening.elapsed+=performance.now()-openingStart;
   opts.progress?.({opening:i+1,openings:openings.length,turn:line.length,depth:turnLimit,simulations,phase:'projection',completedTrials:completed,elapsedMs:performance.now()-started,budgetMs:Number.isFinite(milliseconds)?milliseconds:null});
   nextRound=round+(step+1===openings.length?1:0);nextStep=(step+1)%openings.length;publish();
  }
  if(round<0){strategyPrepared=true;nextRound=0;nextStep=0;warnings.add('Validation Monte-Carlo : politique stratégique mémorisée ; états nouveaux évalués par Expectimax local à un tour. Les parties d’entraînement sont exclues des fréquences de victoire.');}
  if(!attempted)break;
  publish(true);
 }
 if(!openings.length)throw new Error('Aucune ouverture probabiliste calculable.');
 return snapshot(false);
 function snapshot(intermediate:boolean):TeamSequence{
 const reportWarnings=new Set(warnings);
 const estimate=(o:Opening)=>addBattleOutcomes(victoryEstimate(o.wins,o.losses,o.unresolved,policyUncertain),o.outcomes);
 const rank=(o:Opening)=>{const e=estimate(o);return e.interval[0];};
 const quality=(o:Opening)=>o.wins?o.winQuality/o.wins:-Infinity;
 // All leads receive an independent budget. Compare only matching seed rounds;
 // a lone favourable trajectory never overrides the equal-budget tactical prior.
 const matched=Math.min(...openings.map(o=>o.verdicts.length));
 const comparable=(o:Opening)=>{const ts=o.verdicts.slice(0,matched);return addBattleOutcomes(victoryEstimate(ts.filter(t=>t==='win').length,ts.filter(t=>t==='loss').length,ts.filter(t=>t==='unresolved').length,policyUncertain),o.outcomes.slice(0,matched));};
 const byScreen=[...openings].sort((a,b)=>b.screen-a.screen),prior=byScreen[0];
 const byEvidence=[...openings].sort((a,b)=>compareBattleEstimates(comparable(b),comparable(a))||b.screen-a.screen||quality(b)-quality(a));
 const best=byEvidence[0],evidenceStrong=matched>=8&&comparable(best).interval[0]>comparable(prior).interval[1];
 const observedBetter=best!==prior&&(preferObservedLead(comparable(best),comparable(prior))||matched>=8&&(comparable(best).wins>=2||(comparable(best).battleWins??0)>=2)&&compareBattleEstimates(comparable(best),comparable(prior))>0);
 const chosen=count===1?(evidenceStrong||observedBetter?best:prior):([...openings].sort((a,b)=>comparable(b).interval[0]-comparable(a).interval[0]||b.screen-a.screen))[0];
 if(count===1)reportWarnings.add(evidenceStrong?'Lead retenu sur les combats comparables ; résultat conditionnel au modèle.':observedBetter?`Lead provisoire : meilleur objectif observé sur ${matched} essai(s) à graines communes ; supériorité statistique non établie.`:`Lead provisoire : ${matched} essai(s) à graines communes par lead, preuve insuffisante pour écarter le meilleur premier tour. Comparaison tactique à budget identique.`);
 const probability=estimate(chosen),representative=chosen.representative??chosen.last??{line:[],state:chosen.state,verdict:'unresolved',switches:0};
 const summary=(trial:Trial)=>{const own=[...trial.state.allies,...trial.state.bench],foes=[...trial.state.enemies,...trial.state.reserve];return {turns:trial.line.length,deaths:own.filter(a=>a.unit.hp<=0).length,remaining:foes.filter(a=>a.unit.hp>0).length,progress:foes.reduce((n,a)=>n+100*(1-a.unit.hp/maximumHP(a.mon)),0),health:own.reduce((n,a)=>n+100*a.unit.hp/maximumHP(a.mon),0),switches:trial.switches};};
 const metrics=summary(representative);budgetExhausted=!intermediate&&openings.some(expired)&&completed<roundLimit*openings.length;
 reportWarnings.add('Fréquence conservatrice des victoires observées pour la politique et le modèle simulés. Les intervalles statistiques ne certifient pas l’IA exacte de la ROM.');
 reportWarnings.add('La ligne affichée est illustrative ; elle ne remplace pas la distribution des résultats. Aucune victoire isolée ne constitue une garantie.');
 if(policyUncertain)reportWarnings.add('Certaines règles adverses ou mécaniques ne sont pas certifiées ; voir les incertitudes du modèle.');
 const completion=representative.verdict==='unresolved'?'incomplete':representative.verdict==='win'?'won':battleWon(representative.state)?'won-with-losses':battleFinished(representative.state)?'lost':'incomplete';
 const searchBudget:SequenceBudget={turns:turnLimit,simulations:totalBudget,openings:tested.length,extendedOpenings:tested.length,frontier:0,plans:8,responses:0,randomBranches:0,replacements:0};
 const checkpoint:ProbabilityCheckpoint={model:DECISION_MODEL,fingerprint,round:nextRound,step:nextStep,openings:structuredClone(openings),simulations,nodes,cacheHits,completed,policyUncertain,warnings:[...warnings],elapsed:(resume?.elapsed??0)+performance.now()-started,policy:structuredClone([...policy]),strategyTransitions,validationTransitions,strategyPrepared,seedOffset:opts.seedOffset??resume?.seedOffset??0,seedStride:opts.seedStride??resume?.seedStride??1};
 return {diagnostics:stopCounts(openings.flatMap(o=>o.outcomes)),strategyTransitions,validationTransitions,checkpoint,reflection:opts.reflection,elapsedMs:performance.now()-started,budgetMs:Number.isFinite(milliseconds)?milliseconds:null,probability,searchBudget,score:rank(chosen)*1000,...metrics,line:representative.line,completion,complete:probability.unresolved===0&&probability.globalUnresolved===0&&probability.trials>0,earlyStop:false,simulations,warnings:[...reportWarnings],requestedTurns:turnLimit,depthReached:representative.line.length,leadIds:chosen.leads.map(v=>v.mon.id),openings:openings.map(o=>{const t=o.representative??o.last??{line:[],state:o.state,verdict:'unresolved',switches:0};return {...summary(t),openingScore:count===1?o.screen:undefined,openingAction:o.firstActions[0]?.[0]?.move,probability:estimate(o),completion:t.verdict==='unresolved'?'incomplete':battleWon(t.state)?t.verdict==='win'?'won':'won-with-losses':battleFinished(t.state)?'lost':'incomplete',complete:o.unresolved===0&&estimate(o).globalUnresolved===0&&o.verdicts.length>0,leadIds:o.leads.map(v=>v.mon.id),extended:o.verdicts.length>0,truncated:true};}),openingsCompared:count===1?openings.length:openings.filter(o=>o.verdicts.length>0).length,openingCandidates:pairs.length,extendedOpenings:openings.filter(o=>o.verdicts.length>0).length,nodes,responseEvaluations:simulations,responseCandidates:simulations,statesExplored:policy.size,truncated:true,budgetExhausted,mode,stopReasons:intermediate?['recherche en cours : dernier point de contrôle']:budgetExhausted?['budget probabiliste atteint']:probability.trials?['budget / échantillon de combats atteint']:['aucun combat complet dans le budget'],teamsCompared:1,totalSimulations:simulations};
 }
}

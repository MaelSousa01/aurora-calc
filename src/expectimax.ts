import {calibrationSignature} from './policyCalibration';
import {maximumHP} from './engine';
import {stateKey,chanceStateKey,positionKey,hasLoss,won,battleWon,battleFinished,type BattleState,DECISION_MODEL} from './battleState';
import {alliedReplacementScenarios} from './alliedReplacements';
import {actionRisk,type ActionRisk} from './actionRisk';
import {strategicCoverage} from './strategicCoverage';
import {turnDistribution} from './probabilisticRound';
import {sampleJointActions,actionKey} from './sequenceActions';
import {possibleActions,type Action,type Proposal} from './tactics';
import {buildPokemon} from './engine';
import {remainingPP} from './movePP';
import {aiDamage} from './aiDamage';
import {actsBefore} from './turnOrder';
import {rrMoveData} from './rrMoveCatalog';
export interface ExpectimaxBudget {maxDepth:number;maxNodes:number;maxTransitions:number;chanceLimit:number;plans:number;milliseconds:number;}
export const searchBudgets={fast:{maxDepth:3,maxNodes:120,maxTransitions:3500,chanceLimit:96,plans:12,milliseconds:1800},deep:{maxDepth:5,maxNodes:500,maxTransitions:14000,chanceLimit:160,plans:20,milliseconds:6000}} satisfies Record<string,ExpectimaxBudget>;
export interface SearchValue {estimate:number;winLower:number;winUpper:number;loss:number;progress:number;health:number;overallWin:number;expectedDeaths:number;resources:number;turns:number;}
export interface ExpectimaxResult {risk?:ActionRisk;model:string;actions:Action[];value:SearchValue;ranked:{actions:Action[];value:SearchValue;risk?:ActionRisk}[];depth:number;nodes:number;transitions:number;cacheHits:number;truncated:boolean;unexplored:number;uncertainties:string[];milliseconds:number;}
const unitHP=(a:BattleState['allies'][number])=>100*a.unit.hp/maximumHP(a.mon);
export function leafValue(s:BattleState):SearchValue{
 const own=[...s.allies,...s.bench],foes=[...s.enemies,...s.reserve],progress=foes.length?foes.reduce((n,a)=>n+100-unitHP(a),0)/foes.length:100,health=own.length?own.reduce((n,a)=>n+unitHP(a),0)/own.length:0;
 const expectedDeaths=own.filter(a=>a.unit.hp<=0).length,loss=hasLoss(s)?1:0;
 const resources=own.reduce((n,a)=>n+(a.unit.used||a.unit.lostItem?0:1)+Object.values(a.unit.pp??{}).reduce<number>((p,v)=>p+(typeof v==='number'?v:0),0)/100,0);
 if(battleFinished(s)){const victory=battleWon(s)?1:0,perfect=victory&&!loss?1:0;return {estimate:perfect,winLower:perfect,winUpper:perfect,loss,progress,health,overallWin:victory,expectedDeaths,resources,turns:0};}
 // Progress and the current tactical margin dominate raw boost counts. A boost
 // matters only when it changes the resulting damage or speed thresholds.
 const active=s.allies.filter(a=>a.unit.hp>0),targets=s.enemies.filter(a=>a.unit.hp>0);
 const attacks=(a:BattleState['allies'][number])=>a.mon.moves.filter(m=>rrMoveData(m)?.category!=='Status'&&remainingPP(a,m)!==0);
 const tactical=active.map(a=>{const duels=targets.map(f=>{const moves=attacks(a).map(m=>({m,d:aiDamage(a,f,m,s.conditions)})).sort((x,y)=>y.d.min-x.d.min);const threat=attacks(f).map(m=>({m,d:aiDamage(f,a,m,s.conditions)})).sort((x,y)=>y.d.criticalMax-x.d.criticalMax)[0];const best=moves[0];if(!best)return -.15;const first=actsBefore(a,f,best.m,threat?.m??'',s.conditions);const ko=best.d.guaranteedKO&&first;const pressure=Math.min(1,best.d.min/Math.max(1,f.unit.hp));const lethal=threat&&threat.d.criticalMax>=a.unit.hp&&!ko;return .10*pressure+(ko?.10:0)-(lethal?.16:0);});return duels.length?Math.min(...duels):0;});
 const pressure=tactical.length?tactical.reduce((n,v)=>n+v,0)/tactical.length:0;
 const coverage=strategicCoverage(s);
 const overallWin=Math.max(.01,Math.min(.95,.10+progress*.0050+health*.0015+coverage*.25+pressure*.25));
 return {estimate:loss?0:overallWin,winLower:0,winUpper:loss?0:1,loss,progress,health,overallWin,expectedDeaths,resources,turns:0};
}
const average=(values:{p:number;value:SearchValue}[],missing:number,fallback:SearchValue):SearchValue=>{
 const result:SearchValue={estimate:missing*fallback.estimate,winLower:0,winUpper:missing*fallback.winUpper,loss:missing*fallback.loss,progress:missing*fallback.progress,health:missing*fallback.health,overallWin:missing*fallback.overallWin,expectedDeaths:missing*fallback.expectedDeaths,resources:missing*fallback.resources,turns:missing*fallback.turns};
 for(const {p,value}of values)for(const key of Object.keys(result) as (keyof SearchValue)[])result[key]+=p*value[key];return result;
};
/** Lexicographic objective: no health, turn or switching bonus can buy a worse
 * primary value. Non-terminal estimates remain explicitly heuristic. */
export function compareSearchValues(a:SearchValue,b:SearchValue){for(const delta of [b.loss-a.loss,b.expectedDeaths-a.expectedDeaths,a.estimate-b.estimate,a.overallWin-b.overallWin,a.health-b.health,a.resources-b.resources,b.turns-a.turns])if(Math.abs(delta)>1e-10)return delta;return 0;}
export function decisionValue(v:SearchValue,_actions:Action[],_history:{from:string;to:string}[]=[]){return v.estimate;}
/** Expectimax: max over our choices, expectation over the AI policy and battle RNG. */
export class Expectimax {
 private policyRevision=calibrationSignature();
 private values=new Map<string,SearchValue>();private transitions=new Map<string,ReturnType<typeof turnDistribution>&{sampled?:boolean}>();
 clear(){this.values.clear();this.transitions.clear();}
 search(root:BattleState,options:Partial<ExpectimaxBudget>={},recentSwitches:{from:string;to:string}[]=[],rootWithoutSwitch=false):ExpectimaxResult{
  const revision=calibrationSignature();if(revision!==this.policyRevision){this.clear();this.policyRevision=revision;}
  const b={...searchBudgets.fast,...options},start=performance.now(),uncertainties=new Set<string>();let nodes=0,transitions=0,cacheHits=0,truncated=false,unexplored=0,depthReached=0;
  let rootTransitions=Infinity,rootNodes=Infinity,rootTime=Infinity;
  const globallyExhausted=()=>nodes>=b.maxNodes||transitions>=b.maxTransitions||performance.now()-start>=b.milliseconds;
  const exhausted=()=>transitions>=rootTransitions||nodes>=rootNodes||performance.now()>=rootTime||nodes>=b.maxNodes||transitions>=b.maxTransitions||performance.now()-start>=b.milliseconds;
  const candidates=(s:BattleState,limit=b.plans)=>sampleJointActions(s.allies.map(a=>possibleActions(a,s.enemies,s.allies,s.bench)),limit,[...s.allies,...s.enemies,...s.bench,...s.reserve]);
  const risks=new Map<string,ActionRisk>();
  const evaluate=(s:BattleState,actions:Action[],depth:number,path:Set<string>,ply=0):SearchValue=>{
   const fallback=leafValue(s);if(exhausted()){truncated=true;return fallback;}
   const allowance=Math.max(1,Math.min(b.chanceLimit,b.maxTransitions-transitions,rootTransitions-transitions));
   // Tiny local budgets often only enumerate RNG prefixes (move selection,
   // accuracy, crit, roll) and never reach an actual turn. Reserve complete
   // sampled outcomes even for those budgets; retain the unvisited mass in
   // risk bounds rather than treating identical fallback leaves as decisions.
   const samples=allowance>=4?Math.min(24,Math.floor(allowance/2)):allowance>1?1:0;
   const key=stateKey(s)+'|'+actions.map(actionKey).join(';')+'|'+allowance;
   let outcomes=this.transitions.get(key);if(outcomes)cacheHits++;else{const seedKey=chanceStateKey(s)+'|'+actions.map(actionKey).join(';')+'|'+allowance;let seed=2166136261;for(let i=0;i<seedKey.length;i++)seed=Math.imul(seed^seedKey.charCodeAt(i),16777619);
    outcomes=turnDistribution(s,actions,Math.max(1,allowance-samples),undefined,samples,seed);transitions+=outcomes.executions;
    if(this.transitions.size>=8192)this.transitions.delete(this.transitions.keys().next().value!);this.transitions.set(key,outcomes);}
   if(ply===0&&depth===1)risks.set(actions.map(actionKey).join(';'),actionRisk(s,outcomes));
   unexplored=Math.max(unexplored,outcomes.unexplored);if(outcomes.unexplored>1e-9||outcomes.sampled)truncated=true;if(outcomes.sampled)uncertainties.add('Branches de hasard échantillonnées : estimation Expectimax approximative, bornes de victoire non certifiées.');
   const values=outcomes.rows.map(row=>{row.value.uncertainties.forEach(w=>uncertainties.add(w));const n=row.value.state;
    const unresolved=row.value.mechanicsUnknown;
    const value=unresolved?{...leafValue(n),winLower:0,winUpper:1}:visit(n,depth-1,path,ply+1);
    // A completed KO is progress even when the replacement immediately looks
    // threatening. Otherwise stopping just before a KO can score better than
    // defeating the opponent and facing its healthy replacement. This reward
    // is heuristic only and never changes terminal probabilities or losses.
    const defeated=(x:BattleState)=>[...x.enemies,...x.reserve].filter(a=>a.unit.hp<=0).length;
    const gained=Math.max(0,defeated(n)-defeated(s));
    const rewarded=!unresolved&&!hasLoss(n)&&!won(n)&&gained?{...value,estimate:Math.min(.99,value.estimate+.10*gained)}:value;
    return {p:row.probability,value:rewarded};});
    const result=average(values,outcomes.unexplored,fallback);result.turns+=1;const policyUnknown=outcomes.rows.some(r=>r.value.policyUnknown);if(policyUnknown){result.winLower=0;result.winUpper=hasLoss(s)?0:1;}
    return outcomes.sampled?{...result,winLower:Math.max(0,result.winLower-outcomes.sampledMass),winUpper:Math.min(1,result.winUpper+outcomes.sampledMass)}:result;
  };
  const visit=(s:BattleState,depth:number,path:Set<string>,ply=0):SearchValue=>{
   depthReached=Math.max(depthReached,ply);const leaf=leafValue(s);if(battleFinished(s)||depth<=0)return leaf;
   if(s.allies.some(a=>a.unit.hp<=0)&&s.bench.some(a=>a.unit.hp>0)){
    const arrivals=alliedReplacementScenarios(s,8);if(arrivals.truncated)truncated=true;
    let best:SearchValue|undefined;for(const next of arrivals.states){const value=visit(next,depth,path,ply);if(!best||compareSearchValues(value,best)>0)best=value;}return best??leaf;
   }
   const position=positionKey(s);if(path.has(position)){uncertainties.add('Boucle de position détectée ; aucune victoire inférée de cette ligne.');return {...leaf,estimate:Math.max(0,leaf.estimate-.12),winLower:0};}
   if(exhausted()){truncated=true;return leaf;}nodes++;
   const cacheKey=stateKey(s)+'|depth:'+depth+'|budget:'+b.plans+':'+b.chanceLimit+'|path:'+JSON.stringify([...path].sort()),known=this.values.get(cacheKey);if(known){cacheHits++;return known;}
   const nextPath=new Set(path);nextPath.add(position);const plans=candidates(s,Math.min(b.plans,8));if(plans.truncated)truncated=true;
   let best:SearchValue|undefined;const countBefore=transitions;
   for(const actions of plans.rows){const value=evaluate(s,actions,depth,nextPath,ply);if(!best||compareSearchValues(value,best)>0)best=value;if(exhausted())break;}
   // Cache only completed searches. A budget-cut value must not poison a later deeper search.
   if(best&&!truncated&&!exhausted()&&transitions>countBefore){if(this.values.size>=4096)this.values.delete(this.values.keys().next().value!);this.values.set(cacheKey,best);}return best??leaf;
  };
  const first=rootWithoutSwitch?sampleJointActions(root.allies.map(a=>possibleActions(a,root.enemies,root.allies,root.bench).filter(x=>x.kind!=='switch')),b.plans,[...root.allies,...root.enemies,...root.bench,...root.reserve]):candidates(root),requestedDepth=this.adaptiveDepth(root,b.maxDepth);if(first.truncated)truncated=true;
  // Equal root allowance: no single action may consume the whole search.
  const rootCount=first.rows.length;
  let ranked:ExpectimaxResult['ranked']=[];
  for(const [i,actions] of first.rows.entries()){
   if(globallyExhausted()&&ranked.length){truncated=true;break;}
   const left=rootCount-i;
   rootTransitions=transitions+Math.max(1,Math.floor((b.maxTransitions-transitions)*.60/left));rootNodes=Infinity;rootTime=Infinity;
   ranked.push({actions,value:evaluate(root,actions,1,new Set())});rootTransitions=Infinity;
  }
  ranked.sort((a,c)=>compareSearchValues(c.value,a.value));
  // Only replace shallow ranks as a group, with equal requested horizon. Retain
  // the shallow ranking if the continuation budget cannot cover the shortlist.
  const shortlist=ranked.slice(0,Math.min(2,ranked.length));
  for(const kind of ['support','switch'] as const){const candidate=ranked.find(r=>r.actions.some(a=>a.kind===kind)&&!shortlist.includes(r));if(candidate)shortlist.push(candidate);}
  for(const candidate of ranked){if(shortlist.length>=Math.min(4,ranked.length))break;if(!shortlist.includes(candidate))shortlist.push(candidate);}
  const deeper:typeof ranked=[];
  for(const [index,candidate] of (requestedDepth>1?shortlist:[]).entries()){
   if(globallyExhausted())break;const left=shortlist.length-index;
   rootTransitions=transitions+Math.max(1,Math.floor((b.maxTransitions-transitions)/left));rootNodes=nodes+Math.max(1,Math.floor((b.maxNodes-nodes)/left));rootTime=performance.now()+Math.max(1,(b.milliseconds-(performance.now()-start))/left);
   deeper.push({actions:candidate.actions,value:evaluate(root,candidate.actions,requestedDepth,new Set([positionKey(root)]))});
   rootTransitions=rootNodes=rootTime=Infinity;
  }
  if(deeper.length===shortlist.length&&deeper.length&&requestedDepth>1){deeper.forEach((row,i)=>{row.value={...row.value,loss:Math.max(shortlist[i].value.loss,row.value.loss)};});deeper.sort((a,c)=>compareSearchValues(c.value,a.value));ranked=[...deeper,...ranked.filter(r=>!shortlist.includes(r))];}
  ranked=ranked.map(row=>({...row,risk:risks.get(row.actions.map(actionKey).join(';'))}));
  if(!ranked.length)ranked=[{actions:[],value:leafValue(root)}];
  return {model:DECISION_MODEL,actions:ranked[0].actions,value:ranked[0].value,ranked,depth:Math.max(1,depthReached),nodes,transitions,cacheHits,truncated:truncated||exhausted(),unexplored,uncertainties:[...uncertainties],milliseconds:performance.now()-start};
 }
 adaptiveDepth(s:BattleState,maximum:number){const alive=s.enemies.filter(a=>a.unit.hp>0),danger=s.allies.some(a=>unitHP(a)<40),delayed=s.conditions.future?.length||s.allies.some(a=>a.unit.charging||a.unit.recharge||a.unit.perishTurns);return Math.max(1,Math.min(maximum,(s.allies.length>1?2:3)+(danger?1:0)+(delayed?1:0)+(alive.length+s.reserve.filter(a=>a.unit.hp>0).length<=2?1:0)));}
}
export function asProposal(result:ExpectimaxResult,s:BattleState,index=0):Proposal{
 const row=result.ranked[index]??result.ranked[0],value=row.value,risk=row.risk;
 const warning=risk?`Risque de K.-O. allié ce tour : ${(100*risk.immediateLoss.lower).toFixed(1)}–${(100*risk.immediateLoss.upper).toFixed(1)} % (${risk.complete?'distribution entièrement énumérée':'branches partielles ou échantillonnées'}). Risque au-delà de l’horizon non certifié.`:'Risque immédiat non résolu : action non certifiée sans danger.';
 return {actions:row.actions,deaths:value.loss>0?1:0,minMargin:Math.min(...s.allies.map(unitHP)),enemyKOs:0,score:decisionValue(value,row.actions)*1000,scenarios:result.transitions,progress:value.progress,teamHealth:value.health,warnings:[...result.uncertainties,warning,'Recherche Expectimax bornée : la valeur de feuille est une heuristique, pas une probabilité de victoire certifiée.'],expectimax:{...result,risk,actions:row.actions,value,ranked:[]}};
}

import {sampleEnemyResponses} from './enemyResponses';
import {simulateRoundBranches} from './roundBranches';
import {voluntarySwitches} from './aiSwitch';
import {remainingPP} from './movePP';
import {buildPokemon,resolveMove} from './engine';
import {mechanicsMove} from './combatMechanics';
import {supportEffect} from './battleEffects';
import {moveFacts} from './advice';
import {replacementScenarios} from './reinforcements';
import {possibleActions,recommendTurn,simulateRound,victoryScore,type Actor,type Action,type Conditions,type Proposal,type SearchMemory} from './tactics';
export interface SearchStep {actions:Action[];response:Action[];enemyNames:string[];remaining:number;}
export interface Projection {requestedDepth:number;depthReached:number;nodes:number;simulations:number;truncated:boolean;verdict:'win-found'|'partial'|'risk'|'stalled'|'unresolved';remaining:number;line:SearchStep[];warnings:string[];}
interface State {allies:Actor[];enemies:Actor[];bench:Actor[];reserve:Actor[];conditions:Conditions;memory:SearchMemory;}
interface Leaf {unknownPP:boolean;score:number;deaths:number;kos:number;progress:number;health:number;margin:number;remaining:number;win:boolean;depth:number;line:SearchStep[];}
export interface ExtendedBudget {nodes?:number;simulations?:number;plans?:number;responses?:number;branches?:number;}
const combine=(lists:Action[][])=>lists.reduce<Action[][]>((rows,list)=>rows.flatMap(row=>list.map(a=>[...row,a])),[[]]);
const delayed=new Set(['Focus Punch','Shell Trap','Bide','Sky Drop','Metronome','Assist','Forbidden Spell','Attract','Captivate']);
export function reliabilityWarnings(mons:Actor[]):string[]{return [...new Set(mons.flatMap(a=>a.mon.moves).filter(raw=>{const name=resolveMove(raw),m=name?mechanicsMove(name):undefined;return !m||delayed.has(name!)||['Fissure','Horn Drill','Guillotine','Sheer Cold'].includes(name!)||m.category==='Status'&&!supportEffect(name!)&&!['Protect','Detect',"King's Shield",'Spiky Shield','Baneful Bunker','Silk Trap','Obstruct','Burning Bulwark'].includes(name!);} ))].map(m=>`Mécanique non résolue : ${m}. La victoire ne peut pas être validée.`);}
export function extendedSearch(allies:Actor[],enemies:Actor[],bench:Actor[],conditions:Conditions,depth=4,reserve:Actor[]=[],memory:SearchMemory={recentSwitches:[]},budget:ExtendedBudget={}):Proposal[]{
 const requested=Math.min(8,Math.max(3,depth)),root={allies,enemies,bench,reserve,conditions,memory};
 const originalEnemies=[...enemies,...reserve],originalAllies=[...allies,...bench],warnings=[...reliabilityWarnings([...originalAllies,...originalEnemies]),...(conditions.unresolvedEffects??[])];
 const ranked=recommendTurn(allies,enemies,bench,conditions,128,1,reserve,{plans:128,responses:64},memory);
 const candidates=[...new Set([...ranked.slice(0,3),...ranked.filter(p=>p.actions.some(a=>a.kind==='support')).slice(0,1),...ranked.filter(p=>p.actions.some(a=>a.kind==='switch')).slice(0,1)])];
 return candidates.map(proposal=>{
  let nodes=0,simulations=0,truncated=false;const maxNodes=budget.nodes??180,maxSimulations=budget.simulations??2200;const memo=new Map<string,Leaf>();
  const measure=(s:State):Leaf=>{const current=[...s.allies,...s.bench],foes=[...s.enemies,...s.reserve];const deaths=originalAllies.filter(a=>a.unit.hp>0&&current.find(b=>b.key===a.key)?.unit.hp===0).length;const remaining=foes.filter(a=>a.unit.hp>0).length;const kos=originalEnemies.filter(a=>a.unit.hp>0&&!foes.some(b=>b.key===a.key&&b.unit.hp>0)).length;const progress=originalEnemies.reduce((sum,a)=>sum+100*(a.unit.hp-(foes.find(b=>b.key===a.key)?.unit.hp??0))/buildPokemon(a.mon).maxHP(),0);const health=current.reduce((sum,a)=>sum+100*a.unit.hp/buildPokemon(a.mon).maxHP(),0);const margin=Math.min(...s.allies.map(a=>100*a.unit.hp/buildPokemon(a.mon).maxHP()));const win=remaining===0&&deaths===0&&warnings.length===0;return {unknownPP:false,deaths,kos,progress,health,margin,remaining,win,depth:0,line:[],score:victoryScore(deaths,kos,progress,health,margin)+(win?1000000:0)};};
  const walk=(s:State,left:number,seen:Set<string>,forced?:Action[]):Leaf=>{
   const value=measure(s);if(!left||value.deaths||!value.remaining)return value;
   if(nodes>=maxNodes||simulations>=maxSimulations){truncated=true;return value;}nodes++;
   const signature=JSON.stringify({allies:s.allies,foes:s.enemies,bench:s.bench,reserve:s.reserve,c:s.conditions});if(seen.has(signature))return {...value,score:value.score-1000};
   const cacheKey=signature+left+JSON.stringify(s.memory);if(!forced&&memo.has(cacheKey))return memo.get(cacheKey)!;
   const path=new Set(seen);path.add(signature);
   if(!forced){const allyCount=s.allies.reduce((n,a)=>n*possibleActions(a,s.enemies,s.allies,s.bench).length,1),enemyCount=s.enemies.reduce((n,e)=>n*possibleActions(e,s.allies,s.enemies,s.reserve,true).length,1);const cost=Math.min(16,allyCount)*Math.min(16,enemyCount)*2;if(simulations+cost>maxSimulations){truncated=true;return value;}simulations+=cost;}
   const options=forced?[]:recommendTurn(s.allies,s.enemies,s.bench,s.conditions,16,1,s.reserve,{plans:16,responses:16},s.memory);
   const selected=[...new Set([...options.slice(0,2),...options.filter(p=>p.actions.some(a=>a.kind==='support')).slice(0,1),...options.filter(p=>p.actions.some(a=>a.kind==='switch')).slice(0,1)])].slice(0,budget.plans??4);
   const plans=forced?[forced]:selected.map(p=>p.actions);
   const switchOptions=s.enemies.filter(a=>a.unit.hp>0).flatMap(e=>voluntarySwitches(e,s.allies,s.enemies,s.reserve,s.conditions).map(x=>x.action));
   const responseSample=sampleEnemyResponses(s.enemies.filter(a=>a.unit.hp>0).map(e=>[...switchOptions.filter(a=>a.actor===e.key),...possibleActions(e,s.allies,s.enemies,s.reserve,true)]),budget.responses??64,[...s.allies,...s.enemies,...s.bench,...s.reserve],switchOptions),capped=responseSample.rows;if(responseSample.truncated)truncated=true;
   let best:Leaf|undefined;
   for(const actions of plans){
    const branches:{state:State;response:Action[]}[]=[];
    const miss=s.enemies.some(e=>e.mon.moves.some(m=>['Confuse Ray','Supersonic','Sweet Kiss','Swagger','Flatter','Teeter Dance','Attract','Thunder Wave','Glare','Stun Spore','Nuzzle'].includes(resolveMove(m)??m)))||actions.some(a=>{const accuracy=moveFacts(a.move)?.accuracy;return typeof accuracy==='number'&&accuracy>0&&accuracy<100;})||s.allies.some(a=>Number(a.unit.boosts.acc??0)<0||s.enemies.some(e=>Number(e.unit.boosts.eva??0)>0)||a.unit.status==='par'||!!a.unit.attractedTo||(a.unit.confusionTurns??0)>0);
    for(const response of capped)for(const failed of miss?[false,true]:[false]){
     if(simulations>=maxSimulations){truncated=true;break;}
     for(const outcome of simulateRoundBranches(s.allies,s.enemies,[...s.bench,...s.reserve],s.conditions,actions,response,failed)){
     if(simulations>=maxSimulations){truncated=true;break;}simulations++;if(outcome.warnings.some(w=>w.includes('limite de branches')))truncated=true;
     const incoming=replacementScenarios(outcome.allies,outcome.enemies,outcome.enemyBench,outcome.conditions,12);truncated=truncated||incoming.truncated;
     for(const next of incoming.states)branches.push({response,state:{...next,bench:outcome.bench,memory:{recentSwitches:[...s.memory.recentSwitches,...actions.filter(a=>a.kind==='switch').map(a=>({from:a.actor,to:a.switchTo!}))].slice(-4)}}});
    }
    }
   const unique=new Map<string,typeof branches[number]>();for(const b of branches)unique.set(JSON.stringify(b.state),b);
    const ordered=[...unique.values()].sort((a,b)=>measure(a.state).score-measure(b.state).score);const retained=ordered.slice(0,budget.branches??3);if(retained.length<ordered.length)truncated=true;
    let worst:Leaf|undefined;
    for(const branch of retained){const next=walk(branch.state,left-1,path);const step:SearchStep={actions,response:branch.response,enemyNames:s.enemies.map(a=>a.mon.species),remaining:next.remaining};const unknownUse=actions.some(action=>{const a=s.allies.find(a=>a.key===action.actor);return a&&action.kind!=='switch'&&(action.kind==='other'?a.mon.moves.every(m=>remainingPP(a,m)===0):remainingPP(a,action.move)===null);});const unknownPP=next.unknownPP||unknownUse;const result={...next,unknownPP,win:next.win&&!unknownPP,depth:next.depth+1,line:[step,...next.line],score:next.score-(unknownUse&&next.win?1000000:0)-actions.filter(a=>a.kind==='switch').length*30};if(!worst||result.score<worst.score)worst=result;}
    if(!worst){truncated=true;worst=value;}if(!best||worst.score>best.score)best=worst;
   }
   const result=best??value;if(!forced)memo.set(cacheKey,result);return result;
  };
  const result=walk(root,requested,new Set(),proposal.actions);
  const verdict=result.deaths?'risk':warnings.length||result.unknownPP?'unresolved':result.win&&!truncated?'win-found':result.progress<=0?'stalled':'partial';
  const projection:Projection={requestedDepth:requested,depthReached:result.depth,nodes,simulations,truncated,verdict,remaining:result.remaining,line:result.line,warnings:[...warnings,...(result.unknownPP?['PP restants inconnus sur une attaque utilisée, ou Lutte non simulée après épuisement : victoire non validée.']:[]),...(truncated?['Budget ou nombre de branches atteint : la ligne retenue ne couvre pas tous les scénarios.']:[]),'Recherche déterministe dans un modèle partiel : PP inconnus, effets secondaires aléatoires et décisions exactes de l’IA non reproduits.']};
  return {...proposal,horizon:requested,score:result.score,futureDeaths:result.deaths,futureEnemyKOs:result.kos,futureProgress:result.progress,futureMargin:result.margin,nextActions:result.line[1]?.actions,projection,warnings:[...proposal.warnings,...projection.warnings],stalled:result.progress<=0};
 }).sort((a,b)=>b.score-a.score);
}

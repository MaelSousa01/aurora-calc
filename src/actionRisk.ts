import type {BattleState} from './battleState';
import type {RandomTurn} from './probabilisticRound';
import type {Weighted} from './chance';

export interface ProbabilityRange {lower:number;upper:number;}
export interface ActionRisk {
 complete:boolean;sampled:boolean;unexplored:number;
 immediateLoss:ProbabilityRange;enemyKO:ProbabilityRange;
 actors:Record<string,{ko:ProbabilityRange;damage:{value:number;probability:number}[];dealt:{value:number;probability:number}[];hp:{value:number;probability:number}[]}>;
}
/** Bounds include ALL unvisited/sampled mass. A sampled non-lethal outcome is
 * never evidence that the unsampled region cannot kill. Histograms are weighted
 * observations, not an exact distribution unless complete is true. */
export function actionRisk(before:BattleState,result:{rows:Weighted<RandomTurn>[];unexplored:number;sampledMass:number;sampled:boolean}):ActionRisk{
 const unknown=Math.min(1,result.unexplored+result.sampledMass+result.rows.reduce((n,r)=>n+(r.value.mechanicsUnknown||r.value.policyUnknown?r.probability:0),0));
 const bound=(p:number):ProbabilityRange=>({lower:Math.max(0,p-unknown),upper:Math.min(1,p+unknown)});
 const actors:ActionRisk['actors']={};
 const original=[...before.allies,...before.bench,...before.enemies,...before.reserve];
 for(const a of original){const hp=new Map<number,number>(),damage=new Map<number,number>(),dealt=new Map<number,number>();let ko=0;
  for(const row of result.rows){const next=[...row.value.state.allies,...row.value.state.bench,...row.value.state.enemies,...row.value.state.reserve].find(b=>b.key===a.key);
   if(!next)continue;hp.set(next.unit.hp,(hp.get(next.unit.hp)??0)+row.probability);
   const taken=row.value.outcome.trace[a.key]?.taken??0;damage.set(taken,(damage.get(taken)??0)+row.probability);
   const inflicted=row.value.outcome.trace[a.key]?.dealt??0;dealt.set(inflicted,(dealt.get(inflicted)??0)+row.probability);
   if(a.unit.hp>0&&next.unit.hp<=0)ko+=row.probability;
  }
  const histogram=(m:Map<number,number>)=>[...m].sort((a,b)=>a[0]-b[0]).map(([value,probability])=>({value,probability}));
  actors[a.key]={ko:bound(ko),damage:histogram(damage),dealt:histogram(dealt),hp:histogram(hp)};
 }
 const oldKO=original.filter(a=>a.key.startsWith('e-')&&a.unit.hp<=0).length;
 return {complete:unknown<1e-9&&!result.sampled,sampled:result.sampled,unexplored:unknown,
  immediateLoss:bound(result.rows.reduce((n,r)=>n+(original.some(a=>a.key.startsWith('a-')&&a.unit.hp>0&&[...r.value.state.allies,...r.value.state.bench].some(b=>b.key===a.key&&b.unit.hp<=0))?r.probability:0),0)),
  enemyKO:bound(result.rows.reduce((n,r)=>n+([...r.value.state.enemies,...r.value.state.reserve].filter(a=>a.unit.hp<=0).length>oldKO?r.probability:0),0)),actors};
}

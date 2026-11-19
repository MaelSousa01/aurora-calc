import {rrMoveData} from './rrMoveCatalog';
import type {Action,Actor} from './tactics';
import {battleTypes} from './advancedState';
import dex from './data/types.json';
export const actionKey=(a:Action)=>[a.actor,a.kind,a.move,a.target??'',a.switchTo??''].join('|');
function strength(a:Action,actors:Actor[]){const m=rrMoveData(a.move),source=actors.find(x=>x.key===a.actor),target=actors.find(x=>x.key===a.target);if(!m)return 0;
 if(a.kind==='attack'){const effect=target?battleTypes(target).reduce((n,t)=>n*((dex.matchup as Record<string,Record<string,number>>)[m.type]?.[t]??1),1):1;return Math.min(400,m.basePower||60)*effect*(source&&battleTypes(source).includes(m.type)?1.5:1)+(m.priority??0)*4;}
 return a.kind==='protect'?15:a.kind==='switch'?5:10;
}
/** Cover move/target/partner combinations before spending the remaining slots on similar actions. */
export function sampleJointActions(lists:Action[][],limit:number,actors:Actor[]=[]):{rows:Action[][];total:number;truncated:boolean}{
 let rows:Action[][]=[[]];let generatedTruncated=false;
 for(const list of lists){const choices=[...new Map(list.map(a=>[actionKey(a),a])).values()].sort((a,b)=>actionKey(a).localeCompare(actionKey(b)));const next:Action[][]=[];jointLoop:for(const row of rows)for(const a of choices){if(a.switchTo&&row.some(b=>b.switchTo===a.switchTo))continue;next.push([...row,a]);if(next.length>=16384){generatedTruncated=true;break jointLoop;}}rows=next.slice(0,16384);}
 const strengths=new Map<Action,number>();for(const list of lists)for(const a of list)strengths.set(a,strength(a,actors));
 const ranked=rows.map(row=>({row,key:row.map(actionKey).join(';'),quality:row.reduce((n,a)=>n+(strengths.get(a)??0),0),features:row.flatMap(a=>[`${a.actor}:move:${a.move}`,`${a.actor}:target:${a.target??a.switchTo??'self'}`,`${a.actor}:kind:${a.kind}`]).concat('joint:'+row.map(a=>a.kind).join(','),'focus:'+row.map(a=>a.target??'').join(','))})).sort((a,b)=>b.quality-a.quality||a.key.localeCompare(b.key));
 if(ranked.length<=limit)return {rows:ranked.map(x=>x.row),total:ranked.length,truncated:generatedTruncated};
 const selected:Action[][]=[],covered=new Set<string>(),used=new Set<string>();
 while(selected.length<limit){let best:typeof ranked[number]|undefined,bestValue=-Infinity;for(const candidate of ranked){if(used.has(candidate.key))continue;const value=candidate.features.reduce((n,f)=>n+(covered.has(f)?0:f.includes(':move:')?5:f.startsWith('joint:')?3:1),0)+Math.min(1000,candidate.quality)*.0001;if(value>bestValue){bestValue=value;best=candidate;}}if(!best)break;selected.push(best.row);used.add(best.key);best.features.forEach(f=>covered.add(f));}
 return {rows:selected,total:ranked.length,truncated:true};
}

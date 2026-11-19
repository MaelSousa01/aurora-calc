import type {Evidence,Variant} from './advice';
/** Unknown duels never become attractive just because their old score was very low. */
export function reliableDuel(row:Evidence|undefined):number{
 if(!row||row.error||!row.move||row.hp<=0)return -100;
 const accuracyRisk=row.flags.some(f=>/Précision|Réponse conditionnelle|Attaque conditionnelle|Baie Chérim/.test(f));
 const t=row.tactical;
 // Imported duels use one tactical value, rather than adding survival bonuses
 // both here and in the static report. A quick safe KO outranks merely tanking.
 if(t&&t.pressure!==undefined){
  const win=t.winsInTwo||t.winsWithoutProtection;
  const tempo=win?(t.turnsToKO===1?170:125):t.pressure*.55;
  const safety=t.safe?25:-65;
  return tempo+safety+(t.winsInTwo?15:0)+Math.min(100,t.tempoMargin??t.margin)*.08+Math.max(-100,Math.min(150,row.score))*.05-(accuracyRisk&&!win?20:0);
 }
 const damage=Math.min(100,100*row.min/Math.max(1,row.enemyHP));
 const margin=Math.max(-100,Math.min(100,100*(row.hp-row.criticalMax)/row.hp));
 const cleanKO=row.actsFirst&&row.ohko&&!accuracyRisk;
 return Math.max(-100,Math.min(180,row.score))*.15+damage*.55+(row.survivesCrit?12:-35)+(cleanKO?120:row.actsFirst?8:0)+margin*.08-(accuracyRisk?20:0)+(t?.winsInTwo?70:0);
}
export function coverageValue(team:Variant[],enemies:number):number{
 if(!team.length)return -750*enemies;
 let sum=0;const primary:number[]=[];
 for(let i=0;i<enemies;i++){
  const values=team.map(v=>reliableDuel(v.rows[i])).sort((a,b)=>b-a);
  // Backups matter when they improve a weak matchup, but redundant walls must
  // not outweigh a specialist that supplies the team's first strong answer.
  primary.push(values[0]);sum+=5*values[0]+.65*(values[1]??-100)+.1*(values[2]??-100);
 }
 return sum+1.5*Math.min(...primary);
}
export function priorityOrder(team:Variant[],enemies:number):Variant[]{
 const ordered:Variant[]=[];const remaining=[...team].sort((a,b)=>a.mon.id.localeCompare(b.mon.id));
 while(remaining.length){let index=0,value=-Infinity;for(let i=0;i<remaining.length;i++){const next=coverageValue([...ordered,remaining[i]],enemies);if(next>value){value=next;index=i;}}ordered.push(...remaining.splice(index,1));}
 return ordered;
}

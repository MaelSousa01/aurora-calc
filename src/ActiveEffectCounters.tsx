import type {Unit} from './tactics';
const counters=[['perishTurns','Requiem',3],['yawnTurns','Bâillement',2],['confusionTurns','Confusion',5],['tauntTurns','Provoc',3],['encoreTurns','Encore',5],['disableTurns','Entrave',5],['sleepTurns','Sommeil',3],['healBlock','Anti-Soin',5],['embargo','Embargo',5],['magnetRise','Vol Magnétik',5],['telekinesis','Lévikinésie',5]] as const;
/** Only active counters occupy space; values describe the state after the recorded turn. */
export function ActiveEffectCounters({unit,onChange}:{unit:Unit;onChange:(p:Partial<Unit>)=>void}){
 const active=counters.filter(([key])=>Number(unit[key]??0)>0);
 if(!active.length&&!unit.recharge&&!unit.charging)return null;
 return <div className="active-effect-counters" role="group" aria-label="Effets restants après le tour"><small>Après ce tour</small>{active.map(([key,label,max])=><label key={key} className={key==='perishTurns'&&unit[key]===1?'effect-urgent':''}>{label}<input aria-label={`${label} : tours restants après le tour`} type="number" min={0} max={max} value={unit[key]??0} onChange={e=>onChange({[key]:key==='perishTurns'&&Number(e.target.value)===0?undefined:Math.max(0,Math.min(max,Number(e.target.value)))})}/><span>t</span></label>)}{(unit.recharge??0)>0&&<span>Recharge au prochain tour</span>}{unit.charging&&<span>Préparation : {unit.charging.move}</span>}</div>;
}

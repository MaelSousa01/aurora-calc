import {useBattleEffectScope} from './BattleEffectContext';
import {conditionVisible} from './adaptiveBattle';
import type {Conditions} from './tactics';
export function ConditionEffectControls({value,change}:{value:Conditions;change:(c:Conditions)=>void}){
 const scope=useBattleEffectScope();
 const keys=['magicRoomTurns','wonderRoomTurns','gravityTurns','mudSportTurns','waterSportTurns','fairyLockTurns'];
 if(!keys.some(k=>conditionVisible(scope,value,k))&&!value.future?.length&&!value.unresolvedEffects?.length)return null;
 return <details><summary>Zones et attaques différées</summary><div className="boost-grid">{(['magicRoomTurns','wonderRoomTurns','gravityTurns','mudSportTurns','waterSportTurns','fairyLockTurns'] as const).map((key,i)=>conditionVisible(scope,value,key)&&<label key={key}>{['Zone Magique','Zone Étrange','Gravité','Lance-Boue','Tourniquet','Verrou Enchanté'][i]} — tours restants<input type="number" min={0} max={5} value={value[key]??0} onChange={e=>change({...value,[key]:Math.max(0,Math.min(5,Number(e.target.value)))})}/></label>)}</div>
 {(value.future??[]).map((f,i)=><p key={i}>{f.move} → {f.side?'votre côté':'côté adverse'}, emplacement {f.slot+1} · impact dans {f.turns} tour(s). <button type="button" className="secondary" onClick={()=>change({...value,future:value.future?.filter((_,n)=>n!==i)})}>Retirer</button></p>)}
 {!!value.unresolvedEffects?.length&&<div>{value.unresolvedEffects.map((w,i)=><p className="fineprint" key={i}>{w}</p>)}<button type="button" className="secondary" onClick={()=>change({...value,unresolvedEffects:[]})}>J’ai corrigé les effets observés</button></div>}
 </details>;
}

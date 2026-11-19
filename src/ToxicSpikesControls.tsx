import {useBattleEffectScope} from './BattleEffectContext';
import {groundEffectVisible} from './adaptiveBattle';
import type {Conditions} from './tactics';
export function setToxicSpikes(c:Conditions,side:'allies'|'enemies',layers:number):Conditions{return {...c,[side]:{...c[side],toxicSpikes:Math.max(0,Math.min(2,Math.floor(layers)))}};}
export function ToxicSpikesControls({value,onChange}:{value:Conditions;onChange:(c:Conditions)=>void}){
 const scope=useBattleEffectScope(),sides=(['allies','enemies'] as const).filter(side=>groundEffectVisible(scope,value,side,'toxicSpikes'));if(!sides.length)return null;
 return <section className="toxic-spikes-controls" aria-label="Pics Toxik observés"><strong>Pics Toxik</strong>{sides.map(side=>{const layers=value[side].toxicSpikes??0;return <fieldset key={side}><legend>{side==='allies'?'Sur votre côté':'Sur le côté adverse'}</legend><label className="checkbox"><input type="checkbox" checked={layers>0} onChange={e=>onChange(setToxicSpikes(value,side,e.target.checked?1:0))}/><span>Posés</span></label><div className="hazard-layer-options" role="group" aria-label={'Couches de Pics Toxik — '+(side==='allies'?'votre côté':'côté adverse')}>{[1,2].map(n=><button key={n} type="button" aria-pressed={layers===n} onClick={()=>onChange(setToxicSpikes(value,side,n))}>{n} couche{n>1?'s':''}</button>)}</div><small>{layers===0?'Aucun':layers===1?'Poison à l’entrée':'Poison grave à l’entrée'}</small></fieldset>;})}</section>;
}

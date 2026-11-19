import {useBattleEffectScope} from './BattleEffectContext';
import {unitEffectVisible} from './adaptiveBattle';
import {chargeMoves} from './effectRegistry';
import {resolveMove} from './engine';
import type {Actor,Unit} from './tactics';
/** Observed state always wins over the projection. */
export function EffectStateControls({actor,unit,onChange}:{actor:Actor;unit:Unit;onChange:(patch:Partial<Unit>)=>void}){
 const scope=useBattleEffectScope(),visible=(key:string)=>unitEffectVisible(scope,actor,unit,key);
 const keys=['gender','healBlock','embargo','magnetRise','telekinesis','laserFocus','chargeElectric','focusEnergy','stockpile','aquaRing','imprison','grudge','tarShot','identified','miracleEye','charging','recharge','perishTurns','yawnTurns','confusionTurns','encoreTurns','disableTurns','encoreMove','disabledMove','ingrain','curse','nightmare','torment','trapped'];
 if(!keys.some(visible)&&!unit.appearance&&unit.abilityOverride===undefined&&!unit.typesOverride)return null;
 return <details><summary>Effets différés et restrictions</summary><div className="boost-grid">
 {visible('gender')&&<label>Sexe confirmé<select value={unit.gender??''} onChange={e=>onChange({gender:(e.target.value||undefined) as Unit['gender']})}><option value="">Inconnu</option><option value="M">Mâle</option><option value="F">Femelle</option><option value="N">Asexué</option></select></label>}
 {unit.appearance&&<p>Forme copiée : {unit.appearance}</p>}{unit.abilityOverride!==undefined&&<p>Talent en combat : {unit.abilityOverride||'neutralisé'}</p>}{unit.typesOverride&&<p>Types en combat : {unit.typesOverride.join(' / ')}</p>}
 {(['healBlock','embargo','magnetRise','telekinesis','laserFocus','chargeElectric','focusEnergy','stockpile'] as const).map((key,i)=>visible(key)&&<label key={key}>{['Anti-Soin','Embargo','Vol Magnétik','Lévikinésie','Affilage','Charge électrique','Niveau critique','Stockage'][i]}<input type="number" min={0} max={5} value={unit[key]??0} onChange={e=>onChange({[key]:Math.max(0,Math.min(5,Number(e.target.value)))})}/></label>)}
 {(['aquaRing','imprison','grudge','tarShot','identified','miracleEye'] as const).map((key,i)=>visible(key)&&<label className="checkbox" key={key}><input type="checkbox" checked={!!unit[key]} onChange={e=>onChange({[key]:e.target.checked})}/>{['Anneau Hydro','Possessif','Rancune','Goudronnage','Clairvoyance','Œil Miracle'][i]}</label>)}
 {visible('charging')&&<label>Attaque en préparation<select value={unit.charging?.move??''} onChange={e=>onChange({charging:e.target.value?{move:e.target.value,invulnerable:chargeMoves[e.target.value]?.invulnerable}:undefined})}><option value="">Aucune</option>{actor.mon.moves.map(resolveMove).filter((m):m is string=>!!m&&!!chargeMoves[m]).map(m=><option key={m}>{m}</option>)}</select></label>}
 {visible('recharge')&&<label className="checkbox"><input type="checkbox" checked={!!unit.recharge} onChange={e=>onChange({recharge:e.target.checked?1:0})}/>Recharge au prochain tour</label>}
 {visible('perishTurns')&&<label>Compte Requiem<select value={unit.perishTurns??''} onChange={e=>onChange({perishTurns:e.target.value===''?undefined:Number(e.target.value)})}><option value="">Inactif</option>{[3,2,1].map(n=><option key={n} value={n}>{n}</option>)}</select></label>}
 {(['yawnTurns','confusionTurns','encoreTurns','disableTurns'] as const).map((key,i)=>visible(key)&&<label key={key}>{['Tours avant sommeil (Bâillement)','Tours de confusion','Tours Encore','Tours Entrave'][i]}<input type="number" min={0} max={5} value={unit[key]??0} onChange={e=>onChange({[key]:Math.max(0,Math.min(5,Number(e.target.value)))})}/></label>)}
 {(['encoreMove','disabledMove'] as const).map((key,i)=>visible(key)&&<label key={key}>{['Attaque imposée','Attaque désactivée'][i]}<select value={unit[key]??''} onChange={e=>onChange({[key]:e.target.value})}><option value="">Aucune</option>{actor.mon.moves.map(m=><option key={m}>{m}</option>)}</select></label>)}
 {(['ingrain','curse','nightmare','torment','trapped'] as const).map((key,i)=>visible(key)&&<label className="checkbox" key={key}><input type="checkbox" checked={!!unit[key]} onChange={e=>onChange({[key]:e.target.checked})}/>{['Racines','Malédiction','Cauchemar','Tourmente','Piégeage'][i]}</label>)}
 </div></details>;
}

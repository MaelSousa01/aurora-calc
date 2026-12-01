import type {DuelField,Side} from './duel';
const hazards:[keyof Side,string][]=[['isSR','Piège de Roc'],['isStickyWeb','Toile Gluante'],['spikes','Picots'],['toxicSpikes','Pics Toxik'],['isReflect','Protection'],['isLightScreen','Mur Lumière'],['isAuroraVeil','Voile Aurore'],['isTailwind','Vent Arrière'],['isSeeded','Vampigraine']];
const advanced:[keyof Side,string][]=[['isProtected','Abri'],['isHelpingHand','Coup de Main'],['isFriendGuard','Garde Amie']];
function sideEffects(side:Side,entries:typeof hazards){return entries.flatMap(([key,label])=>{const value=side[key];if(value!==true&&!(typeof value==='number'&&Number.isFinite(value)&&value>0))return [];return [label+(key==='spikes'||key==='toxicSpikes'?` (${value} couche${Number(value)>1?'s':''})`:'')];});}
/** Presentation-only inventory of controls in each disclosure, not a battle rule. */
export function calculatorActiveEffects(field:DuelField){
 const group=(entries:typeof hazards,global:string[]=[])=>{const left=sideEffects(field.attackerSide,entries),right=sideEffects(field.defenderSide,entries);return {count:left.length+right.length+global.length,title:[...(left.length?['Votre côté : '+left.join(', ')]:[]),...(right.length?['Côté adverse : '+right.join(', ')]:[]),...global].join(' · ')};};
 return {hazards:group(hazards),extra:group(advanced,field.isGravity?['Gravité']:[])};
}

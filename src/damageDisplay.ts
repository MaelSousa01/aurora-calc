import * as rr from 'rr-damage-calc';
import {getFinalSpeed} from 'rr-damage-calc/mechanics/util.js';
import {gen,pokemon,type Fighter,type DuelField} from './duel';
import {buildPokemon} from './engine';
export const damageTone=(percent:number)=>percent>=75?'danger':percent>=50?'orange':percent>=25?'warning':'safe';
export function hpGauge(minDamage:number,maxDamage:number,currentPercent=100,survivalPercent=0){
 const current=Math.max(0,Math.min(100,currentPercent));
 const remaining=Math.max(survivalPercent,current-Math.max(0,maxDamage));
 return {remaining,uncertain:Math.max(survivalPercent,current-Math.max(0,minDamage))-remaining,lethal:!survivalPercent&&maxDamage>0&&maxDamage>=current,tone:damageTone(maxDamage)};
}
export function currentHpPercent(f:Fighter|null){if(!f)return 100;try{return f.hp/pokemon(f).maxHP()*100;}catch{return f.hp/buildPokemon({...f.mon,item:'',ability:''}).maxHP()*100;}}
export function speedAdvantage(ally:Fighter|null|undefined,enemy:Fighter|null|undefined,field:DuelField){
 if(!ally||!enemy)return null;
 try{
  const f=new rr.Field(field),a=getFinalSpeed(gen,pokemon(ally),f,field.attackerSide),e=getFinalSpeed(gen,pokemon(enemy),f,field.defenderSide);
  const winner=a===e?'tie':(field.trickRoom?a<e:a>e)?'ally':'enemy';
  return {winner,label:(winner==='tie'?'Égalité de vitesse':winner==='ally'?'Votre Pokémon a l’avantage de vitesse':'L’adversaire a l’avantage de vitesse')+` (${a} / ${e}${field.trickRoom?', Distorsion':''}) — à priorité égale`};
 }catch{return null;}
}

/** Speed comparison only: priority and move choice still determine turn order. */
export function speedComparison(ally:number,enemy:number,trickRoom=false){const winner=ally===enemy?'tie':(trickRoom?ally<enemy:ally>enemy)?'ally':'enemy';return {winner,label:winner==='tie'?'Égalité de vitesse':trickRoom?(winner==='ally'?"Vous avez l’avantage sous Distorsion":"L’adversaire a l’avantage sous Distorsion"):(winner==='ally'?'Vous êtes plus rapide':"L’adversaire est plus rapide")};}

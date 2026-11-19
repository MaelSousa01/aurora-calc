import {itemLocations,type ItemLocation} from './itemLocations';
import {locationProgression} from './itemProgression';
import type {Boss} from './engine';
export interface ConfirmedPreparationItem {bossId:string;name:string;quantity:number;area:string;source:string;}
/** Deliberately limited story gates. Unknown bosses do not unlock later items. */
export function preparationStage(boss:Boss){
 const t=boss.title.toUpperCase();
 if(/MT.? MOON|MONT.*S.L.NITE/.test(t))return 4;
 if(/NUGG|CERULEAN.*MISTY/.test(t))return 6;
 if(/BUGSY|ROUTE 25/.test(t))return 7;
 if(/FALKNER|BROCK/.test(t)&&!/REMATCH/.test(t))return 1;
 if(/LT.? SURGE/.test(t))return 9;
 if(/GAME CORNER/.test(t))return 10;
 if(/ROCKET HIDE/.test(t))return 11;
 if(/SABRINA|SILPH/.test(t))return 13;
 if(/BLAINE|ELITE|CHAMPION/.test(t))return 16;
 return 0;
}
export function preparationLocations(name:string,boss:Boss):ItemLocation[]{
 return itemLocations(name).filter(l=>{const needed=(l.detail+' '+(l.requirement??'')).match(/Battre\s+([A-Za-z]+)/i)?.[1];return locationProgression(l.area).rank<=preparationStage(boss)&&!(needed&&boss.title.toUpperCase().includes(needed.toUpperCase()));});
}
export function validPreparationItem(value:ConfirmedPreparationItem,boss:Boss){
 return value.bossId===boss.id&&Number.isInteger(value.quantity)&&value.quantity>0&&value.quantity<=6&&preparationLocations(value.name,boss).some(l=>l.area===value.area&&l.source===value.source&&(!!l.price||value.quantity===1));
}

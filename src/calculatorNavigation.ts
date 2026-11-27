import type {Player} from './model';
/** Lightweight read: App keeps the damage engine behind its existing lazy boundary. */
export function savedCalculatorBoss(player:Player,storage?:Pick<Storage,'getItem'>):string {
 try{const s=JSON.parse((storage??globalThis.localStorage).getItem(`rr-calculator-v1-${player}`)??'null');return typeof s?.bossId==='string'&&(!s.player||s.player===player)?s.bossId:'';}catch{return '';}
}

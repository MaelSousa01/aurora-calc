import {receiveHealingWish} from './advancedState';
import {buildPokemon} from './engine';
import {entryDamage,type Actor,type Board} from './tactics';
import {onEntry,enterHazards} from './battleEffects';
export function chooseReplacement(board:Board,side:'ally'|'enemy',slot:number,key:string,allies:Actor[],enemies:Actor[]):Board{
 const next=structuredClone(board),pool=side==='ally'?allies:enemies;const active=side==='ally'?next.allies:next.enemies.map(i=>'e-'+i);
 const outgoing=pool.find(a=>a.key===active[slot]),candidate=pool.find(a=>a.key===key);
 if(!outgoing||(next.units[outgoing.key]?.hp??outgoing.unit.hp)>0)throw new Error('Ce remplacement est réservé à un emplacement K.-O.');
 if(!candidate||active.includes(key)||(next.units[key]?.hp??candidate.unit.hp)<=0)throw new Error('Choisissez un Pokémon vivant hors du terrain.');
 if(side==='ally')next.allies[slot]=key;else next.enemies[slot]=Number(key.slice(2));
 const entrant:Actor=structuredClone({...candidate,unit:next.units[key]??candidate.unit});
 const foes=(side==='ally'?next.enemies.map(i=>'e-'+i):next.allies).map(id=>{const a=[...allies,...enemies].find(a=>a.key===id)!;return structuredClone({...a,unit:next.units[id]??a.unit});}).filter(a=>a.unit.hp>0);
 entrant.unit.boosts={};entrant.unit.choiceLock='';entrant.unit.substituteHP=0;entrant.unit.destinyBond=false;entrant.unit.lastMove='';
 const ground=side==='ally'?next.conditions.allies:next.conditions.enemies;entrant.unit.hp=Math.max(0,entrant.unit.hp-entryDamage(entrant,ground));
 if(entrant.unit.hp>0){entrant.unit.berryBlocked=foes.some(a=>a.mon.ability==='Unnerve');enterHazards(entrant,ground,next.conditions);receiveHealingWish(entrant,next.conditions,slot);onEntry(entrant,foes,next.conditions);}
 next.units[key]=entrant.unit;for(const foe of foes)next.units[foe.key]=foe.unit;return next;
}

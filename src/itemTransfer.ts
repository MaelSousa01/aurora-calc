import {canonicalItem} from './itemNames';
import * as rr from 'rr-damage-calc';
import type {Actor} from './tactics';
export const heldItem=(a:Actor)=>a.unit.used?'':canonicalItem(a.unit.heldItem??a.mon.item);
export function canTakeItem(a:Actor,source?:Actor){const item=heldItem(a),species=a.mon.species;
 const data=(rr.Generations.get(9) as unknown as {items:{get:(key:string)=>{megaEvolves?:string}|undefined}}).items.get(item.toLowerCase().replace(/[^a-z0-9]/g,'')) as {megaEvolves?:string}|undefined;
 const fixed=!!data?.megaEvolves&&species.startsWith(data.megaEvolves)||/Mail$/.test(item)||/Plate$/.test(item)&&species.startsWith('Arceus')||/Memory$/.test(item)&&species.startsWith('Silvally')||/ Mask$/.test(item)&&species.startsWith('Ogerpon')||item==='Red Orb'&&species==='Groudon'||item==='Blue Orb'&&species==='Kyogre'||/Griseous/.test(item)&&species.startsWith('Giratina')||/Rusted/.test(item)&&/Zacian|Zamazenta/.test(species);
 return !fixed&&(a.mon.ability!=='Sticky Hold'||!!source&&['Mold Breaker','Teravolt','Turboblaze'].includes(source.mon.ability));
}

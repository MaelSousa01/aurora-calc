import profile from './data/profile.json';
import native from './data/native.json';
import type {Inventory} from './model';
const names=native.catalogs.items as Record<string,string>,pockets=native.catalogs.pockets as Record<string,number>;
/** Read-only id/u16 quantity rows from the audited RR 4.1 bag regions (PUSE MIT). */
export function readInventory(bytes:Uint8Array,sectors:Map<number,number>):Inventory {
 const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),items:Inventory['items']=[],warnings:string[]=[];
 for(const [pocket,regions]of Object.entries(profile.storage.bag.pocket_regions)){const number=({main:1,key:2,ball:3,tm:4,berry:5} as Record<string,number>)[pocket];
 for(const [sid,start,end]of regions){const base=sid<14?sectors.get(sid):sid*4096;if(base===undefined||base+end>bytes.length){warnings.push(`Poche ${pocket} tronquée.`);continue;}for(let off=base+start;off+4<=base+end;off+=4){const id=view.getUint16(off,true),qty=view.getUint16(off+2,true);if(!id)continue;if(!names[id]||pockets[id]!==number){warnings.push(`Entrée de sac non reconnue dans ${pocket} : #${id}.`);continue;}const quantity=qty||(['key','tm'].includes(pocket)?1:0);if(quantity)items.push({id,name:names[id],quantity,pocket});}}}
 return {items,warnings:[...new Set(warnings)]};
}

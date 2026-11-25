import type {Boss} from './engine';
export type StarterSlot='Bulbasaur'|'Squirtle'|'Charmander';
export interface StarterChoice{slot:StarterSlot;rivalStarter:StarterSlot;rawValue:number;source:'rr41-var-4031';}
/** RR 4.1 retains VAR_STARTER_MON (0x4031) and FLAG_SYS_POKEMON_GET
 * (0x828). Read logical sections from the already validated active save slot.
 * Never infer this choice from a caught/randomized Pokémon's current species. */
export function readStarterChoice(bytes:Uint8Array,sections:Map<number,number>):StarterChoice|undefined{
 const party=sections.get(1),vars=sections.get(2);
 if(party===undefined||vars===undefined||party+0xfe5>=bytes.length||vars+0x73>=bytes.length)return;
 if(!(bytes[party+0xfe5]&1))return; // zero is also the unset variable value
 const value=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength).getUint16(vars+0x72,true);
 const slots:StarterSlot[]=['Bulbasaur','Squirtle','Charmander'];
 const rivals:StarterSlot[]=['Charmander','Bulbasaur','Squirtle'];
 if(value>2)return;
 return {slot:slots[value],rivalStarter:rivals[value],rawValue:value,source:'rr41-var-4031'};
}
export function rivalVariants(variants:Boss[],choice?:StarterChoice){
 if(!choice)return variants;
 const matches=variants.filter(b=>b.subtitle.toUpperCase().includes('IF RIVAL HAS '+choice.rivalStarter.toUpperCase()));
 return matches.length?matches:variants;
}
export const starterSlotLabel=(slot:StarterSlot)=>({Bulbasaur:'Bulbizarre',Squirtle:'Carapuce',Charmander:'Salamèche'}[slot]);
export const isDoubleBattle=(boss:Pick<Boss,'battleEffect'>)=>/DOUBLES/i.test(boss.battleEffect);

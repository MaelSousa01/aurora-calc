import type {Mon} from './model';
/** A suggested subset does not remove other living party members. A selection
 * involving PC Pokémon represents a new manual party, not access to the PC in
 * battle. Eligibility/death and Soul Link filters are applied by the caller. */
export function combatParticipants(selected:Mon[],eligible:Mon[]):Mon[]{
 const alive=(m:Mon)=>m.currentHP!==0&&!m.egg;
 const chosen=selected.filter(alive),party=eligible.filter(m=>alive(m)&&/^équipe\b|^team\b|^party\b/i.test(m.location));
 if(chosen.length&&party.length<=6&&chosen.every(m=>party.some(p=>p.id===m.id)))return [...chosen,...party.filter(p=>!chosen.some(m=>m.id===p.id))];
 return chosen;
}

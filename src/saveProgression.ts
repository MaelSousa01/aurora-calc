import type {Inventory} from './model';
import trainerRules from './data/progression-trainers.json';
import eventRules from './data/progression-events.json';
export interface SaveVictory{groupId:string;trainer:string;flag:number;reason:string;}
export interface SaveProgression{source:'rr41-badge-flags'|'rr41-victory-flags';victories:SaveVictory[];}
// Verified RR 4.1 badge-setting event scripts; see PROGRESSION_SAVE.md.
// These IDs target only first gym victories, never the rematches or Giovanni.
export const badgeVictories=[
 {groupId:'progress-5',trainer:'Brock',flag:0x820},
 {groupId:'progress-16',trainer:'Misty',flag:0x821},
 {groupId:'progress-22',trainer:'Lt. Surge',flag:0x822},
 {groupId:'progress-25',trainer:'Erika',flag:0x823},
 {groupId:'progress-66',trainer:'Koga',flag:0x824},
 {groupId:'progress-38',trainer:'Sabrina',flag:0x825},
 {groupId:'progress-74',trainer:'Blaine',flag:0x826},
 {groupId:'progress-79',trainer:'Clair',flag:0x827},
] as const;
/** Only called with the checksum-validated active save's logical sectors. */
export function readSaveProgression(bytes:Uint8Array,sections:Map<number,number>):SaveProgression|undefined{
 const section=sections.get(1);if(section===undefined||section+0xfe4>=bytes.length)return;
 const victories:SaveVictory[]=badgeVictories.filter(rule=>!!(bytes[section+0xee0+(rule.flag>>>3)]&(1<<(rule.flag&7)))).map(rule=>({...rule,reason:`Badge ${rule.flag-0x820+1} présent dans la sauvegarde : victoire contre ${rule.trainer}.`}));
 for(const rule of trainerRules.rules){const flag=0x500+rule.trainerId;if(bytes[section+0xee0+(flag>>>3)]&(1<<(flag&7)))victories.push({groupId:rule.groupId,trainer:rule.trainer,flag,reason:`Victoire confirmée dans la sauvegarde : ${rule.trainer} (dresseur ROM #${rule.trainerId}).`});}
 for(const rule of eventRules.rules){if(!victories.some(v=>v.groupId===rule.groupId)&&bytes[section+0xee0+(rule.flag>>>3)]&(1<<(rule.flag&7)))victories.push({groupId:rule.groupId,trainer:rule.trainer,flag:rule.flag,reason:`Victoire confirmée par l’événement de fin de combat : ${rule.trainer} (marqueur 0x${rule.flag.toString(16)}).`});}
 return {source:'rr41-victory-flags',victories};
}
/** RR 4.1 museum completion flag 0x920 gates the Pewter gym entrance.
 * See PROGRESSION_SAVE.md: gate 0x1050E66, Falkner event 0x1050F04. */
export function saveVictories(progression?:SaveProgression,inventory?:Inventory):SaveVictory[]{
 const victories=[...(progression?.victories??[])];
 const add=(ids:readonly [string,string][],evidence:SaveVictory,proof:string)=>{for(const [groupId,trainer] of ids)if(!victories.some(v=>v.groupId===groupId))victories.push({groupId,trainer,flag:evidence.flag,reason:`Déduit de ${evidence.trainer} : ${proof} (parcours normal de Radical Red 4.1).`});};
 const brock=victories.find(v=>v.groupId==='progress-5'&&v.flag===0x820);
 if(brock)add([['progress-1','Brendan — Forêt de Jade'],['progress-2','Lass Anne — Forêt de Jade'],['progress-4','Falkner — musée d’Argenta']],brock,'passages obligatoires avant le badge de Pierre');
 if(inventory?.items.some(i=>i.id===339&&i.pocket==='tm'&&i.quantity>0))add([['progress-18','Ann et Brooks — S.S. Anne'],['progress-19','Edmond et Trevor — S.S. Anne'],['progress-20','Brendan — S.S. Anne']],{groupId:'hm01',trainer:'Coupe (HM01) présente dans le sac',flag:0x237,reason:''},'combats du parcours du S.S. Anne avant la remise de Coupe');
 const bridge=victories.find(v=>['progress-9','progress-10','progress-11','progress-12','progress-13','progress-14'].includes(v.groupId));
 if(bridge)add([['progress-6','Miguel — Mont Sélénite'],['progress-7','Archer — Mont Sélénite']],bridge,'passage par le Mont Sélénite nécessaire pour atteindre le Pont Pépite');
 const rocket=victories.find(v=>v.groupId==='progress-14');
 if(rocket)add([['progress-9','Pont Pépite — combat 1'],['progress-10','Pont Pépite — combat 2'],['progress-11','Pont Pépite — combat 3'],['progress-12','Pont Pépite — combat 4'],['progress-13','Pont Pépite — combat 5']],rocket,'les cinq combats du pont précèdent son Rocket');

 return victories;
}
export function completedCombats(manual:string[],progression?:SaveProgression,inventory?:Inventory):string[]{return [...new Set([...manual,...saveVictories(progression,inventory).map(v=>v.groupId)])];}

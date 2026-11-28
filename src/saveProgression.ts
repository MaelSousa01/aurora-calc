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
export function saveVictories(progression?:SaveProgression):SaveVictory[]{
 const victories=progression?.victories??[];
 const brock=victories.find(v=>v.groupId==='progress-5'&&v.flag===0x820);
 if(!brock)return victories;
 // The forest's scripted encounters cut every walkable entrance-to-exit path.
 // Verified against RR 4.1 map events and collision data; not list ordering.
 const prerequisites=[
  {groupId:'progress-1',trainer:'Brendan - Forêt de Jade',proof:'passage obligatoire dans la Forêt de Jade'},
  {groupId:'progress-2',trainer:'Lass Anne - Forêt de Jade',proof:'passage obligatoire à la sortie de la Forêt de Jade'},
  {groupId:'progress-4',trainer:'Falkner - musée d’Argenta',proof:'victoire requise pour débloquer l’accès à l’arène de Pierre'},
 ];
 return [...victories,...prerequisites.filter(r=>!victories.some(v=>v.groupId===r.groupId)).map(r=>({groupId:r.groupId,trainer:r.trainer,flag:brock.flag,reason:`Déduit du badge de Pierre : ${r.proof} dans le parcours normal de Radical Red 4.1.`}))];
}
export function completedCombats(manual:string[],progression?:SaveProgression):string[]{return [...new Set([...manual,...saveVictories(progression).map(v=>v.groupId)])];}

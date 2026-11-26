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
 // Active RR event 0x09046F2C: trainerbattle 0x163, then TM28 reward at 0x09046F48.
 // Trainer defeat flags are 0x500 + trainer ID: 0x663, independent of bag edits.
 const digFlag=0x663;if(bytes[section+0xee0+(digFlag>>>3)]&(1<<(digFlag&7)))victories.push({groupId:'progress-17',trainer:'Rocket — maison cambriolée',flag:digFlag,reason:'Marqueur de victoire du Rocket de la maison cambriolée (combat récompensé par la CT28 Tunnel).'});
 return {source:'rr41-victory-flags',victories};
}
export function completedCombats(manual:string[],progression?:SaveProgression):string[]{return [...new Set([...manual,...(progression?.victories??[]).map(v=>v.groupId)])];}

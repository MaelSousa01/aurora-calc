import registry from './data/progression-trainers.json';
import native from './data/native.json';
import machines from './data/machine-locations.json';
export interface BossReward {label:string;text:string;}
/** Catalog rewards first; otherwise only rewards already verified in RR scripts. */
export function documentedBossRewards(groupId:string,catalog:BossReward[]):BossReward[]{
 if(catalog.length)return catalog;
 const rule=registry.rules.find(r=>r.groupId===groupId&&r.rewardItemId!==undefined);if(!rule||rule.rewardItemId===undefined)return [];
 const item=(native.catalogs.items as Record<string,string>)[rule.rewardItemId];if(!item)return [];
 const tm=/^TM(\d+)$/.exec(item),move=tm?(machines.locations as Record<string,{move:string}> )['CT'+Number(tm[1])]?.move:undefined;
 return [{label:tm&&move?'TM'+tm[1].padStart(3,'0')+' '+move:item,text:'Récompense référencée dans le script de victoire Radical Red 4.1 : '+rule.trainer+'.'}];
}

import {fightGroups} from './duel';
import {bosses} from './engine';
import {availableCombats,selectAvailableCombat} from './combatOptions';
const variants=fightGroups.flatMap(g=>g.variants);
export const battleCatalog={defaultBossId:bosses[0]?.id??variants[0]?.id??'',bosses:[...variants,...bosses.filter(b=>!variants.some(v=>v.id===b.id))],availableCombats,selectAvailableCombat};

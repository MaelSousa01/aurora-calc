import type {Mon} from './model';
/** Learning annotations are irrelevant to calculations on the imported combat build. */
export function combatMon(mon:Mon):Mon{const {learningAnalysis,...current}=mon;return current;}
export function combatRosterSignature(mons:Mon[]){return JSON.stringify(mons.map(combatMon));}

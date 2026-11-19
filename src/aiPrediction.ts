import {usesDoubleStrategy} from './rrAiEvidence';
import type {Action,Actor,Conditions} from './tactics';
import {aiSpeed} from './aiDamage';
import {scoreEnemy,type EnemyDecision} from './aiScoring';
import {refineDecision} from './rrPolicyRules';
import {enemyPolicy,decideEnemy} from './enemyPolicy';
export {scoreEnemy,aiRole} from './aiScoring';
export type {ScoredAction,EnemyDecision,AIRole} from './aiScoring';
export interface EnemyPrediction {decisions:EnemyDecision[];anticipated:Action[];uncertainties:string[];format:'Singles'|'Doubles';actions:import('./enemyPolicy').PolicyAction[];complete:boolean;}
/** The displayed action comes from the very policy sampled by the search. */
export function predictEnemy(allies:Actor[],enemies:Actor[],reserve:Actor[],c:Conditions,bench:Actor[]=[]):EnemyPrediction {
 const policy=enemyPolicy({allies,enemies,reserve,conditions:c,bench});
 const anticipated=policy.rows[0]?.value??[];
 const live=enemies.filter(a=>a.unit.hp>0).sort((a,b)=>aiSpeed(b,c)-aiSpeed(a,c)||a.key.localeCompare(b.key));
 const decisions:EnemyDecision[]=[],prefix:Action[]=[];
 for(const a of live){const available=reserve.filter(r=>!prefix.some(p=>p.switchTo===r.key));decisions.push(decideEnemy(a,{allies,enemies,reserve,conditions:c,bench},available,prefix));const chosen=anticipated.find(p=>p.actor===a.key);if(chosen)prefix.push(chosen);}
 return {decisions,anticipated,actions:policy.actions,complete:policy.complete,format:usesDoubleStrategy(allies,enemies)?'Doubles':'Singles',uncertainties:[...policy.uncertainties,'Prédiction partielle : graine aléatoire et certains états internes du jeu inconnus.','Le choix du joueur n’est pas fourni à l’IA : elle estime son attaque depuis le terrain actuel.','La branche affichée est la plus pondérée du modèle, pas une certitude ROM. Les switches alternatifs restent évalués.','En double, les explications suivent le partenaire de la branche affichée ; les autres branches restent possibles.']};
}

import type {KoRisk} from './koRisk';
import './ko-risk.css';
export function KoRiskSummary({risk,compact=false}:{risk?:KoRisk;compact?:boolean}){
 if(!risk)return null;
 const normal=risk.normal,critical=risk.critical;const residualNormal=normal.ko==='none'&&risk.normalEndHp===0,residualCritical=critical.ko==='none'&&risk.criticalEndHp===0;
 return <span className={'ko-risk-summary'+(compact?' compact':'')}>
  {normal.ko!=='none'&&<span className="ko-risk-badge danger" title="Risque direct sur les jets de dégâts, si l’attaque touche.">{normal.ko==='all-rolls'?'K.-O. sur tous les jets':'K.-O. possible'}{normal.rollChance!==undefined?` (${(normal.rollChance*100).toFixed(1)} % des jets)`:''}</span>}
  {critical.ko!=='none'&&<span className="ko-risk-badge critical" title={`Scénario critique : ${critical.min}–${critical.max} PV. Ce chiffre ne donne pas la probabilité de faire un critique.`}>{normal.ko==='none'?'Critique mortel possible':'Critique : K.-O. possible'}</span>}
  {(normal.protection||critical.protection)&&<span className="ko-risk-badge protection" title="Protection contre ce coup uniquement à PV pleins. Les dégâts de fin de tour et les attaques suivantes restent dangereux.">{normal.protection??critical.protection} : survie à 1 PV</span>}
  {(residualNormal||residualCritical)&&<span className="ko-risk-badge danger" title="Scénario après les dégâts maximaux, puis les effets de fin de tour renseignés. Hors autres effets de l’attaque.">{residualNormal?'Fin de tour : K.-O. possible':'Critique + fin de tour : K.-O. possible'}</span>}
  {!compact&&<span className="ko-risk-context">{normal.ko==='none'&&critical.ko==='none'&&!residualNormal&&!residualCritical&&!normal.protection&&!critical.protection?'Pas de K.-O. direct sur les jets testés. ':''}Si l’attaque touche — normal : {normal.min}–{normal.max} PV · critique : {critical.min}–{critical.max} PV.{risk.accuracy?` Précision de base : ${risk.accuracy} %.`:' Précision dépendante de l’attaque.'}{risk.conditional?' '+risk.conditional:''}</span>}
 </span>;
}

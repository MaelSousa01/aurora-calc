import type {KoRisk} from './koRisk';
import './ko-risk.css';
export function KoRiskSummary({risk,compact=false}:{risk?:KoRisk;compact?:boolean}){
 if(!risk)return null;
 const normal=risk.normal,critical=risk.critical;const selected=risk.selectedCritical?critical:normal;const chance=selected.rollChance??(selected.ko==='all-rolls'?1:undefined);const residualNormal=normal.ko==='none'&&risk.normalEndHp===0,residualCritical=critical.ko==='none'&&risk.criticalEndHp===0;
 return <span className={'ko-risk-summary'+(compact?' compact':'')} title={`Si l’attaque touche : normal ${normal.min}–${normal.max} PV ; critique ${critical.min}–${critical.max} PV.${risk.accuracy?' Précision de base : '+risk.accuracy+' %.':''}${risk.conditional?' '+risk.conditional:''}`}>
  {selected.ko!=='none'&&<span className="ko-risk-badge danger" title={`${risk.selectedCritical?'Scénario critique':'Scénario normal'} affiché : risque si l'attaque touche. Ce pourcentage ne donne pas la probabilité de faire un critique.`}>K.-O. possible{chance!==undefined?` à ${(chance*100).toLocaleString('fr-FR',{maximumFractionDigits:1})} %`:''}</span>}
  {!risk.selectedCritical&&critical.ko!=='none'&&<span className="ko-risk-badge critical" title={`Scénario critique : ${critical.min}–${critical.max} PV. Ce chiffre ne donne pas la probabilité de faire un critique.`}>{normal.ko==='none'?'Critique mortel possible':'Critique : K.-O. possible'}</span>}
  {selected.protection&&<span className="ko-risk-badge protection" title="Protection contre ce coup uniquement à PV pleins. Les dégâts de fin de tour et les attaques suivantes restent dangereux.">{selected.protection} : survie à 1 PV</span>}
  {((risk.selectedCritical?residualCritical:residualNormal)||(!risk.selectedCritical&&residualCritical))&&<span className="ko-risk-badge danger" title="Scénario après les dégâts maximaux, puis les effets de fin de tour renseignés. Hors autres effets de l’attaque.">{risk.selectedCritical?'Critique + fin de tour : K.-O. possible':residualNormal?'Fin de tour : K.-O. possible':'Critique + fin de tour : K.-O. possible'}</span>}

 </span>;
}

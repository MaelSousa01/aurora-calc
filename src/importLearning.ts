import {naturalLearning} from './moveLearning';
import {chooseReference,learningSignature,type SpeciesReference,type LearningAnalysis} from './smogon';
import type {Mon} from './model';
import type {Resources} from './advice';
export function analyseImportedPokemon(mon:Mon,source:SpeciesReference|undefined,resources:Resources):LearningAnalysis {
 let analysis:LearningAnalysis={version:1,signature:learningSignature(mon),checkedAt:source?.checkedAt??new Date().toISOString(),status:mon.egg?'egg':source?.status??'unavailable',next:[],learnCount:0,note:source?.note};
 try{if(!mon.egg){const reference=source?chooseReference(mon,source,resources):undefined;if(source?.status==='found'&&!reference)analysis={...analysis,status:'missing',note:'Sets trouvés mais trop peu d’attaques compatibles avec vos accès RR.'};analysis.reference=reference;const plan=naturalLearning({...mon,learningAnalysis:analysis});analysis.learnCount=plan.filter(s=>s.learn).length;analysis.next=plan.filter(s=>s.learn).slice(0,2).map(s=>({move:s.move,level:s.level,replace:s.replace}));}}
 catch(e){analysis={...analysis,status:'error',note:e instanceof Error?e.message:'Analyse locale impossible.'};}
 return analysis;
}

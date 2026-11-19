import {analyseImportedPokemon} from './importLearning';
import {referenceSpecies,type SpeciesReference,type LearningAnalysis} from './smogon';
import type {Mon} from './model';
import type {Resources} from './advice';
self.onmessage=(event:MessageEvent<{mons:Mon[];references:SpeciesReference[];resources:Resources}>)=>{
 const {mons,references,resources}=event.data,map=new Map(references.map(r=>[r.species,r])),result:{id:string;analysis:LearningAnalysis}[]=[];
 for(const [i,mon]of mons.entries()){
  const analysis=analyseImportedPokemon(mon,map.get(referenceSpecies(mon.species)),resources);
  result.push({id:mon.id,analysis});if(i%8===0||i===mons.length-1)self.postMessage({type:'progress',completed:i+1,total:mons.length});
 }
 self.postMessage({type:'result',result});
};

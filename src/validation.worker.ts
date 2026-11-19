import {assessProbabilisticTeam} from './probabilisticTeam';
import type {Variant} from './advice';
import type {Boss} from './engine';
import type {SequenceOptions} from './teamSequence';
self.onmessage=(event:MessageEvent<{team:Variant[];boss:Boss;options:SequenceOptions}>)=>{
 try{const {team,boss,options}=event.data;const result=assessProbabilisticTeam(team,boss,{...options,checkpoint:value=>self.postMessage({type:'checkpoint',value})});self.postMessage({type:'result',value:result});}
 catch(error){self.postMessage({type:'error',error:error instanceof Error?error.message:String(error)});}
};

import {leadCount} from './leads';
import {compareDoubleLeads,compareSingleLeads} from './openingBattle';
self.onmessage=e=>{try{const {mons,boss,highest,locked}=e.data;const result=leadCount(boss)===1?compareSingleLeads(mons,boss,highest):compareDoubleLeads(mons,boss,highest,locked,undefined,(done,total)=>self.postMessage({type:'progress',done,total}));self.postMessage({type:'result',result});}catch(error){self.postMessage({type:'error',error:String(error)});}};

import {expect,it} from 'vitest';
import {currentPartnerCap} from './partnerUpCap';
import {partnerUpBoss} from './partnerUpLevels';
import type {Boss} from './engine';

it('utilise le cap débloqué après Misty même pour un ancien combat optionnel',()=>{
 const bugsy={id:'bugsy',title:'Bugsy',category:'',subtitle:'',notes:'',battleEffect:'',levelCap:27,pokemon:[{species:'Scyther',level:'27',nature:'Hardy',ability:'',item:'',moves:[]}]} satisfies Boss;
 const cap=currentPartnerCap(27,['progress-16']);
 expect(cap).toBe(34);
 expect(partnerUpBoss(bugsy,cap).levelCap).toBe(34);
 expect(partnerUpBoss(bugsy,cap).pokemon[0].level).toBe('32');
 expect(currentPartnerCap(27,[])).toBe(27);
});

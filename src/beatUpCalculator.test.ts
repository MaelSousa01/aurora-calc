import {it,expect} from 'vitest';
import {asBoss} from './engine';
import {fighter,calculateLines} from './duel';
import {rrMoveData,rrMoveFacts} from './rrMoveCatalog';
const mon=(species:string,moves:string[])=>fighter(asBoss({species,level:'50',nature:'Hardy',ability:'',item:'',moves},50));
it('utilise Baston RR 4.1 à 25 de puissance et 2–5 coups, sans données d’équipe',()=>{expect(rrMoveFacts('Beat Up')?.power).toBe(25);expect(rrMoveData('Beat Up')?.multihit).toEqual([2,5]);const a=mon('Weavile',['Beat Up']),b=mon('Snorlax',['Tackle']),field={attackerSide:{},defenderSide:{}};const auto=calculateLines(a,b,field).lines[0];for(const hits of [2,3,4,5]){const result=calculateLines({...a,hits},b,field).lines[0];expect(result.error).toBeUndefined();expect(result.min).toBeGreaterThan(0);expect(result.max).toBeLessThanOrEqual(auto.max);if(hits===2)expect(result.min).toBe(auto.min);if(hits===5)expect(result.max).toBe(auto.max);}expect(calculateLines({...a,hits:6},b,field).lines[0].error).toContain('Nombre de coups impossible');});

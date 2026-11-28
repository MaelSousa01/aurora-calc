import {it,expect} from 'vitest';
// @ts-expect-error Node APIs are supplied by the test runner.
import {existsSync,readFileSync} from 'node:fs';
import registry from './data/progression-trainers.json';
import {fightGroups} from './duel';
const romPath='oracle/inputs/rr41.gba';
it.skipIf(!existsSync(romPath)).each(registry.rules)('contrôle le nom et la carte ROM de $trainer',rule=>{
 const b=readFileSync(romPath),offset=Number(rule.scriptHex)-0x8000000;
 if(rule.battleType!==undefined)expect(b[offset+1]).toBe(rule.battleType);
 if(rule.trainerName){let name='';const p=0x23eac8+rule.trainerId*40+4;for(let i=p;i<p+12&&b[i]!==255;i++){const c=b[i];name+=c>=187&&c<=212?String.fromCharCode(c-187+65):c>=213&&c<=238?String.fromCharCode(c-213+97):c===0?' ':'';}expect(name.toLowerCase()).toBe(rule.trainerName.toLowerCase());}
 if(rule.mapEvidence){const m=rule.mapEvidence,header=Number(m.mapHeaderHex)-0x8000000,object=Number(m.objectEventHex)-0x8000000;const events=b.readUInt32LE(header+4)-0x8000000,start=b.readUInt32LE(events+4)-0x8000000;
 expect(b[header+20]).toBe(m.sectionId);expect(object).toBeGreaterThanOrEqual(start);expect(object).toBeLessThan(start+b[events]*24);expect((object-start)%24).toBe(0);
 let script=b.readUInt32LE(object+16)-0x8000000;expect(script).toBe(Number(m.entryHex)-0x8000000);
 for(let i=0;i<8&&b[script]===5;i++)script=b.readUInt32LE(script+1)-0x8000000;
 expect(script).toBe(Number(m.resolvedHex)-0x8000000);expect(b.subarray(script,offset).toString('hex')).toBe(m.prefixHex);
 expect(offset-script).toBe(m.prefixHex.length/2);expect(offset-script).toBeLessThanOrEqual(18);
 const group=fightGroups.find(g=>g.id===rule.groupId)!;
 const expectedLocation:Record<number,string>={96:'CINNABAR ISLAND GYM',109:'ROUTE 9',112:'ROUTE 12',113:'ROUTE 13',116:'ROUTE 16',118:'ROUTE 18',126:'VIRIDIAN FOREST',124:'NUGGET BRIDGE',132:'VICTORY ROAD',135:'POKEMON MANSION 4F'};
 expect(group.location).toBe(expectedLocation[m.sectionId]);
 }
});
it('ne partage pas de marqueur entre deux combats',()=>{
 expect(new Set(registry.rules.map(r=>r.groupId)).size).toBe(registry.rules.length);
 expect(new Set(registry.rules.map(r=>r.trainerId)).size).toBe(registry.rules.length);
});

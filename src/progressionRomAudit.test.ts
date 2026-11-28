import {it,expect} from 'vitest';
// @ts-expect-error Node audit APIs are provided by the test runner.
import {existsSync,readFileSync} from 'node:fs';
// @ts-expect-error Node audit APIs are provided by the test runner.
import {createHash} from 'node:crypto';
import {fightGroups} from './duel';
import rules from './data/progression-trainers.json';
it.skipIf(!existsSync('oracle/inputs/rr41.gba'))('vérifie les IDs de bataille et les récompenses des règles dans la ROM originale',()=>{
 const b=readFileSync('oracle/inputs/rr41.gba');expect(createHash('sha256').update(b).digest('hex')).toBe(rules.romSha256);
 for(const rule of rules.rules){const offset=Number(rule.scriptHex)-0x8000000;expect(b[offset],rule.trainer).toBe(0x5c);expect(b.readUInt16LE(offset+2),rule.trainer).toBe(rule.trainerId);if(rule.rewardScriptHex!==undefined){const reward=Number(rule.rewardScriptHex)-0x8000000;expect(b[reward],rule.trainer).toBe(0x1a);expect(b.readUInt16LE(reward+1),rule.trainer).toBe(0x8000);expect(b.readUInt16LE(reward+3),rule.trainer).toBe(rule.rewardItemId);}expect(fightGroups.find(g=>g.id===rule.groupId),rule.trainer).toBeDefined();}
});

it.skipIf(!existsSync('oracle/inputs/rr41.gba'))('vérifie le verrou Falkner et les événements de la Forêt de Jade dans la ROM RR 4.1',()=>{const b=readFileSync('oracle/inputs/rr41.gba');expect(createHash('sha256').update(b).digest('hex')).toBe(rules.romSha256);
 expect(b.subarray(0x1050e66,0x1050e6f).toString('hex')).toBe('2b200906018d0e0509');expect(b.readUInt32LE(0x727cf4)).toBe(0x9050e66);expect(b.subarray(0x1050f04,0x1050f07).toString('hex')).toBe('292009');
 const header=0x34f214,events=b.readUInt32LE(header+4)-0x8000000;expect(b[header+20]).toBe(126);expect(b.readUInt32LE(0x72bfe0)).toBe(0x905b7ad);expect(b.readUInt32LE(events+4)-0x8000000).toBe(0x72bdd8);expect(b[events]).toBeGreaterThan(21);expect(b.readUInt32LE(events+12)-0x8000000).toBe(0x72c030);expect(b[events+2]).toBeGreaterThan(1);expect(b.readUInt32LE(0x72c040+12)).toBe(0x905af52);expect(b.subarray(0x105afbf,0x105afc3).toString('hex')).toBe('5c032c00');expect(b.subarray(0x105b7b8,0x105b7bc).toString('hex')).toBe('5c030400');
});

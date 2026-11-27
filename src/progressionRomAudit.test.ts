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

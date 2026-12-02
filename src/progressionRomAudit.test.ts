import {it,expect} from 'vitest';
// @ts-expect-error Node audit APIs are provided by the test runner.
import {existsSync,readFileSync} from 'node:fs';
// @ts-expect-error Node audit APIs are provided by the test runner.
import {createHash} from 'node:crypto';
import {fightGroups} from './duel';
import rules from './data/progression-trainers.json';
it.skipIf(!existsSync('oracle/inputs/rr41.gba'))('identifie Archer du Mont Selenite par son script et son equipe distincte',()=>{
 const b=readFileSync('oracle/inputs/rr41.gba'),rule=rules.rules.find(r=>r.groupId==='progress-7')!;
 expect(createHash('sha256').update(b).digest('hex')).toBe(rules.romSha256);
 const script=Number(rule.scriptHex)-0x8000000,trainer=0x23eac8+rule.trainerId*40;
 expect(b.subarray(script,script+4).toString('hex')).toBe('5c032e00');
 expect(b[trainer+32]).toBe(3);
 const party=b.readUInt32LE(trainer+36)-0x8000000;
 expect(b.readUInt16LE(party+2)).toBe(18);
 expect(b.readUInt16LE(party+4)).toBe(0x47f); // Glimmet, premier Pokemon du boss.
});
it.skipIf(!existsSync('oracle/inputs/rr41.gba'))('vérifie les IDs de bataille et les récompenses des règles dans la ROM originale',()=>{
 const b=readFileSync('oracle/inputs/rr41.gba');expect(createHash('sha256').update(b).digest('hex')).toBe(rules.romSha256);
 for(const rule of rules.rules){const offset=Number(rule.scriptHex)-0x8000000;expect(b[offset],rule.trainer).toBe(0x5c);expect(b.readUInt16LE(offset+2),rule.trainer).toBe(rule.trainerId);if(rule.rewardScriptHex!==undefined){const reward=Number(rule.rewardScriptHex)-0x8000000;expect(b[reward],rule.trainer).toBe(0x1a);expect(b.readUInt16LE(reward+1),rule.trainer).toBe(0x8000);expect(b.readUInt16LE(reward+3),rule.trainer).toBe(rule.rewardItemId);}expect(fightGroups.find(g=>g.id===rule.groupId),rule.trainer).toBeDefined();}
});

it.skipIf(!existsSync('oracle/inputs/rr41.gba'))('vérifie le verrou Falkner et les événements de la Forêt de Jade dans la ROM RR 4.1',()=>{const b=readFileSync('oracle/inputs/rr41.gba');expect(createHash('sha256').update(b).digest('hex')).toBe(rules.romSha256);
 expect(b.subarray(0x1050e66,0x1050e6f).toString('hex')).toBe('2b200906018d0e0509');expect(b.readUInt32LE(0x727cf4)).toBe(0x9050e66);expect(b.subarray(0x1050f04,0x1050f07).toString('hex')).toBe('292009');
 const header=0x34f214,events=b.readUInt32LE(header+4)-0x8000000;expect(b[header+20]).toBe(126);expect(b.readUInt32LE(0x72bfe0)).toBe(0x905b7ad);expect(b.readUInt32LE(events+4)-0x8000000).toBe(0x72bdd8);expect(b[events]).toBeGreaterThan(21);expect(b.readUInt32LE(events+12)-0x8000000).toBe(0x72c030);expect(b[events+2]).toBeGreaterThan(1);expect(b.readUInt32LE(0x72c040+12)).toBe(0x905af52);expect(b.subarray(0x105afbf,0x105afc3).toString('hex')).toBe('5c032c00');expect(b.subarray(0x105b7b8,0x105b7bc).toString('hex')).toBe('5c030400');
});

it.skipIf(!existsSync('oracle/inputs/rr41.gba'))('vérifie les deux barrières de coordonnées obligatoires de la forêt avant Pierre',()=>{
 const b=readFileSync('oracle/inputs/rr41.gba');expect(createHash('sha256').update(b).digest('hex')).toBe(rules.romSha256);const header=0x34f214,layout=b.readUInt32LE(header)-0x8000000,w=b.readUInt32LE(layout),h=b.readUInt32LE(layout+4),grid=b.readUInt32LE(layout+12)-0x8000000;expect([w,h]).toEqual([54,69]);
 const events=b.readUInt32LE(header+4)-0x8000000,coords=b.readUInt32LE(events+12)-0x8000000;const brendan:number[]=[],anne:number[]=[];for(let i=0;i<b[events+2];i++){const p=coords+i*16,x=b.readUInt16LE(p),y=b.readUInt16LE(p+2),script=b.readUInt32LE(p+12);if([0x905af2e,0x905af52,0x905af40].includes(script))brendan.push(y*w+x);if(script===0x905b6c6)anne.push(y*w+x);}expect(brendan.length).toBe(3);expect(anne.length).toBe(2);
 const walk=(blocked:Set<number>)=>{const q=[62*w+28,62*w+29,62*w+30],seen=new Set(q);for(let i=0;i<q.length;i++){const k=q[i],x=k%w,y=Math.floor(k/w);if(y===9&&x>=4&&x<=6)return true;for(const[nx,ny]of [[x-1,y],[x+1,y],[x,y-1],[x,y+1]]){if(nx<0||ny<0||nx>=w||ny>=h)continue;const n=ny*w+nx;if(seen.has(n)||blocked.has(n)||((b.readUInt16LE(grid+n*2)>>>10)&3)!==0)continue;seen.add(n);q.push(n);}}return false;};expect(walk(new Set())).toBe(true);expect(walk(new Set(brendan))).toBe(false);expect(walk(new Set(anne))).toBe(false);
});

it.skipIf(!existsSync('oracle/inputs/rr41.gba'))('vérifie les marqueurs de fin des Giovanni dans les scripts actifs RR 4.1',async()=>{const events=await import('./data/progression-events.json');const b=readFileSync('oracle/inputs/rr41.gba');expect(createHash('sha256').update(b).digest('hex')).toBe(events.default.romSha256);for(const r of events.default.rules){const start=Number(r.battleScriptHex)-0x8000000,end=Number(r.completionScriptHex)-0x8000000;expect(b[start]).toBe(0x5c);expect(b[start+1]).toBe(3);expect(b.readUInt16LE(start+2)).toBe(r.trainerId);expect(end).toBeGreaterThan(start+9);expect(end-start).toBeLessThan(r.maxContinuationBytes??80);expect(b[end]).toBe(0x29);expect(b.readUInt16LE(end+1)).toBe(r.flag);expect(fightGroups.find(g=>g.id===r.groupId)?.name).toBe(r.groupId==='progress-6'?'SUPER NERD MIGUEL':'GIOVANNI');if(r.alternateCompletionScriptHex){const alternate=Number(r.alternateCompletionScriptHex)-0x8000000;expect(b[alternate]).toBe(0x29);expect(b.readUInt16LE(alternate+1)).toBe(r.flag);}}});

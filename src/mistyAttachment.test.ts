import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {BossHub} from './BossHub';
import {it,expect} from 'vitest';
// @ts-expect-error Node test-only APIs are supplied by Vitest, outside browser declarations.
import {existsSync,readFileSync,writeFileSync} from 'node:fs';
import {readSave} from './parser';
import {completedCombats} from './saveProgression';
import {availableCombats} from './combatOptions';
it.skipIf(!existsSync('../.test-temp/misty-capture/misty.sav'))('diagnostique la pièce jointe réelle sans la modifier',()=>{
 const bytes=readFileSync('../.test-temp/misty-capture/misty.sav');const roster=readSave(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength));
 const done=completedCombats([],roster.progression),remaining=availableCombats(done,roster.starterChoice);
 writeFileSync('.test-temp/misty-report.json',JSON.stringify({counter:roster.counter,victories:roster.progression?.victories.map(v=>({id:v.groupId,trainer:v.trainer})),remainingMisty:remaining.filter(o=>/MISTY/.test(o.label)).map(o=>({label:o.label,id:o.boss.id,category:o.boss.category}))}));
 const html=renderToStaticMarkup(createElement(BossHub,{mons:roster.mons,highest:30,done,automatic:roster.progression?.victories,onDone:()=>{},onSelect:()=>{},onCalc:()=>{}}));expect(html).not.toMatch(/<h3>MISTY<\/h3>/);expect(html).toContain('MISTY (REMATCH)');
 expect(done).toContain('progress-16');expect(done).toContain('progress-17');expect(remaining.some(o=>o.boss.category==='Kanto Leaders'&&/MISTY/.test(o.label))).toBe(false);
});

it.skipIf(!existsSync('../.test-temp/misty-capture/misty.sav'))('ne valide aucun Giovanni à partir de la capture précoce avec les deux premiers badges',()=>{const bytes=readFileSync('../.test-temp/misty-capture/misty.sav');const p=readSave(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength)).progression;const done=completedCombats([],p);expect(done).not.toContain('progress-29');expect(done).not.toContain('progress-36');});

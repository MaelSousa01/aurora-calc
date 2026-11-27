import {it,expect} from 'vitest';
import fs from 'node:fs';
import {asBoss,bosses} from '../../src/engine';
import {fighter,calculateLines} from '../../src/duel';
import {newCalculatorSession,patchCalculatorSession,calculatorBoard,selectCalculatorAlly,type CalculatorContext} from '../../src/calculatorSession';
import {readinessRows} from '../../src/readinessMatrix';
const mon=(id:string)=>({...asBoss({species:'Snorlax',ability:'Immunity',item:'',nature:'Hardy',level:'50',moves:['Tackle']},50),id,location:'Équipe · 1'});
it('documente le transfert des conditions individuelles dans la grille de comparaison',()=>{
 const c:CalculatorContext={player:'A',mons:[mon('one'),mon('two')],boss:bosses[0],index:0,highest:50,saveRevision:'audit'};
 const s=newCalculatorSession(c),f=calculatorBoard(s).field;const edited=patchCalculatorSession(s,{field:{...f,attackerSide:{...f.attackerSide,isProtected:true}}});
 const board=calculatorBoard(edited),other=calculatorBoard(selectCalculatorAlly(edited,c.mons[1]));const enemy=fighter(mon('enemy'));
 const grid=readinessRows([board.left,fighter(c.mons[1])],[enemy],board.field,true)[0].cells;
 const direct=calculateLines(enemy,other.left!,other.field,true).lines[0];
 const result={selectedProtected:board.field.attackerSide.isProtected,otherSlotProtected:other.field.attackerSide.isProtected??false,gridFirstMax:grid[0]?.max,gridOtherMax:grid[1]?.max,directOtherMax:direct.max};
 fs.writeFileSync('audits/calculator-desktop-0477/probes.json',JSON.stringify(result,null,2));expect(grid[1]?.max).toBe(0);expect(direct.max).toBeGreaterThan(0);expect(other.field.attackerSide.isProtected).not.toBe(true);
});

import {createElement} from 'react';import {renderToStaticMarkup} from 'react-dom/server';import {KoRiskSummary} from '../../src/KoRiskSummary';
it('documente le pourcentage normal toujours affiché en mode Crit',()=>{const html=renderToStaticMarkup(createElement(KoRiskSummary,{risk:{selectedCritical:true,normal:{min:40,max:60,ko:'possible',rollChance:.5},critical:{min:70,max:90,ko:'all-rolls',rollChance:1}}}));expect(html).toContain('50 %');expect(html).toContain('Critique : K.-O. possible');fs.writeFileSync('audits/calculator-desktop-0477/crit-summary.html',html);});

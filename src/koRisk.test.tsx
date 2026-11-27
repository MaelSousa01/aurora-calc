import {it,expect} from 'vitest';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {asBoss} from './engine';
import {fighter,calculateLines} from './duel';
import {damageRisk} from './koRisk';
import {KoRiskSummary} from './KoRiskSummary';
import {hpGauge} from './damageDisplay';
const make=(species:string,move='Tackle',ability='',item='',level='50')=>fighter(asBoss({species,moves:[move],ability,item,level,nature:'Hardy'},50));
const field={attackerSide:{},defenderSide:{}};
it('distingue tous les jets, certains jets et absence de KO sans inventer une probabilité',()=>{expect(damageRisk(10,20,15)).toMatchObject({ko:'possible'});expect(damageRisk(10,20,15).rollChance).toBeUndefined();expect(damageRisk(10,20,10).ko).toBe('all-rolls');expect(damageRisk(10,20,21).ko).toBe('none');expect(damageRisk(10,20,15,undefined,[10,15,20]).rollChance).toBe(2/3);});
it('alerte sur un critique mortel même quand Crit est décoché et ne dit jamais sûr',()=>{
 const a=make('Rattata'),b=make('Snorlax');const initial=calculateLines(a,b,field).lines[0].risk!;expect(initial.critical.max).toBeGreaterThan(initial.normal.max);b.hp=initial.normal.max+1;
 const risk=calculateLines(a,b,field).lines[0].risk!;expect(risk.normal.ko).toBe('none');expect(risk.critical.ko).not.toBe('none');const html=renderToStaticMarkup(createElement(KoRiskSummary,{risk}));expect(html).toContain('Critique mortel possible');expect(html).not.toContain('sûr');expect(html).toContain('probabilité de faire un critique');
});
it('utilise les PV actuels et conserve les deux scénarios quand Crit est coché',()=>{const a=make('Rattata'),b=make('Snorlax');const full=calculateLines(a,b,field).lines[0].risk!;b.hp=full.normal.min;a.crit=true;const line=calculateLines(a,b,field).lines[0];expect(line.risk!.normal.ko).toBe('all-rolls');expect(line.risk!.selectedCritical).toBe(true);expect(line.max).toBe(line.risk!.critical.max);expect(line.risk!.normal.max).toBe(full.normal.max);});
it('respecte Ceinture Force à PV pleins, son retrait et les PV manquants',()=>{const a=make('Mewtwo','Psychic'),b=make('Magikarp','Splash','Swift Swim','Focus Sash','5');const first=calculateLines(a,b,field).lines[0].risk!;expect(first.normal.ko).toBe('none');expect(first.critical.ko).toBe('none');expect(first.selectedProtection).toBe('Ceinture Force');expect(hpGauge(100,200,100,first.survivalPercent)).toMatchObject({remaining:first.survivalPercent,lethal:false});b.itemUsed=true;expect(calculateLines(a,b,field).lines[0].risk!.normal.ko).toBe('all-rolls');b.itemUsed=false;b.hp--;expect(calculateLines(a,b,field).lines[0].risk!.normal.ko).toBe('all-rolls');});
it('respecte Fermeté et le contournement effectif du talent par le moteur',()=>{const a=make('Haxorus','Dragon Claw'),b=make('Magikarp','Splash','Sturdy','','5');expect(calculateLines(a,b,field).lines[0].risk!.normal.protection).toBe('Fermeté');a.mon.ability='Mold Breaker';expect(calculateLines(a,b,field).lines[0].risk!.normal.protection).toBeUndefined();expect(calculateLines(a,b,field).lines[0].risk!.normal.ko).toBe('all-rolls');});
it('ne promet pas une protection contre plusieurs coups et ne chiffre pas leur distribution sans preuve',()=>{const a=make('Mewtwo','Double Slap'),b=make('Magikarp','Splash','Swift Swim','Focus Sash','5');const risk=calculateLines(a,b,field).lines[0].risk!;expect(risk.normal.protection).toBeUndefined();expect(risk.normal.ko).not.toBe('none');expect(risk.normal.rollChance).toBeUndefined();});
it('respecte les immunités, les talents anti-critiques et les attaques de statut',()=>{const a=make('Rattata'),ghost=make('Gengar');expect(calculateLines(a,ghost,field).lines[0].risk!.critical.ko).toBe('none');const b=make('Snorlax','Tackle','Battle Armor');const risk=calculateLines(a,b,field).lines[0].risk!;expect(risk.critical.max).toBe(risk.normal.max);expect(calculateLines(make('Snorlax','Growl'),b,field).lines[0].risk).toBeUndefined();});

it('aligne le pourcentage principal sur le scénario Crit sans annoncer la probabilité du critique',()=>{
 const risk={selectedCritical:true,normal:{min:40,max:60,ko:'possible' as const,rollChance:.5},critical:{min:70,max:90,ko:'all-rolls' as const,rollChance:1}};
 const html=renderToStaticMarkup(createElement(KoRiskSummary,{risk}));expect(html).toContain('100 %');expect(html).not.toContain('50 %');expect(html).toContain('Scénario critique');expect(html).toContain('probabilité de faire un critique');expect(html).not.toContain('ko-risk-badge critical');
 const normal=renderToStaticMarkup(createElement(KoRiskSummary,{risk:{...risk,selectedCritical:false}}));expect(normal).toContain('50 %');expect(normal).not.toContain('ko-risk-badge critical');
});
it('ne transfère ni protection ni risque résiduel du scénario non affiché en mode Crit',()=>{
 const html=renderToStaticMarkup(createElement(KoRiskSummary,{risk:{selectedCritical:true,normal:{min:10,max:20,ko:'none',protection:'Ceinture Force'},critical:{min:30,max:40,ko:'none'},normalEndHp:0,criticalEndHp:1}}));expect(html).not.toContain('ko-risk-badge protection');expect(html).not.toContain('Fin de tour : K.-O. possible');
});

it('ne répète pas le risque critique si un KO normal est déjà possible',()=>{for(const ko of ['possible','all-rolls'] as const){const html=renderToStaticMarkup(createElement(KoRiskSummary,{risk:{selectedCritical:false,normal:{min:40,max:60,ko,rollChance:.5},critical:{min:70,max:90,ko:'all-rolls',rollChance:1}}}));expect(html).toContain('K.-O. possible');expect(html).not.toContain('ko-risk-badge critical');expect(html).not.toContain('Critique mortel possible');}});

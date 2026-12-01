import {it,expect} from 'vitest';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {asBoss} from './engine';
import {fighter} from './duel';
import {CalculatorTypeChart,calculatorTypeChart,contextualNoDamage} from './CalculatorTypeChart';
const make=(species:string,ability='',item='')=>fighter(asBoss({species,ability,item,level:'50',nature:'Hardy',moves:[]},50));
const multiplier=(f:ReturnType<typeof fighter>,type:string)=>calculatorTypeChart(f).find(r=>r.type===type)!.multiplier;
it('affiche les doubles faiblesses, résistances et immunités en français',()=>{
 const f=make('Gyarados','Intimidate');expect(multiplier(f,'Electric')).toBe(4);expect(multiplier(f,'Grass')).toBe(1);expect(multiplier(f,'Fighting')).toBe(0.5);expect(multiplier(f,'Ground')).toBe(0);
 const html=renderToStaticMarkup(createElement(CalculatorTypeChart,{value:f}));expect(html).toContain('Très vulnérable à');expect(html).toContain('Résiste à');expect(html).toContain('Immunités');expect(html).toContain('Électrik ×4');expect(html).toContain('Combat ×0,5');
});
it('réagit aux types édités, aux objets retirés et aux immunités reconnues',()=>{
 const f=make('Snorlax','Immunity','Air Balloon');expect(multiplier(f,'Ground')).toBe(1);f.itemUsed=true;expect(multiplier(f,'Ground')).toBe(1);f.types=['Water'];expect(multiplier(f,'Grass')).toBe(2);
 expect(multiplier(make('Weezing','Levitate'),'Ground')).toBe(2);expect(multiplier(make('Vaporeon','Water Absorb'),'Water')).toBe(0.5);
});

it('sépare les types théoriques des immunités effectives, Gravité et Brise Moule',()=>{
 const field={attackerSide:{},defenderSide:{}};const target=make('Weezing','Levitate');const attacker=make('Excadrill','Sand Rush');attacker.mon.moves=['Earthquake','Swords Dance'];
 expect(contextualNoDamage(target,attacker,field)).toEqual(['Earthquake']);
 expect(contextualNoDamage(target,attacker,{...field,isGravity:true})).toEqual([]);
 attacker.mon.ability='Mold Breaker';expect(contextualNoDamage(target,attacker,field)).toEqual([]);
 attacker.mon.ability='Sand Rush';target.mon.ability='Pressure';target.mon.item='Air Balloon';expect(contextualNoDamage(target,attacker,field)).toEqual(['Earthquake']);target.itemUsed=true;expect(contextualNoDamage(target,attacker,field)).toEqual([]);
});
it('ne présente ni statut ni attaque invalide comme une immunité et respecte les absorptions',()=>{const target=make('Vaporeon','Water Absorb'),attacker=make('Blastoise','Torrent');attacker.mon.moves=['Surf','Protect','unknown move'];const field={attackerSide:{},defenderSide:{}};expect(contextualNoDamage(target,attacker,field)).toEqual(['Surf']);target.mon.ability='Pressure';expect(contextualNoDamage(target,attacker,field)).toEqual([]);});

it('présente les types et sépare résistances simples, doubles et faiblesses sans lignes vides',()=>{const html=renderToStaticMarkup(createElement(CalculatorTypeChart,{value:make('Venusaur','Overgrow')}));expect(html).toContain('calculator-own-types');expect(html).toContain('Très résistant à');expect(html).toContain('Plante ×0,25');expect(html).toContain('Résiste à');expect(html).toContain('Eau ×0,5');expect(html).toContain('Vulnérable à');expect(html).toContain('Feu ×2');expect(html).not.toContain('Très vulnérable à');expect(html).not.toContain('Aucune attaque offensive');expect(html).not.toContain('Types seuls ·');});
it('conserve les blocages contextuels et signale les calculs incomplets',()=>{const f=make('Vaporeon','Water Absorb'),a=make('Blastoise','Torrent');a.mon.moves=['Surf','unknown move'];const html=renderToStaticMarkup(createElement(CalculatorTypeChart,{value:f,opponent:a,field:{attackerSide:{},defenderSide:{}}}));expect(html).toContain('Dans ce duel');expect(html).toContain('sans dégâts');expect(html).toContain('Certains calculs sont indisponibles');});

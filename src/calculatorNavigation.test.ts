import {it,expect} from 'vitest';
import {savedCalculatorBoss} from './calculatorNavigation';
it('restaure le dernier boss du bon joueur sans charger le moteur',()=>{expect(savedCalculatorBoss('A',{getItem:()=>JSON.stringify({player:'A',bossId:'1-2',version:2})})).toBe('1-2');expect(savedCalculatorBoss('B',{getItem:()=>JSON.stringify({player:'A',bossId:'1-2'})})).toBe('');});
it('supporte les anciens brouillons et les données absentes ou corrompues',()=>{expect(savedCalculatorBoss('A',{getItem:()=>JSON.stringify({bossId:'0-2'})})).toBe('0-2');expect(savedCalculatorBoss('A',{getItem:()=>'{'})).toBe('');expect(savedCalculatorBoss('A',{getItem:()=>null})).toBe('');});

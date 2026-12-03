import {expect,it} from 'vitest';
import {partnerUpBoss} from './partnerUpLevels';
import type {Boss} from './engine';

it('relève seulement les membres sous le seuil du duo sans modifier le catalogue',()=>{
 const boss={id:'test',title:'Test',category:'',subtitle:'',notes:'',battleEffect:'',pokemon:[
  {species:'Pikachu',level:'18',nature:'Hardy',ability:'',item:'',moves:[]},
  {species:'Onix',level:'25',nature:'Hardy',ability:'',item:'',moves:[]},
  {species:'Geodude',level:'highest - 1',nature:'Hardy',ability:'',item:'',moves:[]},
 ]} satisfies Boss;
 expect(partnerUpBoss(boss,20,27).pokemon.map(m=>m.level)).toEqual(['25','25','25']);
 expect(boss.pokemon.map(m=>m.level)).toEqual(['18','25','highest - 1']);
 expect(partnerUpBoss(boss,20,18).pokemon.map(m=>m.level)).toEqual(['18','25','19']);
});

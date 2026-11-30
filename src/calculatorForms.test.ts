import {it,expect} from 'vitest';
import {asBoss,buildPokemon} from './engine';
import {fighter,calculateLines} from './duel';
import {calculatorFormOptions,changeCalculatorForm} from './calculatorForms';
import {frenchSpecies} from './names';
import {portraitSources} from './pokemonSprites';
it.each([['Wishiwashi','Wishiwashi-School',1047],['Wishiwashi-Sevii','Wishiwashi-Sevii-School',1293]] as const)('change %s en Banc avec ses statistiques et son sprite', (solo,school,id)=>{
 const f=fighter({...asBoss({species:solo,level:'50',nature:'Hardy',ability:'Schooling',item:'Sitrus Berry',moves:['Water Gun']},50),id:'individual',speciesId:solo==='Wishiwashi'?963:1292});
 const changed=changeCalculatorForm(f,school);expect(changed.mon.id).toBe(f.mon.id);expect(changed.mon.speciesId).toBe(id);expect(changed.mon.moves).toEqual(f.mon.moves);expect(changed.mon.item).toBe(f.mon.item);expect(f.mon.species).toBe(solo);expect(buildPokemon(changed.mon).species.baseStats.atk).toBe(140);expect(buildPokemon(f.mon).species.baseStats.atk).toBe(20);expect(changed.hp).toBe(f.hp);expect(portraitSources(school)[0]).toContain('/'+id+'.png');expect(frenchSpecies(school)).toContain('Banc');expect(changeCalculatorForm(changed,solo).mon.species).toBe(solo);
 const target=fighter(asBoss({species:'Snorlax',level:'50',nature:'Hardy',ability:'Immunity',item:'',moves:['Tackle']},50));expect(calculateLines(changed,target,{attackerSide:{},defenderSide:{}}).lines[0].error).toBeUndefined();expect(calculateLines(changed,target,{attackerSide:{},defenderSide:{}}).lines[0].max).toBeGreaterThan(calculateLines(f,target,{attackerSide:{},defenderSide:{}}).lines[0].max);
});
it('reconnaît les noms natifs importés et refuse une forme étrangère',()=>{expect(calculatorFormOptions('Wishiwashi-Sch')).toEqual(['Wishiwashi','Wishiwashi-School']);expect(calculatorFormOptions('Wishiwashi-S-Sch')).toEqual(['Wishiwashi-Sevii','Wishiwashi-Sevii-School']);expect(calculatorFormOptions('Bulbasaur')).toEqual([]);const f=fighter(asBoss({species:'Wishiwashi',level:'50',nature:'Hardy',ability:'Schooling',item:'',moves:[]},50));expect(changeCalculatorForm(f,'Charizard')).toBe(f);});

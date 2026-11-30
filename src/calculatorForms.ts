import type {Fighter} from './duel';
import {buildPokemon} from './engine';
const families=[['Wishiwashi','Wishiwashi-School'],['Wishiwashi-Sevii','Wishiwashi-Sevii-School']];
const aliases:Record<string,string>={'Wishiwashi-Sch':'Wishiwashi-School','Wishiwashi-S-Sch':'Wishiwashi-Sevii-School'};
const ids:Record<string,number>={'Wishiwashi':963,'Wishiwashi-School':1047,'Wishiwashi-Sevii':1292,'Wishiwashi-Sevii-School':1293};
export function calculatorFormOptions(species:string):string[]{return families.find(f=>f.includes(aliases[species]??species))??[];}
/** A calculator override only: preserve the imported individual's identity and build. */
export function changeCalculatorForm(f:Fighter,species:string):Fighter{
 if(!calculatorFormOptions(f.mon.species).includes(species))return f;
 const mon={...f.mon,species,speciesId:ids[species]};
 return {...f,mon,hp:Math.min(f.hp,buildPokemon(mon).maxHP()),types:[]};
}
/** Readiness always compares the School form, independently of the duel's form. */
export function readinessForm(f:Fighter):Fighter{
 const school=calculatorFormOptions(f.mon.species)[1];
 return school?changeCalculatorForm(f,school):f;
}

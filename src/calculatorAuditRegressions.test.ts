import {it,expect} from 'vitest';
import {asBoss,buildPokemon,resolveSpecies} from './engine';
import {fighter,calculateLines} from './duel';
import {resolveCalculatorAbility} from './CalculatorItemInput';
const make=(species:string,moves=['Tackle'])=>fighter(asBoss({species,moves,ability:'',item:'',nature:'Hardy',level:'50'},50));
it.each([['Zygarde-C','Zygarde-Complete'],['Tauros-Combat','Tauros-Paldea-Combat'],['Tauros-Aqua','Tauros-Paldea-Aqua'],['Tauros-Blaze','Tauros-Paldea-Blaze'],['Eternatus-Max','Eternatus-Eternamax'],['Cramorant-Gorg','Cramorant-Gorging']])('résout la forme importée %s sans substituer la forme de base', (input,resolved)=>{expect(resolveSpecies(input)).toBe(resolved);expect(make(input).hp).toBeGreaterThan(0);expect(resolveSpecies(input+'-Unknown')).toBeNull();});
it('aligne Moyade et Terapagos sur les statistiques natives RR, y compris les clones de calcul',()=>{
 const jelly=buildPokemon({...make('Jellicent').mon,speciesId:705});expect(buildPokemon({...make('Jellicent').mon,speciesId:646}).species.baseStats.def).toBe(80);expect(jelly.species.baseStats.def).toBe(70);expect(jelly.species.baseStats.spa).toBe(85);
 const tera=buildPokemon(make('Terapagos').mon);expect(tera.species.baseStats).toMatchObject({hp:110,atk:95,def:110,spa:105,spd:110,spe:85});expect(tera.maxHP()).toBe(185);
 const max=buildPokemon(make('Eternatus-Max').mon);expect(max.species.baseStats).toMatchObject({hp:140,spa:185,spe:140});expect(resolveSpecies('Eternatus')).not.toBe(resolveSpecies('Eternatus-Max'));
 const cloned=(tera as unknown as {clone:()=>typeof tera}).clone();expect(cloned.maxHP()).toBe(185);expect(cloned.species.baseStats).toEqual(tera.species.baseStats);
});
it('garde une saisie de talent incomplète hors du moteur',()=>{expect(resolveCalculatorAbility('Intim')).toBeNull();expect(resolveCalculatorAbility('Intimidation')).toBe('Intimidate');expect(resolveCalculatorAbility('Intimidate')).toBe('Intimidate');expect(resolveCalculatorAbility('')).toBe('');});
it('ne transforme pas un KO au jet certain en garantie de toucher',()=>{const a=make('Mewtwo',['Focus Blast']),b=make('Magikarp');const lines=calculateLines(a,b,{attackerSide:{},defenderSide:{}}).lines;expect(lines[0].error).toBeUndefined();expect(lines[0].ko).toContain('si l’attaque touche');});

it('résout les noms natifs des lettres de Zarbi sans accepter une forme inventée',()=>{for(const letter of 'BCDEFGHIJKLMNOPQRSTUVWXYZ')expect(resolveSpecies('UNOWN'+letter)).toBe('Unown');expect(resolveSpecies('UNOWNUNKNOWN')).toBeNull();});

import {describe,it,expect} from 'vitest';
import {portraitSources} from './pokemonSprites';
describe('transparent standard portraits',()=>{for(const species of ['Squawkabilly','Squawkabilly-G','Squawkabilly-W','Squawkabilly-White','Wishiwashi-School','Wishiwashi-Sch'])it(species,()=>{expect(portraitSources(species)[0]).toContain('pokemonshowdown.com');});it('preserves RR exclusive forms',()=>{expect(portraitSources('Wishiwashi-Sevii-School')[0]).toContain('Radical-Red-Pokedex');});});

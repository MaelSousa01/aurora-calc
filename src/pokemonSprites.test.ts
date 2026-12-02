import {describe,it,expect} from 'vitest';
import {portraitSources} from './pokemonSprites';
describe('transparent standard portraits',()=>{for(const species of ['Squawkabilly','Squawkabilly-G','Squawkabilly-W','Squawkabilly-White','Wishiwashi-School','Wishiwashi-Sch'])it(species,()=>{expect(portraitSources(species)[0]).toContain('pokemonshowdown.com');});it('preserves RR exclusive forms',()=>{expect(portraitSources('Wishiwashi-Sevii-School')[0]).toContain('Radical-Red-Pokedex');});});

it('maps RR sandy cloak to its canonical sprite name',()=>{expect(portraitSources('Wormadam-Sa')[0]).toBe('https://play.pokemonshowdown.com/sprites/gen5/wormadam-sandy.png');expect(portraitSources('Wormadam-Trash')[0]).toContain('/wormadam-trash.png');});

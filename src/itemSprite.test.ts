import {expect,it} from 'vitest';
import {itemSpriteSources} from './ItemSprite';
it.each([['Sitrus Berry','sitrus-berry'],['Muscle Band','muscle-band'],['Black Glasses','black-glasses'],['Heavy-Duty Boots','heavy-duty-boots']])('privilégie le sprite transparent de %s', (name,slug)=>{const urls=itemSpriteSources(name);expect(urls[0]).toBe('https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/'+slug+'.png');});
it('conserve la source Radical Red comme repli sans modifier le nom de l’objet',()=>{expect(itemSpriteSources('Sitrus Berry')[1]).toContain('/Radical-Red-Pokedex/master/graphics/items/');});

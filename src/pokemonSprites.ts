import dex from './data/types.json';
const aliases:Record<string,string>={'Wishiwashi-School':'Wishiwashi-Sch','Squawkabilly':'Squawkabilly-G','Squawkabilly-White':'Squawkabilly-W','Centiskorch-Sevii-Mega':'Centiskorch-MegaS','Wishiwashi-Sevii-School':'Wishiwashi-S-Sch'};
export function portraitSources(species:string){
 const ids=dex.spriteIds as Record<string,number>;
 const id=ids[species]??ids[aliases[species]]??ids[species.replace(/-S$/,'-Sevii')];
 const spriteSpecies=species==='Squawkabilly-G'?'Squawkabilly':species==='Squawkabilly-W'?'Squawkabilly-White':species==='Wishiwashi-Sch'?'Wishiwashi-School':species;
 const canonicalSpecies=spriteSpecies==='Wormadam-Sa'?'Wormadam-Sandy':spriteSpecies;
 const slug=canonicalSpecies.toLowerCase().replace(/[^a-z0-9-]/g,'');
 const showdown=[`https://play.pokemonshowdown.com/sprites/gen5/${slug}.png`,`https://play.pokemonshowdown.com/sprites/dex/${slug}.png`];
 const native=id?[`https://raw.githubusercontent.com/JwowSquared/Radical-Red-Pokedex/master/graphics/species/front/${id}.png`]:[];
 // Showdown does not carry RR's regional forms. Use their own RR graphics first.
 return species.includes('-Sevii')||species==='Wishiwashi-S-Sch'?[...native,...showdown]:[...showdown,...native];
}

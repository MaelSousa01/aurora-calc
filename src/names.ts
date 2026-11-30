import names from './data/species-fr.json';
const normalize=(name:string)=>name.replace(/♀/g,'f').replace(/♂/g,'m').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const index=new Map(Object.entries(names).map(([en,fr])=>[normalize(en),fr]));
const bases=Object.keys(names).sort((a,b)=>b.length-a.length);
const formLabels:Record<string,string>={'Sch':'Banc','S-Sch':'Sevii · Banc','Sevii':'Sevii','Sevii-Mega':'Sevii · Méga','Sevii-School':'Sevii · Banc','Mega':'Méga','MegaX':'Méga X','MegaY':'Méga Y','Mega-X':'Méga X','Mega-Y':'Méga Y','Rapid-Strike':'Style Mille Poings','Single-Strike':'Style Poing Final','School':'Banc','Hero':'Héros','Primal':'Primo','Therian':'Totémique','Incarnate':'Avatar'};
/** Display only. Never used as a key in the RR dex or damage engine. */
export function frenchSpecies(species:string):string {
 const plumage:Record<string,string>={'Squawkabilly-G':'Vert','Squawkabilly-W':'Blanc','Squawkabilly-White':'Blanc','Squawkabilly-Blue':'Bleu','Squawkabilly-Yellow':'Jaune'};if(plumage[species])return `Tapatoès (${plumage[species]})`;
 const exact=index.get(normalize(species));if(exact)return exact;
 const base=bases.find(en=>species.toLowerCase().startsWith(en.toLowerCase()+'-'));
 if(!base)return species; // RR-exclusive names have no invented French translation.
 const form=species.slice(base.length+1);
 return `${index.get(normalize(base))} (${formLabels[form]??form})`;
}

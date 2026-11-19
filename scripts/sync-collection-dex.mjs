import fs from 'node:fs';
const source=JSON.parse(fs.readFileSync(new URL('../src/data/types.json',import.meta.url),'utf8'));
const target=new URL('../src/data/collection-dex.json',import.meta.url);
const data=JSON.stringify({colors:source.colors,species:source.species,spriteIds:source.spriteIds});
if(!fs.existsSync(target)||fs.readFileSync(target,'utf8')!==data)fs.writeFileSync(target,data);

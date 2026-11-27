import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {transform} from 'esbuild';
// Explicit pinned source; updating mechanics text never changes the battle engine.
const previous=JSON.parse(await readFile('src/data/smogon-descriptions-source.json','utf8'));
const option=process.argv.indexOf('--commit'),commit=option<0?previous.commit:process.argv[option+1];
if(!/^[a-f0-9]{40}$/.test(commit))throw Error('A full source commit SHA is required.');
const labels=JSON.parse(await readFile('src/data/calculator-fr.json','utf8')),output={},hashes={};
const fold=s=>s.toLowerCase().replace(/[^a-z0-9]/g,'');
async function fetchSource(path){const r=await fetch('https://raw.githubusercontent.com/smogon/pokemon-showdown/'+commit+'/'+path);if(!r.ok)throw Error(path+': HTTP '+r.status);const text=await r.text();hashes[path]=createHash('sha256').update(text).digest('hex');return text;}
for(const kind of ['moves','abilities','items']){
 const source=await fetchSource('data/text/'+kind+'.ts'),{code}=await transform(source,{loader:'ts',format:'esm'});
 const module=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64')),entries=Object.values(module)[0],wanted=new Set(Object.keys(labels[kind]).map(fold));output[kind]={};
 for(const [id,entry]of Object.entries(entries)){
  if(!wanted.has(id))continue;let value={...entry};for(const gen of [9,8])if(entry['gen'+gen])value={...value,...entry['gen'+gen]};const description=value.desc||value.shortDesc;if(typeof description!=='string'||!description.trim())continue;if(description.startsWith('#'))throw Error('Unresolved text inheritance: '+id);
  const start=source.split('\n').findIndex(line=>line.startsWith('\t'+id+': {')||line.startsWith('\t"'+id+'": {'));if(start<0)throw Error('Source entry not located: '+id);output[kind][id]={description,line:start+1};
 }
}
const license=await fetchSource('LICENSE');await mkdir('licenses',{recursive:true});await writeFile('licenses/POKEMON-SHOWDOWN-LICENSE.txt',license);await mkdir('public/licenses',{recursive:true});await writeFile('public/licenses/pokemon-showdown.txt',license);
await writeFile('src/data/smogon-descriptions.json',JSON.stringify(output)+'\n');
const provenance={repository:'https://github.com/smogon/pokemon-showdown',commit,language:'en',generation:8,license:'MIT',selection:'Exact desc, otherwise shortDesc; apply gen9 then gen8 overrides. Only entries in the calculator label catalog.',sha256:hashes,counts:Object.fromEntries(Object.entries(output).map(([k,v])=>[k,Object.keys(v).length]))};
await writeFile('src/data/smogon-descriptions-source.json',JSON.stringify(provenance,null,2)+'\n');console.log(JSON.stringify(provenance.counts));

import fs from 'node:fs'
import {spawnSync} from 'node:child_process'
import {createEngine} from '../src/elite.mjs'
import {prepare,matchup} from '../src/eliteBattle.mjs'
const data=Object.fromEntries(['abilities','species','moves','game-rules','type-chart','items','trainers'].map(k=>[k,JSON.parse(fs.readFileSync('public/elite2655/'+k+'.json'))]))
const engine=createEngine(data),field={difficulty:'elite',badges:0,evs:false}
const types='Normal Fighting Flying Poison Ground Rock Bug Ghost Steel Mystery Fire Water Grass Electric Psychic Ice Dragon Dark Fairy Stellar'.split(' ')
const keys=['atk','def','spe','spa','spd']
const base={key:'SPECIES_PURUGLY',ability:0,innates:[],nature:'Jolly',level:16,moves:[]}
const cat={...base,ability:153,innates:['Hyper Aggressive'],item:'Silk Scarf'}
const deer={key:data.species.find(s=>s.id===1738).key,level:16,nature:'Modest',ability:'Self Sufficient',item:'Leftovers',stages:{spa:3,spd:3}}
const calvin=data.trainers.find(t=>t.name==='Calvin 1')
const foe=prepare(calvin,[cat],field).foes[0]
const neutral={...base,key:'SPECIES_TINKATINK',nature:'Adamant',trainer:true}
function encode(p){
 const m=engine.build(p,field),abilities=[0,0,0,0]
 for(const a of m.active)abilities[a.slot]=a.id
 const item=p.item?data.items.find(x=>x.name===p.item)?.id:0
 if(item==null)throw Error('Missing item '+p.item)
 const third=m.active.map(a=>a.addsType).find(t=>t&&!m.types.includes(t))
 const ts=m.types.map(t=>types.indexOf(t))
 return {id:data.species.find(s=>s.key===p.key).id,stats:keys.map(k=>m.stats[k]),level:p.level,hp:m.stats.hp,thirdType:third?types.indexOf(third):9,hiddenType:types.indexOf(p.hiddenType||'Normal'),types:[ts[0],ts[1]??ts[0]],abilities,item,stages:keys.map(k=>6+(p.stages?.[k]??0))}
}
const tests=[]
let trainerKey=null
function test(group,p,q,id){
 const m=engine.lookupMove(id)
 if(m.category==='status')return
 const pair=[encode(p),encode(q)]
 const l=matchup(engine,{...p,turn:2,moves:[id]},{...q,turn:2,moves:[]},field).outgoing[0]
 tests.push({group,trainerKey,move:m.id,name:m.name,pair,actual:l?.menu?[l.menu.min,l.menu.max]:null,reason:l?.error,applied:l?.applied})
}
for(const id of [252,216,369,583])test('capture',cat,foe,id)
test('capture',deer,foe,396)
for(const m of data.moves)test('catalog',base,neutral,m.id)
for(let i=-6;i<=6;i++){
 for(const [id,key] of [[216,'atk'],[396,'spa']]){
  test('stages',{...base,stages:{[key]:i}},neutral,id)
  test('stages',base,{...neutral,stages:{[key==='atk'?'def':'spd']:i}},id)
 }
}
for(const t of data.trainers){
 if(t.key==='TRAINER_OLDPLAYER')continue
 const target=prepare(t,[cat],field).foes[0]
 test('outgoing',cat,target,216)
 const move=target.moves.find(x=>engine.lookupMove(x).category!=='status')
 if(move)test('incoming',target,cat,move)
}
for(const key of ['SPECIES_SNORLAX','SPECIES_PIKACHU','SPECIES_GENGAR','SPECIES_CHARIZARD','SPECIES_STEELIX','SPECIES_BULBASAUR','SPECIES_SLOWPOKE','SPECIES_ONIX']){
 const q={...neutral,key}
 for(const name of ['Low Kick','Grass Knot','Heavy Slam','Heat Crash','Electro Ball','Gyro Ball','Body Press','Foul Play','Punishment','Acrobatics','Bolt Beak','Struggle','Return','Shadow Ball','Flamethrower','Surf','Earthquake'])test('matrix',base,q,name)
}
if(process.env.ELITE_FULL==='1'){
 for(const t of data.trainers){
  if(t.key==='TRAINER_OLDPLAYER')continue
  for(const target of prepare(t,[cat],field).foes){
   trainerKey=target.uid
   test('allDefenders',cat,target,216)
   for(const id of target.moves)test('allAttacks',target,cat,id)
  }
 }
}
if(process.env.ELITE_PROBE){
 const boost=data.abilities.find(a=>a.name==='Sheer Force')
 const clean={...base,level:75}
 for(const m of data.moves){
  if(m.category==='status'||m.power<=1)continue
  for(const key of ['SPECIES_MEW','SPECIES_TAUROS','SPECIES_CLEFABLE']){
   const q={...neutral,level:50,key}
   test('plain',clean,q,m.id)
   test('boost',{...clean,ability:boost.id},q,m.id)
  }
 }
}
if(process.env.ELITE_ITEMS){
 for(const [key,item,name] of [
  ['PIKACHU','Light Ball','Thunderbolt'],['RAICHU','Light Ball','Thunderbolt'],
  ['MAROWAK','Thick Club','Earthquake'],['MACHOP','Punching Glove','Mach Punch'],
  ['GURDURR','Swirly Glasses','Focus Blast'],['PURUGLY','Normal Gem','Return'],
  ['TAUROS_PALDEAN_COMBAT_BREED',null,'Raging Bull'],['TAUROS_PALDEAN_AQUA_BREED',null,'Raging Bull'],
  ['TAUROS_PALDEAN_BLAZE_BREED',null,'Raging Bull'],['SNEASEL',null,'Knock Off']
 ])test('items',{...base,key:'SPECIES_'+key,item},cat,name)
}
const res=spawnSync(process.env.PYTHON||'python',['scripts/elite-rom.py',process.argv[2]],{input:JSON.stringify(tests),encoding:'utf8',maxBuffer:32000000})
if(res.status!==0)throw Error(res.stderr||res.error)
const expected=JSON.parse(res.stdout)
if(process.env.ELITE_PROBE){
 const ids=new Set()
 for(const [i,t] of tests.entries()){
  if(t.group!=='boost')continue
  const a=expected[i-1],b=expected[i]
  if(!Array.isArray(a)||!Array.isArray(b))throw Error('Probe failed '+t.name)
  if(b[1]>a[1])ids.add(t.move)
 }
 console.log('Sheer Force',ids.size)
 fs.writeFileSync(process.env.ELITE_PROBE,JSON.stringify([...ids])+'\n')
}
if(expected.length!==tests.length)throw Error('Missing ROM output')
const summary={},diff=[]
for(const [i,t] of tests.entries()){
 const r=expected[i],s=summary[t.group]??={equal:0,different:0,unsupported:0,error:0}
 const key=!Array.isArray(r)?'error':!t.actual?'unsupported':String(t.actual)===String(r)?'equal':'different'
 s[key]++
 if(key!=='equal')diff.push({...t,rom:r,key})
 if(i<5||t.group==='items')console.log(t.name,t.actual,r)
}
console.log(summary)
const misses=diff.filter(t=>t.group==='allAttacks'&&t.key==='different'&&t.actual[1]<t.pair[1].hp&&t.rom[1]>=t.pair[1].hp)
if(summary.allAttacks)console.log('Missed incoming KO thresholds:',misses.length)
if(misses.length||diff.some(t=>t.key==='error'))process.exitCode=1
if(process.argv[3])fs.writeFileSync(process.argv[3],JSON.stringify(diff,null,2))


// Export only the full roster to avoid counting the lead subset twice.
if(process.env.ELITE_FULL==='1'&&process.argv[3]){
 const rows=[['Priorité','Sens','Dresseur','Lieu','Emplacement','Attaquant','Cible','Attaque','PV cible','Aurora min','Aurora max','ROM min','ROM max','État']]
 for(const t of diff.filter(x=>['allDefenders','allAttacks'].includes(x.group))){
  const [id,,slot]=t.trainerKey.split('-')
  const trainer=data.trainers.find(x=>x.id===Number(id))
  const incoming=t.group==='allAttacks'
  const [a,b]=t.pair
  const label=p=>data.species.find(x=>x.id===p.id).name
  const risk=incoming&&t.actual&&t.rom[1]>=b.hp&&t.actual[1]<b.hp
  rows.push([risk?'1':!t.actual?'2':'3',incoming?'Reçus':'Infligés',trainer.name,trainer.map,Number(slot)+1,label(a),label(b),t.name,b.hp,...(t.actual??['','']),...(Array.isArray(t.rom)?t.rom:['','']),risk?'Seuil KO manqué':t.key==='unsupported'?'Non calculé':t.key==='error'?'Erreur ROM':'Écart'])
 }
 const quote=x=>'"'+String(x??'').replaceAll('"','""')+'"'
 fs.writeFileSync(process.argv[3]+'.csv','\uFEFF'+[rows[0],...rows.slice(1).sort((a,b)=>a[0]-b[0])].map(row=>row.map(quote).join(';')).join('\r\n')+'\r\n')
}

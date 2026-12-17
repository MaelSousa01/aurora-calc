// Run from the repository root with node scripts/elite-teams.mjs <path-to-gba>
import {natures} from '../src/elite.mjs'
import fs from 'node:fs'
import {createHash} from 'node:crypto'
const rom=fs.readFileSync(process.argv[2])
if(createHash('sha256').update(rom).digest('hex')!=='515089fc2587f4de5d52e0ea1263b4c0bd61cd94d2bacf09477dc30745777d48')
 throw Error('Expected Elite Redux 2.65.5.2b')
const trainers=JSON.parse(fs.readFileSync('public/elite2655/trainers.json'))
const word=x=>rom.readUInt16LE(x), ptr=x=>rom.readUInt32LE(x)-0x8000000
const modes=['ace','elite','hell']
const rows=[]
for(let id=1;id<=931;id++){
 const base=0x9bf838+(id-333)*60
 if(!rom[base+20])continue
 const teams=modes.map((_,j)=>{
  const count=rom[base+20+8*j],offset=ptr(base+24+8*j)
  if(count>6||offset<0||offset+28*count>rom.length)throw Error('Invalid party '+id)
  const species=Array.from({length:count},(_,i)=>word(offset+28*i+2)).join()
  return {offset,species}
 })
 rows.push({id,teams})
}
// Match ordered species in every supplied variant. Require a one-to-one
// assignment, even when rivals or rematches share the same party.
// The ROM table and data export have different ordering for some ability slots.
const loadTable=name=>new Map(JSON.parse(fs.readFileSync('public/elite2655/'+name+'.json')).map(x=>[x.id,x]))
const species=loadTable('species'),abilities=loadTable('abilities'),moves=loadTable('moves'),items=loadTable('items')
const types='Normal Fighting Flying Poison Ground Rock Bug Ghost Steel Mystery Fire Water Grass Electric Psychic Ice Dragon Dark Fairy Stellar'.split(' ')
const stats=['hp','atk','def','spe','spa','spd']
const evOrder=['hp','atk','def','spa','spd','spe']
const counts={regular:0,innate:0,teams:0,entries:0,changedEntries:0,emptyItems:0,hiddenPower:0}
const check=(ok,message)=>{if(!ok)throw Error(message)}
for(const a of abilities.values()){
 const start=ptr(0x1016b08+(a.id-907)*196)
 let name=''
 for(const c of rom.subarray(start,start+32)){
  if(c===255)break
  if(c>=187&&c<=238)name+=String.fromCharCode(c<=212?c-122:c-116)
 }
 check(name.toLowerCase()===a.name.toLowerCase().replace(/[^a-z]/g,''),'Ability '+a.id)
}
for(const s of species.values()){
 const x=0xc1a358+(s.id-957)*44
 check(stats.every((k,j)=>s.baseStats[k]===rom[x+j]),'Stats '+s.name)
 check([...new Set([types[rom[x+6]],types[rom[x+7]]])].join()===s.types.join(),'Types '+s.name)
 for(const [ids,names,pos,kind] of [['abilityIds','abilities',24,'regular'],['innateIds','innates',34,'innate']]){
  for(let i=0;i<3;i++){
   const id=word(x+pos+2*i)
   if(!id&&!s[ids][i])continue
   const ability=abilities.get(id)
   check(ability,'Missing ability '+id)
   if(s[ids][i]!==id||s[names][i]!==ability.name){
    counts[kind]++
    s[ids][i]=id
    s[names][i]=ability.name
   }
  }
 }
}
for(const m of moves.values()){
 const x=0xc062c4+(m.id-1)*24
 check(m.power===rom[x+2]&&m.type===types[rom[x+3]]&&
  (m.type2||'Normal')===types[rom[x+4]]&&m.accuracy===rom[x+5]&&m.pp===rom[x+6]&&
  m.effectChance===rom[x+7]&&m.priority===rom.readInt8(x+8)&&m.category===['physical','special','status'][rom[x+9]],'Move '+m.name)
}
function matches(t,r){
 if(t.double!==!!(rom[0x9bf838+(r.id-333)*60+12]&1))return false
 return modes.every((mode,j)=>(t[mode]||[]).every((p,i)=>{
  const x=r.teams[j].offset+28*i
  const id=word(x+4)
  const moveIds=[8,10,12,14].map(k=>word(x+k)).filter(Boolean)
  return (!id?!p.item||p.item==='????????':items.get(id)?.name===p.item||id===310&&p.item===null)
   &&moveIds.every(id=>moves.has(id))&&moveIds.map(id=>moves.get(id).name).join()===p.moves.join()
   &&natures[rom[x+23]]===p.nature&&evOrder.every((k,z)=>p.evs[k]===rom[x+17+z])
   &&Number(!!p.speedIv0)===word(x+24)&&!word(x+26)&&!word(x)
   &&(!moveIds.includes(237)||p.hiddenPowerType===types[rom[x+16]])
 }))
}
const candidates=new Map()
for(const t of trainers){
 if(t.key==='TRAINER_OLDPLAYER')continue // no static party at event ID zero
 const known=modes.map(d=>t[d]?.map(p=>p.speciesId).join())
 candidates.set(t,rows.filter(r=>known.every((s,j)=>!s||s===r.teams[j].species)&&matches(t,r)))
}
const owners=new Map()
function assign(t,seen){
 for(const r of candidates.get(t)){
  if(seen.has(r))continue
  seen.add(r)
  if(!owners.has(r)||assign(owners.get(r),seen)){
   owners.set(r,t)
   return true
  }
 }
 return false
}
for(const t of candidates.keys())if(!assign(t,new Set()))throw Error('Unmatched '+t.key)
if(owners.size!==rows.length)throw Error('Unmatched ROM entries')
// An alternative edge is possible only if it belongs to an alternating cycle.
function reaches(t,target,seen=new Set()){
 if(t===target)return true
 if(seen.has(t))return false
 seen.add(t)
 return candidates.get(t).some(r=>reaches(owners.get(r),target,seen))
}
const aliases={}
let restored=0
for(const [t,list] of candidates){
 const possible=list.filter(r=>reaches(owners.get(r),t))
 for(const [j,d] of modes.entries()){
  if(t[d]?.length){
   // The original export dropped Eviolite. Require agreement across all
   // possible ROM records, including rival branches and rematches.
   for(const [i,mon] of t[d].entries()){
    if(mon.item===null&&possible.every(r=>word(r.teams[j].offset+28*i+4)===0))continue
    if(mon.item!==null&&mon.item!=='Eviolite')continue
    if(!possible.length||!possible.every(r=>word(r.teams[j].offset+28*i+4)===310))
     throw Error('Unconfirmed item '+t.key+' '+d+' '+i)
    if(mon.item===null){mon.item='Eviolite';restored++}
   }
   continue
  }
  const sources=new Set(possible.map(({teams})=>modes.find((mode,k)=>
   t[mode]?.length&&teams[k].offset===teams[j].offset&&teams[k].species===teams[j].species)))
  if(sources.size!==1||sources.has(undefined))throw Error('Unresolved '+t.key+' '+d)
  ;(aliases[t.id+":"+t.name]??={})[d]=[...sources][0]
 }
}
for(const [t,list] of candidates){
 const possible=list.filter(r=>reaches(owners.get(r),t))
 for(const [j,mode] of modes.entries()){
  if(!t[mode]?.length)continue
  counts.teams++
  for(const [i,p] of t[mode].entries()){
   const slots=new Set(possible.map(r=>word(r.teams[j].offset+28*i+6)))
   check(slots.size===1,'Ambiguous slot '+t.name)
   const s=species.get(p.speciesId),id=s.abilityIds[[...slots][0]]
   check(abilities.has(id)&&p.species===s.key,'Species or ability '+p.name)
   if(p.abilityId!==id||p.ability!==abilities.get(id).name||p.innates.join()!==s.innates.join())counts.changedEntries++
   p.abilityId=id
   p.ability=abilities.get(id).name
   p.innates=s.innates
   if(p.item==='????????'){p.item=null;counts.emptyItems++}
   if(p.moves.some(m=>m==='Hidden Power'||m==='Secret Power')){
     const hpTypes=new Set(possible.map(r=>types[rom[r.teams[j].offset+28*i+16]]))
     check(hpTypes.size===1&&!hpTypes.has(undefined),'Ambiguous power type '+t.name)
     p.hiddenPowerType=[...hpTypes][0]
     counts.hiddenPower++
   }
   counts.entries++
  }
 }
}
const serialize=rows=>'[\n'+rows.map(t=>JSON.stringify(t)).join(',\n')+'\n]\n'
console.log({species:species.size,abilities:abilities.size,moves:moves.size,trainers:rows.length,...counts,restored})
const outputs=[
 ['src/eliteTeamSources.json',JSON.stringify(aliases,null,2)+'\n'],
 ['public/elite2655/species.json',serialize([...species.values()]).replace(/"weightKg":(\d+),/g,'"weightKg":$1.0,')],
 ['public/elite2655/trainers.json',serialize(trainers)]
]
for(const [path,value] of outputs){
 if(fs.readFileSync(path,'utf8').replaceAll('\r\n','\n')===value)continue
 if(process.argv.includes('--check'))throw Error('Outdated '+path)
 fs.writeFileSync(path,value)
}

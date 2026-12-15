// Run from the repository root with node scripts/elite-teams.mjs <path-to-gba>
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
const candidates=new Map()
for(const t of trainers){
 if(t.key==='TRAINER_OLDPLAYER')continue // no static party at event ID zero
 const known=modes.map(d=>t[d]?.map(p=>p.speciesId).join())
 candidates.set(t,rows.filter(r=>known.every((s,j)=>!s||s===r.teams[j].species)))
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
for(const [t,list] of candidates){
 const possible=list.filter(r=>reaches(owners.get(r),t))
 for(const [j,d] of modes.entries()){
  if(t[d]?.length)continue
  const sources=new Set(possible.map(({teams})=>modes.find((mode,k)=>
   t[mode]?.length&&teams[k].offset===teams[j].offset&&teams[k].species===teams[j].species)))
  if(sources.size!==1||sources.has(undefined))throw Error('Unresolved '+t.key+' '+d)
  ;(aliases[t.id+":"+t.name]??={})[d]=[...sources][0]
 }
}
console.log(rows.length,Object.values(aliases).filter(a=>a.hell==='elite').length)
fs.writeFileSync('src/eliteTeamSources.json',JSON.stringify(aliases,null,2)+'\n')

// Run from the repository root with node scripts/elite-order.mjs <path-to-gba>
import fs from 'node:fs'
import {createHash} from 'node:crypto'
const rom=fs.readFileSync(process.argv[2])
if(createHash('sha256').update(rom).digest('hex')!=='515089fc2587f4de5d52e0ea1263b4c0bd61cd94d2bacf09477dc30745777d48')
 throw Error('Expected Elite Redux 2.65.5.2b')
const trainers=JSON.parse(fs.readFileSync('public/elite2655/trainers.json'))
const word=x=>rom.readUInt16LE(x), ptr=x=>rom.readUInt32LE(x)-0x8000000
function trainerName(id){
 const start=ptr(0x9bf838+(id-333)*60)
 let name=''
 for(const c of rom.subarray(start,start+22)){
  if(c===255)break
  if(c>=187&&c<=238)name+=String.fromCharCode(c-(c<=212?122:116))
 }
 return name.toLowerCase()
}
// Direction of travel on a typical first visit. Use distance from the entrance
// on Route 102, where the path doubles back around trees.
const directions='W E N S W E E N N N W W S S E W E N S E S W E N S S E W W W W W W'.split(' ')
function distances(layout){
 const width=rom.readUInt32LE(layout),height=rom.readUInt32LE(layout+4)
 const tiles=ptr(layout+12),queue=[],dist=new Map()
 function add(x,y,d){
  if(x<0||y<0||x>=width||y>=height)return
  const i=y*width+x
  if(dist.has(i)||word(tiles+2*i)>>12!==6)return
  dist.set(i,d)
  queue.push([x,y,d+1])
 }
 for(let y=0;y<height;y++)add(width-1,y,0)
 for(const [x,y,d] of queue){
  add(x-1,y,d);add(x+1,y,d);add(x,y-1,d);add(x,y+1,d)
 }
 return (x,y)=>dist.get(y*width+x)??width-x
}
const order={}
for(const [index,direction] of directions.entries()){
 const route='Route '+(102+index)
 const header=ptr(ptr(0x120bb94)+4*(17+index)),events=ptr(header+4)
 const distance=index===0?distances(ptr(header)):null
 const rows= trainers.filter(t=>t.map===route&&!t.boss)
 const points=new Map()
 for(let i=0;i<rom[events];i++){
  const obj=ptr(events+4)+24*i,script=ptr(obj+16)
  if(rom[script]!==0x5c)continue
  const id=word(script+2),name=trainerName(id)
  if(!id||!name)continue
  const matches=rows.filter(t=>t.name.toLowerCase().replace(/ 1$/,'').replace(/ and |[^a-z]/g,'')===name)
  if(matches.length!==1)continue
  const key=matches[0].key,x=word(obj+4),y=word(obj+6)
  const score=distance?distance(x,y):{N:-y,S:y,E:x,W:-x}[direction]
  // Paired trainers may have two event objects.
  const point=[score,x,y]
  if(!points.has(key)||points.get(key)[0]>score)points.set(key,point)
 }
 if(points.size)order[route]=[...points.keys()].sort((a,b)=>{
  const x=points.get(a),y=points.get(b)
  return x[0]-y[0]||x[1]-y[1]||y[2]-x[2]
 })
}
fs.writeFileSync('src/eliteOrder.json',JSON.stringify(order,null,2)+'\n')

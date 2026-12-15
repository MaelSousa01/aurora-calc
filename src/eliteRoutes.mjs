import order from './eliteOrder.json' with {type:'json'}

// First visit on the main path, with optional areas near their access point.
const path = [
 'Route 103','Route 102','Route 104','Petalburg Woods','Route 116','Rustboro City Gym','Rusturf Tunnel','Rustboro City',
 'Route 106','Granite Cave','Dewford Manor','Dewford Town Gym','Route 109','Slateport City Oceanic Museum','Slateport City',
 'Route 110','Route 110 Trick House','Route 117','Verdanturf Meadow','Mauville City','Mauville City Game Corner','Mauville City Gym',
 'Route 111','Route 112','Route 113','Route 114','Meteor Falls','Route 115','Mt Chimney','Jagged Pass','Ashen Woods',
 'Lavaridge Town Pokemon Center','Lavaridge Town Gym','Route 111 Desert','Route 111 Ruins Exterior','Route 111 Sunhollow Ruins',
 'Petalburg City Gym','Route 105','Route 107','Route 108','Abandoned Ship','Route 118','Route 119','Route 119 Weather Institute',
 'Route 120','Fortree City Mart','Fortree City Gym','Route 121','Mt Pyre','Route 123','Lilycove City','Lilycove City Cove Lily Motel',
 'Magma Hideout','Aqua Hideout','Route 124','Mossdeep City House','Route 125','Mossdeep City Gym','Mossdeep City Space Center',
 'Route 127','Route 128','Seafloor Cavern','Route 126','Route 129','Route 130','Route 131','Sky Pillar Outside','Sootopolis City Gym',
 'Route 132','Route 133','Route 134','Victory Road','Ever Grande City Pokemon League','Ever Grande City Sidneys Room',
 'Ever Grande City Phoebes Room','Ever Grande City Glacias Room','Ever Grande City Drakes Room','Ever Grande City Champions Room',
 'Evergrande City Mono Champ Room','Meteor Falls Stevens Cave','SSTidal','Altering Cave','Seaspray Cave',
 'Combats itinérants','Lieu non renseigné'
]
const prefixes=[...path].sort((a,b)=>b.length-a.length)
function location(t,first){
 if(/^(May|Brendan) Lilycove /.test(t.name))return 'Lilycove City'
 if(t.name.startsWith('Tate And Liza ')&&t.boss==='gymLeader')return 'Mossdeep City Gym'
 if(t.map)return t.map
 if(t.name.includes('Meteor Falls'))return 'Meteor Falls'
 if(t.name.startsWith('Gabby And Ty '))return 'Combats itinérants'
 if(t.boss==='champion')return 'Ever Grande City Champions Room'
 const matches=first.get(t.name.replace(/ [2-9]$/,' 1'))
 return matches?.length===1?matches[0]:'Lieu non renseigné'
}
export function groupRoutes(trainers){
 const first=new Map(),groups=new Map()
 for(const t of trainers)if(t.map&&t.name.endsWith(' 1'))first.set(t.name,[...(first.get(t.name)||[]),t.map])
 for(const t of trainers){
  const area=location(t,first)
  const route=prefixes.find(p=>area===p||area.startsWith(p+' '))||area
  if(!groups.has(route))groups.set(route,[])
  const room=area.slice(route.length).trim()
  const rematch=!t.map&&first.has(t.name.replace(/ [2-9]$/,' 1'))
  const label=[t.name,t.class,room,rematch?'Revanche':'',t.double?'Double':''].filter(Boolean).join(' · ')
  groups.get(route).push({...t,route,room,rematch,label})
 }
 const rank=t=>t.rematch?3:t.boss==='gymLeader'?2:t.boss&&t.route!=='Route 103'?1:0
 const position=r=>path.includes(r)?path.indexOf(r):path.length
 return [...groups].sort(([a],[b])=>position(a)-position(b)).map(([route,list])=>{
  list.sort((a,b)=>rank(a)-rank(b)||(route.includes('Trick House')?a.room.localeCompare(b.room,'en',{numeric:true}):0)||a.id-b.id)
  // Keep scripted events and subrooms in their slots. Oldplayer's two
  // events are at the western end of Route 102, beyond the named trainers.
  const keys=order[route]
  if(keys){
   const sequence=route==='Route 102'?[...keys,'TRAINER_OLDPLAYER']:keys
   const positions=new Map(sequence.map((key,i)=>[key,i]))
   const located=t=>!t.room&&!t.rematch&&!t.boss&&positions.has(t.key)
   const sorted=list.filter(located).sort((a,b)=>positions.get(a.key)-positions.get(b.key))
   let next=0
   for(let i=0;i<list.length;i++)if(located(list[i]))list[i]=sorted[next++]
  }
  return {route,list}
 })
}

export function rivalVariants(trainers,save){
 if(!save.starterChoice||!save.rivalName)return trainers
 return trainers.filter(t=>{
  if(t.boss!=='rival'||!/^(May|Brendan) /.test(t.name))return true
  const branch=t.name.split(' ').find(x=>['Treecko','Torchic','Mudkip'].includes(x))
  return !branch||(t.name.startsWith(save.rivalName+' ')&&branch===save.starterChoice)
 })
}

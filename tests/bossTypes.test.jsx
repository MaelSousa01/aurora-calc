import {it,expect} from 'vitest'
import {readFileSync} from 'node:fs'
import {createEngine} from '../src/elite.mjs'
import {eliteTypeTeam,rankBossTypes} from '../src/BossTypes'
const data=Object.fromEntries(['abilities','species','moves','game-rules','type-chart','items','trainers'].map(k=>[k,JSON.parse(readFileSync('public/elite2655/'+k+'.json','utf8'))]))
const species=new Map(data.species.map(s=>[s.key,s]))
const engine={data,...createEngine(data)}
const teamOf=team=>eliteTypeTeam(team,species,engine,m=>m.name)
it('ranks all Elite Redux rosters and excludes Stellar',()=>{
 let count=0
 for(const t of data.trainers)for(const mode of ['ace','elite','hell']){
  const team=t[mode]
  if(!team?.length)continue
  const {offense,defense}=rankBossTypes(teamOf(team),data['type-chart'])
  expect(offense).toHaveLength(3)
  expect([0,3]).toContain(defense.length)
  expect([...offense,...defense].some(x=>x.type==='Stellar')).toBe(false)
  count++
 }
 expect(count).toBe(895+441+406)
},30000)
it('accounts for extra types, immunity, hidden types and status moves',()=>{
 const team=teamOf([{name:'Mew',species:'SPECIES_MEW',ability:'Levitate',innates:['Phantom'],hiddenPowerType:'Fire',moves:['Hidden Power','Recover']}])
 expect(team[0].factor('Ground')).toBe(0)
 expect(team[0].factor('Normal')).toBe(0)
 expect(team[0].moves.map(m=>m.type)).toEqual(['Fire'])
 const {defense,offense}=rankBossTypes(team,data['type-chart'])
 expect(defense.every(x=>x.safe===1)).toBe(true)
 expect(offense.some(x=>x.type==='Dark'&&x.damage===4)).toBe(true)
})

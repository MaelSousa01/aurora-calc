import {it,expect} from 'vitest'
import {readFileSync} from 'node:fs'
import {groupRoutes} from '../src/eliteRoutes.mjs'
const data=JSON.parse(readFileSync('public/elite2655/trainers.json','utf8'))
const routes=groupRoutes(data)
it('conserve chaque combat une seule fois et distingue les variantes',()=>{
 const ids=routes.flatMap(g=>g.list.map(t=>t.id))
 expect(ids.length).toBe(data.length)
 expect(new Set(ids)).toEqual(new Set(data.map(t=>t.id)))
 for(const g of routes)expect(new Set(g.list.map(t=>t.label)).size).toBe(g.list.length)
})
it('suit la progression et rattache les revanches',()=>{
 const names=routes.map(g=>g.route)
 expect(names.slice(0,4)).toEqual(['Route 103','Route 102','Route 104','Petalburg Woods'])
 expect(names.filter(n=>n.endsWith(' Gym'))).toEqual(['Rustboro City Gym','Dewford Town Gym','Mauville City Gym','Lavaridge Town Gym','Petalburg City Gym','Fortree City Gym','Mossdeep City Gym','Sootopolis City Gym'])
 expect(routes[0].list.some(t=>t.name.includes('Lilycove'))).toBe(false)
 expect(routes[1].list.some(t=>t.name==='Calvin 2')).toBe(true)
})

import {rivalVariants} from '../src/eliteRoutes.mjs'
it('conserve la variante du joueur sur les six combats du rival, sans retirer Wally',()=>{
 for(const rivalName of ['May','Brendan'])for(const starterChoice of ['Treecko','Torchic','Mudkip']){
  const list=rivalVariants(data,{starterChoice,rivalName})
  const rivals=list.filter(t=>t.boss==='rival'&&/^(May|Brendan) /.test(t.name))
  expect(rivals).toHaveLength(6)
  expect(rivals.every(t=>t.name.startsWith(rivalName+' ')&&t.name.includes(starterChoice))).toBe(true)
  expect(list.filter(t=>t.name.startsWith('Wally'))).toHaveLength(data.filter(t=>t.name.startsWith('Wally')).length)
 }
 expect(rivalVariants(data,{})).toHaveLength(data.length)
})

it('orders first visits by map position and preserves the opening rival',()=>{
 const first=(route:string)=>routes.find(g=>g.route===route)!.list.filter(t=>!t.rematch).map(t=>t.name)
 expect(first('Route 102')).toEqual(['Calvin 1','Rick','Allen','Tiana','Oldplayer'])
 expect(first('Route 104')).toEqual(['Billy','Cindy 1','Darian','Ivan','Winston 1','Haley 1','Gina And Mia 1'])
 expect(first('Route 103')[0]).toMatch(/^(May|Brendan) /)
 expect(first('Route 103').slice(6,8)).toEqual(['Pete','Isabelle'])
})

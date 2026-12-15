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

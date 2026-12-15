import {it,expect,vi} from 'vitest'
import React from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {Desk} from '../src/Elite.jsx'
import {profiles} from '../src/gameProfiles'
import {matchup,prepare,fromSave} from '../src/eliteBattle.mjs'
import fs from 'node:fs'

it('Elite Redux : six emplacements par camp et quatre lignes de dégâts par sens',async()=>{
 vi.stubGlobal('fetch',async path=>Response.json(JSON.parse(fs.readFileSync('public/'+path))))
 const engine=await profiles.eliteRedux.load().finally(()=>vi.unstubAllGlobals())
 const save={trainerId:1,secretId:2,badges:0,difficulty:'elite',pc:[],team:[{
  speciesId:1,location:'party',slot:1,abilitySlot:0,level:18,nature:0,moves:[33,45,73,75],ivs:{spe:31}
 }]}
 const html=renderToStaticMarkup(<Desk engine={engine} save={save} tab="calc"/>)
 const bosses=renderToStaticMarkup(<Desk engine={engine} save={save} tab="bosses"/>)
 for(const view of [html,bosses]){
  expect(view.includes('Route ou lieu')).toBe(true)
  expect(view.includes('Dresseur<select')).toBe(true)
  expect(view.includes('May Route 103 Treecko')).toBe(true)
  expect(view.includes('May Lilycove Treecko')).toBe(false)
 }
 for(const [token,count] of [['readiness-team-slot',12],['readiness-attack-row',4],['readiness-target-card',24],['compat-stat-tiles',2],['compat-damage-row',8]]){
  expect(html.split('class="'+token).length-1,token).toBe(count)
 }
 expect(html.match(/aria-label="Growl"/g)?.length).toBeGreaterThanOrEqual(3)
 expect(bosses).toMatch(/class="boss-moves"><li><span class="calculator-hint"/)
 const b=prepare(engine.data.trainers[0],fromSave(save,engine.data),{difficulty:'elite',badges:0},null)
 const cell=matchup(engine,b.players[0],b.foes[0],b.field)
 expect(cell.outgoing.map(l=>l.id)).toEqual(save.team[0].moves)
 expect(cell.incoming.map(l=>l.id)).toEqual(b.foes[0].moves)
 expect(cell.outgoing[1].max).toBeGreaterThan(0) // Growl is damaging in Elite Redux
 expect(cell.outgoing[2].status).toBe(true)
 expect(cell.outgoing[0].max).toBeGreaterThanOrEqual(cell.outgoing[0].min)
})


import {it,expect,vi} from 'vitest'
import React from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {ReadinessAbilities,MoveHint,PriorityBadge} from '../src/EliteReadiness.jsx'
import {Desk} from '../src/Elite.jsx'
import {profiles} from '../src/gameProfiles'
import {matchup,prepare,fromSave} from '../src/eliteBattle.mjs'
import fs from 'node:fs'

it('Elite Redux : six emplacements par camp et quatre lignes de dégâts par sens',async()=>{
 vi.stubGlobal('fetch',async path=>Response.json(JSON.parse(fs.readFileSync('public/'+path))))
 const engine=await profiles.eliteRedux.load().finally(()=>vi.unstubAllGlobals())
 const save={trainerId:1,secretId:2,badges:0,difficulty:'elite',pc:[],team:[{
  speciesId:1,heldItem:416,location:'party',slot:1,abilitySlot:0,level:18,nature:0,moves:[33,45,73,75],ivs:{spe:31}
 }]}
 const html=renderToStaticMarkup(<Desk engine={engine} save={save} tab="calc"/>)
 expect(html.match(/loaded-dice\.png/g)?.length).toBeGreaterThanOrEqual(2)
 expect(html).toMatch(/readiness-held-item[^]*?loaded-dice\.png/)
 expect(html).toMatch(/elite-build[^]*?loaded-dice\.png[^]*?<select/)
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
 const imported=hp=>fromSave({...save,team:[{...save.team[0],currentHp:hp,stats:{maxHp:50}}]},engine.data)[0]
 expect(imported(0).hp).toBe(0)
 expect(imported(12).hp).toBe(12)
 const down=matchup(engine,imported(0),b.foes[0],b.field)
 expect(down.outgoing[0].error).toBe('Pokémon K.O.')
 const wounded=matchup(engine,b.players[0],{...b.foes[0],hp:1},b.field).outgoing[0]
 expect(wounded.minHp).toBe(wounded.result.rolls[0])
 expect(wounded.max).toBeCloseTo(wounded.maxDamageHp*100/wounded.maxHp)
 expect(wounded.ko).toBe(1)
 const cell=matchup(engine,b.players[0],b.foes[0],b.field)
 expect(cell.outgoing.map(l=>l.id)).toEqual(save.team[0].moves)
 expect(cell.incoming.map(l=>l.id)).toEqual(b.foes[0].moves)
 expect(cell.outgoing[1].max).toBeGreaterThan(0) // Growl is damaging in Elite Redux
 expect(cell.outgoing[2].status).toBe(true)
 expect(cell.outgoing[0].max).toBeGreaterThanOrEqual(cell.outgoing[0].min)
})


it('Calvin Elite, level 16: match the in-game Return preview and survive +3 Aura Sphere',async()=>{
 vi.stubGlobal('fetch',async path=>Response.json(JSON.parse(fs.readFileSync('public/'+path))))
 const engine=await profiles.eliteRedux.load().finally(()=>vi.unstubAllGlobals())
 const trainer=engine.data.trainers.find(t=>t.name==='Calvin 1')
 const cat={key:'SPECIES_PURUGLY',level:16,nature:'Jolly',ability:153,item:'Silk Scarf',moves:[216]}
 const battle=prepare(trainer,[cat],{difficulty:'elite',badges:0,evs:false},null)
 const target=battle.foes[0]
 expect(target.item).toBe('Eviolite')
 const hit=matchup(engine,cat,target,battle.field).outgoing[0]
 expect(hit.menu).toEqual({min:16,max:20,minPct:34,maxPct:43})
 expect(hit.hitCount).toBe(2)
 expect(hit.maxDamageHp).toBe(25)
 const deer={key:engine.data.species.find(s=>s.id===1738).key,level:16,nature:'Modest',ability:'Self Sufficient',item:'Leftovers',stages:{spa:3,spd:3},moves:[396]}
 const aura=matchup(engine,deer,target,battle.field).outgoing[0]
 expect([aura.maxDamageHp,aura.hp,aura.ko]).toEqual([44,46,0])
})

it('shows all four abilities with hints and only locks player innates',()=>{
 const innates=['Super Slammer','Rattled','Mold Breaker']
 for(const trainer of [true,false]){
  const html=renderToStaticMarkup(<ReadinessAbilities mon={{trainer,level:16,innates}} primary="Readied Action" levels={[1,17,24]}/>)
  for(const name of ['Readied Action',...innates])expect(html).toContain(name)
  expect(html.match(/class="calculator-hint"/g)).toHaveLength(4)
  expect((html.match(/class="er-locked"/g)||[]).length).toBe(trainer?0:2)
 }
})

it('replays first-hit ranges measured by the Elite Redux 2.65.5.2b menu routine',async()=>{
 vi.stubGlobal('fetch',async path=>Response.json(JSON.parse(fs.readFileSync('public/'+path))))
 const engine=await profiles.eliteRedux.load().finally(()=>vi.unstubAllGlobals())
 const base={ability:0,innates:[],nature:'Jolly',level:16,turn:2}
 const defender={...base,key:'SPECIES_PURUGLY',ability:153,innates:['Hyper Aggressive'],item:'Silk Scarf',moves:[]}
 for(const [key,item,name,min,max] of [
  ['PIKACHU','Light Ball','Thunderbolt',26,32],['RAICHU','Light Ball','Thunderbolt',30,36],
  ['MAROWAK','Thick Club','Earthquake',49,59],['MACHOP','Punching Glove','Mach Punch',25,30],
  ['GURDURR','Swirly Glasses','Focus Blast',73,87],['PURUGLY','Normal Gem','Return',45,54],
  ['TAUROS_PALDEAN_COMBAT_BREED',null,'Raging Bull',65,78],
  ['TAUROS_PALDEAN_AQUA_BREED',null,'Raging Bull',32,39],
  ['TAUROS_PALDEAN_BLAZE_BREED',null,'Raging Bull',32,39],['SNEASEL',null,'Knock Off',26,32]
 ]){
  const a={...base,key:'SPECIES_'+key,item,moves:[name]}
  const line=matchup(engine,a,defender,{difficulty:'elite',evs:false,badges:0}).outgoing[0]
  expect(line.menu,key).toMatchObject({min,max})
 }
})


// Original missed KO thresholds, ROM 2.65.5.2b, trainer / slot / move / maximum HP lost.
const missedKOs=[
 [78,4,802,66],
 [109,1,761,62],
 [124,2,902,66],
 [196,4,708,70],
 [269,1,761,62],
 [357,1,183,61],
 [383,3,819,62],
 [386,1,902,66],
 [388,1,512,61],
 [411,4,883,64],
 [432,0,999,62],
 [433,0,999,62],
 [434,0,999,62],
 [465,1,883,64],
 [478,3,309,63],
 [570,4,512,59],
 [584,0,542,60],
 [611,4,309,63],
 [656,0,512,75],
 [675,1,704,72],
 [738,1,87,63],
 [820,4,348,72],
 [837,2,884,68],
 [856,1,883,70],
 [864,4,295,72],
 [868,2,902,72]
]
it('detects all 26 ROM KO threats against Purugly at 59 HP',async()=>{
 vi.stubGlobal('fetch',async path=>Response.json(JSON.parse(fs.readFileSync('public/'+path))))
 const engine=await profiles.eliteRedux.load().finally(()=>vi.unstubAllGlobals())
 const field={difficulty:'elite',badges:0,evs:false}
 const cat={key:'SPECIES_PURUGLY',ability:153,innates:['Hyper Aggressive'],item:'Silk Scarf',nature:'Jolly',level:16,moves:[],turn:2}
 const trainers=JSON.parse(fs.readFileSync('public/elite2655/trainers.json'))
 expect(engine.build(cat,field).stats.hp).toBe(59)
 for(const [id,slot,move,max] of missedKOs){
  const foe=prepare(trainers.find(t=>t.id===id),[cat],field).foes[slot]
  const line=matchup(engine,{...foe,turn:2,moves:[move]},cat,field).outgoing[0]
  expect(line.menu.max,[id,slot,move].join('-')).toBe(max)
  expect(line.ko).toBeGreaterThan(0)
  if(id===124)expect(line.ko).toBeCloseTo(.3*11/16,6)
 }
})

it('matches Drill Run against Calvin with Eviolite in Elite Redux',async()=>{
 vi.stubGlobal('fetch',async path=>Response.json(JSON.parse(fs.readFileSync('public/'+path))))
 const engine=await profiles.eliteRedux.load().finally(()=>vi.unstubAllGlobals())
 const field={difficulty:'elite',badges:0,evs:false}
 const p={key:'SPECIES_CLOYSTER',level:16,ability:326,innates:['Shell Armor','Skill Link','Sturdy'],nature:'Adamant',item:'Loaded Dice',moves:[529]}
 const foe=prepare(engine.data.trainers.find(t=>t.id===631),[p],field).foes[0]
 expect(foe.item).toBe('Eviolite')
 const line=matchup(engine,p,foe,field).outgoing[0]
 expect(line.menu).toEqual({min:30,max:36,minPct:65,maxPct:78})
 expect(line.ko).toBe(0)
})

it('Population Bomb uses independent rolls and stops on a missed follow-up',async()=>{
 vi.stubGlobal('fetch',async path=>Response.json(JSON.parse(fs.readFileSync('public/'+path))))
 const engine=await profiles.eliteRedux.load().finally(()=>vi.unstubAllGlobals())
 const field={difficulty:'elite',badges:0,evs:false}
 const mon={key:'SPECIES_MAUSHOLD',level:16,nature:'Jolly',innates:[],moves:[852]}
 const foe=prepare(engine.data.trainers.find(t=>t.id===631),[mon],field).foes[0]
 const attack=(ability,item)=>matchup(engine,{...mon,ability,item},foe,field).outgoing[0]
 const regular=attack('Technician'),lens=attack('Technician','Wide Lens')
 expect(regular.menu).toMatchObject({min:4,max:5})
 expect([regular.minHp,regular.maxDamageHp]).toEqual([4,50])
 expect([lens.minHp,lens.maxDamageHp]).toEqual([40,50])
 expect(regular.result.weights.reduce((a,b)=>a+b,0)).toBeCloseTo(1,12)
 // At 46 HP, nine 5 HP hits cannot KO. All nine follow-up checks must pass.
 expect(lens.ko).toBeGreaterThan(0)
 expect(regular.ko/lens.ko).toBeCloseTo(.9**9,10)
 for(const hit of [attack('Skill Link'),attack('Parental Bond','Loaded Dice')]){
  expect(hit.menu).toMatchObject({min:2,max:3})
  expect([hit.minHp,hit.maxDamageHp]).toEqual([20,30])
 }
 expect(attack("Kunoichi's Blade").result.rolls).toEqual(lens.result.rolls)
})

it('Calvin 1: Tandemaus uses the native ten-hit counter before Parental Bond',async()=>{
 vi.stubGlobal('fetch',async path=>Response.json(JSON.parse(fs.readFileSync('public/'+path))))
 const engine=await profiles.eliteRedux.load().finally(()=>vi.unstubAllGlobals())
 const field={difficulty:'elite',badges:0,evs:false}
 const cat={key:'SPECIES_PURUGLY',ability:153,innates:['Hyper Aggressive'],item:'Silk Scarf',nature:'Jolly',level:16,moves:[]}
 const mouse=prepare(engine.data.trainers.find(t=>t.id===631),[cat],field).foes[1]
 expect(mouse.key).toBe('SPECIES_TANDEMAUS')
 expect(mouse.item).toBe('Focus Sash')
 expect(mouse.innates).toContain('Parental Bond')
 for(const [target,min,max] of [[cat,7,9],[{...cat,key:'SPECIES_CLOYSTER',ability:326,innates:undefined,item:'Loaded Dice',nature:'Adamant'},4,5]]){
  const line=matchup(engine,mouse,target,field).outgoing.find(l=>l.name==='Population Bomb')
  expect(line.applied).toEqual(expect.arrayContaining(['Normalize','Technician']))
  expect(line.menu).toMatchObject({min,max})
  expect([line.minHits,line.hitCount,line.continuation]).toEqual([1,10,.9])
  expect([line.minHp,line.result.fullSeriesMin,line.maxDamageHp]).toEqual([min,10*min,10*max])
 }
})

it.each(['Hidden Power','Secret Power'])('shows a type badge on %s',name=>{
 expect(renderToStaticMarkup(<MoveHint name={name} hiddenType="Ice"/>)).toContain('data-type="Ice"')
})

import {ElitePcRanking,pcPool,evaluateReplacement} from '../src/ElitePcRanking'
it('ranks available PC candidates against the selected trainer slot',async()=>{
 vi.stubGlobal('fetch',async path=>Response.json(JSON.parse(fs.readFileSync('public/'+path))))
 const engine=await profiles.eliteRedux.load().finally(()=>vi.unstubAllGlobals())
 const p={key:'SPECIES_CLOYSTER',level:16,ability:326,innates:[],nature:'Adamant',moves:[529],uid:'a',location:'box',box:1}
 const party=[{...p,uid:'b'}]
 expect(pcPool([p,...party,{...p,dead:true},{...p,isEgg:true},{...p,box:25},{...p,location:'party'}],party)).toEqual([p])
 const job={engine,trainer:engine.data.trainers.find(t=>t.id===631),party,opts:{difficulty:'elite',badges:0,evs:false},edits:{},di:0,editSlot:0}
 const first=evaluateReplacement(p,job)
 expect(first.attack.menu.max).toBe(36)
 expect(first.score).toBeCloseTo(first.attack.min-first.threat.max)
 expect(evaluateReplacement(p,{...job,di:1}).attack.menu.max).not.toBe(36)
 expect(evaluateReplacement(p,{...job,party:[]}).score).toBe(first.score)
 expect(evaluateReplacement(p,{...job,party:[],editSlot:5}).score).toBe(first.score)
 expect(party[0].uid).toBe('b')
})

it('shows priority rank and its source beside enemy moves',()=>{
 const badge=(priority,prioritySources)=>renderToStaticMarkup(<PriorityBadge line={{priority,prioritySources}}/>)
 expect(badge(1,['Gale Wings'])).toContain('+1 via Gale Wings')
 expect(badge(3,[])).toContain('+3')
 expect(badge(0,[])).toBe('')
})

it('renders the Radical Red PC layout for Elite Redux',()=>{
 const mon={location:'box',box:1,uid:'b',name:'Cloyster'}
 const html=renderToStaticMarkup(<ElitePcRanking roster={[mon]} party={[]} editSlot={0} display={p=>p.name} art={()=>null} target={{name:'Tinkatink'}}/>)
 for(const token of ['readiness-pc-panel','readiness-pc-actions','pc-matchup-summary','readiness-pc-grid','readiness-pc-candidate','pc-candidate-header','Contre Tinkatink','Cloyster','PC uniquement','Avantages uniquement'])expect(html).toContain(token)
})

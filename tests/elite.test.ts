import {it,expect,vi} from 'vitest'
import {createEngine,trainerLevel} from '../src/elite.mjs'
import {profiles} from '../src/gameProfiles'
import {readFileSync} from 'node:fs'
const read=(key:string)=>JSON.parse(readFileSync('public/elite2655/'+key+'.json','utf8'))
const engine=createEngine(Object.fromEntries(['abilities','species','moves','game-rules','type-chart','items'].map(k=>[k,read(k)])))
const cases=JSON.parse(readFileSync('tests/test-cases.json','utf8')).cases
for(const c of cases) it(c.test,()=>{
  const {attacker,defender,move,options,expected}=c
  for(const p of [attacker,defender]) expect(engine.build(p,options).stats).toEqual(p.stats)
  expect(engine.damage(attacker,defender,move,options).result).toEqual(expected)
})
it('sépare les parties',()=>{
  expect(profiles.radicalRed.storageKey).toBe('radical-link-v1')
  expect(profiles.eliteRedux.storageKey).not.toBe(profiles.radicalRed.storageKey)
})
it.each([[18,'ace',0,18],[18,'hell',3,23],[98,'hell',3,100]] as const)('scaling %i %s %i',(level,d,b,expected)=>{
  expect(trainerLevel([{level:10},{level}],d,b)).toBe(expected)
})
it('Opportunist au seuil de 50 %',()=>{
  const {attacker,defender,move}=cases[9]
  const priority=(hp:number)=>engine.damage(defender,{...attacker,hp},move).priority
  expect(priority(80)).toBe(priority(81)+1)
})



import {readEliteSave,eliteReduxSections,DATA_SIZE,PC_MONS,BOX_MON_SIZE} from '../src/eliteSave'
it('sections désordonnées, niveaux PC et boîte 25',async()=>{
 const b=new ArrayBuffer(131072), v=new DataView(b)
 for(let i=0;i<20;i++){
   const off=(19-i)*4096+DATA_SIZE
   v.setUint16(off,i,true);v.setUint32(off+4,0x08012025,true)
   if(i===13)expect(eliteReduxSections(v)).toBeNull()
 }
 const pos=(n:number)=>(19-Math.floor(n/DATA_SIZE))*4096+n%DATA_SIZE
 for(const box of [24,25,26]){
   const at=PC_MONS+(box-1)*30*BOX_MON_SIZE
   v.setUint16(pos(at+16),1,true);v.setUint32(pos(at+8),10000*2048,true)
 }
 vi.stubGlobal('fetch',async (path:string)=>Response.json(JSON.parse(readFileSync('public/'+path,'utf8'))))
 const loaded=await profiles.eliteRedux.load().finally(()=>vi.unstubAllGlobals())
 expect(loaded.readSave).toBe(readEliteSave)
 const save=loaded.readSave(b)
 expect(save.pc.map(p=>[p.level,p.dead])).toEqual([[20,false],[20,true],[20,false]])
})


import {manual} from '../src/elite.mjs'
import {prepare,matchup} from '../src/eliteBattle.mjs'
const covered=new Set<string>()
function check(names:string,move='Tackle',def=false,attacker={},defender={},options={},field='result'){
 for(const name of names.split('|')){
  covered.add(name)
  it('Talent · '+name+' / '+move,()=>{
   const base={level:50,nature:'Hardy',innates:[],ability:null}
   const a={...base,key:'SPECIES_CHARIZARD',...attacker}
   const d={...base,key:'SPECIES_SNORLAX',...defender}
   const run=(ability:string|number)=>engine.damage(def?a:{...a,ability},def?{...d,ability}:d,move,options)
   const hit=run(name)
   expect(hit.applied).toContain(name)
   const metric=(h:any)=>field==='result'?[h.result?.rolls?.at(-1),h.result?.effectiveness]:h[field]
   expect(metric(hit)).not.toEqual(metric(run(0)))
  })
 }
}
check('Telepathy','Tackle',true,{},{},{friendlyFire:true})
check('Illusion|Demolitionist|Ambush|Hunter\'s Mark|Slow Start')
check('Avenger','Tackle',false,{allyLost:true})
check('Analytic|Haste Makes Waste|Strategic Pause|Calculative','Tackle',false,{},{},{attackerFirst:false})
check('Opportunist','Tackle',false,{},{hp:10},{},'priority')
check('Perfectionist','Tackle',false,{},{},{},'critChance')
check('Galeforce Wings','Air Slash',false,{},{},{},'priority')
check('Triage','Giga Drain',false,{},{},{},'priority')
check('Sighting System|Iron Barrage','Dynamic Punch',false,{},{},{},'priority')
check('Teravolt|Mold Breaker|Turboblaze|Blind Rage','Flamethrower',false,{},{innates:['Thick Fat']})
check('Third-Degree Burn','Flamethrower',false,{},{innates:['Thick Fat']})
check('Stonecutter','Rock Throw',false,{},{innates:['Wonder Guard']})
check('Overrule','Flamethrower',false,{},{innates:['Thick Fat']},{crit:true})
check('Deadly Precision|Mach 3|Flawless Precision','Waterfall',false,{},{key:'SPECIES_CHARIZARD',innates:['Water Absorb']})
check('Dazzling|Queenly Majesty|Armor Tail|Royal Decree|Lucha Libre|Empress','Quick Attack',true)
check('Sand Guard|Sand Fiend|Sepia Lens','Quick Attack',true,{},{},{weather:'sand'})
check('Sun Basking','Quick Attack',true,{},{},{weather:'sun'})
check('Soundproof|Noise Cancel','Boomburst',true)
check('Bulletproof|Chestnut Shield','Aura Sphere',true)
check('Wonder Guard|Tera Shell|Teraform Zero|Soothsayer|Chuckster|Drakelp Head','Tackle',true)
check('Madness Enhancement','Tackle',true,{},{enraged:true})
check('Weather Control|Delta Stream','Thunder',true)
check('Dark Aura','Dark Pulse')
check('Fairy Aura|Pixie Power','Moonblast')
check('Radiance','Dark Pulse',true)
check('Rivalry','Tackle',false,{gender:'F'},{gender:'F'})
check('Plus|Minus','Tackle',false,{allyPlusMinus:true})
check('Best Offense|Mystic Blades|Blade\'s Essence|Sinister Claws|Magus Blades','Aqua Cutter')
check('Mythical Arrows','Spirit Shackle',false,{},{key:'SPECIES_CHARIZARD'})
check('Energy Horns','Horn Attack')
check('Chestnut Axe','Energy Ball',false,{},{},{},'flags')
check('Protosynthesis|Quark Drive','Flamethrower',false,{item:'Booster Energy'})
check('Merciless|Depravity|Relentless|Blood Stigma','Tackle',false,{},{status:'bleed'})
check('Exploit Weakness','Flamethrower',false,{},{status:'burn'})
check('Deadeye','Flamethrower',false,{},{},{crit:true})
check('Roundhouse','Stomp',false,{},{key:'SPECIES_AZUMARILL',nature:'Bold'})
check('Unburden|Sugar Rush','Tackle',false,{consumed:true},{},{},'speeds')
check('Tangled Feet','Tackle',true,{},{confused:true})
check('Elude','Flamethrower',true)
check('Infiltrator|Duality|King of the Jungle|Marine Apex','Tackle',false,{},{},{screen:true})
check('Normalize','Flamethrower',false,{},{key:'SPECIES_GEODUDE'})
check('Flash Fire|Elemental Vortex','Flamethrower',false,{flashFire:true})
check('Fighting Spirit|Qigong|Warrior\'s Spear|Guerilla Fighter','Tackle',false,{key:'SPECIES_MACHOP'},{},{screen:true})
check('Aerilate','Air Slash',false,{},{},{},'speeds')
check('Steelworker|Stainless Steel','Dark Pulse',true,{},{key:'SPECIES_STEELIX'})
check('Multi-Headed|Hydra|Hand Barnacles|3 > 1','Tackle',false,{heads:2})
check('Dreamcatcher','Tackle',false,{},{status:'sleep'})
check('Dreamscape')
check('Pretty Princess','Tackle',false,{},{stages:{spe:-1}})
check('Lethargy','Tackle',false,{turn:3})
check('Equinox')
check('Cosmic Daze|Cosmic Dust','Tackle',false,{},{confused:true})
check('Impulse','Flamethrower')
check('Supreme Overlord','Tackle',false,{fainted:2})
check('Soul Harvest','Tackle',false,{},{},{fainted:3})
check('Brawling Wyvern','Dragon Pulse',false,{},{},{},'flags')
check('Taekkyeon|Mixed Martial Arts|Reverberate','Tackle',false,{},{},{},'flags')
check('Festivities','Boomburst',false,{},{},{},'flags')
check('JunshiSanda|Rippling Punch','Mach Punch',false,{},{},{},'flags')
check('Backstreet Boy','Stomp',false,{},{},{},'flags')
check('Last Stand','Tackle',true,{},{hp:60})
check('Rhythmic','Tackle',false,{repeats:2})
check('Corrupted Mind','Psychic',false,{},{key:'SPECIES_UMBREON'})
check('Foggy Eye','Shadow Ball',true,{},{key:'SPECIES_CHARIZARD'},{weather:'fog'})
check('Aegis Ward','Dark Pulse',true)
check('Elemental Aegis','Flamethrower',true)
check('Power Outage','Thunderbolt')
check('Overclock','Thunderbolt',false,{},{key:'SPECIES_DIGGERSBY'})
check('Pyroclastic Flow','Flamethrower',false,{},{key:'SPECIES_GEODUDE'})
check('Desert Spirit','Earthquake',false,{},{key:'SPECIES_CHARIZARD'},{weather:'sand'})
check('Unown Power','Secret Power',false,{hiddenType:'Normal'})
check('Bone Zone','Bone Club',false,{},{key:'SPECIES_CHARIZARD'})
check('Super Sniper','Tackle',false,{},{},{crit:true})
check('Eternal Flower','Tackle',true,{key:'SPECIES_CHARIZARD_MEGA_X'})
check('Temporal Rupture','Roar of Time')
check('Color Spectrum','Flamethrower',false,{currentType:'Fire'})
check('Victory Bomb','Explosion',false,{fainting:true})
check('Ape Shift','Tackle',false,{hp:10})
check('Pinnacle Blade','Aqua Cutter',false,{},{},{protect:true})
check('Mycelium Might','Toxic',false,{},{},{},'last')
check('Good As Gold','Toxic',true,{},{},{},'blocked')
check('Gunman|Musical Notes','Toxic',false,{},{},{},'flags')
check('Parroting','Toxic',true,{innates:['Musical Notes']},{},{},'copy')
covered.add('Rat King')
it('Rat King · allié de faible puissance',()=>{
 const p={key:'SPECIES_BULBASAUR',ability:0,innates:[],level:20,nature:'Hardy'}
 const damage=(allyRatKing:boolean)=>engine.damage({...p,allyRatKing},p,'Tackle').result.attackStat
 expect(damage(true)).toBeGreaterThan(damage(false))
})
it('Chaque talent manuel déclaré possède un scénario',()=>expect(manual.filter(n=>!covered.has(n))).toEqual([]))
it('Équipe Ace de secours et choix manuel de niveau',()=>{
 const t={ace:[{species:'SPECIES_CHARIZARD'}],hell:[],hellSkills:[{skill:'PERMANENT_RAIN',target:'all'}]}
 const b=prepare(t,[{level:18}],{difficulty:'hell',badges:3},44)
 expect([b.fallback,b.auto,b.foes[0].level,b.field.weather]).toEqual([true,23,44,'rain'])
})


check("Angel's Wrath",'Poison Sting',false,{},{key:'SPECIES_STEELIX'})
it('Les 140 talents manuels du fichier ont chacun un cas',()=>{
 expect([...manual].sort()).toEqual(read('abilities').filter(a=>a.status==='manual').map(a=>a.name).sort())
})
it('Équipe manuelle, EV en mode Easy et multiplicateurs des objets',()=>{
 const {attacker,defender,move}=cases[2]
 expect(engine.build({...attacker,trainer:true},{difficulty:'easy'}).stats.atk).toBeLessThan(attacker.stats.atk)
 const high=engine.damage({...attacker,item:'Mystic Water'},defender,move).result.rolls.at(-1)
 expect(high).toBeGreaterThan(300)
 expect(engine.damage(attacker,{...defender,item:'Passho Berry'},move).result.rolls.at(-1)).toBe(150)
 expect(engine.damage({...attacker,ability:'Parental Bond'},defender,move).result.rolls.length).toBe(256)
})
it('Combat complet des six Pokémon de Roxanne et ordre des attaques',()=>{
 const trainer=read('trainers').find(t=>t.name==='Roxanne 1')
 const p={...cases[2].attacker,moves:['Waterfall','Quick Attack']}
 const b=prepare(trainer,[p],{difficulty:'elite',badges:0,evs:false},null)
 expect(b.foes.length).toBe(6)
 for(const foe of b.foes){
  const c=matchup(engine,p,foe,b.field)
  expect(c.x?.speeds.length).toBe(2)
  expect(c.y?.ko).toBeGreaterThanOrEqual(0)
 }
})

import {resolveTeam} from '../src/eliteBattle.mjs'
it('resolves shared ROM parties without replacing Hell battle rules',()=>{
 const trainers=read('trainers')
 let shared=0
 for(const t of trainers){
  for(const d of ['elite','hell']){
   const {team,fallback}=resolveTeam(t,d)
   expect(fallback).toBe(t.name==='Oldplayer')
   if(t[d]?.length)expect(team).toBe(t[d])
   if(d==='hell'&&!t.hell?.length&&team===t.elite)shared++
  }
 }
 expect(shared).toBe(59)
 for(const name of ['Andrew','Granbullite Route123','Justin','Teriyaki']){
  const t=trainers.find((x:any)=>x.name===name)
  const expected=['Justin','Teriyaki'].includes(name)?t.ace:t.elite
  const battle=prepare(t,[{level:18}],{difficulty:'hell',badges:3},null)
  expect(battle.auto).toBe(23)
  expect(battle.foes.map(p=>p.species)).toEqual(expected.map((p:any)=>p.species))
 }
})

it('checks trainer abilities, held items and Hidden Power for every static party',()=>{
 const species=new Map<number,any>(read('species').map((s:any)=>[s.id,s]))
 const items=new Set(read('items').map((i:any)=>i.name))
 expect(species.get(715).abilities).toContain('Echolocation')
 let hidden=0,entries=0
 for(const t of read('trainers')){
  if(t.key==='TRAINER_OLDPLAYER')continue
  for(const difficulty of ['ace','elite','hell']){
   if(!t[difficulty]?.length)continue
   const battle=prepare(t,[{level:16}],{difficulty,badges:0},null)
   for(const p of battle.foes){
    const s=species.get(p.speciesId)
    expect(s.abilityIds).toContain(p.abilityId)
    expect(p.innates).toEqual(s.innates)
    expect(p.item===null||items.has(p.item)).toBe(true)
    if(p.moves.includes('Hidden Power')){
     expect(p.hiddenType).toBe(p.hiddenPowerType)
     expect(p.hiddenType).toBeTruthy()
     hidden++
    }
    entries++
   }
  }
 }
 expect([entries,hidden]).toEqual([8202,150])
})

it.each(['Hidden Power','Secret Power'])('uses the saved type for %s',move=>{
 const p={key:'SPECIES_MEW',level:50,nature:'Hardy',ability:0,innates:[],moves:[move],hiddenType:'Electric'}
 const q={...p,key:'SPECIES_SQUIRTLE',moves:[]}
 const line=matchup(engine,p,q,{}).outgoing[0]
 expect(line.hiddenType).toBe('Electric')
 expect(line.result.moveType).toBe('Electric')
 expect(line.result.effectiveness).toBe(2)
 expect(matchup(engine,{...p,hiddenType:undefined},q,{}).outgoing[0].error).toBeTruthy()
})

const auditMon={key:'SPECIES_MEW',level:50,nature:'Hardy',ability:0,innates:[],moves:[33]}
const auditTarget={...auditMon,key:'SPECIES_SNORLAX'}
it('checks every listed priority and all native hit counts',()=>{
 const moves=read('moves')
 let multi=0,positive=0
 for(const move of moves){
  const line=matchup(engine,{...auditMon,hiddenType:'Water',moves:[move.id]},auditTarget,{playerTeam:[auditMon,auditTarget]}).outgoing[0]
  if(move.priority>0)positive++
  expect(line.priority,move.name).toBe(move.priority)
  if(['Multi Hit','Double Hit','Triple Kick','Ten Hits','Beat Up'].includes(move.effect)||['Twineedle','Cross Poison','Double Iron Bash','Double Shock','Rapid River','Chiller'].includes(move.name)){
   multi++
   expect(line.hitCount,move.name).toBeGreaterThan(1)
   expect(line.result.weights.reduce((a:number,b:number)=>a+b,0),move.name).toBeCloseTo(1,9)
   expect(line.maxDamageHp,move.name).toBeGreaterThan(line.menu.max)
  }
 }
 expect([moves.length,positive,multi]).toEqual([1040,77,55])
})
it('uses the correct Fury Swipes counts and independent rolls',()=>{
 for(const [ability,item,min] of [['','',2],['Skill Link','',5],['','Loaded Dice',4],['Parental Bond','',2]] as const){
  const r=engine.damage({...auditMon,ability,item},auditTarget,'Fury Swipes')
  expect(r.minHits).toBe(min)
  expect(r.result.rolls[0]).toBe(min*Math.floor(r.firstHitMax*.85))
  expect(r.result.rolls.at(-1)).toBe(5*r.firstHitMax)
 }
})
it('handles escalating hits, fixed counts and consumed priority',()=>{
 const hit=(name:string,ability:string,changes={})=>engine.damage({...auditMon,ability,...changes},auditTarget,name)
 expect(hit('Triple Axel','Skill Link').result.rolls.at(-1)).toBeGreaterThan(3*hit('Triple Axel','Skill Link').firstHitMax)
 expect(hit('Surging Strikes','Skill Link').hitCount).toBe(3)
 expect(hit('Water Shuriken','Giant Shuriken').hitCount).toBe(1)
 expect(hit('Bite','Coil Up').priority).toBe(1)
 expect(hit('Bite','Coil Up',{priorityUsed:true}).priority).toBe(0)
 expect(hit('Air Slash','Gale Wings').priority).toBe(1)
 expect(hit('Air Slash','Gale Wings',{hp:1}).priority).toBe(0)
 expect(hit('Tackle','Overwatch',{turn:2}).priority).toBe(0)
 expect(hit('Tackle','Overwatch',{turn:1}).priority).toBe(1)
 expect(hit('Growl','Prankster').priority).toBe(0)
 expect(hit('Charm','Prankster').priority).toBe(1)
 expect(hit('Recover','Triage').priority).toBe(3)
})

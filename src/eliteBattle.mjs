import sources from './eliteTeamSources.json' with {type:'json'}
import {natures,trainerLevel,variablePower} from './elite.mjs'
export function fromSave(save,data){
  const item=new Map(data.items.map(x=>[x.id,x.name]))
  return [...save.team,...save.pc].map(p=>{
    const species=data.species.find(s=>s.id===p.speciesId)
    const ability=species?.abilityIds[p.hiddenAbility?2:p.abilitySlot]
    const problem=!species?'Espèce inconnue '+p.speciesId:p.unknown?'Talents ou types randomisés inconnus':
      p.heldItem&&!item.has(p.heldItem)?'Objet inconnu '+p.heldItem:!ability?'Talent inconnu':null
    // Full health follows manual stat edits. Preserve damage and fainting on import.
    const hp=p.location==='party'&&p.currentHp!==p.stats?.maxHp?p.currentHp:undefined
    return {...p,hp,key:species?.key,name:species?.name??p.nickname,nature:natures[p.nature],ability,item:item.get(p.heldItem),
      speedIv0:p.ivs.spe===0,problem,uid:[p.location,p.box,p.slot].join('-')}
  })
}
export function resolveTeam(trainer,chosen){
  const source=trainer[chosen]?.length?chosen:sources[trainer.id+':'+trainer.name]?.[chosen]
  const fallback=!source||!trainer[source]?.length
  return {team:fallback?trainer.ace:trainer[source],fallback}
}
export function prepare(trainer,party,options,override){
  const chosen=options.difficulty==='easy'?'ace':options.difficulty
  const {team,fallback}=resolveTeam(trainer,chosen)
  const auto=party.length?trainerLevel(party,options.difficulty,options.badges):null
  const level=override||auto
  const field={...options,double:trainer.double}, warnings=new Set()
  const skills=chosen==='hell'?trainer.hellSkills??[]:[]
  const players=party.map(p=>({...p,stages:{...p.stages}}))
  const foes=team.map((p,i)=>({...p,hiddenType:p.hiddenPowerType,trainer:true,key:p.species,ability:p.abilityId||p.ability,level,
    stages:{},extra:[],uid:trainer.id+'-'+chosen+'-'+i}))
  for(const {skill,target} of skills){
    const [side,num]=target.split(':')
    const affected=side==='all'?foes:side==='first_n'?foes.slice(0,+num):foes.slice(-num)
    const weather={PERMANENT_SANDSTORM:'sand',PERMANENT_SUN:'sun',PERMANENT_FOG:'fog',PERMANENT_HAIL:'hail',PERMANENT_RAIN:'rain'}[skill]
    if(weather){field.weather=weather;field.permanent=true;continue}
    if(skill.endsWith('_TERRAIN')&&skill.startsWith('PERMANENT_')){field.terrain=skill.split('_')[1].toLowerCase();continue}
    if(skill==='PERMANENT_TRICK_ROOM'){field.trick=true;continue}
    if(target==='last_n:2'&&skill==='PLAYER_BLEED'){players.slice(-2).forEach(p=>p.status='bleed');continue}
    if(skill==='PLAYER_SUPPRESS_ABILITIES'){players.forEach(p=>p.gastroAcid=true);continue}
    if(skill==='PLAYER_BLEED'){players.forEach(p=>p.status='bleed');continue}
    if(skill==='PLAYER_SOAK'){players.forEach(p=>p.soaked=true);continue}
    for(const p of affected){
      if(skill==='EXTRA_ABILITY_PLAYER_NORMALIZE'){
        for(const x of players)x.extra=[...new Set([...(x.extra??[]),'ABILITY_NORMALIZE'])]
      }
      else if(skill==='EXTRA_ABILITY_CATASTROPHE')p.extra.push('ABILITY_WEATHER_DOUBLE_BOOST')
      else if(skill==='EXTRA_ABILITY_FLOWER_GIFT_ONLY_USER')p.flower=true
      else if(skill.startsWith('EXTRA_ABILITY_'))p.extra.push(skill.slice(6))
      else if(skill==='ON_ENTRY_SPDEF_UP_1')p.stages.spd=1
      else if(skill==='ON_ENTRY_SPEED_UP_2_CANNOT_BE_DROPPED'){p.stages.spe=2;p.speedFloor=2}
      else if(skill==='PLAYER_PARALYSIS')players.forEach(x=>x.status='paralysis')
      else if(skill==='PLAYER_NO_PRIORITY_MOVES')players.forEach(x=>x.noPriority=true)
      else if(skill==='NO_ROOMS')field.trick=false
      else if(skill==='ON_ENTRY_BOOST_ATTACK_50_PERCENT_SPEED_20_PERCENT')p.entryBoost=true
      else if(skill==='STAT_INCREASES_DOUBLED')p.doubleStages=true
      else if(['IMMUNE_TO_STAT_DROPS','STAT_DECREASES_RESTORED_INSTANTLY'].includes(skill))p.noDrops=true
      else if(skill==='SOUND_MOVES_ALWAYS_CRIT')p.soundCrit=true
      else if(skill==='HIT_LOWEST_DEF')p.lowest=true
      else if(skill==='NO_CRIT')p.noCrit=true
      else if(skill==='ON_ENTRY_POWER_TRICK_BOTH_SIDES'){p.powerTrick=true;players.forEach(x=>x.powerTrick=true)}
      else if(skill==='SPEED_FOR_DAMAGE_CALC')p.useSpeed=true
      else if(skill==='SPDEF_FOR_SPECIAL_DAMAGE_CALC')p.useSpd=true
      else if(skill==='SUPER_EFFECTIVE_50_PERCENT_DAMAGE_REDUCTION')p.halfSuper=true
      else if(skill==='RAIN_SETS_AURORA_VEIL')p.rainVeil=true
      else if(skill==='ALL_MOVES_ARE_BONE_MOVES')p.allBone=true
      else if(skill==='ELECTRIC_SUPER_EFFECTIVE_ON_GROUND')p.electricGround=true
      else if(skill==='IGNORE_SOUNDPROOF')p.ignoreSound=true
      else if(skill==='IGNORE_IMMUNITIES')p.ignoreImmune=true
      else if(skill==='ON_ENTRY_HIGHEST_ATTACK_UP_1')p.bestUp=true
      else if(skill==='BURN_BOTH_SIDES'&&target!=='all'){p.status='burn';players.slice(0,+num).forEach(x=>x.status='burn')}
      else if(skill.startsWith('DOUBLE_POWER_'))p.doubleType=skill.slice(13,14)+skill.slice(14).toLowerCase()
      else if(skill.startsWith('ON_ENTRY_OMNIBOOST_'))for(const k of ['atk','spa','def','spd','spe'])p.stages[k]=+skill.at(-1)
      else if(skill==='ON_ENTRY_DEF_UP_4')p.stages.def=4
      else if(skill==='SPDEF_DEF_UP_4')p.stages.def=p.stages.spd=4
      else if(skill==='TRAINER_FROSTBITE')p.status='frostbite'
      else if(skill==='PERMANENT_TAILWIND')p.tailwind=true
      else if(skill==='IMMUNE_TO_ELECTRIC')p.electricImmune=true
      else if(skill==='PUNCH_KICK_MOVES_50_PERCENT_DAMAGE_BOOST')p.punchKick=true
      else if(skill==='NO_ITEM_50_PERCENT_DAMAGE_BOOST')p.noItemBonus=true
      else if(skill==='FOCUS_SASH')p.sash=true
      else if(skill==='QUICK_CLAW_100_PERCENT')p.quick=true
      else if(skill==='EXPERT_BELT')p.belt=true
      else if(skill==='EVIOLITE')p.eviolite=true
      else if(skill==='ABILITY_SHIELD')p.shield=true
      else if(skill.endsWith('_BOTH_SIDES')&&target==='all'&&['BURN','FROSTBITE','BADLY'].includes(skill.split('_')[0])){
        p.status=skill.startsWith('BADLY')?'poison':skill.split('_')[0].toLowerCase()
        players.forEach(x=>x.status=p.status)
      } else warnings.add(skill)
    }
  }
  if(trainer.boss==='monotypeChampion')warnings.add('Règle spéciale non prise en compte')
  return {players,foes,auto,level,field,skills,fallback,warnings:[...warnings]}
}

export function matchup(engine,a,d,field){
  const warnings=new Set()
  const outgoing=[],incoming=[]
  function best(p,q,first){
    const lines=p===a?outgoing:incoming
    lines.length=0
    if(p.problem||q.problem){warnings.add(p.problem||q.problem);return null}
    const options={...field,fainted:(p.fainted??0)+(q.fainted??0),attackerFirst:first,screen:!!q.screen||q.rainVeil&&field.weather==='rain',friendGuard:!!q.friendGuard}
    const maxHp=engine.build(q,{...options,hell:field.difficulty==='hell'}).stats.hp
    const hp=Math.min(q.hp??maxHp,maxHp)
    if(!hp||p.hp===0){
      warnings.add('Pokémon K.O.')
      for(const id of p.moves.filter(Boolean)){
        let name=String(id)
        try{name=engine.lookupMove(id).name}catch{}
        lines.push({id,name,error:'Pokémon K.O.'})
      }
      return null
    }
    const attacks=[]
    for(const id of p.moves.filter(Boolean)){
      const line={id,name:String(id),hp,maxHp}
      lines.push(line)
      try{
        const m=engine.lookupMove(id)
        line.name=m.name;line.priority=m.priority
        if(m.effect==='Hidden Power')line.hiddenType=p.hiddenType
        if(m.category==='status'){
          line.status=true
          const status=engine.damage(p,q,id,options)
          line.priority=status.priority;line.prioritySources=status.prioritySources
          if(status.blocked||status.copy||status.last)warnings.add(m.name+' • '+status.applied.join(', '))
          continue
        }
        if((m.power<=1&&!variablePower.has(m.effect))||m.effect==='Hidden Power'&&!p.hiddenType){line.error='Puissance ou type à confirmer';warnings.add(m.name+' • puissance ou type à confirmer');continue}
        const context={...options,allies:p===a?field.playerTeam:field.enemyTeam,spread:field.double&&field.spread&&['BOTH','FOES_AND_ALLY'].includes(m.target)}
        const hit=engine.damage(p,q,id,context)
        hit.warnings.forEach(w=>warnings.add(w))
        const rolls=hit.result.rolls??[0]
        // Battle menu evaluates a single hit with random factors 16 and 0.
        // Keep actual rolls for combined damage and KO probabilities.
        const preview=hit.needsPreview?engine.damage(p,q,id,{...context,menuPreview:true}):hit
        const rawMax=preview.firstHitMax??0
        const firstMin=rawMax?Math.max(1,Math.floor((preview.normalMax??rawMax)*84/100)):0
        const firstMax=hit.forceMinimum&&rawMax?Math.max(1,Math.floor(rawMax*84/100)):rawMax
        line.previewDiffers=preview.firstHitMax!==hit.firstHitMax
        line.menu={min:firstMin,max:firstMax,minPct:Math.floor(firstMin*100/hp),maxPct:Math.floor(firstMax*100/hp)}
        const sash=(q.sash||q.item==='Focus Sash')&&hp===maxHp
        const weights=hit.result.weights
        const ko=sash&&hit.hitCount===1?0:weights?Math.min(1,rolls.reduce((sum,r,i)=>sum+(r>=hp?weights[i]:0),0)):
          rolls.filter(r=>r>=hp).length/rolls.length
        attacks.push({...hit,name:m.name,ko,sash:sash&&hit.hitCount===1&&rolls.at(-1)>=hp,minHp:rolls[0],maxDamageHp:rolls.at(-1),min:rolls[0]*100/maxHp,max:rolls.at(-1)*100/maxHp,avg:weights?rolls.reduce((sum,r,i)=>sum+r*weights[i],0):rolls.reduce((x,y)=>x+y,0)/rolls.length})
        Object.assign(line,attacks.at(-1))
      }catch(e){line.error=e.message;warnings.add(e.message)}
    }
    return attacks.sort((x,y)=>y.ko-x.ko||y.avg-x.avg||y.priority-x.priority)[0]??null
  }
  function order(x,y){
    if(!x||!y)return 0
    const [u,v]=x.speeds
    return Math.sign(x.priority-y.priority||Number(!!a.quick)-Number(!!d.quick)||(field.trick?v-u:u-v))
  }
  try{
    let x=best(a,d),y=best(d,a)
    const first=order(x,y)
    if(first){
      x=best(a,d,first>0);y=best(d,a,first<0)
      if(order(x,y)!==first)warnings.add('Ordre variable selon l’attaque')
    }
    return {x,y,outgoing,incoming,first:order(x,y),warnings:[...warnings]}
  }catch(e){return {warnings:[e.message]}}
}

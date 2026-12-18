import sheerForceIds from './eliteSheerForce.json' with {type:'json'}
const sheerForceMoves=new Set(sheerForceIds)
export const manual = ['Opportunist','Teravolt','Mold Breaker','Turboblaze','Dazzling','Queenly Majesty','Armor Tail','Soundproof','Bulletproof','Wonder Guard','Galeforce Wings','Best Offense','Infiltrator','Normalize','Flash Fire','Protosynthesis','Quark Drive','Merciless','Perfectionist','Analytic','Exploit Weakness','Unburden','Slow Start','Tangled Feet','Rivalry','Plus','Minus','Dark Aura','Fairy Aura']
const shieldNames=['Armor Tail','Dazzling','Queenly Majesty','Empress','Royal Decree','Lucha Libre']
const sandNames=['Sand Guard','Sand Fiend','Sepia Lens']
const fighterNames=['Fighting Spirit','Guerilla Fighter','Qigong',"Warrior's Spear"]
const blades=['Mystic Blades',"Blade's Essence",'Sinister Claws']
const specialFlags={...Object.fromEntries(blades.map(n=>[n,'slicing'])),'Mythical Arrows':'arrow','Energy Horns':'horn'}
const bypass=['Mold Breaker','Teravolt','Turboblaze','Blind Rage']
const shields=['Infiltrator','Marine Apex','Duality','King of the Jungle']
const headNames=['Multi-Headed','Hand Barnacles','Hydra','3 > 1']
const extraManual=[...shieldNames,...sandNames,...fighterNames,...Object.keys(specialFlags),...bypass,...shields,...headNames,
 'Aerilate','Steelworker','Stainless Steel','Triage','Avenger','Dreamcatcher','Weather Control','Sighting System','Iron Barrage',
 'Deadeye','Roundhouse','Pretty Princess','Equinox','Ambush','Radiance','Pixie Power','Cosmic Daze','Cosmic Dust','Impulse',
 'Supreme Overlord','Sun Basking','Noise Cancel','Brawling Wyvern','Tera Shell','Last Stand','Rhythmic','Sugar Rush',
 'Elemental Vortex','Blood Stigma','Taekkyeon','JunshiSanda','Soothsayer','Corrupted Mind','Calculative','Elude',
 'Reverberate','Mixed Martial Arts','Strategic Pause','Madness Enhancement','Festivities','Haste Makes Waste','Stonecutter',
 'Soul Harvest','Chestnut Shield','Chestnut Axe','Foggy Eye','Backstreet Boy','Elemental Aegis','Aegis Ward','Power Outage',
 'Overclock','Third-Degree Burn','Rippling Punch','Relentless','Depravity','Desert Spirit','Pyroclastic Flow','Unown Power',
 'Bone Zone','Super Sniper','Overrule','Eternal Flower','Temporal Rupture','Lethargy','Drakelp Head',"Hunter's Mark",
 'Deadly Precision','Flawless Precision','Mach 3','Magus Blades','Teraform Zero']
manual.push(...new Set(extraManual.filter(n=>!manual.includes(n))))
manual.push('Illusion','Telepathy','Delta Stream','Demolitionist','Color Spectrum','Victory Bomb','Ape Shift','Dreamscape','Chuckster','Rat King','Pinnacle Blade')
manual.push("Angel's Wrath",'Mycelium Might','Good As Gold','Gunman','Musical Notes','Parroting')
const fp = x => Math.floor(x*1024)
const mul = (mod,value) => Math.floor((mod*value+512)/1024)
const scale = (value,x) => mul(fp(x),value)
const decimal = x => Number((x/1024).toFixed(4))
const stats = ['atk','def','spe','spa','spd']
export const natures = ('Hardy Lonely Brave Adamant Naughty Bold Docile Relaxed Impish Lax Timid Hasty Serious Jolly Naive Modest Mild Quiet Bashful Rash Calm Gentle Sassy Careful Quirky').split(' ')
export function trainerLevel(party,difficulty,badges) {
  if(!party.length) throw Error('Équipe vide')
  return Math.min(100,Math.max(...party.map(p=>p.level))+(difficulty==='hell' && badges>=3?5:0))
}

const steelBreakers=new Set(['Acid','Sonic Boom','Magnet Bomb','Gigaton Hammer','Hacksaw','Crackle Slam'])
export const variablePower=new Set(['Low Kick','Heat Crash','Electro Ball','Gyro Ball','Beat Up'])
// Conditional on landing hit one. Merge equal damage totals instead of enumerating 16^10 rolls.
function seriesDamage(maxima,forceMinimum,chances){
  const totals=new Map()
  const add=(map,n,p)=>map.set(n,(map.get(n)??0)+p)
  let current=new Map([[0,1]]),fullSeriesMin=0
  for(const [index,max] of maxima.entries()){
    const perHit=new Map(),next=new Map()
    for(let i=0;i<16;i++)add(perHit,Math.max(1,Math.floor(max*(forceMinimum?85:85+i)/100)),1/16)
    fullSeriesMin+=Math.min(...perHit.keys())
    for(const [sum,p] of current)for(const [damage,q] of perHit)add(next,sum+damage,p*q)
    if(chances[index])for(const [sum,p] of next)add(totals,sum,p*chances[index])
    current=next
  }
  const rolls=[...totals.keys()].sort((a,b)=>a-b)
  return {rolls,weights:rolls.map(n=>totals.get(n)),fullSeriesMin}
}
// Fixed hit overrides in the 2.65.5.2b move table.
const fixedHits={'Twineedle':2,'Cross Poison':2,'Double Iron Bash':2,'Double Shock':2,'Rapid River':2,
  'Chiller':3,'Surging Strikes':3,'Sparkling Barrage':3}


export function createEngine(data) {
  const items=new Map((data.items??[]).map(x=>[x.name,x]))
  const chart=data['type-chart'], unlock=data['game-rules'].playerInnateUnlockLevels
  function index(rows) {
    const map=new Map()
    for(const row of rows) {
      map.set(row.key,row)
      map.set(row.id,row)
      map.set(row.name,map.has(row.name)?null:row)
    }
    return key=>{
      const row=map.get(key)
      if(!row) throw Error('Donnée absente ou ambiguë : '+key)
      return row
    }
  }
  const species=index(data.species), ability=index(data.abilities), move=index(data.moves)
  function build(p,o={}) {
    const s=species(p.key), L=p.level, nature=natures.indexOf(p.nature)
    if(nature<0 || !Number.isInteger(L) || L<1 || L>100) throw Error('Nature ou niveau invalide')
    const result={}
    for(const k of ['hp',...stats]) {
      const iv=(p.speedIv0 && k==='spe') || (!p.trainer && o.hell && o.badges>=5)?0:31
      const ev=o.evs===false||(o.difficulty==='easy'&&p.trainer)?0:p.evs?.[k]??0
      const base=Math.floor((2*s.baseStats[k]+iv+Math.floor(ev/4))*L/100)
      const factor=100+10*(Number(stats[Math.floor(nature/5)]===k)-Number(stats[nature%5]===k))
      result[k]=k==='hp'?(s.key==='SPECIES_SHEDINJA'?1:base+L+10):Math.floor((base+5)*factor/100)
    }
    if(p.powerTrick)[result.atk,result.def]=[result.def,result.atk]
    const levels=unlock[o.hell?'hell':o.difficulty??'ace']
    const slots=[p.ability??s.abilityIds[0],...(p.innates??s.innateIds).slice(0,3)]
    const active=[], locked=[]
    slots.forEach((id,i)=>{
      if(!id || id==='-------') return
      const a=ability(id)
      if(i && !p.trainer && L<levels[i-1]) locked.push(a.name)
      else active.unshift({...a,slot:i})
    })
    for(const key of p.extra??[]) active.push({...ability(key),slot:4})
    return {...p,stats:result,hp:Math.min(p.hp??result.hp,result.hp),active,locked,types:p.soaked?['Water']:s.types,canEvolve:s.canEvolve}
  }

  function damage(attacker,defender,name,options={}) {
    const o={...options,hell:options.hell||options.difficulty==='hell'}
    let m={...move(name)}
    // Fickle Beam doubles base power before defense and integer rounding.
    if(m.name==='Fickle Beam'&&o.fickleBoost===undefined){
      const low=damage(attacker,defender,name,{...o,fickleBoost:false})
      if(!low.result.rolls)return low
      const high=damage(attacker,defender,name,{...o,fickleBoost:true})
      const weighted=Array.from({length:10},(_,i)=>i<3?high:low)
        .flatMap(hit=>hit.result.rolls).sort((a,b)=>a-b)
      return {...low,normalMax:low.firstHitMax,firstHitMax:high.firstHitMax,
        powerBoostChance:0.3,result:{...low.result,rolls:weighted}}
    }
    if(m.name==='Fickle Beam'&&o.fickleBoost)m.power*=2
    if(!m.power && m.category!=='status') throw Error('Puissance non calculable : '+name)
    const A=build(attacker,o), defenderBase=build(defender,o)
    let D=defenderBase;const flag=(p,f)=>p.active.some(a=>a.flags?.includes(f))
    const has=(p,n)=>p.active.some(a=>a.name===n)
    for(const p of [A,D]) {
      const other=p===A?D:A
      p.active=p.active.filter(a=>p.shield||p.item==='Ability Shield'||a.flags?.includes('unsuppressable')||
        (!p.gastroAcid && (a.slot || other.gastroAcid || !has(other,'Neutralizing Gas'))))
    }
    const any=(p,list)=>list.find(n=>has(p,n))
    const ignored=any(A,bypass)||(m.type==='Fire'&&has(A,'Third-Degree Burn')?'Third-Degree Burn':m.type==='Rock'&&has(A,'Stonecutter')?'Stonecutter':null)
    if((ignored||m.flags?.includes('ignoresAbility')) && !D.shield && D.item!=='Ability Shield')
      D.active=D.active.filter(a=>!a.flags?.includes('breakable'))
    for(const p of [A,D]) p.types=[...new Set([...p.types,...p.active.map(a=>a.addsType).filter(Boolean)])]
    const prioritySources=[]
    function entryPriority(priority,flags){
      const onEntry=any(A,['On the Prowl','Overwatch'])&&(A.turn??1)===1
      if(onEntry){prioritySources.push(any(A,['On the Prowl','Overwatch']));priority=priority<0?0:priority+1}
      const first=flags.has('bite')?any(A,['Coil Up','Sidewinder']):flags.has('slicing')?any(A,['Cutthroat','Edgelord']):null
      if(first&&!A.priorityUsed){priority++;prioritySources.push(first)}
      return priority
    }
    if(m.category==='status'){
      const tags=new Set(m.flags), applied=[], warnings=[]
      const direct=['BOTH','SELECTED','RANDOM','FOES_AND_ALLY'].includes(m.target)
      const last=has(A,'Mycelium Might')
      if(last)applied.push('Mycelium Might')
      if(has(A,'Gunman')){tags.add('pulse');applied.push('Gunman')}
      if(has(A,'Musical Notes')){tags.add('sound');applied.push('Musical Notes')}
      const blocked=direct&&!last&&has(D,'Good As Gold')
      if(blocked)applied.push('Good As Gold')
      const copy=tags.has('sound')&&has(D,'Parroting')
      if(copy)applied.push('Parroting')
      let priority=m.priority
      for(const a of A.active)for(const r of a.calc?.priority??[]){
        const c=r.if??{}
        if(c.category&&c.category!=='status'||c.ownerFullHp&&A.hp!==A.stats.hp||c.moveType&&!c.moveType.includes(m.type)||c.moveFlag&&!c.moveFlag.some(f=>tags.has(f)))continue
        priority+=r.priority;prioritySources.push(a.name)
      }
      if(has(A,'Triage')&&/^(Restore Hp|Rest|Roost|Synthesis|Moonlight|Morning Sun|Heal Pulse|Shore Up|Strength Sap|Life Dew|Milk Drink|Soft Boiled|Slack Off|Heal Order|Floral Healing|Jungle Healing|Lunar Blessing)$/.test(m.effect)){priority+=3;prioritySources.push('Triage')}
      if(has(A,'Galeforce Wings')&&m.type==='Flying'){priority++;prioritySources.push('Galeforce Wings')}
      if(direct&&has(A,'Opportunist')&&D.hp*2<=D.stats.hp){priority++;prioritySources.push('Opportunist')}
      priority=entryPriority(priority,tags)
      return {status:true,blocked,last,copy,flags:[...tags],applied,warnings,priority,prioritySources}
    }
    const giant=m.name==='Water Shuriken'&&has(A,'Giant Shuriken')
    if(m.name==='Water Shuriken'&&A.key==='SPECIES_GRENINJA_ASH')m.power=20
    else if(giant)m.power=100
    const partyPowers=m.effect==='Beat Up'?(o.allies??[]).filter(p=>!p.dead&&!p.isEgg&&p.hp!==0&&!p.status).map(p=>5+Math.floor(species(p.key).baseStats.atk/10)):null
    if(partyPowers&&!partyPowers.length)throw Error('Beat Up : equipe disponible inconnue')
    if(partyPowers)m.power=partyPowers[0]
    if(m.effect==='Hidden Power'){
      if(!A.hiddenType)throw Error('Type de '+m.name+' inconnu')
      m.type=A.hiddenType
    }
    if(m.name==='Raging Bull'&&A.key.startsWith('SPECIES_TAUROS_PALDEAN_'))m.type=A.types[1]??A.types[0]
    if(m.effect==='Synchronoise')m.type=A.types[1]??A.types[0]
    if(m.effect==='Revelation Dance')m.type=A.types[0]
    const baseActive=D.active
    const flags=new Set(m.flags);if(A.allBone)flags.add('bone')
    if(has(A,'Power Outage')&&A.electricUsed)A.types=A.types.filter(t=>t!=='Electric')
    if(has(A,'Color Spectrum')&&A.currentType)A.types=[A.currentType]
    if(has(D,'Color Spectrum')&&D.currentType)D.types=[D.currentType]
    if(has(A,'Victory Bomb')&&A.fainting&&m.name==='Explosion')m={...m,power:100,type:'Fire'}
    if(has(A,'Ape Shift')&&A.hp<=A.stats.hp/2)A.status=null
    if(has(D,'Ape Shift')&&D.hp<=D.stats.hp/2)D.status=null
    if((has(A,'Teraform Zero')||has(D,'Teraform Zero'))&&o.entry){o.terrain='';o.weather=''}
    const changes=[]
    function change(n,condition,...tags){
      if(has(A,n)&&condition){changes.push(n);tags.forEach(t=>flags.add(t))}
    }
    change('Reverberate',m.type==='Normal','sound')
    change('Mixed Martial Arts',m.type==='Normal','punch','kick')
    change('Brawling Wyvern',m.type==='Dragon','punch')
    change('Taekkyeon',true,'dance')
    change('Chestnut Axe',m.type==='Grass','slicing')
    change('JunshiSanda',flags.has('punch')||flags.has('kick'),'punch','kick')
    change('Rippling Punch',flags.has('punch'),'sound')
    change('Backstreet Boy',flags.has('kick')||flags.has('dance'),'kick','dance')
    change('Festivities',flags.has('dance')||flags.has('sound'),'sound','dance')
    if(A.item==='Punching Glove'&&flags.has('punch'))flags.delete('contact')
    if(sheerForceMoves.has(m.id))flags.add('sheerForce')
    m.flags=[...flags]
    if(has(A,'Temporal Rupture')&&m.name==='Roar of Time'){m.power=100;m.priority=0;changes.push('Temporal Rupture')}
    function evaluate(initialType) {
      D={...defenderBase,active:baseActive}
      let crit=!!o.crit, critStage=o.critStage??0, blocked=false
      const warnings=new Set(), applied=new Set(changes)
      if(ignored)applied.add(ignored)
      if(has(D,'Parroting')&&flags.has('sound')){applied.add('Parroting');warnings.add('Parroting • attaque copiée hors calcul')}
      if(has(A,"Angel's Wrath")&&['Poison Sting','Tackle','String Shot','Harden','Iron Defense','Electroweb','Bug Bite'].includes(m.name))warnings.add('Angel’s Wrath • bonus de puissance inconnu')

      if(has(A,'Victory Bomb')&&A.fainting&&m.name==='Explosion')applied.add('Victory Bomb')
      if(has(A,'Ape Shift')&&A.hp<=A.stats.hp/2){crit=true;applied.add('Ape Shift')}
      if(has(A,'Teraform Zero')&&o.entry)applied.add('Teraform Zero')
      for(const p of [A,D])if(has(p,'Color Spectrum')&&!p.currentType)warnings.add('Color Spectrum • type actuel inconnu')
      for(const p of [A,D])for(const a of p.active){
        if(['Ape Shift','Chuckster','Teraform Zero','Dreamscape','Parroting','Rat King','Temporal Rupture','Victory Bomb','Demolitionist','Soul Harvest'].includes(a.name))warnings.add(a.name+' • effets de tour partiels')
      }
      const warn=a=>warnings.add('Effet non vérifié ou incomplet : '+a.name)
      for(const a of [...A.active,...D.active]) {
        if(!manual.includes(a.name) && (a.versionDrift || ['manual','noCode','newerThanSource'].includes(a.status))
          ) warn(a)
      }
      let type=initialType, effectiveness=1, priority=m.priority, category=m.category
      const slashing=has(A,'Best Offense') && m.flags?.includes('slicing')
      for(const [n,f] of Object.entries(specialFlags))if(has(A,n)&&flags.has(f)){category='special';applied.add(n)}
      if(has(A,'Magus Blades')&&flags.has('slicing')){category='special';applied.add('Magus Blades')}
      if(slashing){category='special';applied.add('Best Offense')}
      function match(cond,p,ctx) {
        const other=p===A?D:A
        return Object.entries(cond).every(([k,v])=>{
          const values=Array.isArray(v)?v:[v]
          const one=x=>values.includes(x)
          switch(k) {
            case 'not': return !match(v,p,ctx)
            case 'anyOf': return v.some(c=>match(c,p,ctx))
            case 'moveType': return one(type)
            case 'moveFlag': return m.flags?.some(one)
            case 'move': return one(m.key.slice(5))
            case 'category': return one(category)
            case 'stat': return one(ctx.stat)||one(ctx.highest)||one(ctx.offense)
            case 'weather': return one(o.weather)
            case 'terrain': return one(o.terrain)
            case 'crit': return crit===v
            case 'ownerFullHp': return (p.hp===p.stats.hp)===v
            case 'ownerHpAtMost': return p.hp*3<=p.stats.hp
            case 'ownerHasType': return p.types.some(one)
            case 'ownerStatus': return one(p.status)
            case 'ownerHasStatus': return Boolean(p.status)===v
            case 'targetHasType': case 'attackerHasType': return other.types.some(one)
            case 'targetFirstTurn': return !!other.firstTurn===v
            case 'attackerMovesBeforeOwner': return (o.attackerFirst??true)===v
            case 'moveTypeChangedByAbility': return (type!==initialType)===v
            case 'movePriorityAbove': return priority>v
            case 'basePowerMax': return m.power<=v
            case 'defenderType': return one(ctx.targetType)
            case 'currentMatchup': return ctx.factor===0 && v==='immune'
            case 'effectiveness': return v==='super'?effectiveness>1:effectiveness<1
            default: throw Error('Condition inconnue : '+k)
          }
        })
      }
      function* rules(p,phase,ctx={}) {
        for(const a of p.active) {
          if(a.versionDrift&&!blades.includes(a.name)&&!['Chestnut Axe','Dual Wield','Blademaster','Molten Blades','Power Edge','Power Fists'].includes(a.name)) continue
          for(const r of a.calc?.[phase]??[]) {
            if(r.appliesTo?.startsWith('ally')&&!['Steely Spirit','Airborne'].includes(a.name)) {warn(a);continue}
            if(ctx.filter && !ctx.filter(r)) continue
            if(match(r.if??{},p,ctx)) yield {a,r}
          }
        }
      }
      const mark=a=>applied.add(a.name)
      if(A.soundCrit&&flags.has('sound'))crit=true
      if(flags.has('alwaysCrits'))crit=true
      if(flags.has('highCrit'))critStage++
      if(A.item==='Leek'&&/^SPECIES_FARFETCHD(_|$)/.test(A.key))critStage++
      const ambush=any(A,['Ambush',"Hunter's Mark"])
      if(ambush&&(A.turn??1)===1){crit=true;applied.add(ambush)}
      if(has(A,'Strategic Pause')&&o.attackerFirst===false){critStage+=2;applied.add('Strategic Pause')}
      const mercy=any(A,['Merciless','Depravity','Relentless'])
      if(mercy&&(['poison','bleed','paralysis'].includes(D.status)||D.stages?.spe<0)){crit=true;applied.add(mercy)}
      if(has(A,'Perfectionist')&&m.power<51){critStage++;if(m.power<26){priority++;prioritySources.push('Perfectionist')}applied.add('Perfectionist')}
      const ballType=m.effect==='Weather Ball'&&({sun:'Fire',rain:'Water',hail:'Ice',sand:'Rock'}[o.weather]||(any(A,['Solar Flare','Chloroplast'])?'Fire':null))
      if(ballType)type=ballType
      for(const {a,r} of rules(A,'moveType')) {type=r.becomes;mark(a);break}
      function moveFactor(t){
        if(m.name==='Struggle')return 1
        if(t==='Steel'&&steelBreakers.has(m.name))return 2
        const base=chart[type]?.[t]??1
        return !base&&m.effect==='Ignore Type Immunity'?1:base
      }
      const raw=D.types.reduce((x,t)=>x*moveFactor(t),1)
      effectiveness=raw
      const precision=raw>1&&any(A,['Deadly Precision','Flawless Precision','Mach 3'])
      if(precision&&!D.shield&&D.item!=='Ability Shield'){D.active=D.active.filter(a=>!a.flags?.includes('breakable'));applied.add(precision)}
      for(const p of [A,D]) for(const {a,r} of rules(p,'crit')) {
        if((r.appliesTo==='owner is the target')!==(p===D)) continue
        if(r.critStage==='never') blocked=true
        else if(r.critStage==='always') critStage=3
        else critStage+=r.critStage
        mark(a)
      }
      blocked=blocked||!!D.noCrit;crit=!blocked&&(crit||critStage>=3)
      effectiveness=1
      if(crit&&has(A,'Overrule')&&!D.shield&&D.item!=='Ability Shield'){D.active=D.active.filter(a=>!a.flags?.includes('breakable'));applied.add('Overrule')}
      const sight=any(A,['Sighting System','Iron Barrage'])
      if(sight&&m.accuracy>0&&m.accuracy<80){priority-=3;applied.add(sight)}
      if(has(A,'Triage')&&(/absorb|drain/i.test(m.effect)||['Leech Life','Dream Eater','Bitter Blade'].includes(m.name))){priority+=3;prioritySources.push('Triage');applied.add('Triage')}
      const critChance=blocked?0:[1/24,1/8,1/2,1][Math.min(3,critStage)]
      if(has(A,'Galeforce Wings')&&type==='Flying'){priority++;prioritySources.push('Galeforce Wings');applied.add('Galeforce Wings')}
      for(const {a,r} of rules(A,'priority')) {priority+=r.priority;prioritySources.push(a.name);mark(a)}
      if(has(A,'Opportunist') && D.hp*2<=D.stats.hp) {priority++;prioritySources.push('Opportunist');applied.add('Opportunist')}
      priority=entryPriority(priority,flags)
      for(const targetType of D.types) {
        let factor=moveFactor(targetType)
        for(const {a,r} of rules(A,'typeMatchup',{targetType,factor})) {factor=r.setMatchup==='super'?2:r.setMatchup;mark(a)}
        if(has(A,'Normalize')&&type==='Normal'&&factor>0&&factor<1){factor=1;applied.add('Normalize')}
        if(has(A,'Corrupted Mind')&&type==='Psychic'&&factor<1){factor=1;applied.add('Corrupted Mind')}
        if(has(A,'Overclock')&&type==='Electric'&&['Ground','Electric'].includes(targetType)){factor=targetType==='Ground'?.5:2;applied.add('Overclock')}
        if(has(A,'Pyroclastic Flow')&&((type==='Fire'&&targetType==='Rock')||(type==='Poison'&&targetType==='Steel'))){factor=2;applied.add('Pyroclastic Flow')}
        if((has(D,'Delta Stream')||has(A,'Delta Stream'))&&targetType==='Flying'&&factor>1){factor=1;applied.add('Delta Stream')}
        if(has(A,"Angel's Wrath")&&m.name==='Poison Sting'&&targetType==='Steel'){factor=2;applied.add("Angel's Wrath")}
        if(type==='Electric'&&targetType==='Ground'&&A.electricGround)factor=2
        effectiveness*=factor
      }
      for(const {a,r} of rules(D,'finalMatchup')) {effectiveness=r.setMatchup;mark(a)}
      for(const {a,r} of rules(D,'absorb')) if(r.absorbs) {effectiveness=0;mark(a)}
      if(type==='Ground' && flag(D,'levitate') && !D.grounded) {
        effectiveness=0;mark(D.active.find(a=>a.flags?.includes('levitate')))
      }
      if(has(A,'Bone Zone')&&flags.has('bone')&&effectiveness<1){effectiveness=effectiveness===0?1:2;applied.add('Bone Zone')}
      if(has(A,'Desert Spirit')&&o.weather==='sand'&&type==='Ground'&&!effectiveness){effectiveness=1;applied.add('Desert Spirit')}
      if(has(A,'Unown Power')&&['Hidden Power','Secret Power'].includes(m.name)){effectiveness=2;applied.add('Unown Power')}
      if(type==='Dark'&&(has(A,'Radiance')||has(D,'Radiance'))){effectiveness=0;applied.add('Radiance')}
      for(const a of D.active){
        if(effectiveness&&((['Tera Shell','Teraform Zero'].includes(a.name)&&D.hp===D.stats.hp)||
          (a.name==='Soothsayer'&&(D.turn??1)<=3)||(a.name==='Foggy Eye'&&type==='Ghost'&&o.weather==='fog')||
          (['Steelworker','Stainless Steel'].includes(a.name)&&D.types.includes('Steel')&&['Dark','Ghost'].includes(type)))){
          effectiveness=.5;mark(a)
        }
        if((a.name==='Wonder Guard'&&effectiveness<=1)||(!A.ignoreSound&&['Noise Cancel','Soundproof'].includes(a.name)&&m.flags?.includes('sound'))||
          (['Chestnut Shield','Bulletproof'].includes(a.name)&&m.flags?.includes('ballistic'))||
          (a.name==='Weather Control'&&(flags.has('weather')||/^(Thunder|Solar Beam|Solar Blade|Hurricane|Blizzard|Silver Wind|Weather Ball|Sheer Cold)$| Pledge$/.test(m.name)))||
          (priority>0&&(shieldNames.includes(a.name)||sandNames.includes(a.name)&&o.weather==='sand'||a.name==='Sun Basking'&&o.weather==='sun'))){
          effectiveness=0;mark(a)
        }
      }
      if(flags.has('weather')&&(has(A,'Delta Stream')||has(D,'Delta Stream'))){effectiveness=0;applied.add('Delta Stream')}
      if(has(D,'Telepathy')&&o.friendlyFire){effectiveness=0;applied.add('Telepathy')}
      if(o.protect&&!flags.has('ignoresProtect')){
        if(has(A,'Pinnacle Blade')&&flags.has('slicing'))applied.add('Pinnacle Blade')
        else if(has(A,'Demolitionist')&&(A.turn??1)===1)applied.add('Demolitionist')
        else effectiveness=0
      }
      if(D.electricImmune&&type==='Electric')effectiveness=0
      if(!effectiveness&&A.ignoreImmune)effectiveness=1
      if(A.noPriority&&priority>0)effectiveness=0
      const speeds=[stat(A,'spe','speed'),stat(D,'spe','speed')]
      if(has(A,'Aerilate')&&type==='Flying'&&A.types.includes('Flying')){speeds[0]=scale(speeds[0],1.1);applied.add('Aerilate')}
      const finish=result=>({result,speeds,flags:m.flags,priority,prioritySources:[...new Set(prioritySources)],critChance,warnings:[...warnings],applied:[...applied]})
      if(!effectiveness) return finish({type,effectiveness,min:0,max:0})
      if(o.hell) effectiveness=effectiveness===4?2.5:effectiveness===2?1.5:effectiveness
      if(m.splitRule==='USE_HIGHEST_OFFENSE'||m.splitRule==='USE_HIGHEST_DAMAGE') {
        const ratio=m.splitRule==='USE_HIGHEST_DAMAGE'?D.stats.def/D.stats.spd:1
        category=A.stats.atk>=A.stats.spa*ratio?'physical':'special'
      }
      if(A.item==='Swirly Glasses')category=category==='physical'?'special':'physical'
      const physical=category==='physical'
      function stat(p,k,phase) {
        const other=p===A?D:A
        const ctx={stat:k,highest:p.stats[k]===Math.max(...stats.map(s=>p.stats[s]))?'highest stat':null,
          offense:['atk','spa'].includes(k)&&p.stats[k]===Math.max(p.stats.atk,p.stats.spa)?'highest of atk/spa':null}
        let value=p.stats[k]
        if(k==='atk'&&p.status==='burn'&&!flag(p,'negatesBurnAtkDrop')||
          k==='spa'&&p.status==='frostbite'&&!flag(p,'negatesFrzSpatkDrop')) value=Math.floor(value/2)
        if(k==='def'&&o.weather==='hail'&&p.types.includes('Ice')||
           k==='spd'&&o.weather==='sand'&&p.types.includes('Rock')) value=scale(value,1.5)
        let ruin=false
        const own=[...rules(p,'stat',ctx)]
        for(const {a,r} of [...own.filter(x=>!x.r.appliesTo||x.r.appliesTo==='every Pokémon on the field'),
          ...rules(other,'stat',{...ctx,filter:r=>r.appliesTo?.startsWith('every')||r.appliesTo==='foe'})]) {
          if(r.nonStacking==='ruin') {
            if(ruin||own.some(x=>x.r.nonStacking==='ruin')) continue
            ruin=true
          }
          value=a.name==='Majestic Bird'?Math.floor(value*r.multiply):scale(value,r.multiply);mark(a)
        }
        let bonus=0
        const resolve=s=>p.stats[typeof s==='string'?s:s[category]]
        if(k!=='spe') for(const source of [A,D]) for(const {a,r} of rules(source,phase,{...ctx,filter:r=>(r.appliesTo==='owner is the target')===(source===D)})) {
          if(r.useStat&&a.name!=='Power Fists') value=resolve(r.useStat)
          if(r.addPercentOfStat&&m.effect!=='Body Press') bonus+=Math.floor(resolve(r.addPercentOfStat)*r.percent/100)
          mark(a)
        }
        if(p===A&&k!=='spe'){
          if(has(A,'Equinox')){value=Math.max(A.stats.atk,A.stats.spa);applied.add('Equinox')}
          if(has(A,'Impulse')&&!flags.has('contact')){value=A.stats.spe;applied.add('Impulse')}
        }
        if(p===D&&k!=='spe'&&has(D,'Elude')&&!flags.has('contact')){value=D.stats.spe;applied.add('Elude')}
        if(has(p,'Demolitionist')&&k==='atk'&&(p.turn??1)===1){value*=2;applied.add('Demolitionist')}
        if(p.allyRatKing&&Object.values(species(p.key).baseStats).reduce((a,b)=>a+b,0)<400){value=scale(value,1.5);applied.add('Rat King')}
        if(has(p,'Supreme Overlord')&&p.fainted&&['atk','spa'].includes(k)){value=scale(value,1+Math.min(p.fainted,5)/10);applied.add('Supreme Overlord')}
        if(has(p,'Soul Harvest')&&o.fainted&&['atk','spa','spd'].includes(k)){value=scale(value,1+o.fainted/20);applied.add('Soul Harvest')}
        if(has(other,'Eternal Flower')&&species(p.key).tags?.includes('mega')){value=scale(value,.8);applied.add('Eternal Flower')}
        if(has(p,'Last Stand')&&['def','spd'].includes(k)){value=scale(value,1+.6*(1-p.hp/p.stats.hp));applied.add('Last Stand')}
        if((slashing||has(A,'Magus Blades')&&flags.has('slicing'))&&p===A&&k==='spa')value+=Math.floor(A.stats.spd/5)
        if(p===D&&has(p,'Tangled Feet')&&(p.confused||p.enraged)){value=p.stats.spe;applied.add('Tangled Feet')}
        const highest=stats.reduce((a,b)=>p.stats[a]>=p.stats[b]?a:b)
        if(k===highest)for(const a of p.active){
          if((a.name==='Protosynthesis'&&(o.weather==='sun'||(!o.menuPreview&&p.item==='Booster Energy')))||
             (a.name==='Quark Drive'&&(o.terrain==='electric'||(!o.menuPreview&&p.item==='Booster Energy')))){
            value=scale(value,k==='spe'?1.5:1.3);mark(a)
          }
        }
        if(has(p,'Slow Start')&&['atk','spa','spe'].includes(k)&&(p.turn??1)<=5){value=scale(value,.5);applied.add('Slow Start')}
        if(k==='spe'&&p.consumed&&any(p,['Unburden','Sugar Rush'])){value*=2;applied.add(any(p,['Unburden','Sugar Rush']))}
        if(p.entryBoost&&k==='atk')value=scale(value,1.5)
        if(p.entryBoost&&k==='spe')value=scale(value,1.2)
        if(p.flower&&o.weather==='sun'&&['spa','spd'].includes(k)){value=scale(value,1.5);applied.add('Flower Gift')}
        if(p===A&&k!=='spe'&&p.useSpeed)value=p.stats.spe
        if(p===A&&k==='spa'&&p.useSpd)value=p.stats.spd
        value+=bonus
        let stage=p.stages?.[k]??0
        if(p.bestUp&&k===(p.stats.atk>=p.stats.spa?'atk':'spa'))stage++
        if(p.doubleStages&&stage>0)stage*=2
        stage=Math.min(6,Math.max(p.noDrops?0:-6,stage,k==='spe'?p.speedFloor??-6:-6))
        if(stage>0&&p===D&&flags.has('ignoresDefenseBoosts')&&['def','spd'].includes(k))stage=0
        if(stage>0&&p.status==='bleed'||crit&&(p===A?stage<0:stage>0)||flag(other,'unaware')) stage=0
        value=Math.floor(value*(2+Math.max(0,stage))/(2+Math.max(0,-stage)))
        if(k==='spe'){
          if(p.status==='paralysis')value=Math.floor(value/2)
          if(p.item==='Choice Scarf')value=scale(value,1.5)
          if(p.tailwind)value*=2
          return value
        }
        if(p===A&&k!=='spe'){
          if(p.item==='Light Ball'){
            if(/^SPECIES_PI(CHU|KACHU)(_|$)/.test(p.key))value*=2
            if(/^SPECIES_RAICHU(_|$)/.test(p.key))value=scale(value,1.5)
          }
          if(p.item==='Thick Club'&&physical&&/^SPECIES_(CUBONE|MAROWAK)(_|$)/.test(p.key))value*=2
          if(p.item==='Deep Sea Tooth'&&!physical&&p.key==='SPECIES_CLAMPERL')value*=2
          if(p.item==='Leek'&&physical&&/^SPECIES_FARFETCHD(_|$)/.test(p.key))value*=2
        }
        if((phase==='attackStat'&&(physical?'Choice Band':'Choice Specs')===A.item) ||
          (phase==='defenseStat'&&({def:'Tactical Vest',spd:'Assault Vest'})[k]===p.item&&p.item) ||
          (phase==='defenseStat'&&k==='spd'&&p.item==='Soul Dew'&&/^SPECIES_LATI(AS|OS)(_|$)/.test(p.key)) ||
          p===D&&(p.eviolite||p.item==='Eviolite')&&p.canEvolve) value=scale(value,1.5)
        return value
      }
      let power=o.impactPower??(ballType?2*m.power:m.power)
      if(m.name==='Dragon Darts'&&has(A,'Parental Bond')){power=Math.floor(power*5/4);applied.add('Parental Bond')}
      const weight=p=>{
        const kg=species(p.key).weightKg
        if(!(kg>0))throw Error('Poids inconnu')
        return Math.max(1,Math.floor(Math.round(kg*10)*(has(p,'Heavy Metal')?2:has(p,'Light Metal')?.5:1)))
      }
      switch(m.effect){
        case 'Low Kick': {
          const w=weight(D)
          power=w>=2000?120:w>=1000?100:w>=500?80:w>=250?60:w>=100?40:20
          break
        }
        case 'Heat Crash': {
          const ratio=weight(A)/weight(D)
          power=ratio>=5?120:ratio>=4?100:ratio>=3?80:ratio>=2?60:40
          break
        }
        case 'Gyro Ball': power=Math.min(150,1+Math.floor(25*speeds[1]/Math.max(1,speeds[0])));break
        case 'Electro Ball': {
          const ratio=speeds[0]/Math.max(1,speeds[1])
          power=ratio>=4?150:ratio>=3?120:ratio>=2?80:ratio>=1?60:40
          break
        }
        case 'Acrobatics': if(!A.item||A.consumed||A.item==='Flying Gem')power=Math.floor(power*1.5);break
        case 'Bolt Beak': if(o.attackerFirst!==false)power*=2;break
        case 'Punishment': power=Math.min(200,60+20*Object.values(D.stages??{}).reduce((n,v)=>n+Math.max(0,v),0));break
      }
      const held=items.get(A.item),berry=items.get(D.item)
      if(m.effect==='Knock Off'&&berry&&!D.consumed&&!['HOLD_EFFECT_MEGA_STONE','HOLD_EFFECT_PRIMAL_ORB','HOLD_EFFECT_MEMORY','HOLD_EFFECT_Z_CRYSTAL'].includes(berry.holdEffect)&&!has(D,'Sticky Hold'))power=scale(power,1.5)
      if(!physical&&A.item==='Soul Dew'&&/^SPECIES_LATI(AS|OS)(_|$)/.test(A.key))power=scale(power,1.5)
      if(held?.type===type&&(held.holdEffect==='HOLD_EFFECT_PLATE'||held.holdEffect==='HOLD_EFFECT_TYPE_POWER'||held.holdEffect==='HOLD_EFFECT_GEMS')&&held.strength)power=scale(power,1+held.strength/100)
      if(held?.strength&&((physical&&held.holdEffect==='HOLD_EFFECT_MUSCLE_BAND')||(!physical&&held.holdEffect==='HOLD_EFFECT_WISE_GLASSES')))power=scale(power,1+held.strength/100)
      if(o.helpingHand) power=scale(power,1.5)
      if(o.charge&&type==='Electric') power*=2
      if(({electric:'Electric',grassy:'Grass',psychic:'Psychic',toxic:'Poison'})[o.terrain]===type && (A.grounded??(!A.types.includes('Flying')&&!flag(A,'levitate')))) power=scale(power,1.3)
      if(A.doubleType===type)power*=2
      if(A.punchKick&&m.flags?.some(f=>['punch','kick'].includes(f)))power=scale(power,1.5)
      const attackStat=m.effect==='Foul Play'?stat(D,'atk','attackStat'):
        stat(A,m.effect==='Body Press'?'def':physical?'atk':'spa','attackStat')
      const exploit=(D.status&&any(A,['Exploit Weakness','Relentless']))||(crit&&any(A,['Deadeye',"Hunter's Mark"]))||(flags.has('kick')&&any(A,['Roundhouse']))
      if(exploit)applied.add(exploit)
      const useSpecialDefense=physical&&((flags.has('punch')&&has(A,'Power Fists'))||(flags.has('kick')&&has(A,'Power Shoes'))||(flags.has('slicing')&&has(A,'Power Edge')))
      const defenseStat=stat(D,useSpecialDefense?'spd':exploit||A.lowest?(D.stats.def<=D.stats.spd?'def':'spd'):m.splitRule==='HITS_DEF'?'def':m.splitRule==='HITS_SPDEF'?'spd':physical?'def':'spd','defenseStat')
      const damageBeforeModifiers=Math.floor(Math.floor((Math.floor(2*A.level/5)+2)*power*attackStat/defenseStat)/50)+2
      let mod=scale(o.spread?768:1024,effectiveness), abilities=1024
      for(const p of [A,D]) {
        if(p===A&&flag(D,'fortKnox')) continue
        for(const {a,r} of rules(p,p===A?'damageDealt':'damageTaken')) {
          if(!Number.isFinite(r.multiply)||r.appliesTo==='foe') {warn(a);continue}
          abilities=scale(abilities,r.multiply);mark(a)
        }
      }
      function boost(name,x){abilities=scale(abilities,x);applied.add(name)}
      if(!flag(D,'fortKnox')){
        if(flags.has('kick')&&has(A,'Power Shoes'))boost('Power Shoes',1.3)
        const flash=any(A,['Flash Fire','Elemental Vortex'])
        if(flash&&A.flashFire&&type==='Fire')boost(flash,1.5)
        if(has(A,'Illusion')&&!A.hit&&!o.menuPreview)boost('Illusion',1.3)
        if(has(A,'Dreamscape')){boost('Dreamscape',1.2);if(!o.menuPreview||D.status==='sleep'||A.status==='sleep')boost('Dreamscape',2)}
        if(has(A,'Color Spectrum')&&A.currentType===type)boost('Color Spectrum',1.2)
        if(has(A,'Dreamcatcher')&&D.status==='sleep')boost('Dreamcatcher',2)
        if(has(A,'Avenger')&&A.allyLost)boost('Avenger',1.5)
        if(has(A,'Lethargy'))boost('Lethargy',Math.max(1,6-(A.turn??1))/5)
        if(has(A,'Pretty Princess')&&Object.values(D.stages??{}).some(v=>v<0))boost('Pretty Princess',1.5)
        if(has(A,'Calculative')&&effectiveness>1)boost('Calculative',1.35)
        if(has(A,'Relentless')&&D.status)boost('Relentless',1.25)
        if(has(A,'Super Sniper')&&crit)boost('Super Sniper',1.5)
        if(has(A,'Super Sniper')&&D.switching)boost('Super Sniper',.5)
        if(has(A,'Power Outage')&&type==='Electric'&&!A.electricUsed)boost('Power Outage',2)
        if(has(A,'Rhythmic')&&A.repeats)boost('Rhythmic',1+A.repeats/10)
        if(has(A,'Blood Stigma')&&D.status==='bleed')boost('Blood Stigma',2)
        const cosmic=any(A,['Cosmic Daze','Cosmic Dust'])
        if(cosmic&&(D.confused||D.enraged))boost(cosmic,2)
        const late=any(A,['Analytic','Calculative','Strategic Pause','Haste Makes Waste'])
        if(late&&o.attackerFirst===false)boost(late,1.3)
        if(any(A,['Rivalry','Empress'])&&A.gender&&A.gender===D.gender)boost(any(A,['Rivalry','Empress']),1.25)
        for(const n of ['Plus','Minus'])if(has(A,n)&&A.allyPlusMinus)boost(n,2)
      }
      if(any(D,['Rivalry','Empress'])&&A.gender&&D.gender&&A.gender!==D.gender)boost(any(D,['Rivalry','Empress']),.75)
      if(has(D,'Elemental Aegis')&&['Fire','Electric','Water'].includes(type))boost('Elemental Aegis',.5)
      if(has(D,'Aegis Ward')&&['Dark','Ghost','Psychic'].includes(type))boost('Aegis Ward',.5)
      if(has(D,'Chuckster')&&flags.has('contact')&&!D.hit)boost('Chuckster',.5)
      if(has(D,'Madness Enhancement')&&(D.enraged||o.weather==='fog'))boost('Madness Enhancement',.8)
      if(has(D,'Drakelp Head')&&!D.hit)boost('Drakelp Head',.65)
      const aura=type==='Dark'?'Dark Aura':type==='Fairy'?(has(A,'Pixie Power')||has(D,'Pixie Power')?'Pixie Power':'Fairy Aura'):null
      if(aura&&(has(A,aura)||has(D,aura)))boost(aura,flag(A,'auraBreak')||flag(D,'auraBreak')?.75:1.33)
      mod=mul(mod,abilities)
      let base=damageBeforeModifiers
      if(crit) base=scale(base,1.5)
      if(o.hell) {
        base=scale(base,0.75)
        if(o.badges>=2&&!A.trainer) base=scale(base,0.9)
      }
      if(o.slider!=null) base=scale(base,o.slider)
      const boosted={rain:'Water',sun:'Fire'}[o.weather], weakened={rain:'Fire',sun:'Water'}[o.weather]
      if(type===boosted) base=scale(base,o.permanent?1.2:1.5)
      if(type===weakened){
        if(has(A,'Catastrophe')){base=scale(base,o.permanent?1.2:1.5);applied.add('Catastrophe')}
        else base=scale(base,0.5)
      }
      if(effectiveness>1&&['Collision Course','Electro Drift'].includes(m.name))mod=scale(mod,4/3)
      if(D.halfSuper&&effectiveness>1)mod=scale(mod,.5)
      if(o.weather==='fog'&&D.types.includes('Ghost')) base=scale(base,0.8)
      let stab=m.name==='Present'||m.name!=='Struggle'&&(A.types.includes(type)||A.active.some(a=>a.flags?.includes('omniStab')&&(!o.menuPreview||!['Protean','Libero','RKS System'].includes(a.name))))
      for(const {a,r} of rules(A,'stab')) {stab=r.stab;mark(a)}
      if(stab) mod=scale(mod,flag(A,'adaptability')?2:1.5)
      const infiltrate=any(A,shields)||(has(A,'Demolitionist')&&(A.turn??1)===1&&'Demolitionist')||(type==='Fighting'&&A.types.includes('Fighting')&&any(A,fighterNames))
      if(infiltrate&&(o.screen||o.reflect||o.lightScreen))applied.add(infiltrate)
      if(!crit&&!infiltrate&&(o.screen||(physical?o.reflect:o.lightScreen))) mod=scale(mod,o.double?0.66:0.5)
      if(A.noItemBonus&&!A.item)mod=scale(mod,1.5)
      if(o.friendGuard) mod=scale(mod,0.75)
      mod=scale(mod,o.item??(A.item==='Life Orb'?1.3:(A.belt||A.item==='Expert Belt')&&effectiveness>1?1.2:1))
      if(A.item==='Punching Glove'&&flags.has('punch'))mod=scale(mod,1.1)
      if(o.berry||berry?.holdEffect==='HOLD_EFFECT_RESIST_BERRY'&&berry.type===type&&(effectiveness>1||type==='Normal')&&!flag(A,'unnerve'))mod=scale(mod,flag(D,'ripen')?.25:.5)
      const max=Math.max(1,mul(mod,base))
      if(!Number.isFinite(max)) throw Error('Calcul incomplet pour '+name)
      const heads=any(A,headNames)
      // Ten Hits has its own hit counter, separate from extra-hit abilities.
      const needsPreview=any(A,['Protean','Libero','RKS System','Dreamscape','Illusion'])||A.item==='Booster Energy'||D.item==='Booster Energy'
      const forceMinimum=has(D,'Bad Luck')||has(D,'Bad Omen')
      const fixed=fixedHits[m.name]??(m.effect==='Double Hit'?2:0)
      const triple=m.effect==='Triple Kick',ten=m.effect==='Ten Hits'
      const variable=m.effect==='Multi Hit'&&!giant
      if(!o.impactPower&&(fixed||triple||ten||variable||partyPowers)){
        const link=A.active.find(a=>a.flags?.includes('skillLink'))
        const guard=has(A,'No Guard')||has(D,'No Guard')
        const item=A.consumed?null:items.get(A.item)
        let accuracy=m.accuracy
        if(has(A,'Compound Eyes')){accuracy=Math.floor(accuracy*1.3);applied.add('Compound Eyes')}
        if(item?.holdEffect==='HOLD_EFFECT_WIDE_LENS')accuracy=Math.floor(accuracy*(100+item.strength)/100)
        if(has(A,'Parental Bond'))warnings.add('Parental Bond : aucun coup en plus sur '+m.name)
        if(link)mark(link)
        if(guard)applied.add('No Guard')
        const continuation=link||guard||any(A,['Sighting System','Iron Barrage'])||item?.holdEffect==='HOLD_EFFECT_LOADED_DICE'?1:Math.min(1,accuracy/100)
        const ash=m.name==='Water Shuriken'&&has(A,'Battle Bond')&&A.key==='SPECIES_GRENINJA_ASH'
        const hitCount=partyPowers?.length??(fixed||(ten?10:triple||ash?3:5))
        let chances=Array(hitCount).fill(0)
        chances[hitCount-1]=1
        if(variable&&!ash&&!link)chances=item?.holdEffect==='HOLD_EFFECT_LOADED_DICE'?[0,0,0,.5,.5]:[0,1/3,1/3,1/6,1/6]
        if(ten||triple)chances=chances.map((_,i)=>continuation**i*(i===hitCount-1?1:1-continuation))
        const maxima=chances.map((_,i)=>i&&(triple||partyPowers)?
          damage(attacker,defender,name,{...o,impactPower:partyPowers?.[i]??m.power*(i+1)}).firstHitMax:max)
        const distribution=seriesDamage(maxima,forceMinimum,chances)
        warnings.add(m.name+' : estimation si le premier coup touche, sans effets entre impacts')
        return {needsPreview,forceMinimum,firstHitMax:max,hitCount,minHits:chances.findIndex(p=>p>0)+1,continuation,
          ...finish({moveType:type,effectiveness,attackStat,defenseStat,damageBeforeModifiers,stab,
            abilityMultiplier:decimal(abilities),finalMultiplier:decimal(mod),abilitiesApplied:[...applied],
            ...distribution,defenderHp:D.stats.hp})}
      }
      let hits=[max]
      for(const {a,r} of rules(A,'extraHits')){
        if(flag(D,'fortKnox')&&!a.flags?.includes('resistsFortKnox'))continue
        const ratios={hyper_aggressive:[1,.25],primal_maw:[1,.4],dual_wield:[.7,.7],ice_cold_hunter:[1,1],familia_bond:[1,.5]}[r.extraHits]
        if(!ratios){warn(a);continue}
        hits=ratios.map(x=>Math.max(1,scale(max,x)));mark(a);break
      }
      if(heads){
        if(A.heads===2||A.heads===3){
          hits=A.heads===2?[max,scale(max,.25)]:[max,scale(max,.2),scale(max,.15)]
          applied.add(heads)
        }else warnings.add(heads+' • préciser le nombre de têtes')
      }
      if(has(A,'Magus Blades')&&flags.has('slicing'))hits=[max,scale(max,.6)]
      let rolls=[0]
      for(const hit of hits)rolls=rolls.flatMap(sum=>Array.from({length:16},(_,i)=>sum+Math.max(1,Math.floor(hit*(forceMinimum?85:85+i)/100))))
      if(hits.length>1){rolls.sort((a,b)=>a-b);warnings.add('Coups multiples • effets entre impacts non simulés')}
      // The menu runs before type changes and activation of held Booster Energy.
      return {needsPreview,forceMinimum,firstHitMax:max,hitCount:hits.length,...finish({moveType:type,effectiveness,attackStat,defenseStat,damageBeforeModifiers,stab,
        abilityMultiplier:decimal(abilities),finalMultiplier:decimal(mod),abilitiesApplied:[...applied],rolls,defenderHp:D.stats.hp})}
    }
    const best=x=>x.result.rolls?.at(-1)??0
    const first=evaluate(m.type)
    if(!m.type2) return first
    const second=evaluate(m.type2)
    return best(second)>best(first)?second:first
  }
  return {damage,build,trainerLevel,lookupMove:move}
}

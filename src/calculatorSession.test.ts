import {it,expect} from 'vitest';
import {asBoss,bosses,buildPokemon} from './engine';
import {fighter,calculateLines} from './duel';
import {emptyState,alive,declareDead,mergeRoster,type Mon,type Roster} from './model';
import {readSave} from './parser';
import {fixture} from './testFixture';
import {newCalculatorSession,reconcileCalculatorSession,restoreCalculatorSession,calculatorBoard,patchCalculatorSession,selectCalculatorAlly,selectCalculatorEnemy,resetCalculatorSlot,calculatorInitialField,type CalculatorContext} from './calculatorSession';
const mon=(id='a',species='Bulbasaur'):Mon=>({...asBoss({species,nature:'Hardy',ability:species==='Bulbasaur'?'Overgrow':'Blaze',item:'',moves:['Tackle'],level:'15'},15),id,pid:100,otid:7,speciesId:species==='Bulbasaur'?1:4,location:'Équipe · 1',currentHP:35});
const ctx=(patch:Partial<CalculatorContext>={}):CalculatorContext=>({player:'A',mons:[mon(),mon('b','Charmander')],boss:bosses.find(b=>b.pokemon.length>2)!,index:0,highest:15,saveRevision:'first',...patch});
const roundTrip=(s:unknown,c=ctx())=>restoreCalculatorSession(JSON.parse(JSON.stringify(s)),c);
it.each([
 ['niveau',{level:22}],['attaques',{moves:['Vine Whip','Tackle']}],['talent',{ability:'Chlorophyll'}],['objet',{item:'Leftovers'}],['nature',{nature:'Modest'}],['forme et évolution',{species:'Ivysaur',speciesId:2,level:25}],['IV',{ivs:{hp:0,atk:2,def:4,spa:6,spd:8,spe:10}}],['EV',{evs:{hp:8,atk:0,def:0,spa:0,spd:0,spe:0}}],['statistiques',{stats:{hp:65,atk:30,def:30,spa:40,spd:40,spe:25}}],
] as const)('rebase les données importées : %s',(_label,update)=>{
 const c=ctx(),s=newCalculatorSession(c),nextMon={...c.mons[0],...update} as Mon,next={...c,mons:[nextMon,c.mons[1]],saveRevision:'second'};
 const actual=reconcileCalculatorSession(s,next);expect(calculatorBoard(actual).left!.mon).toEqual(nextMon);expect(actual.leftKey).toBe('a');expect(calculatorBoard(roundTrip(actual,next)).left!.mon).toEqual(nextMon);
});
it('utilise les valeurs canoniques même si la révision est absente ou identique',()=>{
 const c=ctx(),s=newCalculatorSession(c),next={...c,mons:[{...c.mons[0],level:28},c.mons[1]]};expect(calculatorBoard(reconcileCalculatorSession(s,next)).left!.mon.level).toBe(28);
});
it('sépare les individus de même espèce et conserve leur identité après évolution',()=>{
 const c=ctx({mons:[mon('a'),mon('b')]}),s=selectCalculatorAlly(newCalculatorSession(c),c.mons[1]);const next={...c,mons:[c.mons[0],{...c.mons[1],species:'Ivysaur',speciesId:2}],saveRevision:'evolution'};
 expect(calculatorBoard(reconcileCalculatorSession(s,next)).left!.mon).toMatchObject({id:'b',species:'Ivysaur'});
});
it.each(['suppression','mort'])('remplace une sélection après %s sans changer le terrain',reason=>{
 const c=ctx(),initial=newCalculatorSession(c),field={...initial.field,weather:'Rain'};let s=patchCalculatorSession(initial,{field});
 const r={...readSave(fixture().buffer),mons:c.mons};const state=mergeRoster(emptyState(),'A',r);const mons=reason==='mort'?alive(declareDead(state,'A','a',false),'A'):[c.mons[1]];
 s=reconcileCalculatorSession(s,{...c,mons});expect(s.leftKey).toBe('b');expect(s.field).toEqual(field);expect(s.messages.join(' ')).toContain('mort');expect(s.allies.a).toBeUndefined();
});
it('ne ressuscite pas un Pokémon absent et laisse une sélection effacée vide',()=>{
 const c=ctx(),s=newCalculatorSession(c);expect(reconcileCalculatorSession(s,{...c,mons:[]}).leftKey).toBeNull();expect(reconcileCalculatorSession(patchCalculatorSession(s,{left:null}),c).leftKey).toBeNull();
});
it('réinitialise les essais manuels et les conditions depuis le nouvel import',()=>{
 const c=ctx();let s=newCalculatorSession(c),f=calculatorBoard(s).left!;s=patchCalculatorSession(s,{left:{...f,mon:{...f.mon,item:'Choice Band'},hp:10,status:'brn',boosts:{atk:3},itemUsed:true}});
 const next={...c,saveRevision:'second',mons:[{...c.mons[0],item:'Leftovers',moves:['Vine Whip'],currentHP:28},c.mons[1]]};s=reconcileCalculatorSession(s,next);
 expect(s.allies.a.source.item).toBe('Leftovers');expect(s.allies.a.overrides).toEqual({});expect(s.allies.a.conflicts).toEqual([]);expect(calculatorBoard(s).left).toMatchObject({hp:buildPokemon(next.mons[0]).maxHP(),status:'',boosts:{},itemUsed:false,mon:{item:'Leftovers',moves:['Vine Whip']}});
 s=roundTrip(s,next);expect(s.allies.a.conflicts).toEqual([]);s=resetCalculatorSlot(s,'left');expect(calculatorBoard(s).left!.mon.item).toBe('Leftovers');expect(s.allies.a.overrides).toEqual({});
});
it('une surcharge devenue égale au nouvel import cesse d’être une surcharge',()=>{
 const c=ctx();let s=newCalculatorSession(c),f=calculatorBoard(s).left!;s=patchCalculatorSession(s,{left:{...f,mon:{...f.mon,level:20}}});s=reconcileCalculatorSession(s,{...c,mons:[{...c.mons[0],level:20},c.mons[1]]});expect(s.allies.a.overrides).toEqual({});
});
it('préserve les Pokémon hors collection indépendamment de la sauvegarde',()=>{
 const c=ctx(),free={...mon('free','Charmander'),location:'Simulation libre'};let s=selectCalculatorAlly(newCalculatorSession(c),free,'free');s=reconcileCalculatorSession(s,{...c,saveRevision:'new',mons:[]});expect(calculatorBoard(roundTrip(s,{...c,mons:[],saveRevision:'new'})).left!.mon.id).toBe('free');
});
it('sépare strictement les données des deux joueurs, même à identifiant Pokémon identique',()=>{
 const a=ctx(),b=ctx({player:'B',mons:[{...mon(),level:40,item:'Leftovers'}]});const sa=newCalculatorSession(a),sb=newCalculatorSession(b);expect(calculatorBoard(roundTrip(sa,b)).left!.mon.level).toBe(40);expect(calculatorBoard(roundTrip(sb,a)).left!.mon.level).toBe(15);
});
it('préserve météo, terrain, effets globaux et effets des deux camps lors des sélections',()=>{
 const c=ctx();let s=newCalculatorSession(c);const field={...s.field,weather:'Rain',terrain:'Grassy',trickRoom:true,isGravity:true,attackerSide:{isSR:true,spikes:3,toxicSpikes:2,isStickyWeb:true,isReflect:true,isLightScreen:true,isAuroraVeil:true,isTailwind:true},defenderSide:{isSR:true,spikes:2,toxicSpikes:1,isStickyWeb:true,isReflect:true,isLightScreen:true,isAuroraVeil:true,isTailwind:true}};
 s=patchCalculatorSession(s,{field});s=selectCalculatorEnemy(s,c,1);s=selectCalculatorAlly(s,c.mons[1]);expect(s.field).toEqual(field);expect(roundTrip(s,c).field).toEqual(field);
});
it('ne transfère ni PV, ni statut, ni boosts, et retrouve les réglages de chaque individu',()=>{
 const c=ctx();let s=newCalculatorSession(c),f=calculatorBoard(s).left!,enemy=calculatorBoard(s).right;
 s=patchCalculatorSession(s,{left:{...f,hp:10,status:'par',boosts:{spe:3},types:['Water'],abilityOn:false,itemUsed:true},right:{...enemy,hp:5,status:'brn',boosts:{atk:2}}});
 s=selectCalculatorAlly(s,c.mons[1]);s=selectCalculatorEnemy(s,c,1);expect(calculatorBoard(s).left).toMatchObject({hp:buildPokemon(c.mons[1]).maxHP(),status:'',boosts:{},types:[],itemUsed:false});expect(calculatorBoard(s).right.status).toBe('');expect(calculatorBoard(s).right.boosts).toEqual({});
 s=selectCalculatorAlly(s,c.mons[0]);s=selectCalculatorEnemy(s,c,0);expect(calculatorBoard(s).left).toMatchObject({hp:10,status:'par',boosts:{spe:3},types:['Water'],itemUsed:true});expect(calculatorBoard(s).right).toMatchObject({hp:5,status:'brn',boosts:{atk:2}});expect(calculatorBoard(roundTrip(s,c))).toEqual(calculatorBoard(s));
});
it('une nouvelle entrée explicite remet seulement les effets de présence à zéro',()=>{
 const c=ctx();let s=newCalculatorSession(c),f=calculatorBoard(s).left!;s=patchCalculatorSession(s,{left:{...f,hp:10,status:'par',boosts:{atk:4},types:['Water'],itemUsed:true,entryApplied:true}});s=resetCalculatorSlot(s,'left',true);expect(calculatorBoard(s).left).toMatchObject({hp:10,status:'par',boosts:{},types:[],itemUsed:true,entryApplied:false});
});
it('réinitialise les effets pour un nouveau boss et applique ses conditions initiales',()=>{
 const c=ctx();let s=newCalculatorSession(c);s=patchCalculatorSession(s,{field:{...s.field,weather:'Sun',attackerSide:{isSR:true}}});const next={...c,boss:{...c.boss,id:'new-boss',battleEffect:'Doubles; Rain; Electric Terrain; Trick Room'}};s=reconcileCalculatorSession(s,next);expect(s.field).toMatchObject({weather:'Rain',terrain:'Electric',gameType:'Doubles',trickRoom:true,attackerSide:{},defenderSide:{}});expect(s.allies.a.value.boosts).toEqual({});
});
it('la consultation ne déclenche pas une nouvelle météo et ne double pas Intimidation',()=>{
 const c=ctx({boss:{...ctx().boss,pokemon:[{species:'Gyarados',level:'15',moves:['Tackle'],nature:'Hardy',item:'',ability:'Intimidate'},{species:'Pelipper',level:'15',moves:['Tackle'],nature:'Hardy',item:'',ability:'Drizzle'}]}});let s=newCalculatorSession(c);s=patchCalculatorSession(s,{field:{...s.field,weather:'Sun'}});const f=calculatorBoard(s).left!,r=calculatorBoard(s).right,range=calculateLines(r,f,s.field).lines[0].max;s=selectCalculatorEnemy(s,c,1);expect(s.field.weather).toBe('Sun');s=selectCalculatorEnemy(s,c,0);expect(calculateLines(calculatorBoard(s).right,calculatorBoard(s).left!,s.field).lines[0].max).toBe(range);expect(calculatorBoard(s).left!.boosts).toEqual({});
});
it('migre le v1 en conservant le terrain mais pas une copie Pokémon périmée',()=>{
 const c=ctx(),old={bossId:c.boss.id,index:1,seedIndex:0,saveRevision:'old',left:fighter({...c.mons[0],level:90,item:'Choice Band'}),right:fighter(asBoss(c.boss.pokemon[1],15)),field:{weather:'Rain',attackerSide:{isSR:true},defenderSide:{isTailwind:true}}};const s=roundTrip(old,c);expect(s.version).toBe(2);expect(s.field).toEqual(old.field);expect(calculatorBoard(s).left!.mon.level).toBe(15);expect(s.messages.join(' ')).toContain('migré');
});
it.each(['hp','boost','ivs','weather'])('rejette explicitement un brouillon corrompu : %s',property=>{
 const c=ctx(),s=newCalculatorSession(c);if(property==='hp')s.allies.a.value.hp=NaN;if(property==='boost')s.allies.a.value.boosts.atk=99;if(property==='ivs')s.allies.a.source.ivs.atk=99;if(property==='weather')s.field.weather='Impossible';expect(()=>roundTrip(s,c)).toThrow();
});
it('la réconciliation sans changement est stable et ne provoque pas de boucle React',()=>{
 const c=ctx(),s=newCalculatorSession(c);expect(reconcileCalculatorSession(s,c)).toBe(s);expect(reconcileCalculatorSession(s,{...c,mons:[...c.mons]})).toBe(s);
});

it('Vampigraine, Abri et Coup de Main suivent le Pokémon, pas son camp',()=>{
 const c=ctx();let s=newCalculatorSession(c),board=calculatorBoard(s);s=patchCalculatorSession(s,{field:{...board.field,attackerSide:{...board.field.attackerSide,isSeeded:true,isProtected:true,isHelpingHand:true}}});
 expect(s.field.attackerSide.isSeeded).toBeUndefined();s=selectCalculatorAlly(s,c.mons[1]);expect(calculatorBoard(s).field.attackerSide.isSeeded).toBeUndefined();s=selectCalculatorAlly(s,c.mons[0]);expect(calculatorBoard(s).field.attackerSide).toMatchObject({isSeeded:true,isProtected:true,isHelpingHand:true});
 s=patchCalculatorSession(s,{field:calculatorInitialField(c.boss,c.mons[0])});expect(calculatorBoard(s).field.attackerSide.isSeeded).toBe(true);s=resetCalculatorSlot(s,'left',true);expect(calculatorBoard(s).field.attackerSide.isSeeded).toBeUndefined();
});
it('écarte un Pokémon au build invalide avec un message et choisit un autre vivant',()=>{
 const c=ctx({mons:[{...mon(),item:'Invalid item'},mon('b','Charmander')]});const s=newCalculatorSession(c);expect(s.leftKey).toBe('b');expect(s.messages.join(' ')).toContain('Objet non reconnu');
});

it('une ouverture explicite depuis les boss sélectionne le matchup demandé une seule fois',()=>{
 const c=ctx();let s=newCalculatorSession(c);s=patchCalculatorSession(s,{field:{...s.field,weather:'Rain'}});const request={...c,index:1,allyId:'b',selectionRequest:'open-1'};s=reconcileCalculatorSession(s,request);expect(s.index).toBe(1);expect(s.leftKey).toBe('b');expect(s.field.weather).toBe('Rain');s=selectCalculatorEnemy(s,c,2);expect(reconcileCalculatorSession(s,request).index).toBe(2);expect(roundTrip(s,request).index).toBe(2);
});

it('conserve l’équipe de comparaison par joueur et retire les Pokémon devenus indisponibles',()=>{
 const c=ctx();let s=patchCalculatorSession(newCalculatorSession(c),{readinessIds:['b','a','','','','']});expect(roundTrip(s,c).readinessIds).toEqual(['b','a','','','','']);s=reconcileCalculatorSession(s,{...c,mons:[c.mons[0]]});expect(s.readinessIds).toEqual(['','a','','','','']);expect(roundTrip(s,{...c,player:'B'}).readinessIds).toBeUndefined();
});

it('conserve l’équipe de comparaison en changeant de boss sans conserver son terrain',()=>{const c=ctx();let s=patchCalculatorSession(newCalculatorSession(c),{readinessIds:['b','a','','','',''],field:{weather:'Rain',attackerSide:{isSR:true},defenderSide:{}}});const next={...c,boss:{...c.boss,id:'another-boss',battleEffect:''}};expect(roundTrip(s,next).readinessIds).toEqual(['b','a','','','','']);expect(roundTrip(s,next).field.attackerSide).toEqual({});});

it('actualise les attaques importées même si un ancien essai manuel existe, sur tous les membres Readiness',()=>{
 const c=ctx();let s=newCalculatorSession(c);s=selectCalculatorAlly(s,c.mons[1]);let f=calculatorBoard(s).left!;s=patchCalculatorSession(s,{left:{...f,mon:{...f.mon,moves:['Scratch'],item:'Leftovers'}}});s=selectCalculatorAlly(s,c.mons[0]);f=calculatorBoard(s).left!;s=patchCalculatorSession(s,{left:{...f,mon:{...f.mon,moves:['Growl']}}});s=patchCalculatorSession(s,{readinessIds:['b','a','','','','']});
 const next={...c,saveRevision:'second',mons:c.mons.map(m=>({...m,moves:['Vine Whip']}))};s=reconcileCalculatorSession(s,next);
 for(const id of ['a','b']){expect(s.allies[id].value.mon.moves).toEqual(['Vine Whip']);expect(s.allies[id].overrides.moves).toBeUndefined();}expect(s.allies.b.overrides.item).toBeUndefined();expect(s.readinessIds).toEqual(['a','b','','','','']);expect(roundTrip(s,next).allies.b.value.mon.moves).toEqual(['Vine Whip']);
});
it('répare un ancien conflit d’attaques sauvegardé sans réimport et préserve les essais sans changement de save',()=>{
 const c=ctx();let s=newCalculatorSession(c),f=calculatorBoard(s).left!;s=patchCalculatorSession(s,{left:{...f,mon:{...f.mon,moves:['Growl']}}});expect(reconcileCalculatorSession(s,c).allies.a.value.mon.moves).toEqual(['Growl']);
 s.allies.a.conflicts=['moves'];s.allies.a.source.moves=['Vine Whip'];const next={...c,mons:[{...c.mons[0],moves:['Vine Whip']},c.mons[1]]};expect(reconcileCalculatorSession(s,next).allies.a.value.mon.moves).toEqual(['Vine Whip']);
});

it('reconstruit la composition et l’ordre réels après import, même après des swaps PC',()=>{const pc={...mon('pc','Charmander'),location:'Boîte 1 · 1'};const c=ctx({mons:[mon(),mon('b','Charmander'),pc]});let s=patchCalculatorSession(newCalculatorSession(c),{readinessIds:['pc','a','b','','','']});const next={...c,saveRevision:'updated',mons:[{...c.mons[1],location:'Équipe · 1'},{...c.mons[0],location:'Boîte 1 · 2'},{...pc,location:'Équipe · 2',moves:['Ember'],level:22}]};s=reconcileCalculatorSession(s,next);expect(s.readinessIds).toEqual(['b','pc','','','','']);expect(roundTrip(s,next).readinessIds).toEqual(['b','pc','','','','']);expect(s.field).toEqual(newCalculatorSession(c).field);});
it('utilise les nouvelles données complètes au réimport sans conserver un build manuel',()=>{const c=ctx();let s=newCalculatorSession(c),f=calculatorBoard(s).left!;s=patchCalculatorSession(s,{left:{...f,mon:{...f.mon,level:40,nature:'Adamant',ability:'Chlorophyll',item:'Leftovers',moves:['Growl']}}});const fresh={...c.mons[0],level:22,nature:'Modest',ability:'Overgrow',item:'Oran Berry',moves:['Vine Whip']};const next={...c,mons:[fresh,c.mons[1]],saveRevision:'second'};s=reconcileCalculatorSession(s,next);expect(calculatorBoard(s).left!.mon).toEqual(fresh);expect(s.allies.a.overrides).toEqual({});expect(s.messages.join(' ')).toContain('réinitialis');});

it('ne réutilise pas une ancienne équipe personnalisée si l’import et le boss changent ensemble',()=>{const c=ctx(),s=patchCalculatorSession(newCalculatorSession(c),{readinessIds:['b','a','','','','']});const next={...c,saveRevision:'second',boss:{...c.boss,id:'new-boss'}};expect(roundTrip(s,next).readinessIds).toBeUndefined();});

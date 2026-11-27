import {describe,it,expect} from 'vitest';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {asBoss,bosses} from './engine';
import {fighter,calculateLines,type DuelField} from './duel';
import {readinessRows} from './readinessMatrix';
import {BattleReadiness,ReadinessTargetCard} from './BattleReadiness';
const field:DuelField={attackerSide:{},defenderSide:{}};
const mon=(species='Snorlax',ability='Immunity',moves=['Body Slam','Rest'])=>fighter(asBoss({species,ability,moves,item:'',nature:'Hardy',level:'50'},50));
describe('Battle Readiness : une attaque et six cibles',()=>{
 it('garde les six cibles sur chaque ligne et utilise les vrais dégâts du calculateur',()=>{
  const a=mon(),targets=Array.from({length:6},()=>mon());
  const rows=readinessRows([a],targets,field);
  expect(rows.map(r=>r.move)).toEqual(['Body Slam','Rest']);
  for(const row of rows)expect(row.cells).toHaveLength(6);
  for(let i=0;i<6;i++)expect(rows[0].cells[i]).toEqual(calculateLines(a,targets[i],field).lines[0]);
  expect(rows[1].cells.every(c=>c?.status)).toBe(true);
 });
 it('inverse les écrans correctement pour les attaques adverses',()=>{
  const team=Array.from({length:6},()=>mon()),enemy=mon();
  const screens:DuelField={attackerSide:{isReflect:true},defenderSide:{}};
  const row=readinessRows(team,[enemy],screens,true)[0];
  expect(row.cells).toHaveLength(6);
  expect(row.cells[0]).toEqual(calculateLines(enemy,team[0],screens,true).lines[0]);
  expect(row.cells[0]!.max).toBeLessThan(readinessRows(team,[enemy],field,true)[0].cells[0]!.max);
 });
 it('préserve les emplacements vides, les attaques légales et les erreurs explicites',()=>{
  const a=mon('Garchomp','Sand Veil',['Earthquake','']),b=mon('Weezing','Levitate');
  const rows=readinessRows([a],[b,null],field);
  expect(rows).toHaveLength(1);expect(rows[0].cells[0]!.max).toBe(0);expect(rows[0].cells.slice(1)).toEqual([null,null,null,null,null]);
  b.hp=0;expect(readinessRows([a],[b],field)[0].cells[0]!.error).toContain('0 PV');
 });
 it('reprend les objets consommés, baisses, critiques et PV sans modifier les builds',()=>{
  const a=mon(),b=mon('Gyarados','Intimidate');a.mon.item='Choice Band';a.itemUsed=true;a.boosts={atk:2};a.crit=true;b.hp=40;
  const before=JSON.stringify([a,b]);
  expect(readinessRows([a],[b],field)[0].cells[0]).toEqual(calculateLines(a,b,field).lines[0]);
  expect(JSON.stringify([a,b])).toBe(before);
 });
 it('rend un accès repliable au-dessus du duel sans lancer les comparaisons à la fermeture',()=>{
  const a=mon(),b=mon();const html=renderToStaticMarkup(createElement(BattleReadiness,{mons:[a.mon],boss:bosses[0],highest:50,left:a,right:b,index:0,field,onPair:()=>{}}));
  expect(html).toContain('Battle Readiness');expect(html).toContain('six Pokémon sur la même ligne');expect(html).not.toContain('<table');
 });
 it('affiche une carte avec sprite, jauge et intervalle de dégâts',()=>{
  const target=mon();const cell=readinessRows([mon()],[target],field)[0].cells[0];
  const html=renderToStaticMarkup(createElement(ReadinessTargetCard,{target,species:'Snorlax',cell,incoming:false,onClick:()=>{}}));
  expect(html).toContain('Ronflex');expect(html).toContain('<img');expect(html).toContain('readiness-hp-track');expect(html).toContain('readiness-hp-range');
  expect(html).toContain(cell!.minPct.toFixed(1)+'–'+cell!.maxPct.toFixed(1)+' %');
  expect(html).toContain('width:'+Math.max(0,100-cell!.maxPct)+'%');
 });
 it('sépare une immunité, un statut et un emplacement vide sans inventer de dégâts',()=>{
  const target=mon('Weezing','Levitate'),cell=readinessRows([mon('Garchomp','Sand Veil',['Earthquake'])],[target],field)[0].cells[0];
  const html=renderToStaticMarkup(createElement(ReadinessTargetCard,{target,species:'Weezing',cell,incoming:true,onClick:()=>{}}));
  expect(html).toContain('width:100%');expect(html).toContain('0.0–0.0 %');
  const status=readinessRows([mon()],[target],field)[1].cells[0];
  const effect=renderToStaticMarkup(createElement(ReadinessTargetCard,{target,species:'Weezing',cell:status,incoming:false,onClick:()=>{}}));
  expect(effect).toContain('Effet de statut');expect(effect).not.toContain('readiness-hp-track');
  const empty=renderToStaticMarkup(createElement(ReadinessTargetCard,{target:null,cell:null,incoming:false,onClick:()=>{}}));
  expect(empty).toContain('Emplacement vide');expect(empty).not.toContain('readiness-hp-track');
 });

});

it('isole Abri par cible et conserve les écrans de camp dans les deux sens',()=>{
 const a=mon(),b=mon(),e=mon();const screens={attackerSide:{isReflect:true},defenderSide:{isReflect:true}};
 const conditions={allies:[{isProtected:true},{}],enemies:[{}]};
 const rows=readinessRows([a,b],[e],screens,true,conditions);expect(rows[0].cells[0]!.max).toBe(0);expect(rows[0].cells[1]).toEqual(calculateLines(e,b,screens,true).lines[0]);expect(rows[0].cells[1]!.max).toBeGreaterThan(0);
 const outgoing=readinessRows([a],[e,b],screens,false,{allies:[{}],enemies:[{isProtected:true},{}]});expect(outgoing[0].cells[0]!.max).toBe(0);expect(outgoing[0].cells[1]).toEqual(calculateLines(a,b,screens).lines[0]);
});
it('applique Coup de Main seulement à sa source et Vampigraine seulement à sa cible',()=>{
 const a=mon(),b=mon(),e=mon();const effects={allies:[{isHelpingHand:true,isSeeded:true},{}],enemies:[{}]};
 const outgoing=readinessRows([a,b],[e],field,false,effects);expect(outgoing[0].cells[0]!.max).toBeGreaterThan(outgoing[2].cells[0]!.max);expect(outgoing[2].cells[0]).toEqual(calculateLines(b,e,field).lines[0]);
 const incoming=readinessRows([a,b],[e],field,true,effects);expect(incoming[0].cells[0]!.risk!.normalEndHp).toBeLessThan(incoming[0].cells[1]!.risk!.normalEndHp!);expect(incoming[0].cells[1]).toEqual(calculateLines(e,b,field,true).lines[0]);
 const reverse=readinessRows([a],[e,b],field,false,{allies:[{}],enemies:[{isSeeded:true},{}]});expect(reverse[0].cells[1]).toEqual(calculateLines(a,b,field).lines[0]);expect(reverse[0].cells[0]!.risk!.normalEndHp).toBeLessThan(reverse[0].cells[1]!.risk!.normalEndHp!);
});

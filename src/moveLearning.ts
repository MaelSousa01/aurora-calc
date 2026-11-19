import type {MoveReference} from './smogon';
import type {Mon} from './model';
import {buildPokemon,resolveMove} from './engine';
import {rrMoveData,rrMoveFacts} from './rrMoveCatalog';
import {strategicTraits} from './moveStrategy';
import learn from './data/learnsets.json';
import dex from './data/types.json';
export interface LearningStep {move:string;level:number;learn:boolean;replace:string|null;why:string;sourceSpecies:string;known?:boolean;}
const entries=learn.species as Record<string,{l?:number[][]}>;
const names=learn.moves as Record<string,string>;
const sacrifice=/^(Self-Destruct|Explosion|Misty Explosion|Memento|Final Gambit|Healing Wish|Lunar Dance)$/i;
export function buildReference(subject:Mon|string):MoveReference|undefined {const species=typeof subject==='string'?subject:subject.species;const saved=typeof subject==='string'?undefined:subject.learningAnalysis?.reference;if(saved&&saved.species===species&&Array.isArray(saved.core)&&saved.core.length<=4&&saved.core.every(m=>typeof m==='string')&&typeof saved.url==='string'&&saved.url.startsWith('https://www.smogon.com/'))return saved;return species==='Urshifu-Rapid-Strike'?{species,core:['Surging Strikes','Close Combat'],label:'Attaquant physique Eau / Combat',url:'https://www.smogon.com/dex/ss/pokemon/urshifu-rapid-strike/battle-stadium-singles/'}:species==='Urshifu'?{species,core:['Wicked Blow','Close Combat'],label:'Attaquant physique Ténèbres / Combat',url:'https://www.smogon.com/dex/ss/pokemon/urshifu/'}:undefined;}
function utility(move:string){
 if(/^(Recover|Roost|Slack Off|Synthesis|Moonlight|Morning Sun|Milk Drink|Soft-Boiled|Shore Up|Strength Sap|Wish|Heal Order)$/i.test(move))return ['soin',24] as const;
 if(/^(Protect|Detect|King's Shield|Spiky Shield|Baneful Bunker)$/i.test(move))return ['protection',13] as const;
 if(/^(Spore|Thunder Wave|Will-O-Wisp|Toxic|Glare|Yawn|Encore|Taunt|Leech Seed|Nuzzle|Baby-Doll Eyes)$/i.test(move))return ['contrôle',20] as const;
 if(/^(Swords Dance|Nasty Plot|Calm Mind|Bulk Up|Dragon Dance|Quiver Dance|Shell Smash|Agility)$/i.test(move))return ['placement',19] as const;
 if(/^(Stealth Rock|Spikes|Toxic Spikes|Sticky Web)$/i.test(move))return ['pièges',15] as const;
 if(/^(U-turn|Volt Switch|Flip Turn|Parting Shot|Baton Pass)$/i.test(move))return ['pivot',16] as const;
 return undefined;
}
export function naturalMoveValue(mon:Mon,raw:string){
 const move=resolveMove(raw)??raw;if(sacrifice.test(move))return -1000;
 const m=rrMoveData(move),u=utility(move);if(!m||m.category==='Status')return u?.[1]??0;
 const p=buildPokemon(mon),traits=strategicTraits(move,mon.ability),fact=rrMoveFacts(move);
 const stat=m.category==='Physical'?p.rawStats.atk:p.rawStats.spa,ratio=stat/Math.max(p.rawStats.atk,p.rawStats.spa);
 const accuracy=fact?.accuracy===0?1:(fact?.accuracy??85)/100;
 const effective=traits.power*ratio*accuracy*(p.types.includes(m.type)?1.5:1);
 const conditional=['Thunderclap','Sucker Punch','Focus Punch','Shell Trap','Counter','Mirror Coat','Metal Burst','Last Resort','Belch'].includes(move)?0.8:1;
 const danger=['Close Combat','Superpower','Headlong Rush','V-create','Overheat','Draco Meteor','Leaf Storm'].includes(move)?5:0;
 return effective*conditional-danger;
}
function setValue(mon:Mon,moves:string[]){
 const p=buildPokemon(mon),offense=moves.map(move=>({move,meta:rrMoveData(move),value:Math.max(0,naturalMoveValue(mon,move))})).filter(x=>x.meta&&x.meta.category!=='Status');
 const chart=dex.matchup as Record<string,Record<string,number>>,types=Object.keys(dex.colors);
 const coverage=types.reduce((sum,type)=>sum+Math.max(0,...offense.map(x=>x.value*Math.min(2,chart[x.meta!.type]?.[type]??1))),0)/Math.max(1,types.length);
 const stab=p.types.reduce((sum,type)=>sum+Math.max(0,...offense.filter(x=>x.meta!.type===type).map(x=>x.value)),0);
 const roles=new Map<string,number>();for(const move of moves){const u=utility(move);if(u)roles.set(u[0],Math.max(roles.get(u[0])??0,u[1]));const meta=rrMoveData(move) as unknown as {drain?:[number,number]};if(meta?.drain)roles.set('soin offensif',12);}
 const priority=Math.min(22,Math.max(0,...offense.filter(x=>(x.meta!.priority??0)>0).map(x=>x.value*.3)));
 const reference=buildReference(mon),core=reference?.core.filter(m=>moves.includes(m)).length??0;
 return coverage*.8+stab*.45+[...roles.values()].reduce((a,b)=>a+b,0)+priority+core*18;
}
export function learningDecision(mon:Mon,current:string[],raw:string):{step:LearningStep;moves:string[]}{
 const move=resolveMove(raw),set=[...new Set(current.map(m=>resolveMove(m)??m))].slice(0,4);
 const step:LearningStep={move:move??raw,level:mon.level,learn:false,replace:null,why:'',sourceSpecies:mon.species};
 if(!move){step.why='Attaque non résolue : vérifier dans le jeu.';return {step,moves:set};}
 if(set.includes(move)){step.known=true;step.why='Déjà connue : conserver cette attaque dans le set.';return {step,moves:set};}
 if(sacrifice.test(move)){step.why='Sacrifice de son utilisateur : exclu en Nuzlocke.';return {step,moves:set};}
 let chosen=set,value=setValue(mon,set);
 const trials=set.length<4?[[...set,move]]:set.map((_,i)=>[...set.filter((_,j)=>i!==j),move]);
 for(const trial of trials){const score=setValue(mon,trial);if(score>value+.01||set.length<4){value=score;chosen=trial;}}
 step.learn=chosen.includes(move);step.replace=step.learn&&set.length===4?set.find(m=>!chosen.includes(m))??null:null;
 if(!step.learn)step.why='Moins complémentaire que les quatre attaques conservées : couverture, STAB, priorité et soutien évalués sur le parcours global.';
 else if(buildReference(mon)?.core.includes(move))step.why=move==='Surging Strikes'?'Attaque centrale du rôle Eau : trois frappes à critique garanti, utiles contre clones, Fermeté et Ceinture Force. Attention aux dégâts de contact répétés.':move==='Wicked Blow'?'STAB Ténèbres à critique garanti, central dans le rôle offensif de cette forme.':move==='Close Combat'?'STAB Combat physique puissant, complémentaire de l’autre STAB. Les baisses de Défense et Défense Spéciale imposent de choisir son moment en combat.':`Option du set Smogon de référence, retenue après adaptation aux accès et statistiques RR${utility(move)?` ; rôle de ${utility(move)![0]}`:pTypes(mon).includes(rrMoveData(move)?.type??'')?' ; renforce un STAB de cette forme':' ; apporte une couverture complémentaire'}.`;
 else if(utility(move))step.why=`Ajoute un rôle de ${utility(move)![0]} sans sacrifier la couverture principale du set.`;
 else {const meta=rrMoveData(move)!,traits=strategicTraits(move,mon.ability);step.why=`Améliore le set global par sa ${pTypes(mon).includes(meta.type)?'puissance STAB et sa ':''}couverture${traits.hits>1?` ; ${traits.hits} frappes prises en compte`:''}${traits.alwaysCrit?' et critique garanti valorisé':''}${(meta.priority??0)>0?' ; priorité utile pour achever une cible':''}.`;}
 return {step,moves:chosen};
}
const pTypes=(mon:Mon)=>buildPokemon(mon).types;
/** Natural level-up timeline, independent of the selected boss and hypothetical TMs. */
export function naturalLearning(mon:Mon):LearningStep[]{let set=[...mon.moves];const out:LearningStep[]=[];
 for(const [id,level]of [...(entries[mon.species]?.l??[])].sort((a,b)=>a[1]-b[1])){if(level<=mon.level)continue;const result=learningDecision({...mon,level},set,names[id]);set=result.moves;out.push({...result.step,level});}
 return out;
}

import effects from './data/chance-effects.json';
import {rrMoveFacts,rrMoveData,moveKey} from './rrMoveCatalog';
import {activeItem,changeStage,inflictStatus} from './battleEffects';
import {battleTypes} from './advancedState';
import {coin,draw,type ChanceSource} from './chance';
import type {Actor,Conditions} from './tactics';
import {rechargeMoves} from './effectRegistry';
type Effect={chance?:number;status?:string;volatileStatus?:string;boosts?:Record<string,number>;self?:Effect;};
const catalog=effects as Record<string,{secondaries?:Effect[];self?:Effect;selfBoost?:Effect}>;
// Native RR 4.1 descriptions explicitly change these effects from the base
// Showdown catalogue. Probabilities still come from the pinned RR facts.
const rrSecondaries:Record<string,Effect[]>={
 'Blast Burn':[{status:'brn'}],'Hydro Cannon':[{status:'frz'}],
 'Frenzy Plant':[{status:'tox'}],'Frost Breath':[{status:'frz'}],
 'Head Charge':[{boosts:{def:-1}}],'Dark Hole':[{status:'slp'}]
};
// Their primary effect is implemented by the strike/damage engine, not a
// missing random secondary. Do not include genuinely missing effects here.
const primaryEffects=new Set(['Fake Out','Nuzzle','Rapid Spin','Knock Off','Thief','Covet','Brine','Psyshock']);
export function criticalProbability(a:Actor,b:Actor,move:string,c:Conditions){
 const m=rrMoveData(move) as ReturnType<typeof rrMoveData>&{critRatio?:number;willCrit?:boolean};
 if(m?.category==='Status'||(m?.basePower??0)<=1)return 0;
 const bypass=['Mold Breaker','Teravolt','Turboblaze'].includes(a.mon.ability);
 if((!bypass&&['Battle Armor','Shell Armor'].includes(b.mon.ability))||(b.key.startsWith('a-')?c.allies:c.enemies).luckyChantTurns)return 0;
 if(m?.willCrit||a.unit.laserFocus||a.mon.ability==='Merciless'&&['psn','tox'].includes(b.unit.status))return 1;
 const stage=(a.unit.focusEnergy??0)+Math.max(0,(m?.critRatio??1)-1)+(a.mon.ability==='Super Luck'?1:0)+(['Scope Lens','Razor Claw'].includes(activeItem(a))?1:0);
 return [1/24,1/8,1/2,1][Math.min(3,Math.max(0,stage))];
}
export function accuracyProbability(a:Actor,b:Actor|undefined,move:string,c:Conditions){
 const meta=rrMoveData(move),base=rrMoveFacts(move)?.accuracy??meta?.accuracy;
 if(!base||a.mon.ability==='No Guard'||b?.mon.ability==='No Guard'||b?.unit.telekinesis||a.unit.lockOn?.target===b?.key)return 1;
 if(['Thunder','Hurricane'].includes(move)&&['Rain','Heavy Rain'].includes(c.weather)||move==='Blizzard'&&['Hail','Snow'].includes(c.weather))return 1;
 let acc=base;if(['Thunder','Hurricane'].includes(move)&&['Sun','Harsh Sunshine'].includes(c.weather))acc=50;
 const stage=Math.max(-6,Math.min(6,(a.unit.boosts.acc??0)-(b?.unit.boosts.eva??0))),ratio=stage>=0?(3+stage)/3:3/(3-stage);
 acc*=ratio;if(c.gravityTurns)acc*=5/3;if(a.mon.ability==='Compound Eyes')acc*=1.3;if(a.mon.ability==='Hustle'&&meta?.category==='Physical')acc*=.8;
 if(activeItem(a)==='Wide Lens')acc*=1.1;if(activeItem(b??a)==='Bright Powder'||activeItem(b??a)==='Lax Incense')acc*=.9;
 if(b?.mon.ability==='Sand Veil'&&c.weather==='Sand'||b?.mon.ability==='Snow Cloak'&&['Hail','Snow'].includes(c.weather))acc*=.8;
 return Math.min(1,Math.max(0,Math.floor(acc)/100));
}
export function sleepDuration(a:Actor,rng:ChanceSource,key:string){a.unit.sleepTurns=draw(rng,key,[1,2,3].map(value=>({value,probability:1/3})));}
/** Called only after an actual strike; Protect, misses and immunities never reach this path. */
export function stochasticHit(a:Actor,b:Actor,move:string,c:Conditions,rng:ChanceSource,flinched:Set<string>,warnings:Set<string>,hit:number,contact:boolean,substitute=false){
 const data=catalog[moveKey(move)],secondaries=rrSecondaries[move]??data?.secondaries??[],chance=rrMoveFacts(move)?.secondaryEffectChance??0,bypass=['Mold Breaker','Teravolt','Turboblaze'].includes(a.mon.ability);
 const blocked=(!bypass&&b.mon.ability==='Shield Dust')||activeItem(b)==='Covert Cloak'||substitute||!!b.unit.substituteHP;
 const apply=(target:Actor,e:Effect)=>{
  if(e.status){const status=e.status==='frz'?'frz':e.status;if(inflictStatus(a,target,status,c)&&status==='slp')sleepDuration(target,rng,'sleep:'+target.key);}
  if(e.boosts)for(const [stat,n]of Object.entries(e.boosts))changeStage(target,stat,n,target.key!==a.key);
  if(e.volatileStatus==='flinch'&&!['Inner Focus','Shield Dust'].includes(target.mon.ability)&&activeItem(target)!=='Covert Cloak')flinched.add(target.key);
  if(e.volatileStatus==='confusion'&&target.mon.ability!=='Own Tempo')target.unit.confusionTurns=draw(rng,'confusion-duration:'+target.key,[2,3,4,5].map(value=>({value,probability:1/4})));
  if(e.volatileStatus&&!['flinch','confusion'].includes(e.volatileStatus)&&!(e.volatileStatus==='mustrecharge'&&rechargeMoves.has(move)))warnings.add('Effet secondaire non résolu : '+move+' / '+e.volatileStatus);
 };
 if(a.mon.ability!=='Sheer Force')for(const [i,e]of secondaries.entries()){
  if(!e.self&&blocked)continue;const p=Math.min(1,(chance||e.chance||100)/100*(a.mon.ability==='Serene Grace'?2:1));
  if(coin(rng,`secondary:${a.key}:${b.key}:${move}:${hit}:${i}`,p)){if(e.self)apply(a,e.self);else apply(b,e);}
 }
 if(hit===1){if(data?.self)apply(a,data.self);if(data?.selfBoost)apply(a,data.selfBoost);}
 if(chance&&!secondaries.length&&!primaryEffects.has(move)&&!data?.self?.boosts&&!data?.selfBoost?.boosts)warnings.add('Effet secondaire non résolu : '+move);
 if(contact&&!substitute&&a.unit.hp>0&&a.mon.ability!=='Long Reach'&&activeItem(a)!=='Protective Pads'&&!(activeItem(a)==='Punching Glove'&&((rrMoveData(move) as {isPunch?:boolean;flags?:{punch?:boolean}}|undefined)?.isPunch||(rrMoveData(move) as {flags?:{punch?:boolean}}|undefined)?.flags?.punch))){
  const status=b.mon.ability==='Static'?'par':b.mon.ability==='Flame Body'?'brn':b.mon.ability==='Poison Point'?'psn':'';
  if(status&&coin(rng,`contact:${b.key}:${a.key}:${hit}`, .3))inflictStatus(b,a,status,c);
  if(b.mon.ability==='Effect Spore'&&!battleTypes(a).includes('Grass')&&a.mon.ability!=='Overcoat'&&activeItem(a)!=='Safety Goggles'&&coin(rng,`spore:${b.key}:${a.key}:${hit}`, .3)){
   const status=['psn','par','slp'][draw(rng,'spore-status:'+a.key,[0,1,2].map(value=>({value,probability:1/3})))];if(inflictStatus(b,a,status,c)&&status==='slp')sleepDuration(a,rng,'sleep:'+a.key);
  }
 }
}

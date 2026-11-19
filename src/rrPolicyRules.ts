import {usesDoubleStrategy} from './rrAiEvidence';
import {applyRRStatusRules,statusViability} from './rrStatusRules';
import type {ScoredAction,EnemyDecision} from './aiScoring';
import {aiDamage} from './aiDamage';
import {supportEffect,activeItem} from './battleEffects';
import {buildPokemon} from './engine';
import {rrMoveData} from './rrMoveCatalog';
import {battleTypes} from './advancedState';
import type {Actor,Conditions} from './tactics';
/** Confidence is kept per rule: tested ROM findings take precedence over old notes. */
export function refineDecision(input:EnemyDecision,a:Actor,allies:Actor[],c:Conditions,enemies:Actor[]=[a],playerBench?:Actor[]):EnemyDecision{
 const d=structuredClone(input),double=usesDoubleStrategy(allies,enemies);if(double)return d;
 const foe=allies.find(f=>f.unit.hp>0);if(!foe)return d;
 const attacks=foe.mon.moves.filter(m=>rrMoveData(m)?.category!=='Status'),best=Math.max(0,...attacks.map(m=>aiDamage(foe,a,m,c).estimate));
 const statusBonus=(r:ScoredAction,boost:number)=>statusViability(r.role,boost,best*2>=a.unit.hp);
 const adjust=(r:ScoredAction,delta:number,label:string,known=true)=>{r.score+=delta;r.scoreMin+=delta;r.scoreMax+=delta;r.rules.push({id:'rr-policy',label,delta,validation:known?'verified':'hypothesis',source:'https://github.com/senorale/radical-red-battle-ai/blob/bb99222a96d45400089a9495da0bde1f38cf600a/docs/findings.md'});/* A verified local adjustment does not certify the whole action or clear other uncertainty. */};
 for(const r of d.choices){const effect=supportEffect(r.action.move),m=rrMoveData(r.action.move);
  if(m?.type==='Ground'&&r.damage?.max===0&&(battleTypes(foe).includes('Flying')||foe.mon.ability==='Levitate'||activeItem(foe)==='Air Balloon'))adjust(r,-r.score,'Sol vers une cible aérienne : score zéro observé');
  if(effect?.kind==='heal'||effect?.kind==='rest'){const pct=100*a.unit.hp/buildPokemon(a.mon).maxHP();if(pct>=100)adjust(r,-10,'Soin à PV pleins : −10');else if(pct>=90)adjust(r,-9,'Soin à 90–99 % : −9');}
  if(r.action.move==='Toxic'&&!r.rules.some(x=>x.id==='status-blocked')){const old=r.rules.filter(x=>x.id==='toxic').reduce((n,x)=>n+x.delta,0);adjust(r,statusBonus(r,1)-old,'Poison : bonus selon le rôle RR');}
  applyRRStatusRules(r,a,foe,c,playerBench);
 }
 return d;
}

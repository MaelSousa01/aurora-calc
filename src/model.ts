import type {SaveProgression} from './saveProgression';
import type {StarterChoice} from './rivalStarter';
import type {LearningAnalysis} from './smogon';
import type {Access} from './advice';
export type Stats = Record<'hp'|'atk'|'def'|'spa'|'spd'|'spe',number>;
export type Player = 'A'|'B';
export interface Mon {learningAnalysis?:LearningAnalysis; id:string; pid:number; otid:number; speciesId:number; species:string; nickname:string; level:number; nature:string; ability:string; abilitySlot:number; item:string; moves:string[]; movePP?:(number|null)[];movePPMax?:number[];currentStatus?:string;toxicCounter?:number;sleepTurns?:number; moveIds:number[]; ivs:Stats; evs:Stats; stats:Stats; currentHP:number|null; location:string; met:number; egg:boolean; warnings:string[]; }
export interface OwnedItem {id:number;name:string;quantity:number;pocket:string;}
export interface Inventory {items:OwnedItem[];warnings:string[];}
export interface Roster {progression?:SaveProgression; starterChoice?:StarterChoice; importRevision?:string; trainer:string; trainerId:number; counter:number; filename:string; importedAt:string; mons:Mon[]; warnings:string[]; inventory?:Inventory; }
export interface Death { at:string; reason:string; player:Player; name:string; }
export interface Pair { a:string; b:string; }
export interface State { version:1; localSessions?:Record<string,string>; advisorAccess?:Access; bossWins?:Partial<Record<Player,string[]>>; rosters:Partial<Record<Player,Roster>>; deaths:Record<string,Death>; pairs:Pair[]; journal:{at:string;text:string}[]; }
export const emptyState=():State=>({version:1,rosters:{},deaths:{},pairs:[],journal:[]});
export const key=(player:Player,id:string)=>`${player}:${id}`;
export function alive(state:State,player:Player):Mon[]{return (state.rosters[player]?.mons??[]).filter(m=>!m.egg&&!inDeathBox(m)&&!state.deaths[key(player,m.id)]);}
export function mergeRoster(state:State,player:Player,roster:Roster):State {
 const old=state.rosters[player];
 if(old && old.trainerId!==roster.trainerId) throw new Error('Ce joueur utilise déjà une autre partie. Exportez votre suivi puis démarrez une nouvelle campagne pour changer de dresseur.');
 return applyDeathBox({...state,rosters:{...state.rosters,[player]:roster},journal:[{at:new Date().toISOString(),text:`Joueur ${player} : ${roster.mons.length} Pokémon importés depuis ${roster.filename}.`},...state.journal]});
}
export function declareDead(state:State,player:Player,id:string,soulLink=true,reason='Déclaré mort'):State {
 const deaths={...state.deaths}; const at=new Date().toISOString();
 const add=(p:Player,i:string,reason:string)=>{const k=key(p,i);if(!deaths[k]){const m=state.rosters[p]?.mons.find(m=>m.id===i); deaths[k]={at,reason,player:p,name:m?.nickname||m?.species||i};}};
 add(player,id,reason);
 if(soulLink)for(const pair of state.pairs){if(player==='A'&&pair.a===id)add('B',pair.b,'Mort de son partenaire Soul Link');if(player==='B'&&pair.b===id)add('A',pair.a,'Mort de son partenaire Soul Link');}
 if(Object.keys(deaths).length===Object.keys(state.deaths).length)return state;
 return {...state,deaths,journal:[{at,text:`${deaths[key(player,id)].name} déclaré mort${soulLink&&state.pairs.some(p=>p[player==='A'?'a':'b']===id)?' avec son partenaire Soul Link':''}.`},...state.journal]};
}
export function linkPair(state:State,a:string,b:string):State {
 if(!state.rosters.A?.mons.some(m=>m.id===a)||!state.rosters.B?.mons.some(m=>m.id===b))throw new Error('Sélectionnez un Pokémon de chaque joueur.');
 if(state.pairs.some(p=>p.a===a||p.b===b))throw new Error('Un de ces Pokémon possède déjà un partenaire.');
 const next={...state,pairs:[...state.pairs,{a,b}]};
 if(state.deaths[key('A',a)])return declareDead(next,'A',a);
 if(state.deaths[key('B',b)])return declareDead(next,'B',b);
 return applyDeathBox(next);
}

/** Box 25 is the user's memorial. Its evidence is permanent, like manual deaths. */
export function inDeathBox(mon:Pick<Mon,'location'>):boolean {return /^Bo[iî]te 25\s*·\s*(?:[1-9]|[12][0-9]|30)$/.test(mon.location);}
export function applyDeathBox(state:State):State {
 let next=state;
 for(const player of ['A','B'] as const)for(const mon of state.rosters[player]?.mons??[])if(inDeathBox(mon))next=declareDead(next,player,mon.id,true,'Boîte 25 : mort détectée dans la sauvegarde');
 return next;
}

/** Explicit correction of one death; never revives a linked partner implicitly. */
export function reviveMon(state:State,player:Player,id:string):State {
 const mon=state.rosters[player]?.mons.find(m=>m.id===id);if(!mon)throw new Error('Pokémon absent de la collection.');
 if(inDeathBox(mon))throw new Error('Sortez ce Pokémon de la boîte 25 dans le jeu, puis réimportez la sauvegarde avant de le remettre vivant.');
 if(!state.deaths[key(player,id)])return state;
 const deaths={...state.deaths};delete deaths[key(player,id)];
 return {...state,deaths,journal:[{at:new Date().toISOString(),text:`Joueur ${player} : ${mon.nickname||mon.species} remis vivant manuellement.`},...state.journal]};
}

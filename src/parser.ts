import {readSaveProgression} from './saveProgression';
import {readStarterChoice} from './rivalStarter';
import {canonicalAbility} from './abilityNames';
import {canonicalItem} from './itemNames';
// Read-only RR 4.1 codec. Storage layout and growth curves adapted from
// Zannael/PUSE (MIT), pinned in SOURCES.md. No vanilla encryption/shuffling.
import native from './data/native.json';
import profile from './data/profile.json';
import dex from './data/types.json';
import abilities from './data/abilityIds.json';
import type {Mon,Roster,Stats} from './model';
import {readInventory} from './inventory';
export const statKeys=['hp','atk','def','spe','spa','spd'] as const;
export const natures=['Hardy','Lonely','Brave','Adamant','Naughty','Bold','Docile','Relaxed','Impish','Lax','Timid','Hasty','Serious','Jolly','Naive','Modest','Mild','Quiet','Bashful','Rash','Calm','Gentle','Sassy','Careful','Quirky'];
const cat=native.catalogs as unknown as {species:Record<string,string>;moves:Record<string,string>;items:Record<string,string>;growth:Record<string,{growth_rate:number}>;move_pp:Record<string,number>;base_stats:Record<string,Stats>};
const slots=abilities.bySpeciesId as Record<string,number[]>;
const abilityNames=abilities.names as Record<string,string>;
const speciesById=new Map<number,string>();
Object.entries(dex.spriteIds).sort(([a],[b])=>a.split('-').length-b.split('-').length||a.length-b.length||a.localeCompare(b)).forEach(([name,id])=>{if(!speciesById.has(id))speciesById.set(id,name)});
export const zeroStats=():Stats=>({hp:0,atk:0,def:0,spa:0,spd:0,spe:0});
export function text(bytes:Uint8Array):string {let s='';for(const b of bytes){if(b===255)break;s+=b>=187&&b<=212?String.fromCharCode(65+b-187):b>=213&&b<=238?String.fromCharCode(97+b-213):b>=161&&b<=170?String.fromCharCode(48+b-161):({0:' ',173:'.',174:'-',181:'♂',182:'♀'} as Record<number,string>)[b]??'?';}return s.trim();}
export function checksum(bytes:Uint8Array,start:number,length:number):number {const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);let sum=0;for(let i=0;i<length;i+=4)sum=(sum+v.getUint32(start+i,true))>>>0;return ((sum&65535)+(sum>>>16))&65535;}
export function expAt(rate:number,n:number):number {
 if(n<=1)return 0; const c=n**3;
 switch(rate){case 1:return n<=50?Math.floor(c*(100-n)/50):n<=68?Math.floor(c*(150-n)/100):n<=98?Math.floor(c*Math.floor((1911-10*n)/3)/500):Math.floor(c*(160-n)/100);case 2:return Math.floor(c*(n<=15?Math.floor((n+1)/3)+24:n<=36?n+14:Math.floor(n/2)+32)/50);case 3:return Math.floor(6*c/5)-15*n*n+100*n-140;case 4:return Math.floor(4*c/5);case 5:return Math.floor(5*c/4);default:return c;}
}
export function levelFromExp(speciesId:number,exp:number):number {const g=cat.growth[String(speciesId)]?.growth_rate;if(g===undefined)throw new Error(`Courbe d’expérience absente : espèce ${speciesId}.`);let level=1;while(level<100&&exp>=expAt(g,level+1))level++;return level;}
export function calcStats(speciesId:number,level:number,ivs:Stats,evs:Stats,nature:string):Stats {const b=cat.base_stats[String(speciesId)];if(!b)return zeroStats();const out=zeroStats();const n=natures.indexOf(nature);const order=['atk','def','spe','spa','spd'];for(const k of statKeys){if(k==='hp'){out.hp=b.hp===1?1:Math.floor((2*b.hp+ivs.hp+Math.floor(evs.hp/4))*level/100)+level+10;continue;}const i=order.indexOf(k);const factor=n>=0&&Math.floor(n/5)!==n%5?(Math.floor(n/5)===i?1.1:n%5===i?0.9:1):1;out[k]=Math.floor((Math.floor((2*b[k]+ivs[k]+Math.floor(evs[k]/4))*level/100)+5)*factor);}return out;}
export function readSave(buffer:ArrayBuffer,filename='partie.sav'):Roster {
 if(![131072,131088].includes(buffer.byteLength))throw new Error('Importez une sauvegarde batterie .sav de 128 Kio (avec ou sans annexe RTC de 16 octets), pas une save state.');
 const bytes=new Uint8Array(buffer),v=new DataView(buffer); const candidates:{counter:number;sections:Map<number,number>}[]=[];let corrupt=false;
 for(let slot=0;slot<2;slot++){const sections=new Map<number,number>();const counters=new Set<number>();let ok=true;for(let i=0;i<14;i++){const off=(slot*14+i)*4096,id=v.getUint16(off+4084,true);if(id>=14||sections.has(id)||v.getUint32(off+4088,true)!==0x08012025){ok=false;break;}const lengths=profile.container.checksum.lengths as Record<string,number>;if(checksum(bytes,off,lengths[id]??4080)!==v.getUint16(off+4086,true)){ok=false;corrupt=true;break;}sections.set(id,off);counters.add(v.getUint32(off+4092,true));}if(ok&&sections.size===14&&counters.size===1)candidates.push({counter:[...counters][0],sections});}
 if(!candidates.length)throw new Error('Aucun bloc complet avec signature et checksums valides. Fichier incompatible ou corrompu.');
 let selected=candidates[0];if(candidates[1]){const d=(candidates[1].counter-selected.counter)>>>0;if(d>0&&d<0x80000000)selected=candidates[1];}
 const sec=(id:number)=>selected.sections.get(id)!;const trainerId=v.getUint32(sec(0)+10,true);const warnings=['La version exacte ne peut pas être identifiée par le .sav : import réservé à Radical Red 4.1 anglais.'];if(corrupt)warnings.push('Un bloc est incomplet ou corrompu : le dernier bloc complet valide a été retenu. Les secteurs PC auxiliaires sont partagés entre les générations.');
 const random=bytes[sec(0)+0xf2c];if(random&6)throw new Error('Talents ou attaques randomisés détectés : cette configuration ne correspond pas à votre partie et ne permet pas de recommandations fiables.');
 if((bytes[sec(4)+0xdb2]&16)||(bytes[sec(4)+0xdc3]&64))throw new Error('Mode Hardcore/Restricted détecté. Cette application cible le mode Default.');
 if(!(bytes[sec(0)+0xf2b]&4))warnings.push('Scaled Random Encounters non détecté dans les drapeaux du fichier.');
 warnings.push('MGM est la configuration choisie : EV ignorés dans les calculs. Les IV importés restent visibles ; contrôlez les statistiques dans le jeu.');
 const mons:Mon[]=[];
 function decode(raw:Uint8Array,party:boolean,location:string){const r=new DataView(raw.buffer,raw.byteOffset,raw.byteLength);const u16=(o:number)=>r.getUint16(o,true),u32=(o:number)=>r.getUint32(o,true);const speciesId=u16(party?32:28);if(!speciesId)return;
 const species=speciesById.get(speciesId)??cat.species[String(speciesId)];if(!species||species==='?')throw new Error(`Espèce inconnue ${speciesId} dans ${location}. Import interrompu pour éviter une lecture erronée.`);
 const pid=u32(0),otid=u32(4),xp=u32(party?36:32);if(xp>2000000)throw new Error(`Expérience incohérente dans ${location}.`);
 const level=party?raw[84]:levelFromExp(speciesId,xp);if(level<1||level>100)throw new Error(`Niveau invalide dans ${location}.`);
 const ivWord=u32(party?72:54),ivs=zeroStats(),evs=zeroStats();statKeys.forEach((k,i)=>{ivs[k]=(ivWord>>>(5*i))&31;evs[k]=raw[(party?56:44)+i];});
 const abilitySlot=ivWord>>>31?2:pid&1; const opts=slots[String(speciesId)]??[];const aid=opts[abilitySlot]||opts.find(Boolean)||0;
 let moveIds:number[];if(party)moveIds=[0,1,2,3].map(i=>u16(44+2*i));else {let bits=0n;for(let i=0;i<5;i++)bits|=BigInt(raw[39+i])<<BigInt(8*i);moveIds=[0,1,2,3].map(i=>Number((bits>>BigInt(i*10))&1023n));}
 const mw:string[]=[];const moves=moveIds.filter(Boolean).map(id=>{const m=cat.moves[id];if(!m)mw.push(`Attaque inconnue #${id}`);return m??`#${id}`;});
 const ppUps=raw[party?40:36];const occupied=moveIds.map((id,slot)=>({id,slot})).filter(m=>m.id!==0);
 const movePPMax=occupied.map(({id,slot})=>{const base=cat.move_pp[String(id)]??0;return base+Math.floor(base*((ppUps>>>(slot*2))&3)/5);});
 const movePP=occupied.map(({slot},i)=>{if(!party)return null;const pp=raw[52+slot];if(pp>movePPMax[i]){mw.push(`PP incohérents pour ${moves[i]} : disponibilité inconnue.`);return null;}return pp;});
 const statusWord=party?u32(80):0;const currentStatus=party?(statusWord&7?'slp':statusWord&128?'tox':statusWord&64?'par':statusWord&32?'frz':statusWord&16?'brn':statusWord&8?'psn':''):undefined;
 if(!party)mw.push('PP restants et statut non stockés dans le format PC compact : disponibilité à vérifier.');
 const itemId=u16(party?34:30);const nature=natures[pid%25];const stats=party?{hp:u16(88),atk:u16(90),def:u16(92),spe:u16(94),spa:u16(96),spd:u16(98)}:calcStats(speciesId,level,ivs,zeroStats(),nature);
 if(!party)mw.push('Statistiques PC recalculées avec les IV lus et 0 EV (MGM).');
 mons.push({id:`${otid.toString(16)}-${pid.toString(16)}`,pid,otid,speciesId,species,nickname:text(raw.subarray(8,18)),level,nature,ability:canonicalAbility(abilityNames[aid]??'',species),abilitySlot,item:canonicalItem(itemId?cat.items[itemId]??`Objet #${itemId}`:''),moveIds,moves,movePP,movePPMax,currentStatus,...(currentStatus==='tox'?{toxicCounter:(statusWord>>>8)&15}:{}),sleepTurns:party?statusWord&7:undefined,ivs,evs,stats,currentHP:party?u16(86):null,location,met:raw[party?69:51],egg:!!(ivWord&0x40000000),warnings:mw});
 }
 const count=bytes[sec(1)+52];if(count>6)throw new Error('Taille de l’équipe invalide.');for(let i=0;i<count;i++)decode(bytes.subarray(sec(1)+56+100*i,sec(1)+156+100*i),true,`Équipe · ${i+1}`);
 const regions=profile.storage.pc.regions;const pc=new Uint8Array(regions.reduce((s,[,a,b])=>s+b-a,0));let cursor=0;for(const [id,start,end]of regions){const offset=(id<14?sec(id):id*4096)+start;pc.set(bytes.subarray(offset,offset+end-start),cursor);cursor+=end-start;}
 if(pc.length!==750*58)throw new Error('Disposition PC incohérente.');for(let i=0;i<750;i++)decode(pc.subarray(i*58,(i+1)*58),false,`Boîte ${Math.floor(i/30)+1} · ${i%30+1}`);
 const ids=new Set<string>();for(const m of mons){if(ids.has(m.id))throw new Error('Identités Pokémon en double : le fichier contient des clones ou sa lecture est ambiguë.');ids.add(m.id);}
 const inventory=readInventory(bytes,selected.sections);
 return {progression:readSaveProgression(bytes,selected.sections),starterChoice:readStarterChoice(bytes,selected.sections),trainer:text(bytes.subarray(sec(0),sec(0)+7)),trainerId,counter:selected.counter,filename,importedAt:new Date().toISOString(),mons,warnings:[...warnings,...inventory.warnings],inventory};
}

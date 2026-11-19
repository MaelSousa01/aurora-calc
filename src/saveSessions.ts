import type {Player} from './model';
type Store=Pick<Storage,'length'|'key'|'getItem'|'setItem'|'removeItem'>;
/** Transactional archive preparation: no active fight is removed if an archive write fails. */
export function archiveBattlesForSave(storage:Store,player:Player,now=Date.now()){
 const prefix=`rr-battle-v2-${player}-`;const entries:[string,string][]=[];
 for(let i=0;i<storage.length;i++){const key=storage.key(i);if(key?.startsWith(prefix)&&!key.includes('-archive-')){const value=storage.getItem(key);if(value!==null)entries.push([key,value]);}}
 const written:string[]=[];
 try{for(const[key,value]of entries){let archive=`${key}-archive-save-${now}`,n=0;while(storage.getItem(archive)!==null)archive=`${key}-archive-save-${now}-${++n}`;storage.setItem(archive,value);written.push(archive);}}
 catch(error){for(const key of written)try{storage.removeItem(key);}catch{}throw error;}
 try{for(const[key]of entries)storage.removeItem(key);}catch(error){for(const[key,value]of entries)try{storage.setItem(key,value);}catch{}throw error;}
 return entries.length;
}

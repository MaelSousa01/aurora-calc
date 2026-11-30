import type {Mon,Player} from './model';
import {initialReadinessTeam,normalizeReadinessTeam} from './readinessTeam';
type Store=Pick<Storage,'getItem'|'setItem'>;
/** Add to a free comparison slot only. Never replace another living member. */
export function restoreReadinessMember(storage:Store,player:Player,id:string,mons:Mon[]):'added'|'available'|'full'{
 if(!mons.some(m=>m.id===id))throw new Error('Pokémon non disponible pour le calculateur.');
 const key='rr-calculator-v1-'+player,raw=storage.getItem(key);if(!raw)return 'available';
 const session=JSON.parse(raw);if(session.version!==2)return 'available';if(session.player!==player)throw new Error('Session du calculateur appartenant à un autre joueur.');
 if(session.readinessIds!==undefined&&(!Array.isArray(session.readinessIds)||session.readinessIds.some((v:unknown)=>typeof v!=='string')))throw new Error('Équipe de comparaison invalide.');
 const ids=normalizeReadinessTeam(session.readinessIds??initialReadinessTeam(mons),mons);if(ids.includes(id))return 'available';const empty=ids.indexOf('');if(empty<0)return 'full';ids[empty]=id;storage.setItem(key,JSON.stringify({...session,readinessIds:ids}));return 'added';
}

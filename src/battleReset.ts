/** Archive only this fight, then clear its current preparation and tactical ledger. */
export function resetBattleSession(storage:Pick<Storage,'getItem'|'setItem'|'removeItem'>,key:string,now=Date.now()){
 const preparation=storage.getItem(key),tactical=storage.getItem(key+'-tactical');let archive=key+'-archive-'+now;let i=0;while(storage.getItem(archive)!==null)archive=key+'-archive-'+now+'-'+(++i);
 if(preparation!==null||tactical!==null)storage.setItem(archive,JSON.stringify({preparation,tactical}));
 storage.removeItem(key+'-tactical');storage.removeItem(key);return preparation!==null||tactical!==null?archive:null;
}

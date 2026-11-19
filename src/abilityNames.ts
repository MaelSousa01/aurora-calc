/** Short/misspelled labels in trainer and save catalogs share one identity. */
export function canonicalAbility(name:string,species=''){
 if(name==='Comotose')return 'Comatose';
 if(name==='Swords of Ruin')return 'Sword of Ruin';
 if(name==='As One')return species==='Calyrex-Ice'?'As One (Glastrier)':'As One (Spectrier)';
 return name;
}

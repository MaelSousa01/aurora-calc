/** Short/misspelled labels in trainer and save catalogs share one identity. */
export function canonicalAbility(name:string,species=''){
 // RR 4.1 ability #239: native/save label; the damage engine uses its newer name.
 if(name==='Valiant Shield')return 'Dauntless Shield';
 if(name==='Comotose')return 'Comatose';
 if(name==='Swords of Ruin')return 'Sword of Ruin';
 if(name==='As One')return species==='Calyrex-Ice'?'As One (Glastrier)':'As One (Spectrier)';
 return name;
}

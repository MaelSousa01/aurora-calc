/** Short/misspelled labels in trainer and save catalogs share one identity. */
export function canonicalAbility(name:string,species=''){
 // RR 4.1 ability #239: native/save label; the damage engine uses its newer name.
 // RR native ability #164 (move-reference): Trades Abilities on contact.
 // The bundled calculator names the same identity Wandering Spirit.
 if(name==='Wandering Soul')return 'Wandering Spirit';
 if(name==='Valiant Shield')return 'Dauntless Shield';
 if(name==='Comotose')return 'Comatose';
 if(name==='Swords of Ruin')return 'Sword of Ruin';
 if(name==='As One')return species==='Calyrex-Ice'?'As One (Glastrier)':'As One (Spectrier)';
 return name;
}

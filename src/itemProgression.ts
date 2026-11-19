/** Indicative main-story route; alternate routes and acquisition requirements still apply. */
const stages:[string[],string][]=[
 [['regledevotrepartie'],'Disponible dès le départ'],
 [['jadielle'],'Jadielle'],
 [['route3'],'Route 3'],
 [['route4ouest'],'Avant le Mont Sélénite'],
 [['montselenite'],'Mont Sélénite'],
 [['route4est'],'Sortie du Mont Sélénite'],
 [['azuria'],'Azuria'],
 [['route25'],'Routes au nord d’Azuria'],
 [['route11'],'Carmin sur Mer · Route 11'],
 [['ssanne'],'Carmin sur Mer · S.S. Anne'],
 [['celadopole'],'Céladopole'],
 [['repairerocket'],'Repaire Rocket'],
 [['routes12ou16'],'Après l’obtention de la Poké Flûte'],
 [['safrania'],'Safrania'],
 [['parmanie'],'Parmanie'],
 [['ilesecume'],'Îles Écume'],
 [['route20est'],'Route 20'],
 [['cramoisile'],'Cramois’Île'],
];
const fold=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
export function locationProgression(area:string){const text=fold(area);const index=stages.findIndex(([keys])=>keys.some(k=>text.startsWith(k)));return {rank:index<0?Number.MAX_SAFE_INTEGER:index,label:index<0?'Progression non classée':stages[index][1]};}

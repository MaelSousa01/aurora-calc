# Protection des données et immunités contextuelles — 0.47.7

27 novembre 2026. Corrections locales, site public non publié.

## Modifications

- Le statut reflète le succès ou l’échec de la dernière écriture du suivi. En erreur : voyant rouge, export immédiat, nouvelle tentative et heure de dernière réussite dans l’infobulle.
- Un suivi illisible n’est pas écrasé automatiquement. Téléchargement du contenu brut exact, export normal désactivé pour éviter de sauvegarder le faux état vide. Import de remplacement confirmé et export brut préalable.
- Restauration JSON possible sur une collection existante : validation avant écriture, confirmation avec nombre de Pokémon/morts, téléchargement du suivi précédent, remplacement des seules sessions Radical Link et retour à la collection. Les données étrangères au site sont conservées. Annulation sans modification.
- Restauration avec retour à l’état précédent si une écriture échoue. Comme tout mécanisme localStorage multi-clés, le retour arrière dépend de la possibilité de réécrire ; une indisponibilité permanente du stockage ne peut pas être réparée par l’application. Le fichier exporté reste le secours indépendant.
- La table affiche explicitement les **types seuls**, hors talents/objets/effets. Les règles partielles d’absorption codées séparément ont été retirées de cette table.
- Une ligne **Sans dégâts dans ce duel** affiche les attaques offensives adverses réellement évaluées à zéro par le moteur du calculateur. Brise Moule, Gravité, Ballon et absorptions suivent donc le même résultat que les jauges. Les statuts et attaques en erreur sont exclus ; les erreurs restent signalées.
- Les résultats déjà calculés sont réutilisés dans la fiche ; aucun changement du moteur de dégâts, du simulateur, des règles de l’IA ou du nombre de simulations.

## Validation

- Suite complète : 821 tests, 111 fichiers, tous réussis (tests.log).
- TypeScript et build de production réussis. Avertissement Vite de taille de chunks toujours présent, hors périmètre de cette intervention.
- 15 contrôles navigateur réussis dans Edge, profil isolé, données synthétiques (browser.json et browser.log), aucune exception ni erreur console applicative.
- Cas couverts : échec d’écriture et réessai ; récupération brute ; export de secours vide interdit ; annulation/restauration sur collection existante ; export préalable ; actualisation ; distinction théorie/duel ; Lévitation, Brise Moule et Gravité dans l’interface.
- Tests unitaires positifs/négatifs : Ballon consommé, absorption Eau, capacité invalide et statut exclus, rollback des sessions, import invalide refusé avant écriture et sessions A/B conservées dans l’export.

## Fichiers

src/storage.ts, src/App.tsx, src/CalculatorTypeChart.tsx, src/Calculator.tsx, src/storageSafety.test.ts, src/calculatorTypeChart.test.ts ; version package/package-lock, README, CHANGELOG et lanceur serveur.

## Reproduction

Depuis source : npm test ; npm run build ; node scripts/calculator-browser-fixtures.mjs ; node audits/data-safety-0477/browser-test.mjs.

La vérification navigateur réserve 5188 et 9337 et utilise uniquement un profil temporaire. RR_BROWSER et RR_BROWSER_DIST permettent de choisir l’exécutable et le build. Les captures et tests n’impliquent ni ROM ni sauvegarde personnelle.

## Limites

La ligne contextuelle porte sur les attaques actuellement saisies, pas toutes les attaques possibles d’un type. Zéro dégât n’implique pas forcément une immunité : Abri et d’autres effets peuvent aussi bloquer une attaque. La table théorique est donc volontairement distincte. Ce travail ne mesure pas la fidélité du moteur à la ROM et ne constitue pas une correction des autres points de l’audit.

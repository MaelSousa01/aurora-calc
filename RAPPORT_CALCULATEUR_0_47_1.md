# Radical Link 0.47.1 — Synchronisation et conditions du calculateur

Livraison du 27 novembre 2026. Source de départ hébergée : bcd1e0bc8dc18e73cedc5f51498b3b1c51e6903b (version 19). Aucun changement du prédicteur adverse, de la simulation de combat, de la recherche ou du calcul des dégâts dans duel.ts/engine.ts. La présentation générale est conservée.

## Audit et causes confirmées

| Point | Constat avant correction | Cause |
| --- | --- | --- |
| Réimport .sav | La protection par importRevision fonctionnait déjà pour espèce, niveau et attaques. Le scénario navigateur le confirme. | App remonte le calculateur par révision ; importedCalculatorFighter remplace son Fighter à l’initialisation. Ce correctif partiel ne distingue pas les surcharges et ne garantit pas un rebase si la révision manque/reste identique. |
| Données persistées | Le brouillon contient un Mon complet mêlé aux réglages temporaires ; les modifications manuelles sont perdues à la réimportation, sans provenance ni conflit. | Confiance dans une copie locale pour un même import ; pas de séparation source/surcharge/conditions. |
| Sélection adverse | Météo, terrain, pièges et écrans sont perdus. | Le gestionnaire de sélection rappelle initialField(boss, mon). |
| Retour au même Pokémon | Les PV, statuts et boosts édités ne sont pas retrouvés. | Chaque sélection crée fighter(mon), sans cache individuel. |
| Retour après actualisation | Un boss autre que celui par défaut peut être remplacé, ce qui invalide le brouillon associé. | App initialise bossId à une chaîne vide au lieu de restaurer le dernier boss. |
| Autres effets individuels | Vampigraine, Abri et Coup de Main étaient stockés dans Side avec les effets du camp. | Ces paramètres pouvaient suivre le camp au lieu du Pokémon. |

## Corrections

Le calculateur utilise une session de schéma 2, sous les mêmes clés par joueur rr-calculator-v1-A/B. Chaque participant distingue la source importée/documentée, les surcharges explicites de build, les conflits et son Fighter temporaire. Les Pokémon de collection sont toujours recalés sur les mons vivants actuels ; la révision n’est plus la seule preuve de fraîcheur. L’identité individuelle existante OTID + PID du parseur est conservée : elle distingue les individus de même espèce et reste stable lors d’une évolution ou d’un déplacement entre équipe et boîtes.

Lors d’un nouvel import, les champs source sont remplacés, les surcharges explicites sont conservées et les conflits sur un champ modifié des deux côtés sont affichés. Les conditions temporaires alliées repartent du nouvel import. Une suppression ou mort invalide la sélection et choisit un autre Pokémon valide s’il en existe ; le terrain et l’adversaire ne sont pas réinitialisés. Les simulations libres ont une origine distincte et ne sont pas remplacées par la première créature de la collection.

Les participants consultés sont mémorisés individuellement, y compris dans Battle Readiness. La sélection d’un matchup ne déclenche ni entrée, ni talent, ni remise à zéro du terrain. Les états de camp restent dans le terrain ; Vampigraine, Abri et Coup de Main sont projetés depuis le participant concerné uniquement. Les modifications automatiques de météo/terrain restent liées à une entrée explicitement appliquée ou aux conditions initiales. Intimidation demeure calculée par les mécanismes existants, sans cumul stocké supplémentaire.

Commandes : revenir aux données importées/build du boss, préparer une nouvelle entrée, réinitialiser le terrain, réinitialiser le duel. La nouvelle entrée réinitialise les effets liés à la présence (boosts, types modifiés, activation initiale du talent, drapeau d’entrée, effets individuels) en conservant PV, statut et objet déjà consommé. Elle prépare le bouton d’entrée existant ; elle ne déclenche aucune simulation d’attaque.

Un nouveau boss crée une session avec ses propres conditions documentées. Le dernier boss est restauré au rechargement ; une demande explicite depuis la préparation ouvre le matchup demandé une seule fois sans annuler les navigations suivantes.

## Migration et protection

Les anciens brouillons mélangent source et éditions : il serait impossible de distinguer honnêtement un objet périmé d’un objet volontairement modifié. La migration conserve le terrain et la sélection valide, recharge les données importées et réinitialise les anciennes conditions/éditions individuelles avec un message explicite. Une copie de secours est conservée sous la clé suffixée -backup-0470. Le suivi global radical-link-v1, les collections, les morts, les paires, la progression et le journal ne changent pas de format et ne sont pas supprimés.

Des contrôles rejettent explicitement les builds, IV/EV, statuts, PV, boosts, types, compteurs et terrains invalides avant calcul/restauration. Un Pokémon non calculable est signalé et remplacé si possible ; aucun score arbitraire ne remplace une erreur. La réconciliation sans changement renvoie la même session pour éviter les boucles de mise à jour.

## Validation exécutée

| Vérification | Avant | Après |
| --- | --- | --- |
| Suite complète Vitest | 104 fichiers, 752 tests réussis | 106 fichiers, 786 tests réussis |
| Parcours navigateur communs | 7 réussis / 14 ; 7 défauts reproduits | 14 réussis / 14 |
| Vérifications navigateur additionnelles | Non mesurées dans le premier passage | 5 réussies : écrans/Distorsion/Vent Arrière, retour au build importé, changement de boss, reprise d’un boss non par défaut, ressources applicatives locales |
| Navigateur total après correction | — | 19 contrôles réussis dans Edge 158.0.4370.45, version de production locale |
| TypeScript | — | tsc -b réussi |
| Production | — | Build Vite réussi ; avertissement de taille de chunk non bloquant |
| Workers et hébergement | — | 29 contrôles HTTP réussis ; Workers compilés advice/tactics/validation : exécution simple, parallèle et reprise réussies |

Le navigateur manipule les vrais formulaires React et importe des .sav synthétiques via le champ fichier réel ; il ne remplace pas le parseur par un mock. Le second import est fait pendant que le calculateur reste ouvert. Les données synthétiques changent notamment l’espèce, le niveau, l’attaque, l’objet et les PV en conservant l’identité OT/PID. Les cas unitaires complémentaires couvrent talent, nature, IV/EV/statistiques, évolution, doublons, disparition, mort Nuzlocke, conflits, surcharges devenues identiques, simulation libre, sauvegarde/restauration JSON, corruption, effet de présence, sélection depuis la préparation et isolation A/B.

Aucune exception JavaScript, alerte React ou erreur console applicative n’a été relevée. Une requête favicon.ico renvoie 404 ; elle figure explicitement dans resourceIssues du journal navigateur, n’est pas une ressource du calculateur et reste hors des corrections demandées. Les captures ne proviennent pas d’une ROM et ne mesurent pas l’IA adverse.

## Fichiers

- src/calculatorSession.ts : état, réconciliation, surcharges, cache individuel, validation et migration.
- src/Calculator.tsx : intégration et commandes ciblées.
- src/calculatorNavigation.ts et src/App.tsx : reprise du boss et demandes explicites de matchup ; suppression du remontage forcé par importRevision.
- src/BattleReadiness.tsx : utilisation des états individuels mémorisés.
- src/CalculatorPhasePanel.tsx : texte d’aide adapté à la nouvelle commande d’entrée ; mécanique inchangée.
- src/calculatorSession.test.ts et src/calculatorNavigation.test.ts : 34 nouveaux cas automatisés.
- scripts/calculator-browser-fixtures.mjs et scripts/check-calculator-browser.mjs : protocole navigateur reproductible, profil isolé et fichiers synthétiques.
- package.json, package-lock.json, README.md et CHANGELOG.md : version 0.47.1, documentation et commande de contrôle.

Journaux : audits/calculator-state-0471/before-tests.log, after-tests.log, typecheck.log, build.log, browser-before.json, browser-after.json, browser-execution.log et captures browser-before.png/browser-after.png.

## Reproduction

1. node node_modules/vitest/vitest.mjs run
2. node node_modules/typescript/bin/tsc -b
3. node node_modules/vite/bin/vite.js build
4. npm run test:calculator-browser
5. Dans le checkout Sites : node scripts/check-sites.mjs

Le contrôle navigateur utilise un Edge/Chrome déjà installé sous Windows et son protocole CDP, sur un serveur local temporaire et un profil isolé. RR_BROWSER permet d’indiquer un exécutable et RR_BROWSER_DIST un autre dossier de production. Le commutateur --baseline annote un contrôle de l’ancien build ; pour reproduire la comparaison historique, utiliser le commit source de départ indiqué plus haut, pas le nouveau build avec une simple étiquette « avant ». Les fixtures .sav et profils sont créés uniquement dans .test-temp, jamais distribués.

## Limites et éléments hors périmètre

- Les anciennes éditions v1 ne peuvent être reconstruites comme surcharges fiables ; leur copie reste récupérable et leur remise à zéro est annoncée.
- Un outil externe qui modifie le PID ou l’OTID change l’identité du Pokémon ; aucun rapprochement heuristique par espèce/surnom n’est ajouté.
- L’isolation des états A/B est testée au niveau des données et de la navigation ; le parcours navigateur utilise le joueur A de l’interface actuelle. Aucun nouveau sélecteur de joueur n’a été ajouté.
- La reprise après fermeture est vérifiée par fermeture de l’onglet puis ouverture d’un nouvel onglet avec stockage local conservé, pas par redémarrage de Windows.
- Contrôle navigateur local sur build de production ; aucun parcours distant post-déploiement ni mesure de l’IA ROM. Les ressources graphiques externes ne constituent pas une validation de disponibilité des services tiers.
- Favicon absent et avertissement Vite de taille des chunks : constatés, non corrigés dans ce périmètre. Aucune régression fonctionnelle relevée par les contrôles exécutés.

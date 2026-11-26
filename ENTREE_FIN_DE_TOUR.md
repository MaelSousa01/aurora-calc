# Entrée sur le terrain et fin de tour — calculateur

## Utilisation

Le panneau « Entrée et fin de tour » permet d’appliquer une entrée pour chaque Pokémon sélectionné, puis une fin de tour aux deux Pokémon. Aucun mouvement offensif n’est exécuté par ces commandes. Les résultats modifient seulement le brouillon du calculateur : PV, statuts, compteur de poison grave, boosts et consommation d’objet. La sauvegarde importée reste intacte.

Chaque entrée est limitée à une application par Pokémon sélectionné. Sélectionner à nouveau le Pokémon ou réinitialiser le duel permet une nouvelle simulation. Une entrée remet les changements de statistiques à zéro, puis applique les pièges ; les boosts d’entrée déjà calculés par le moteur restent gérés par celui-ci et ne sont pas stockés une seconde fois. Une annulation restaure l’état précédent et devient indisponible si cet état a été modifié entre-temps.

## Effets pris en charge

- Piège de Roc, Picots, Toile Gluante et Pics Toxik ; absorption des Pics Toxik par un Poison au sol.
- Vol, Lévitation, Ballon, Balle Fer, Grosses Bottes, objets consommés/supprimés, Garde Magik, Écran Poudre RR, changements de stats et immunités de statut reconnus par les fonctions partagées.
- Objets de soin/statut déjà implémentés par `triggerItem`, déclenchés entre les étapes, et contrôle d’Unnerve.
- Météo et terrain activés par les talents d’entrée reconnus, après les pièges.
- Sable/grêle, talents de météo, Terrain Herbu, Restes, Boue Noire, Piquants, Autosuffisant, drain de Vampigraine, poison/poison grave, brûlure/gelure RR, Soin Poison, Hydratation, Turbo, Orbes Toxique et Flamme.
- Poison grave : compteur importé pour les Pokémon de l’équipe, multiplicateur du prochain tour visible et modifiable ; minimum 1, maximum 15. Les Orbes appliquent le statut sans infliger immédiatement ses premiers dégâts.

La résolution est séquentielle : soins et dégâts ne sont pas additionnés dans un bilan net qui pourrait ressusciter un Pokémon. Dès zéro PV, les effets ultérieurs sur ce Pokémon s’arrêtent. Les soins de Restes peuvent précéder le poison, mais pas sauver un Pokémon déjà mis K.-O. par la météo. La neige seule ne provoque pas les dégâts de grêle.

Le terrain garde les pièges pour les entrées futures. Après une entrée appliquée, les estimations de KO du moteur ne déduisent pas une seconde fois Piège de Roc/Picots. Une fin de tour ne réapplique jamais les pièges d’entrée.

## Alertes après une attaque

Les scénarios normal et critique sont aussi évalués après leurs dégâts maximaux, puis les effets de fin de tour renseignés. Une survie par Ceinture Force suivie d’un poison mortel déclenche une alerte distincte. C’est un scénario conditionnel après dégâts, sans exécution complète des effets de l’attaque : il ne garantit ni l’action adverse, ni la précision, ni tous les retraits/transferts d’objet ou effets secondaires.

## Sources et confiance

Les pièges et leurs interactions réutilisent `entryDamage` de `src/tactics.ts`, `enterHazards`, `changeStage`, `inflictStatus` et `triggerItem` de `src/battleEffects.ts`. `isGrounded` est partagé avec le simulateur ; sa gestion de Balle Fer et des objets neutralisés a été alignée sur `isGrounded` du moteur RR embarqué (`mechanics/util.js`).

L’ordre des effets courants et les formules de poison grave s’appuient sur [CFRU, src/end_turn.c](https://github.com/Skeli789/Complete-Fire-Red-Upgrade/blob/master/src/end_turn.c), notamment `EndTurnEffects`, `Block_A`, `ET_Poison` et `GetPoisonDamage`, ainsi que sur les règles RR déjà présentes dans le projet et le moteur embarqué (`desc.js`, `getEndOfTurn`). Le poison grave multiplie le montant entier de base par son compteur, plutôt que de tronquer seulement après multiplication.

Les tests démontrent le comportement du code ; aucune nouvelle campagne de capture ROM n’a été exécutée pour confirmer toutes les interactions et l’ordre de chaque effet spécifique à Radical Red 4.1. Ne pas présenter cette extension comme une simulation exhaustive vérifiée contre la ROM.

## Limites explicites

- Vampigraine : le drain est appliqué, mais pas les soins du bénéficiaire, car sa source n’est pas précisée dans le calculateur.
- Effets aléatoires, talents rares non couverts, Souhait/Vœu, attaques différées, entraves, compteurs de durée non renseignés, interactions entre plusieurs adversaires et tous les effets secondaires d’attaques ne sont pas reconstruits.
- Les deux Pokémon sont évalués à partir de l’état courant ; ce panneau ne résout pas un tour complet de combat ni tous les ordres croisés entre plusieurs acteurs.
- L’entrée applique les pièges et les effets courants reconnus, pas toutes les conséquences d’une sortie précédente (par exemple Régé-Force).
- Le contrôle du rendu est automatisé ; aucun contrôle visuel dans un navigateur pendant cette session.

## Validation

Suite complète : 103 fichiers, 658 tests réussis. Régressions ciblées dans `src/calculatorPhases.test.tsx` : absence de double application, immunités, gravité, Balle Fer/Maladresse, boosts remis à zéro, absorption, objets consommés, K.-O. interrompant les effets, ordre soins/poison, toxicité, neige/gelure, Orbes, absence de résurrection et risque après Ceinture Force. Journaux conservés dans `audits/field-phases/`.

Commande ciblée : `npx vitest run src/calculatorPhases.test.tsx src/koRisk.test.tsx src/calculator-layout.test.ts`.

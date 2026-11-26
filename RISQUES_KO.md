# Alertes de K.-O. du calculateur

Chaque attaque offensive dispose de deux scénarios de dégâts directs : réglage normal et critique demandé au moteur embarqué. Le réglage Crit continue de commander la jauge principale ; l’alerte de critique mortel est aussi affichée lorsqu’il est décoché. Les talents anti-critiques et les attaques intrinsèquement critiques restent traités par le moteur.

Les intervalles sont comparés aux PV actuels de la cible. Les badges distinguent K.-O. possible et K.-O. sur tous les jets calculés, toujours sous condition de toucher. Aucun taux arbitraire de critique n’est utilisé. Un pourcentage de jets mortels est fourni uniquement pour une distribution explicite simple, à un seul coup ; les nombres de coups variables ne reçoivent pas de probabilité inventée.

Ceinture Force et Fermeté sont reconnues à PV pleins sur un coup unique. Le contrôle utilise le défenseur effectivement traité par le moteur, afin de respecter la suppression de Fermeté par Brise Moule ou une attaque qui ignore le talent. Un objet retiré ou consommé ne protège pas. Les multi-coups et Amour Filial ne bénéficient pas d’une promesse de survie à 1 PV. La jauge conserve une fraction de PV visible lorsqu’une protection applicable évite le K.-O.

Les alertes apparaissent dans le duel et Battle Readiness. La précision indiquée est la précision de base de l’attaque, pas une probabilité de toucher recalculée pour tous les contextes. Aucun résultat n’est présenté comme « sûr ».

## Limites

- Risque direct d’une attaque, pas risque total du tour : poison, météo, recul, dégâts différés et attaques suivantes peuvent encore tuer une cible protégée à 1 PV.
- Les conditions de réussite des attaques et la légalité complète d’un tour ne sont pas toutes représentées par le calculateur.
- Aucune nouvelle validation contre des dégâts capturés dans la ROM pendant cette modification ; les calculs utilisent le moteur RR embarqué.
- Aucun changement du prédicteur adverse, de la profondeur de recherche ou du nombre de simulations de combat. Le scénario critique est un calcul de dégâts déterministe supplémentaire, sans tirage aléatoire.
- Contrôle de rendu automatisé ; pas de contrôle visuel dans un navigateur pendant cette session.

## Tests

`npx vitest run src/koRisk.test.tsx src/battleReadiness.test.ts src/calculator-layout.test.ts src/damageDisplay.test.ts src/calculatorEffects.test.ts`

Cas positifs et négatifs : critique mortel avec Crit décoché, PV actuels, Crit coché, Ceinture Force intacte/retirée/PV manquants, Fermeté/Brise Moule, multi-coups, immunité, anti-critique, statut et probabilités conditionnelles sur une distribution explicite. Suite complète : 102 fichiers et 646 tests réussis. Journal : audits/ko-risk/full-tests.log.

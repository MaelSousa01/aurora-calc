# Audit ciblé — Calculateur sur PC

27 novembre 2026. Code local 0.47.7 et son build de production. Le site public n’a pas été examiné ni publié pendant cet audit. Périmètre : duel, Battle Readiness, lecture des dégâts et manipulations sur PC. Collection, mobile, Soul Link et IA exclus. Aucune modification du code applicatif.

## Priorités

| Rang | Nature | Constat | Action ciblée | Sources |
|---|---|---|---|---|
| 1 | Défaut fonctionnel confirmé | Dans Battle Readiness, les conditions individuelles du duel sélectionné sont réutilisées dans les autres cases. Exemple : Abri sur le Pokémon A donne aussi zéro dégât sur B, pourtant non protégé. La grille donne 0 alors que le duel de B donne jusqu’à 42 dégâts. | Reconstruire les conditions individuelles pour chaque paire, en conservant les vrais effets de camp. Tester Abri, Coup de Main et Vampigraine séparément, dans les deux sens. | src/Calculator.tsx, src/BattleReadiness.tsx, src/readinessMatrix.ts, src/calculatorSession.ts |
| 2 | Ambiguïté de scénario confirmée | En mode Crit, jauges et dégâts utilisent le critique sélectionné, mais KoRiskSummary continue d’afficher le pourcentage de K.-O. normal. Exemple synthétique rendu : sélection Crit, K.-O. critique certain, badge « K.-O. possible à 50 % » pour le normal, puis badge critique distinct. Les calculs peuvent être corrects ; leur scénario n’est pas nommé assez clairement. | Aligner le badge principal sur le scénario affiché, ou nommer explicitement Normal/Critique. Garder les alertes de critique mortel même en mode normal et les probabilités conditionnelles à la touche. | src/KoRiskSummary.tsx, src/Calculator.tsx, src/duel.ts |
| 3 | Friction PC mesurée | Les panneaux de réglage commencent à y=973 sur 1366×768 et 1440×900, y=980 sur 1920×1080. Les actions d’entrée et leurs explications occupent la zone intermédiaire. La position dépend du nombre d’attaques et de badges. | Mettre près des résultats les identités, PV, talent/objet et effets actifs. Replier les explications longues, conserver les fonctions avancées et les jauges. Aucun besoin de refonte générale. | src/Calculator.tsx, src/CalculatorPhasePanel.tsx |
| 4 | Stabilité visuelle | Les quatre lignes sont triées par dégâts maximaux à chaque modification. Leur ordre peut changer pendant un réglage. | Ordre stable des emplacements ; tri par dégâts facultatif et explicite. | src/Calculator.tsx, CompactResults |
| 5 | Lisibilité PC mesurée | Pourcentages à 12 px sur 1366 et 1440 px, contre 16 px sur 1920 px. La limite de taille d’écran crée une différence importante sur des informations décisives. | Uniformiser les chiffres principaux à une taille lisible sur les écrans PC courants, sans agrandir tous les textes secondaires. | src/boss-calc.css, src/calculator-reference.css, src/shield-interface.css |
| 6 | Hiérarchie de l’information | Le bandeau dit « Vous jouez en premier » avec la réserve « À priorité égale » plus discrète. Il représente la vitesse et Distorsion, pas une garantie d’ordre pour toute attaque. | Dire « Vous êtes plus rapide » / « Avantage sous Distorsion », conserver les valeurs et la réserve. Une priorité propre à une attaque ne doit pas être confondue avec la vitesse générale. | src/Calculator.tsx, src/damageDisplay.ts |
| 7 | Repérage des hypothèses | Les surcharges et conditions existent et sont conservées, mais leurs commandes et indications sont éloignées des jauges du haut. Un résultat peut être lu sans revoir Crit, écrans, PV modifiés ou talent conditionnel. | Petit résumé des seuls effets actifs au niveau du duel, avec accès à leur réglage. Éviter une liste exhaustive des effets inactifs. | src/Calculator.tsx, SlotControls |
| 8 | Limite fonctionnelle à rendre explicite | Le mode Doubles applique des paramètres du calcul de dégâts, mais l’interface principale représente un seul Pokémon de chaque côté et ne renseigne pas les quatre acteurs d’un vrai tour double. Ce n’est pas une preuve de calcul faux. | Présenter clairement le périmètre : comparaison de dégâts en contexte double. Ne pas laisser croire que le cumul de deux attaques ou toutes les interactions des partenaires sont évalués. | src/Calculator.tsx, src/BattleReadiness.tsx |

## Cause précise du premier défaut

calculatorBoard ajoute les conditions individuelles du Pokémon choisi aux objets attackerSide/defenderSide. Calculator transmet ce terrain déjà fusionné à BattleReadiness. readinessRows le réutilise pour chaque paire, sans retirer les conditions du Pokémon original ni réinjecter celles de la nouvelle paire. La navigation du duel principal, elle, utilise correctement la condition du nouvel individu. Le défaut est donc dans le contexte de comparaison de la grille, pas dans la formule de dégâts.

La reproduction applique isProtected à A, construit la grille avec A et B puis compare la case B à la sélection individuelle de B : selectedProtected=true ; otherSlotProtected=false ; gridFirstMax=0 ; gridOtherMax=0 ; directOtherMax=42. Les autres conditions partagent le même chemin de code ; leur impact précis reste à tester avant correction.

## Mesures navigateur PC

| Écran | Début des réglages | Taille des pourcentages | Débordement global | Débordement interne Battle Readiness |
|---|---:|---:|---:|---:|
| 1366×768 | 973 px | 12 px | 0 px | 8 px |
| 1440×900 | 973 px | 12 px | 0 px | 0 px |
| 1920×1080 | 980 px | 16 px | 0 px | 0 px |

Mesures du scénario synthétique fourni avec l’audit, non représentatives de tous les combats. Le débordement interne de 8 px à 1366 est mineur et ne justifie pas une reconstruction de la grille. Les six colonnes sont conservées. Le profil automatisé ne constitue pas un test de disponibilité des sprites externes sur l’appareil de l’utilisateur.

## Ce qui ne nécessite pas de nouvelle intervention

Les échanges avec le PC, la sélection par sprites, les six cibles sur une ligne, les jauges, les infobulles Smogon en anglais avec noms français, la séparation des surcharges/imports et les commandes d’entrée/fin de tour sont déjà présents. Les précédentes corrections de protection des données et d’affichage des immunités ont leur rapport distinct data-safety-0477. Aucune priorité nouvelle sur la collection ou le Soul Link.

## Validation et limites

Deux sondes automatisées de diagnostic, reproductibles et réussies : elles prouvent les comportements actuels, pas leur correction. Parcours navigateur sous Edge sur trois tailles PC : aucune exception JavaScript ni erreur console applicative ; favicon.ico absent sur le serveur local. Pas de suite complète relancée pour cet audit sans changement applicatif, pas de nouvelle mesure contre la ROM et aucune revendication de fidélité générale des règles Pokémon.

Fichiers de preuve : probes.json, probes.test.ts, crit-summary.html, tests.log, browser.json, browser-test.mjs et readiness-1440.png.

Reproduction depuis source :

~~~powershell
npx vitest run --config audits/calculator-desktop-0477/vitest.config.mjs
node scripts/calculator-browser-fixtures.mjs
node audits/calculator-desktop-0477/browser-test.mjs
~~~

## Ordre recommandé

D’abord corriger la contamination des conditions individuelles dans Battle Readiness, puis clarifier les scénarios normal/critique. Ensuite rapprocher les réglages des résultats, stabiliser les lignes et améliorer la lisibilité sur 1366/1440 px. Les autres points relèvent d’une amélioration de libellés et de repères, sans nouveau moteur ni augmentation des simulations.

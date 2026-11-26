# Audit global du calculateur — Radical Link

## Résultat

Audit des catalogues locaux Radical Red 4.1 et du moteur embarqué, puis correction des écarts démontrés. Interface, sauvegardes et volumes de recherche conservés. Aucune décision de l’IA ni aucun jet de dégâts n’a été capturé dans la ROM pendant cet audit.

| Contrôle | Avant | Après |
| --- | ---: | ---: |
| Identités indexées par les sprites résolues | 1227/1233 | 1233/1233 |
| Identités comparables aux statistiques natives | 1227 | 1233 |
| Écarts de statistiques de base parmi les identités comparables | 2 | 0 |
| Choix libres construits sans exception | 1412/1412 | 1412/1412 |
| Noms d’attaques ordinaires résolus | 827/827 | 827/827 |

Les dénominateurs de comparaison des statistiques changent après résolution des six identités : ne pas présenter les deux écarts initiaux comme un recensement des formes initialement illisibles.

Après correction : 30825 comparaisons de statistiques calculées, avec IV hétérogènes et les 25 natures, au niveau 50 et sans EV : aucun écart contre calcStats utilisant les bases natives. Ce contrôle vérifie la cohérence de deux implémentations locales, pas une observation indépendante en combat ROM.

Exécution de chaque attaque ordinaire (827), objet proposé (557) et talent proposé (330) dans un cas synthétique : aucune exception. Un talent testé sur Ronflex n’est pas une combinaison légale ni une validation de tous ses effets. Les attaques conditionnelles ne sont pas validées dans tous leurs contextes par ce contrôle.

Suite unitaire complète : 100 fichiers, 627 tests réussis. Journal : audits/calculator-global/unit-suite.log.

## Corrections

### Six identités RR non résolues

- Zygarde-C
- Tauros-Aqua
- Tauros-Blaze
- Eternatus-Max
- Tauros-Combat
- Cramorant-Gorg

Cause : noms courts importés non reliés aux noms canoniques du moteur. Correction dans src/engine.ts, sans ramener les formes à leur espèce de base.

### Statistiques natives

Moyade : les IDs ROM 646 et 705 partagent le même nom mais ont des bases différentes. L’import conserve maintenant la Défense 80 / Atq. Spé. 75 pour 646 et la Défense 70 / Atq. Spé. 85 pour 705, grâce à speciesId ; une simulation sans ID conserve la forme de référence 646. Terapagos : bases génériques 90/65/85/65/85/60 remplacées par les bases RR 110/95/110/105/110/85 (PV/Attaque/Défense/Atq. Spé./Déf. Spé./Vitesse). La forme Eternatus-Max, auparavant non résolue, utilise aussi ses statistiques RR au lieu de celles d’Eternamax standard.

Le constructeur applique les bases natives par identité RR au moment de créer chaque Pokémon. Les clones du moteur conservent ces bases ; le catalogue partagé n’est pas muté. Source : src/data/native.json, catalogues base_stats et métadonnées ROM (SHA256 679d112cdfe699c2793d82c7e7999ac9dfca9e222ad5a85d4f8f1e457cd0283f), correspondances src/data/types.json.

### Saisie de talent

Même défaut que l’ancienne saisie d’objet : un fragment de texte était envoyé au moteur. src/CalculatorItemInput.tsx valide maintenant les talents français/anglais et maintient le texte incomplet dans le champ. src/Calculator.tsx réutilise cette saisie sécurisée. Un champ vidé conserve le comportement préexistant de talent par défaut du constructeur.

### Messages de KO

Le texte kochance pouvait remplacer une estimation conditionnelle par « garanti en N coups » sans rappeler la précision. src/duel.ts conserve désormais la condition « si l’attaque touche ». Les probabilités affichées restent des probabilités sur les jets de dégâts, pas des chances globales de victoire.

## Points contrôlés

Import/actualisation : tests parser, calculatorSaveSync, espèces Sevii et Tapatoès. Dégâts : objets Choix, Évoluroc, immunités, Intimidation, multi-coups, critiques et protections via les tests existants et les régressions ajoutées. Terrain et côtés : tests existants et lecture de readinessMatrix (inversion des côtés pour les dégâts adverses). Sélection/présentation : tests de rendu du calculateur et Battle Readiness.

## Limites encore ouvertes

- Pas de validation complète des dégâts face à la ROM : le moteur embarqué reste la dépendance de calcul. Poids, effets rares de talents, transformations et interactions complexes nécessitent un oracle dédié.
- Picots/Piège de Roc sont transmis au moteur d’estimation des KO, mais ne retirent pas automatiquement des PV à un Pokémon déjà actif. Toile Gluante et Pics Toxik sont enregistrés sans appliquer automatiquement baisse de Vitesse/poison. La simulation explicite d’entrée reste à développer.
- Le tableau des faiblesses couvre types et certaines immunités ; il ne représente pas tous les modificateurs, le terrain ou Brise Moule de l’adversaire. Le calcul de dégâts reste la référence pour le duel.
- Battle Readiness compare les dégâts directs, sans prédire l’action adverse. L’icône de Vitesse compare les vitesses à priorité égale ; elle ne garantit pas l’ordre de toutes les actions.
- PP, tour de charge/recharge, verrouillage d’attaque et séquence d’actions ne constituent pas ici une simulation exhaustive de la légalité d’un tour.
- Contrôle visuel dans un navigateur non effectué dans cette session.
- Aucun nouveau taux de fidélité à la ROM n’est annoncé et le prédicteur adverse n’a pas été modifié.

## Reproduction

Depuis source : npm test ; pour le contrôle ciblé, npx vitest run src/calculatorGlobalAudit.test.ts src/calculatorAuditRegressions.test.ts. Le premier test écrit .test-temp/calculator-global/coverage.json et échoue si une identité, une base ou une exécution testée devient non résolue. Archives des mesures avant/après : audits/calculator-global/.

## Identités natives absentes de la table des sprites

117 IDs natifs supplémentaires ont aussi été recensés. Parmi eux, Bad Egg est une entrée invalide, 25 lettres de Zarbi étaient non résolues (UNOWNB à UNOWNZ) et sont désormais reconnues comme Zarbi pour les mécaniques de combat, sans changer leur identité sauvegardée. Les autres entrées incluent des variantes partageant un nom (Arceus, Silvallié, saisons, sexe, formes de combat). Leurs statistiques peuvent maintenant utiliser directement speciesId, mais la reconstruction complète de leurs types/formes à partir de l’ID reste à auditer. Les chiffres 1 233 et 30 825 du tableau ne doivent donc pas être présentés comme une validation exhaustive de toutes ces variantes natives.

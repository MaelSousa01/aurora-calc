# Détection des victoires — Radical Red 4.1

## Périmètre actif

À chaque import, lecture indépendante des huit badges et des cinquante-cinq marqueurs de dresseurs documentés ci-dessous. La victoire initiale correspondante est masquée dans le calculateur et marquée « Confirmé dans la sauvegarde » dans la préparation. Les rematchs et les rencontres avec Giovanni ne sont pas déduits de ces badges. Un badge ultérieur ne valide pas artificiellement les badges précédents.

Les détections restent dans le roster du joueur concerné, distinctes de `bossWins` (saisies manuelles). Chaque réimport remplace les détections : importer une sauvegarde plus ancienne ne conserve pas de fausses victoires automatiques. Les déclarations manuelles sont conservées. Les sauvegardes déjà importées doivent être réimportées une fois.

## Provenance

ROM locale lue sans écriture : SHA256 `679d112cdfe699c2793d82c7e7999ac9dfca9e222ad5a85d4f8f1e457cd0283f`.

Les scripts de la ROM contiennent les commandes `setflag` (opcode `0x29`) ci-dessous. Les constantes correspondent à `FLAG_BADGE01_GET` à `FLAG_BADGE08_GET` dans [pret/pokefirered, include/constants/flags.h](https://github.com/pret/pokefirered/blob/master/include/constants/flags.h), section System Flags. Leur présence a été contrôlée dans la ROM RR : aucun raisonnement fondé sur le niveau des Pokémon.

| Victoire initiale | Flag | Offset ROM d'une commande setflag |
| --- | --- | --- |
| Brock | 0x820 | 0x1050FB5 |
| Misty | 0x821 | 0x1046B04 |
| Lt. Surge | 0x822 | 0x105A417 |
| Erika | 0x823 | 0x1045F6A |
| Koga | 0x824 | 0x104A67A |
| Sabrina | 0x825 | 0x105517E et 0x10551CE |
| Blaine | 0x826 | 0x1047DE6 |
| Clair | 0x827 | 0x105B31D |

Stockage des flags standards : secteur logique 1, base `0xEE0`, adresse `base + (flag >> 3)`, masque `1 << (flag & 7)`. Les huit bits de badge sont donc dans l'octet `0xFE4`. Cohérent avec le lecteur RR existant de `FLAG_SYS_POKEMON_GET` (0x828, octet 0xFE5). La détection utilise exclusivement les secteurs du bloc actif validé par signature, compteurs et checksums du parseur existant. Aucune écriture dans le .sav.

Confiance : structure de lecture et correspondances testées ; tests sur sauvegardes synthétiques et commandes ROM, pas une campagne de huit victoires enregistrées avant/après dans mGBA. Les identifiants `progress-*` sont vérifiés contre le catalogue des combats par les tests.

## Objets, CT et passages obligatoires

Aucune règle « objet trouvé donc tous les dresseurs précédents battus ». Un objet tenu peut venir d'un échange ; certains objets ont plusieurs sources ; un dresseur sur le chemin peut être évitable ; une attaque peut être apprise autrement qu'avec une CT. Les captures seules ne prouvent pas non plus un parcours.

Avant d'ajouter une déduction, vérifier le script d'obtention de l'objet, toutes ses autres sources et chaque verrou de progression. Préférer le flag de victoire ou le flag d'événement qui prouve le passage. Les CT, récompenses et niveaux ne sont actuellement pas utilisés comme preuves de victoires. Les autres boss et dresseurs gardent le marquage manuel.

## Reproduction

`npx vitest run src/saveProgression.test.ts src/combatOptions.test.ts src/campaignReset.test.ts src/rivalStarter.test.ts`

Tests : huit badges isolés, Clair sans Giovanni, absence de rematch, lecture du bloc actif, repli après corruption, permutation physique des secteurs, maintien des décisions manuelles et absence de victoire sans marqueur.

## Rocket de la maison cambriolée — vérification sur pièce jointe

Le script RR actif à 0x09046F2C contient trainerbattle (opcode 0x5C, type 3) pour le dresseur 0x163. Après victoire, le script donne l'objet 0x13C (316, TM28) à 0x09046F48 via setorcopyvar 0x8000 puis giveitem. Le flag de victoire est 0x500 + 0x163 = 0x663 (convention TRAINER_FLAGS_START du moteur). Sa lecture utilise la banque standard de flags, comme les badges.

La sauvegarde réelle fournie contient ce flag, la CT28 et le flag de disparition 0x23F. Seul le flag de victoire 0x663 est utilisé pour la décision : posséder la CT, tenir un objet ou connaître Tunnel ne suffit pas. Groupe validé : progress-17 (DIG HOUSE), jamais progress-14 (NUGGET BRIDGE).

Le lecteur conserve les sources historiques rr41-badge-flags et émet désormais rr41-victory-flags. Les victoires sont toujours recalculées par import et par joueur. Cette extension détecte un combat supplémentaire, sans activer des inférences sur tous les dresseurs précédents.

## Extension des marqueurs de dresseurs — 26 novembre 2026

Couverture totale : 18 groupes de combats (8 arènes et 10 marqueurs de dresseurs, dont le Rocket de la CT28 déjà pris en charge). Neuf nouveaux groupes ont été ajoutés.

| Combat | ID ROM | Flag | Script trainerbattle | Script de récompense |
| --- | ---: | --- | --- | --- |
| Falkner — musée d’Argenta | 45 | 0x52D | 0x09050ED3 | 0x09050EE5 |
| Bugsy — Route 25 | 47 | 0x52F | 0x09053AD4 | 0x09053AEB |
| Morty — Lavanville | 52 | 0x534 | 0x0904B115 | 0x0904B127 |
| Beauty Sam — hôtel de Céladopole | 16 | 0x510 | 0x09046193 | 0x090461D6 |
| Beauty Shelly — hôtel de Céladopole | 17 | 0x511 | 0x090461A8 | 0x090461D6 |
| Chuck — Safrania | 317 | 0x63D | 0x09054D7E | 0x09054D90 |
| Dumass Kid — Safrania | 25 | 0x519 | 0x09048AEB | 0x09048B00 |
| Brock — rematch | 56 | 0x538 | 0x0905100D | 0x09051048 |
| Erika — rematch | 65 | 0x541 | 0x09046047 | 0x09046085 |
| Rocket — maison cambriolée | 355 | 0x663 | 0x09046F2C | 0x09046F48 |

Source principale : ROM RR 4.1 correspondant au SHA256 de src/data/progression-trainers.json, table de dresseurs à 0x0823EAC8, scripts d’événements et IDs des récompenses. Les équipes de cette table ne suffisent pas à identifier une rencontre : leurs compositions peuvent être remplacées par les scripts de RR. Les rapprochements retenus utilisent les événements de bataille nommés et les récompenses documentées. Les tests vérifient les octets des commandes trainerbattle, leurs IDs et les commandes de récompense dans cette ROM précise.

Les objets du sac ne servent pas de preuves à eux seuls. Aucune validation en cascade des dresseurs précédents n’a été ajoutée. Les combats à plusieurs adversaires, variantes ambiguës et événements non reliés au catalogue restent manuels. Le candidat Dumass Creator a été écarté car aucun groupe stable correspondant n’est disponible dans le catalogue actuel.

Vérification sur la pièce jointe utilisateur : Falkner et le Rocket de la maison cambriolée ont leurs marqueurs actifs, avec les badges de Brock et Misty. La ROM et la sauvegarde sont lues sans modification ; aucune ROM ou sauvegarde personnelle n’est incluse dans le déploiement.

Reproduction ciblée : npx vitest run src/progressionRomAudit.test.ts src/saveProgression.test.ts src/mistyAttachment.test.ts src/combatOptions.test.ts src/campaignReset.test.ts src/rivalStarter.test.ts. Le contrôle ROM est automatiquement ignoré si oracle/inputs/rr41.gba est absent ; il ne devient pas artificiellement une validation contre la ROM.

Validation finale : 37 tests ciblés réussis ; suite complète : 101 fichiers et 639 tests réussis. Journaux conservés dans audits/progression-extension/.

## Extension du 27 novembre 2026 — 58 combats

40 nouveaux groupes : 35 dresseurs avec lien direct vers les événements de carte, plus le Rocket du Pont Pépite, Whitney, May, Ace Cole de la Route 8 et le rematch de Misty. Total : 8 badges et 50 marqueurs de dresseurs. La logique de lecture existante est conservée ; seuls les rapprochements vérifiés sont ajoutés au registre.

Chaque ligne ci-dessous est vérifiée dans la même ROM SHA256 documentée plus haut. Pour les 35 événements de carte, les tests suivent le pointeur du MapHeader vers la liste des objets, puis le script de l’objet et ses éventuelles redirections goto (opcode 0x05). Le script doit atteindre directement trainerbattle ; pour les trois dresseurs de l’arène de Cramois’Île, le préfixe de 18 octets contient les contrôles de flag et de disponibilité de l’arène. Le nom du dresseur est vérifié dans la table ROM à 0x0823EAC8 (entrées de 40 octets). La section de carte est contrôlée contre le lieu du catalogue. Aucun script voisin n’est accepté comme preuve de rattachement.

Les cinq autres correspondances utilisent les scripts RR nommés et les récompenses qui les suivent, jamais la simple possession de la récompense dans la sauvegarde. Le nom et l’ID du dresseur sont également contrôlés dans la ROM. Les champs mapEvidence du JSON conservent les adresses, la section et le préfixe exacts.

| Groupe | Rencontre | ID dresseur | Flag de victoire | trainerbattle ROM | Preuve complémentaire |
| --- | --- | ---: | --- | --- | --- |
| progress-9 | CATCHER CALE — NUGGET BRIDGE | 110 | 0x56E | 0x81a9635 | Carte 0x7C ; objet 0x8726824 |
| progress-10 | LASS ALI — NUGGET BRIDGE | 123 | 0x57B | 0x81a96b1 | Carte 0x7C ; objet 0x872680c |
| progress-11 | YOUNGSTER TIMMY — NUGGET BRIDGE | 92 | 0x55C | 0x81a95f7 | Carte 0x7C ; objet 0x87267f4 |
| progress-12 | LASS RELI — NUGGET BRIDGE | 122 | 0x57A | 0x81a9673 | Carte 0x7C ; objet 0x87267dc |
| progress-13 | CAMPER ETHAN — NUGGET BRIDGE | 144 | 0x590 | 0x81a972d | Carte 0x7C ; objet 0x87267c4 |
| progress-23 | PICNICKER CAITLIN — ROUTE 9 | 155 | 0x59B | 0x81a9eaf | Carte 0x6D ; objet 0x87281e4 |
| progress-40 | ROCKER LUCA — ROUTE 12 | 285 | 0x61D | 0x81aa587 | Carte 0x70 ; objet 0x87279b8 |
| progress-41 | CAMPER JUSTIN — ROUTE 12 | 477 | 0x6DD | 0x81aa5c5 | Carte 0x70 ; objet 0x87279d0 |
| progress-42 | FISHERMAN ANDREW — ROUTE 12 | 233 | 0x5E9 | 0x9053328 | Carte 0x70 ; objet 0x87279e8 |
| progress-43 | BIRD KE. SEBASTIAN — ROUTE 13 | 300 | 0x62C | 0x81aa749 | Carte 0x71 ; objet 0x87297e4 |
| progress-44 | PICNICKER SUSIE — ROUTE 13 | 467 | 0x6D3 | 0x81aa841 | Carte 0x71 ; objet 0x87297fc |
| progress-45 | PICNICKER ALMA — ROUTE 13 | 466 | 0x6D2 | 0x81aa803 | Carte 0x71 ; objet 0x87297cc |
| progress-47 | BIRD KEEPER PERRY — ROUTE 13 | 301 | 0x62D | 0x81aa787 | Carte 0x71 ; objet 0x872988c |
| progress-48 | BIKER JARED — ROUTE 13 | 195 | 0x5C3 | 0x81aa68f | Carte 0x71 ; objet 0x87298a4 |
| progress-49 | BIRD KEEPER ROBERT — ROUTE 13 | 302 | 0x62E | 0x81aa7c5 | Carte 0x71 ; objet 0x8729874 |
| progress-51 | BIKER LAO — ROUTE 16 | 199 | 0x5C7 | 0x81aaeeb | Carte 0x74 ; objet 0x872897c |
| progress-52 | CUE BALL KOJI — ROUTE 16 | 249 | 0x5F9 | 0x81aafa5 | Carte 0x74 ; objet 0x8728994 |
| progress-53 | CUE BALL LUKE — ROUTE 16 | 250 | 0x5FA | 0x81aafe3 | Carte 0x74 ; objet 0x87289ac |
| progress-54 | BIKER RUBEN — ROUTE 16 | 202 | 0x5CA | 0x81aaf67 | Carte 0x74 ; objet 0x87289c4 |
| progress-55 | CUE BALL CAMRON — ROUTE 16 | 251 | 0x5FB | 0x81ab021 | Carte 0x74 ; objet 0x87289f4 |
| progress-56 | BIKER HIDEO — ROUTE 16 | 201 | 0x5C9 | 0x81aaf29 | Carte 0x74 ; objet 0x87289dc |
| progress-57 | BIKER WILLIAM — ROUTE 18 | 206 | 0x5CE | 0x81ab1a5 | Carte 0x76 ; objet 0x8721dd4 |
| progress-58 | BIRD KEEPER JACOB — ROUTE 18 | 309 | 0x635 | 0x81ab3d3 | Carte 0x76 ; objet 0x8721d74 |
| progress-60 | ACE WILTON — ROUTE 18 | 307 | 0x633 | 0x81ab357 | Carte 0x76 ; objet 0x8721da4 |
| progress-84 | ACE NAOMI — VICTORY ROAD | 406 | 0x696 | 0x8160f64 | Carte 0x84 ; objet 0x83af4f8 |
| progress-85 | ACE ROLANDO — VICTORY ROAD | 396 | 0x68C | 0x8160f7b | Carte 0x84 ; objet 0x83af4e0 |
| progress-86 | ACE GEORGE — VICTORY ROAD | 393 | 0x689 | 0x8161103 | Carte 0x84 ; objet 0x87262f8 |
| progress-87 | ACE CAROLINE — VICTORY ROAD | 403 | 0x693 | 0x8161131 | Carte 0x84 ; objet 0x8726340 |
| progress-88 | ACE COLBY — VICTORY ROAD | 394 | 0x68A | 0x816111a | Carte 0x84 ; objet 0x8726328 |
| progress-89 | ACE ALEXA — VICTORY ROAD | 404 | 0x694 | 0x8161148 | Carte 0x84 ; objet 0x8726310 |
| progress-80 | BURGLAR MAX — POKEMON MANSION 4F | 454 | 0x6C6 | 0x9048a23 | Carte 0x87 ; objet 0x8739494 |
| progress-81 | BURGLAR ANSON — POKEMON MANSION 4F | 455 | 0x6C7 | 0x9048a3a | Carte 0x87 ; objet 0x87394ac |
| progress-71 | ACE DEREK — CINNABAR ISLAND GYM | 179 | 0x5B3 | 0x9048537 | Carte 0x60 ; objet 0x83bc4e8 |
| progress-72 | ACE LUCY — CINNABAR ISLAND GYM | 215 | 0x5D7 | 0x90485ae | Carte 0x60 ; objet 0x83bc500 |
| progress-73 | ACE ZAC — CINNABAR ISLAND GYM | 180 | 0x5B4 | 0x904863c | Carte 0x60 ; objet 0x83bc518 |
| progress-14 | GRUNT — NUGGET BRIDGE | 356 | 0x664 | 0x9053ba4 | Récompense 115 à 0x9053bb6 |
| progress-21 | WHITNEY — ROUTE 11 | 49 | 0x531 | 0x9052f45 | Récompense 655 à 0x9052f5a |
| progress-69 | MAY — CINNABAR ISLAND | 61 | 0x53D | 0x9047b3f | Récompense 555 à 0x9047b51 |
| progress-63 | MISTY (REMATCH) — CERULEAN CITY | 48 | 0x530 | 0x9046b4d | Récompense 544 à 0x9046b79 |
| progress-30 | ACE COLE — ROUTE 8 | 18 | 0x512 | 0x905438f | Récompense 702 à 0x90543a2 |

### Limites et reproduction

La confiance porte sur les correspondances statiques de scripts et le lecteur existant des marqueurs. Aucune campagne de 40 victoires avant/après en émulateur n’a été effectuée. Une règle statiquement vérifiée ne constitue pas une mesure de fidélité du prédicteur adverse. Les combats multi-adversaires, variantes de boss insuffisamment distinguées, Ligue et autres rencontres non répertoriées restent manuels ; aucune victoire n’est déduite en cascade. Les anciens imports doivent être actualisés pour bénéficier des nouveaux marqueurs.

Tests reproductibles : node node_modules/vitest/vitest.mjs run src/progressionRomAudit.test.ts src/progressionExtendedAudit.test.ts src/saveProgression.test.ts src/mistyAttachment.test.ts src/combatOptions.test.ts src/campaignReset.test.ts src/rivalStarter.test.ts. Les audits ROM sont ignorés explicitement si oracle/inputs/rr41.gba est absent. Les tests synthétiques activent chaque marqueur isolément, contrôlent le retrait du calculateur et vérifient la séparation Rocket/rematch, les homonymes non couverts, le réimport antérieur et les saisies manuelles.

Les tests et rapports ne contiennent aucune ROM ni sauvegarde personnelle.

Validation du 27 novembre : 131 tests ciblés réussis (7 fichiers), puis 752 tests réussis sur la suite complète (104 fichiers). Journaux : audits/progression-extension-58/.


## 0.47.13 — avant Pierre : événements et prérequis vérifiés

- Brendan (Forêt de Jade) : dresseur ROM 44, commande trainerbattle type 3 à 0x0905AFBF ; victoire flag 0x52C. L’événement de coordonnées de la carte 0x0834F214, entrée 0x0872C040, pointe vers 0x0905AF52 et mène à cette bataille. La table dresseur porte le nom Brendan et l’équipe Corphish niveau 7 / Treecko niveau 8. Les autres Brendan utilisent d’autres identifiants.
- Lass Anne (Forêt de Jade) : dresseur ROM 4, commande trainerbattle type 3 à 0x0905B7B8 ; victoire flag 0x504. Objet de carte 0x0872BFD0, script d’entrée 0x0905B7AD, même carte 0x0834F214 (section 126).
- Falkner depuis le badge de Pierre : l’objet à pointeur 0x08727CF4 mène au script 0x09050E66. Ce script contrôle le flag 0x920 et refuse l’accès à l’arène tant qu’il est absent (message : Gym fermé, visiter le musée). L’événement après la victoire de Falkner positionne ce flag à 0x09050F04. Le badge de Pierre prouve donc ce prérequis dans le parcours normal RR 4.1. Cette déduction est appliquée aux anciennes progressions déjà importées, sans persister une fausse victoire manuelle.

Les deux victoires de la forêt sont lues via leurs marqueurs propres, pas inférées du badge. Le rival de la Route 22 et Ace Nelle restent indépendants : leur présence avant Pierre dans la liste ne prouve pas qu’ils ont été battus. Pas de cascade générique sur tous les combats précédents ou les autres badges. La raison de la déduction Falkner est affichée distinctement.

Tests : scripts et empreinte de la ROM vérifiés par progressionRomAudit.test.ts ; marqueurs synthétiques isolés, négatifs des rencontres facultatives, absence de dérivation depuis les autres Brendan et retrait lors d’un import antérieur dans saveProgression.test.ts. Aucune modification de ROM ou de sauvegarde utilisateur. Les nouveaux marqueurs exigent une réimportation de la sauvegarde.


## 0.47.14 — déduction des passages obligatoires de la forêt

Cette règle remplace la limitation de 0.47.13 pour Brendan et Anne : leurs marqueurs directs ne sont plus indispensables lorsqu’un badge de Pierre est déjà présent dans une progression importée. Les détections directes restent prioritaires et ne sont pas dupliquées. Les victoires manuelles ne sont pas modifiées.

Preuve ROM additionnelle : carte 0x0834F214, layout 54×69. Les trois entrées du sud sont (28,62), (29,62), (30,62), les trois sorties du nord (4,9), (5,9), (6,9). Les événements de Brendan couvrent les cases (39,52), (40,52), (41,52), ceux d’Anne (4,12), (5,12). Une recherche sur les cases de collision 0 atteint la sortie avec les événements ouverts ; elle n’atteint plus aucune sortie si les seules cases de Brendan, ou les seules cases d’Anne, sont exclues. Le graphe ne restreint pas les différences d’élévation : il donne même plus de possibilités qu’un déplacement normal. Ces deux barrières de coordonnées sont donc des passages obligatoires, et non une supposition fondée sur l’ordre de la liste. Le test progressionRomAudit.test.ts recalcule ce résultat depuis les octets de la ROM et vérifie son empreinte. Aucun parcours de graphe n’est exécuté dans l’application.

Dans le parcours normal de Radical Red 4.1, le badge de Pierre valide donc Brendan (forêt), Lass Anne et Falkner. Le rival Route 22 et Ace Nelle restent indépendants. La déduction s’applique également aux anciennes données déjà stockées, sans nouvel import et sans écrire de marqueur artificiel dans le registre manuel. Un fichier avec des marqueurs édités ou un parcours obtenu par triche ne constitue pas une preuve historique de chaque combat.


## 0.47.16 — cinq combats supplémentaires

| Combat | Preuve lue | Script actif et contrôles ROM |
| --- | --- | --- |
| Ace Nelle — Forêt de Jade | Victoire dresseur 21, flag 0x515 | trainerbattle type 0 à 0x0905B82E ; objet 0x087362B4 de la carte 0x0873450C, section 126 |
| Tamer Ramiro — Route 18 | Victoire dresseur 308, flag 0x634 | trainerbattle type 0 à 0x09053540 ; objet 0x08721D8C de la carte 0x08350A08, section 118 |
| Major Bob — rematch | Victoire dresseur 51, flag 0x533 | trainerbattle type 1 à 0x0905A48C ; Manectite (objet 562) donnée par la commande à 0x0905A4BC ; ne partage pas le badge de la première victoire |
| Giovanni — Repaire Rocket | Événement de fin, flag 0x05F | Bataille type 3 dresseur 348 à 0x09046995 ; setflag 0x05F après victoire à 0x090469B6 |
| Giovanni — Sylphe SARL | Événement de fin, flag 0x03E | Bataille type 3 dresseur 349 à 0x09057AE8 ; setflag 0x03E après victoire à 0x09057AF2 |

Les nouveaux marqueurs de Giovanni figurent séparément dans progression-events.json : ils ne sont pas supposés équivalents à un flag de dresseur standard. Seuls les marqueurs propres à chaque événement sont lus, jamais les badges pour valider les Giovanni. Aucune validation de leurs variantes à la Caverne Azurée ou d’autres rencontres homonymes. Les trois nouvelles règles de dresseur sont ajoutées à progression-trainers.json.

Couverture : 65 groupes distincts disposant d’une détection directe (8 badges, 55 marqueurs de dresseurs et 2 événements). Les prérequis du badge de Pierre complètent les données anciennes, mais ne gonflent pas ce total car leurs groupes ont aussi leur règle propre. Le reste de la liste ne devient pas automatiquement terminé.

Validation : empreinte et commandes contrôlées dans la ROM locale de référence, cartes et noms contrôlés pour Nelle et Ramiro, récompense contrôlée pour le rematch. Les deux nouveaux événements sont négatifs dans la capture réelle précoce portant les badges de Pierre et Ondine, lue sans modification. Les cas positifs de cette extension sont testés sur des fichiers synthétiques ; aucune nouvelle campagne de cinq victoires enregistrées avant/après dans mGBA n’est revendiquée. Réimport nécessaire pour lire ces nouveaux marqueurs depuis le .sav ; retour à une sauvegarde antérieure retire les détections sans perdre les validations manuelles.


## 0.47.17 — Miguel et garde du Casino

- Miguel, Mont Sélénite : trainerbattle type 3 du dresseur 170 à 0x081606EF. Son marqueur propre 0x5AA est reconnu. En complément, le flag 0x232 est positionné après le choix du fossile, par les deux branches de récompense situées à 0x08160775 et 0x081607D9. Ces branches suivent la victoire (setvar 0x408B=1 après trainerbattle), la remise du fossile et la disparition du scientifique. Il s’agit d’un événement du scénario et non de la simple présence d’un fossile dans le sac. La détection d’événement est dédupliquée si le marqueur du dresseur est aussi présent.
- Garde du Casino : trainerbattle type 2 du dresseur 357 à 0x0816CAF5 ; texte de garde du poster à 0x08196E69 ; objet de carte 0x083BB990, pointeur de script 0x083BB9A0, carte intérieure 0x08351370 (section 94, Céladopole). Le marqueur de victoire est 0x665.

Cette extension couvre 67 groupes distincts. Les marqueurs ne sont pas déduits d’un badge ultérieur. Archer au Mont Sélénite et les autres événements encore ambigus restent manuels : le flag 0x201 n’a pas été ajouté comme preuve autonome, car une autre scène de la ROM le positionne également. Les nouveaux cas positifs sont des fichiers synthétiques vérifiés avec le parseur, pas des captures authentiques de nouvelles victoires en jeu.

## Archer au Mont Sélénite

La victoire contre Archer est lue directement par le flag du dresseur ROM #46 (0x52E). Le script 0x0904BF9C lance ce combat et son équipe de trois Pokémon commence par Glimmet au niveau 18, ce qui le distingue des autres Archer. La déduction depuis le Pont Pépite reste un recours quand ce marqueur manque. Le niveau des Pokémon et le level cap ne constituent pas une preuve de victoire.


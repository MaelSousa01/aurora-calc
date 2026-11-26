# Détection des victoires — Radical Red 4.1

## Périmètre actif

À chaque import, lecture indépendante des huit badges et des dix marqueurs de dresseurs documentés ci-dessous. La victoire initiale correspondante est masquée dans le calculateur et marquée « Confirmé dans la sauvegarde » dans la préparation. Les rematchs et les rencontres avec Giovanni ne sont pas déduits de ces badges. Un badge ultérieur ne valide pas artificiellement les badges précédents.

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

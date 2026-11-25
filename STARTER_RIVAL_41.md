# Choix du starter et rival — Radical Red 4.1

Le parseur lit le dernier bloc complet dont les signatures et checksums sont valides. Il utilise les numéros logiques de sections, jamais leur position physique.

## Champ lu

- Variable `VAR_STARTER_MON` = `0x4031`.
- Tableau `SaveBlock1.vars` à `0x1000`, index `0x31`, mots de 16 bits little endian.
- Fragmentation par blocs de `0xFF0` octets : section logique 2, offset `0x72` (`0x1000 + 2*0x31 - 0xFF0`).
- Pour ne pas confondre Bulbizarre (valeur zéro) avec une partie sans starter, vérifier aussi `FLAG_SYS_POKEMON_GET` = `0x828`, dans SaveBlock1.flags à `0xEE0`, soit section logique 1, offset `0xFE5`, bit 0.
- Valeurs : 0 = emplacement Bulbizarre, 1 = emplacement Carapuce, 2 = emplacement Salamèche.
- Starter du rival : respectivement Salamèche, Bulbizarre, Carapuce.
- Ni l’espèce actuelle, ni le lieu de rencontre d’un Pokémon, ni son évolution ne sont utilisés pour déterminer ce choix. Cela évite les erreurs avec le randomizer et les Pokémon modifiés.
- Valeurs absentes, hors limites ou flag non levé : aucune inférence, toutes les variantes restent proposées.

## Sources et vérification

Code de référence FireRed (noms et disposition mémoire) :
- https://github.com/pret/pokefirered/blob/master/include/constants/vars.h (`VAR_STARTER_MON`)
- https://github.com/pret/pokefirered/blob/master/include/global.h (`SaveBlock1`, `vars`, `flags`)
- https://github.com/pret/pokefirered/blob/master/include/constants/flags.h (`FLAG_SYS_POKEMON_GET`)
- https://github.com/pret/pokefirered/blob/master/data/maps/PalletTown_ProfessorOaksLab/scripts.inc (ordre des choix et choix opposé du rival)
- https://github.com/pret/pokefirered/blob/master/include/constants/opponents.h (426 Squirtle, 427 Bulbasaur, 428 Charmander)

Contrôles complémentaires en lecture seule sur la copie locale RR 4.1, SHA1 `964f951a0fdaf209e4ea1344883ef0d557bb3a80` :
- Scripts de réception du starter à `0x169C85` et `0x104FE68` : levée du flag 0x828, puis copie du choix temporaire 0x4001 vers 0x4031.
- Script rival à `0x160950` : valeur 2 vers le dresseur 426 à `0x1609DC`, 1 vers 427 à `0x1609E7`, 0 vers 428 à `0x1609F2`.
- GetVarPointer, chemin des variables standard à `0x6E4EE` : adresse SaveBlock1 + 2*var - 0x7000, équivalente à vars + 2*(var-0x4000). L’interception CFRU à `0x1042DC4` conserve le chemin standard pour 0x4031 ; sa logique étendue est à `0x10B9000`.
- Deux sauvegardes existantes ont bien le flag reçu et la valeur 0 ; la variable de scène du laboratoire 0x4055 est à 6 au même emplacement logique attendu. Aucune sauvegarde réelle n’est distribuée.

Les tests synthétiques couvrent les trois valeurs, le flag absent, une valeur invalide, la sélection du dernier bloc valide et le filtrage de toutes les variantes des combats du rival. Les tests ne constituent pas de nouvelles décisions observées de l’IA.

Aucune ROM, capture ou sauvegarde personnelle n’est incluse dans le site.

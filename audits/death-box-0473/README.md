# Boîte 25 — 0.47.3

Tout occupant de la boîte 25 devient un décès permanent dans le registre du joueur. Les autres boîtes ne changent pas. Les Pokémon ne sont pas effacés de la collection ; ils apparaissent au mémorial, sont exclus des vivants et invalident les anciennes sélections du calculateur. Les paires Soul Link enregistrées suivent la propagation existante.

La règle est appliquée à l’import et via validateState aux anciens suivis déjà enregistrés/restaurés. Les décès manuels, les motifs existants et les identifiants par joueur sont préservés ; la migration est idempotente.

803 tests réussis (108 fichiers), TypeScript et build réussis ; 29 contrôles HTTP et les trois Workers compilés valides. Les 9 nouveaux cas couvrent import de sauvegarde synthétique binaire de la boîte 25, autres boîtes et numéro 250, migration, persistance du décès, motifs manuels et propagation aux partenaires. Le parseur conserve son test de lecture du dernier emplacement de la boîte 25 ; les anciens tests de mort manuelle utilisent désormais la boîte 24 afin de ne pas dépendre d’un Pokémon déjà mort.

# 0.47.46 — 2 décembre 2026

- Correction du nom de sprite de Cheniselle Cape Sable pour utiliser la version transparente.
- Pastilles françaises originales partagées entre le calculateur et la préparation des boss, avec conservation des multiplicateurs.

# 0.47.45 — 2 décembre 2026

- Préparer un boss utilise toute la largeur disponible, avec des sprites plus lisibles.
- Les formes standard utilisent prioritairement les sprites transparents ; correction du fond vert de Tapatoès. Les formes exclusives RR conservent leurs ressources dédiées.

# 0.47.44 — 2 décembre 2026

- Calculateur adapté automatiquement aux fenêtres étroites et écrans verticaux, sans modifier la disposition ultra-large.
- Battle Readiness conserve ses six cibles par ligne dans un défilement horizontal local.

## 0.47.43 - 2 décembre 2026

- Pastille de détection de l’équipe du rival retirée du bandeau, détection et variante conservées.
- Portraits locaux vérifiés : classes de dresseurs complétées, liens Lorelei/Agatha corrigés, portraits doubles pour les duos. Chargement externe supprimé du sélecteur.

## 0.47.42 - 1er décembre 2026

- Icônes d’objets : priorité aux sprites transparents pour les objets standards, à la place des images avec fond de palette opaque. Repli Radical Red conservé pour les objets spécifiques.

## 0.47.41 - 1er décembre 2026

- Bandeau du combat remanié : portrait plus grand, dresseur et lieu hiérarchisés, variante du rival en badge, import secondaire.
- Date du dernier import retirée de l’affichage. Recherche, pagination, sélection des combats et import conservés.

## 0.47.40 - 1er décembre 2026

- Types en français dans les sélecteurs, valeurs canoniques du moteur conservées.
- Avantage vitesse/dégâts et risques de K.-O. présentés séparément dans le PC. Priorités adverses distinctes des risques mortels.
- Retrait du repère Duel affiché et de son encadrement dans Battle Readiness ; indicateurs de modifications manuelles conservés.

## 0.47.39 - 1er décembre 2026

- Indicateurs de modifications manuelles par champ avec retour sélectif à la valeur importée, au build du boss ou à la valeur initiale. Les autres essais et conditions du duel sont conservés.
- Repère Duel affiché dans Battle Readiness, lié à l’individu allié et à l’emplacement adverse réellement ouverts dans le calculateur.

## 0.47.38 - 1er décembre 2026

- Lignes d’attaques du duel à hauteur commune, alignées entre les deux colonnes même avec des alertes de K.-O. asymétriques. Ordre des attaques et calculs conservés.

## 0.47.37 - 1er décembre 2026

- Carte des types compactée en lignes, avec badges d’origine à taille native et multiplicateur affiché une seule fois par catégorie.
- Cartes du PC : sprite, vitesse et dégâts infligés/reçus mis en avant ; niveau et provenance secondaires. Tri, critères et alertes de risque conservés.

## 0.47.36 - 1er décembre 2026

- Fiches Pokémon alignées par lignes partagées sur PC, y compris les statistiques et les PV malgré des cartes de types de hauteurs différentes.
- Libellés Talent, Objet et Statut ajoutés au-dessus des contrôles.
- Compteurs d’effets actifs sur les panneaux Pièges et écrans et Autres effets, avec détail par camp au survol. Aucun changement de calcul.

## 0.47.35 - 1er décembre 2026

- Utilisation des badges Pokémon français exacts du site de référence, stockés localement. Suppression des pictogrammes génériques.
- Suppression du bouton d’information et de la pointe du cadre des types.

## 0.47.34 - 1er décembre 2026

- Types du calculateur : badges colorés avec icônes et carte des résistances, fortes résistances, vulnérabilités et immunités.
- Lignes vides retirées ; blocages contextuels et avertissements de calcul conservés séparément. Table RR et calcul des dégâts inchangés.

## 0.47.33 - 1er décembre 2026

- Application du thème Gris acier approuvé : fond gris sombre, panneaux neutres, accents bleu clair.
- Harmonisation des menus, champs et états de sélection ; couleurs des risques et des types conservées.

## 0.47.32 - 1er décembre 2026

- Calculateur et Battle Readiness épurés : textes répétitifs retirés, explications et limites disponibles à la demande.
- Options de restauration et détails des statistiques regroupés dans des sections repliées ; alertes de surcharge et conflits toujours visibles.

## 0.47.31 - 1er décembre 2026

- Menu des combats : palette marine et glacier, y compris les lignes sélectionnées et la pagination.
- Pagination : conservation du focus au retour à la première page et à l’arrivée sur la dernière, sans fermeture du menu. Bornes inactives explicites et protégées.

## 0.47.30 - 1er décembre 2026

- Calculateur et Battle Readiness : boutons hiérarchisés, états activés contrastés, sprites et contrôles plus lisibles, panneaux et espacements harmonisés en Marine & glacier.
- Commandes de restauration et de réinitialisation visuellement distinctes ; aucun changement du calcul des dégâts ni des règles de combat.

## 0.47.29 — 1er décembre 2026

- Météo et Terrain centrés dans le bandeau partagé, avec libellés centrés au-dessus des listes.
- Pièges, écrans et autres effets : conteneurs explicites côte à côte, votre camp à gauche et le camp adverse à droite. Correction de la disposition native des blocs details.

## 0.47.28 — 1er décembre 2026

- Fond général presque noir pour renforcer le contraste avec les panneaux bleu marine.

## 0.47.27 — 1er décembre 2026

- Palette Marine & glacier approuvée ; calculateur en largeur fluide, deux fiches larges et terrain horizontal. Face-à-face supprimé, avantage de vitesse conservé sur une ligne.
- PC Battle Readiness : mise en avant des Pokémon ayant l’avantage de vitesse et un minimum de dégâts infligés supérieur au maximum reçu, en pourcentage des PV, sur les jets normaux et à priorité égale.
- Comparaison contre l’adversaire sélectionné, filtre des avantages, alertes K.-O./critique/priorité et prise en compte des PP connus, immunités et protections à 1 PV. Aucun score heuristique ni probabilité ajoutés.

## 0.47.26 — 1er décembre 2026

- Calculateur et Battle Readiness : initialisation systématique à 100 % de PV, indépendamment des PV de la sauvegarde. Réimport et nouveaux matchups utilisent les PV maximaux ; ajustements manuels possibles et identifiés séparément.
- Anciens brouillons sans provenance des PV migrés vers 100 %, sans modifier les données importées ni les collections.

## 0.47.25 — 1er décembre 2026

- Refonte visuelle des trois onglets, inspirée de King’s Shield : surfaces anthracite, navigation compacte, accents violets et dorés, cartes et contrôles harmonisés.
- Vue du duel avec sprites, PV et avantage de Vitesse directement au-dessus des attaques.
- Battle Readiness : grandes cartes de sélection et six cibles par ligne ; éditeur PC et préparation des boss modernisés.
- Accès à l’import .sav dans l’en-tête ; données et moteurs de calcul inchangés.

## 0.47.24 — 1er décembre 2026

- Compteurs d’utilisations à gauche des attaques de placement : Danse Lames, Danse Draco, Cognobidon, Machination, Plénitude, Gonflette, Papillodanse, Hâte, Mur de Fer, Rengorgement et Enroulement. Appliquent les boosts aux dégâts, statistiques et Vitesse ; Cognobidon maximise l’Attaque.
- Compteurs propres à chaque Pokémon, conservés à la navigation et remis à zéro à la réinitialisation. Les PV restent ceux renseignés par le joueur : ces compteurs décrivent les placements déjà réalisés, sans simuler les tours ni les soins.

## 0.47.23 — 30 novembre 2026

- Réglage visible du nombre de coups de Baston (2 à 5), avec rappel de sa mécanique Radical Red 4.1. Le nombre d’alliés vivants ne modifie pas cette attaque dans RR.

## 0.47.22 — 30 novembre 2026

- Battle Readiness utilise toujours Froussardine Banc (normal et Sevii), pour les sprites, statistiques et dégâts, indépendamment du choix Solo/Banc du duel.

## 0.47.21 — 30 novembre 2026

- Sélecteur Solo / Banc pour Froussardine et sa variante Sevii dans le calculateur, avec les statistiques et sprites de chaque forme.

## 0.47.20 — 30 novembre 2026

- Déductions de progression : HM01 dans le sac valide les combats du S.S. Anne ; les victoires du Pont Pépite valident Miguel et Archer du Mont Sélénite. Le Rocket du pont valide ses cinq prédécesseurs.
- Les déductions sont recalculées depuis le sac et la progression du joueur actif, sans figer des victoires à partir d’un ancien import.

# Changelog

## 0.47.19 - 30 novembre 2026

- Bouton « Actualiser la sauvegarde » en haut du calculateur avec date du dernier import ; réutilisation du parcours d’import existant, sans quitter le calculateur ni effacer la progression.

## 0.47.18 - 30 novembre 2026

- Collection : bouton « Remettre vivant » pour annuler explicitement une déclaration de mort, avec trace dans le journal et conservation des données du Pokémon.
- Réintégration dans une place libre de Battle Readiness sans remplacer les autres membres ; disponibilité via le PC si l’équipe est complète.
- Boîte 25 : réactivation bloquée tant que le Pokémon s’y trouve ; déplacer dans le jeu et réimporter avant réactivation.

## 0.47.17 - 28 novembre 2026

- Bandeau de vitesse : comparaison explicite des vitesses, formulation spécifique sous Distorsion et couleur d’avantage cohérente ; aucune promesse d’ordre des actions.
- Victoires : Miguel au Mont Sélénite et garde du Casino détectés via leurs marqueurs propres ; choix du fossile comme preuve d’événement complémentaire, sans inférence depuis les objets du sac.
- Classement des attaques par dégâts décroissants conservé.

## 0.47.16 - 28 novembre 2026

- Cinq détections supplémentaires : Ace Nelle, Tamer Ramiro, rematch du Major Bob, Giovanni au Repaire Rocket et à la Sylphe.
- Lecture des marqueurs d’événement après victoire pour les deux Giovanni ; séparation des badges, rematchs et autres rencontres homonymes.

## 0.47.15 - 28 novembre 2026

- Chaque réimport reprend la composition et l’ordre de l’équipe réelle pour Battle Readiness.
- Les Pokémon importés sont reconstruits depuis le nouveau fichier : anciens essais de builds et conditions individuelles réinitialisés avec message explicite. Les essais restent disponibles entre imports ; le terrain du même combat, les builds adverses et les Pokémon hors collection sont préservés.

## 0.47.14 - 28 novembre 2026

- Le badge de Pierre valide aussi Brendan et Lass Anne, passages obligatoires de la forêt vérifiés dans la ROM ; correction effective sur les données déjà importées, sans réimport. Les rencontres facultatives restent indépendantes.

## 0.47.13 - 28 novembre 2026

- Badge de Pierre : Falkner déduit du prérequis du musée vérifié dans la ROM ; les combats facultatifs ne sont pas validés en cascade.
- Détection des victoires de Brendan et Lass Anne dans la Forêt de Jade par leurs marqueurs ROM propres.

## 0.47.12 - 28 novembre 2026

- Réimport : nouvelles attaques de la sauvegarde prioritaires sur un ancien essai manuel, pour tous les membres de Battle Readiness, sélectionnés ou non. Réparation des anciens conflits persistés, sans effacer les autres réglages ni l’équipe de comparaison.

## 0.47.11 - 28 novembre 2026

- Talent natif RR « Wandering Soul » reconnu sous le nom moteur « Wandering Spirit » (Âme Vagabonde) : Tutafeh de Galar et les autres porteurs restent calculables, y compris avec un ancien import.

## 0.47.10 - 28 novembre 2026

- Calculateur : retrait du bandeau « Entrée et fin de tour » ; calcul des dégâts et alertes de risque inchangés.

## 0.47.9 - 27 novembre 2026

- Alertes de K.-O. : suppression de la mention critique redondante lorsqu’un K.-O. est déjà possible en dégâts normaux. L’alerte critique reste affichée lorsqu’elle révèle un risque supplémentaire.

## 0.47.8 - 27 novembre 2026

- Battle Readiness : conditions individuelles reconstruites pour chaque paire ; Abri, Coup de Main et Vampigraine ne sont plus transférés aux autres Pokémon. Les écrans et effets de camp restent communs.
- Alertes de K.-O. : pourcentage et protection cohérents avec le scénario normal ou critique affiché ; alertes de critiques mortels conservées en mode normal.

## 0.47.7 - 27 novembre 2026

- Statut d’enregistrement réel, export immédiat et nouvelle tentative en cas d’échec du stockage local.
- Récupération exacte des suivis illisibles ; restauration confirmée avec export préalable et remplacement transactionnel des sessions.
- Table des types explicitement théorique ; attaques offensives sans dégâts identifiées dans le contexte du duel via le moteur existant, y compris Gravité et Brise Moule.

## 0.47.6 — 27 novembre 2026

- Préparer un boss : récompenses documentées affichées en pastilles cadeau orangées avant le cap de niveau ; aucun gain inventé pour les rencontres sans donnée.

## 0.47.5 — 27 novembre 2026

- Battle Readiness : sens des dégâts choisi uniquement par clic sur les sprites, suppression des deux boutons redondants.
- Échanges rapides entre les six emplacements et les Pokémon vivants du PC, avec recherche et sprites.
- Réorganisation par glisser-déposer et boutons de déplacement accessibles ; équipe de comparaison conservée dans la session du calculateur par joueur.

## 0.47.4 — 27 novembre 2026

- Collection : uniquement les cartes, suppression du choix liste/cartes.
- Calculateur : le sélecteur de combat et son menu restent sous l’en-tête de navigation pendant le défilement.

## 0.47.3 — 27 novembre 2026

- Boîte 25 : décès détectés à l’import et pour les collections déjà enregistrées ; historique préservé, exclusion des Pokémon vivants et propagation Soul Link aux paires enregistrées.

## 0.47.2 — 27 novembre 2026

- Infobulles du calculateur et de Battle Readiness : descriptions mécaniques exactes Smogon/Pokémon Showdown en anglais, noms français conservés.
- Référence de génération 8 lorsque disponible ; détails Radical Red 4.1 conservés séparément, sans modification des calculs.
- Source épinglée, provenance et licence MIT ; textes longs lisibles par défilement, liens de source accessibles.

## 0.47.1 — 27 novembre 2026

- Calculateur : rebase des Pokémon sur chaque import et contrôle de leur identité OT/PID ; surcharges de build explicites, conflits visibles et retour aux données importées.
- Conservation du terrain et des effets de camp entre matchups ; état individuel mémorisé par Pokémon, sans transfert.
- Distinction entre consultation et nouvelle entrée ; réinitialisations séparées Pokémon, terrain et combat.
- Migration des brouillons 0.47.0, copie de secours locale, contrôles des données restaurées et isolation des joueurs.
- Aucun changement de simulation, de prédicteur adverse, de budget de recherche ou de présentation générale.

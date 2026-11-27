# Descriptions du calculateur — 0.47.2

Les noms français sont conservés. À la demande de l’utilisateur, les textes mécaniques Smogon sont affichés en anglais exact, sans traduction automatique.

Source : https://github.com/smogon/pokemon-showdown/tree/c7fa6f16503de510c319239b5b2d29d4f7abd8c4/data/text ; commit c7fa6f16503de510c319239b5b2d29d4f7abd8c4 ; licence MIT. Le catalogue contient 901 attaques, 312 talents et 569 objets. Le champ desc est utilisé, ou shortDesc lorsque le premier manque. Les variantes gen9 puis gen8 sont appliquées pour correspondre au socle du moteur ; les descriptions des attaques récentes restent celles disponibles dans la source. Chaque entrée conserve sa ligne de provenance.

Les données sont embarquées localement : aucune requête Smogon à chaque survol. Les caractéristiques chiffrées et les calculs restent ceux du moteur RR 4.1. Le texte RR est distinct des règles officielles Smogon. Pour un élément propre à RR sans équivalent Smogon, le texte RR est prioritaire ; à défaut des deux, l’ancien texte du jeu reste un repli explicitement signalé.

Les infobulles sont défilantes, accessibles au clavier et au survol, et permettent de consulter un lien de source sans se fermer immédiatement. Aucun moteur de simulation ou de décision n’est modifié.

Validation : 794 tests réussis (107 fichiers), TypeScript et build réussis. 23 contrôles navigateur réussis dans Edge, dont les descriptions d’attaque, talent et objet, le lien de source et la lisibilité du texte long. Le contrôle reprend également les parcours de synchronisation et de persistance précédents. Journaux : audits/calculator-descriptions-0472/.

Limite : Smogon décrit les règles officielles, pas toutes les adaptations de Radical Red. Cette différence est indiquée dans l’infobulle et la référence RR reste visible. Aucune équivalence non vérifiée n’a été transformée en règle du calculateur.

# Radical Link — Radical Red 4.1

Application web locale en français, React / TypeScript / Vite. Version **0.47.33**. Configuration : Radical Red 4.1, Default, Minimal Grinding, rencontres aléatoires Scaled ; talents et attaques non randomisés.

Le [cahier des charges](CAHIER_DES_CHARGES.md) est l’unique référence pour les exigences, leur statut et le travail restant. Ce guide explique comment utiliser l’application. Les [anciennes notes](HISTORIQUE_AVANT_NETTOYAGE_0_30.md) sont archivées et ne décrivent pas l’état actuel.

Le [rapport 0.42](PRECISION_ET_PERFORMANCE_0_42.md) décrit l’alignement des prédictions et les optimisations de calcul.

Le [rapport universel 0.41](AUDIT_UNIVERSEL_0_41.md) présente le diagnostic de tous les blocs Default et la comparaison avant/après.

Le [rapport moteur 0.40](OPTIMISATION_MOTEUR_0_40.md) détaille les correctifs, les benchmarks et les limites encore ouvertes, notamment Bugsy.

Le [rapport du prédicteur 0.47](AUDIT_PREDICTEUR_0_47.md) détaille les corrections, les règles sourcées, les tests et les incertitudes restantes. Les probabilités globales de l’IA restent inconnues ; les poids de recherche ne sont pas des fréquences ROM.

## Démarrer et mettre à jour

Installer Node.js 22 ou 24, extraire tout le ZIP, puis ouvrir `Lancer.cmd`. Le lanceur utilise directement la version compilée incluse, sans `npm ci`, et ouvre http://127.0.0.1:5173. Garder sa fenêtre ouverte pendant l’utilisation.

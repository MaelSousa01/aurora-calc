# Corrections du calculateur PC — 0.47.8

27 novembre 2026.

- Battle Readiness reçoit les conditions globales et de camp non fusionnées, puis réinjecte Abri, Coup de Main et Vampigraine pour les seuls individus de chaque paire. Les conditions de camp restent partagées. Aucun changement du moteur de dégâts ou de l’IA.
- KoRiskSummary utilise le scénario sélectionné pour le pourcentage principal et la protection. Le mode normal conserve l’alerte de critique mortel ; le mode critique n’affiche plus le pourcentage normal comme risque principal. Les pourcentages restent conditionnels à la touche et au scénario critique, sans probabilité de critique inventée.
- Les corrections de protection des données et d’immunités de 0.47.7 sont incluses dans la même livraison publique.

Validation : 825 tests réussis sur 111 fichiers, contrôle TypeScript et build de production réussis. Sept contrôles navigateur réussis, profil Edge isolé, données synthétiques. Aucun plantage JavaScript ni erreur console applicative pendant ces contrôles. Le favicon local reste absent ; l’avertissement Vite sur la taille des chunks reste inchangé.

Cas vérifiés : Abri sur le seul Pokémon protégé, second Pokémon toujours vulnérable, conditions inversées pour les attaques adverses, écrans conservés, Coup de Main et Vampigraine propres à l’individu, pourcentage normal/critique et protection correspondant au scénario affiché, alerte de critique mortel conservée en mode normal.

Reproduction depuis source : npm test ; npm run build ; node scripts/calculator-browser-fixtures.mjs ; node audits/readiness-context-0478/browser-test.mjs.

Fichiers de preuve : tests.log, build.log, browser.log, browser.json et critical-mode.png. Les autres améliorations ergonomiques de l’audit ne font pas partie de cette correction.

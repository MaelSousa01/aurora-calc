# Radical Link 0.47.2

Application existante Radical Red 4.1 Default/MGM, import .sav local et données propres au navigateur.

Consulter CHANGELOG.md et RAPPORT_CALCULATEUR_0_47_1.md pour les corrections de synchronisation et de terrain.

Production : npm run build. Tests : npm test. Contrôle navigateur Windows : npm run test:calculator-browser (Edge ou Chrome installé). Hébergement : node scripts/check-sites.mjs.

La ROM, les sauvegardes personnelles et les outils mGBA sont exclus de ce dépôt et du site.

Descriptions du calculateur : Smogon/Pokémon Showdown, texte anglais exact, licence MIT (public/licenses/pokemon-showdown.txt). Source épinglée dans src/data/smogon-descriptions-source.json. Mise à jour explicite : node scripts/sync-smogon-descriptions.mjs.

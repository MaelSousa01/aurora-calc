# Radical Link — préparation ChatGPT Sites

Copie de déploiement du code React/TypeScript actuel, sans refonte de l’interface.

- Manifest statique : `.openai/hosting.json`, sortie `dist/`.
- Import `.sav` et `.srm` : traitement dans le navigateur, aucun serveur d’upload.
- Campagne : localStorage ; points de reprise : IndexedDB. Chaque navigateur/profil conserve son propre suivi. Deux utilisateurs du même profil partagent donc son stockage.
- L’hébergement possède une origine différente de localhost : le suivi local existant ne migre pas automatiquement. Utiliser Exporter / restaurer le suivi si nécessaire.
- Les sprites et certaines références externes utilisent les services existants ; une connexion Internet reste nécessaire.
- Combat en cours et historique restent masqués comme dans l’application actuelle, leur code et les Workers sont conservés.
- Aucun fichier ROM, sauvegarde personnelle, état mGBA, capture expérimentale ou outil mGBA n’est inclus. Les tests et fixtures locales ne sont pas transférés.

## Contrôles

`npm run build`

`node scripts/check-sites.mjs`

Le contrôle vérifie les réponses HTTP et types MIME du build, puis exécute les Workers compilés (simple, parallèle et reprise) avec des Pokémon entièrement synthétiques. Il ne constitue pas un test de navigateur ni un test contre la ROM.

Avant copie : 38 tests ciblés réussis et 8 contrôles Workers réussis sur le projet d’origine. Sur la copie : 24 ressources statiques vérifiées et trois contrôles de Workers compilés réussis.

## État

Site enregistré dans Sites, version préparée sans déploiement. Les URL de déploiement Sites sont des URL de production ; aucune publication, même privée, ne doit être déclenchée sans l’accord de l’utilisateur. Le service ne renvoie pas encore d’URL d’aperçu hébergée. Les contrôles sur l’origine HTTPS définitive et le rendu navigateur restent à réaliser après autorisation.

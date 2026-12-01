# Contexte Produit — ShapeMeMore

- **Mode :** Outil Perso
- **Repo :** `https://github.com/Waspische/ShapeMeMore`

## Vision & Proposition de valeur
Aider un utilisateur solo à tenir une routine matinale quotidienne (15 à 45 min) sur tapis au réveil, adaptée à son état réel du jour, affichée sur tablette Android (direct ou cast TV) ou navigateur TV/PS5 tout en lançant sa playlist Spotify directement depuis l'app.

## Stack technique
- PWA statique vanilla HTML5 / CSS3 / ES Modules (`0` build, `0` dépendance npm : `src/app.js`, `src/catalog.js`, `src/engine.js`, `src/spotify-player.js`, `src/studio-audio.js`, `src/studio-fx.js`), Service Worker network-first (`sw.js` `v15`), stockage `localStorage`, déployée sur GitHub Pages.
- Audio studio, Spotify & voix coach : synthétiseur Web Audio + 90 clips MP3 pré-générés (`assets/voice/denise/`, `fr-FR-DeniseNeural` 1.0×, gain `1.85×` + `DynamicsCompressorNode`) lus sur Web Audio API pour ressortir par-dessus Spotify sans coupure ; intégration playlists Spotify via Spotify IFrame API (`EmbedController`, 0 OAuth, lecteur `80px` hors-écran), plus analyse rythmique FFT locale (micro ou beat virtuel).
- Visuels exercices : GIFs animés issus de [`JahelCuadrado/ExerciseGymGifsDB@v1.1.0`](https://github.com/JahelCuadrado/ExerciseGymGifsDB) via `jsDelivr` (tapis / poids du corps).
- Rappels matinaux via `ntfy.sh` déclenchés par cron serveur.

## Contraintes majeures
- Zéro friction au réveil (lancement rapide, pas d'inscription).
- Maintenance quasi nulle, coût 0 €.
- Tapis seul (poids du corps, mobilité, étirements, méditation guidée).
- Usage 100 % personnel (pas de données personnelles tierces, zéro envoi audio/micro).

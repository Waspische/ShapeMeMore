# Contexte Produit — ShapeMeMore

- **Mode :** Outil Perso
- **Repo :** `https://github.com/Waspische/ShapeMeMore`

## Vision & Proposition de valeur
Aider un utilisateur solo à tenir une routine matinale quotidienne (15 à 45 min) sur tapis au réveil, adaptée à son état réel du jour, affichée en mode show TV (AirPlay/Cast ou navigateur TV/PS5) tout en gardant sa playlist Spotify en fond.

## Stack technique
- PWA statique vanilla HTML5 / CSS3 / ES Modules (`0` build, `0` dépendance npm : `src/app.js`, `src/catalog.js`, `src/engine.js`, `src/studio-audio.js`, `src/studio-fx.js`), Service Worker network-first (`sw.js` `v11`), stockage `localStorage`, déployée sur GitHub Pages.
- Audio studio & voix coach : synthétiseur Web Audio + 90 clips MP3 pré-générés (`assets/voice/denise/`, `fr-FR-DeniseNeural` 1.08×, ~2,5 Mo) lus sur Web Audio API pour se mixer par-dessus Spotify sans coupure, plus analyse rythmique FFT locale (micro ou beat virtuel).
- Visuels exercices : GIFs animés issus de [`JahelCuadrado/ExerciseGymGifsDB@v1.1.0`](https://github.com/JahelCuadrado/ExerciseGymGifsDB) via `jsDelivr` (tapis / poids du corps).
- Rappels matinaux via `ntfy.sh` déclenchés par cron serveur.

## Contraintes majeures
- Zéro friction au réveil (lancement rapide, pas d'inscription).
- Maintenance quasi nulle, coût 0 €.
- Tapis seul (poids du corps, mobilité, étirements, méditation guidée).
- Usage 100 % personnel (pas de données personnelles tierces, zéro envoi audio/micro).

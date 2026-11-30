# Journal des Décisions (ADR / RFC)

| Date | Décision | Contexte | Options écartées |
| :--- | :--- | :--- | :--- |
| 2026-11-27 | Initialisation en Mode **Outil Perso** | Besoin personnel de routine sport matinale sur TV ; pas d'objectif commercial en V1. | Cycle complet Business (`/pm-market`, `/pm-redteam`, TDD lourd). |
| 2026-11-27 | Création du repo `Waspische/ShapeMeMore` | Point de départ vierge pour l'outil. | — |
| 2026-11-27 | PWA statique vanilla JS (tapis seul) | Évite build/dépendances et permet de garder Spotify en fond sans coach vidéo. | App native TV, génération IA via VPS, contrôle du tempo, compteur de streak, intégration API Spotify. |
| 2026-11-27 | Rappels matinaux `ntfy.sh` via cron serveur | Besoin de notification fiable sur iPhone au réveil avec lien direct vers l'app. | Web Push PWA (fragile sur iOS), backend dédié. |
| 2026-11-30 | Circuits coach par blocs/tours + GIFs `ExerciseGymGifsDB` + sas 5s auto + voix FR + confettis | Suite au test terrain : éviter 27 exos empilés, assurer des GIFs fluides, enchaîner automatiquement sans toucher l'écran et guider posture/respiration à la voix. | 2 photos `free-exercise-db` alternées, progression 100 % manuelle sans enchaînement auto. |
| 2026-11-30 | Refonte **THE MORNING SHOW** en modules ES vanilla (`studio-audio.js`, `studio-fx.js`) | Transformer l'app en expérience matinale énergique et réactive à la musique (Portail du Matin, Show TV plein écran, Mur de tes Matins sans culpabilité) sans alourdir la stack. | Monolithe dans `app.js`, migration Vite + Three.js/WebGL, compteur de streak punitif. |
| 2026-11-30 | Voix coach neurale statique **Denise 1.08×** (`90` MP3 `edge-tts` sur Web Audio API) | Remplacer la voix robotique `window.speechSynthesis` par une voix naturelle identique sur Mac/iPhone/TV et mixée par-dessus Spotify sans coupure. | `speechSynthesis` seule, `<audio>` HTML5 (coupe la lecture Spotify sur iOS), API TTS cloud payante. |

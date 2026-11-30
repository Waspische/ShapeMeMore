# ShapeMeMore — "THE MORNING SHOW" Design Spec

**Date:** 2026-11-30  
**Mode:** Outil Perso (`Waspische/ShapeMeMore`)  
**Scope:** Refonte visuelle, cinétique et fonctionnelle complète (Approche B — Modules ES Vanilla)

---

## 1. Intent & Why

ShapeMeMore aide un utilisateur solo à tenir sa routine matinale sur tapis, lancée sur TV (AirPlay/Cast ou navigateur TV/PS5) ou iPhone **dès le matin**, avec sa playlist Spotify en fond.

Le design initial (`system-ui`, palette gris/teal plate, cartes statiques, topbar utilitaire) était ressenti comme morne. L'objectif est de transformer l'app en **un vrai moment de plaisir, d'énergie et de mouvement** — un studio matinal vivant et cinétique qui donne le sourire dès l'ouverture et fait vibrer le salon avec Spotify.

---

## 2. Goals, Non-Goals & Anti-Goals

### Goals
- **Portail du Matin** dès la seconde 0 : accueil contextualisé (*"Le salon est à toi • Ta playlist en fond"*), ambiance aurora vivante qui s'adapte à l'énergie, **Orbe Mission** pré-rempli + roulette `🎲`, lancement 1-clic avec transition **Warp**.
- **Sync Musique Live (Spotify dans le salon)** : analyse FFT micro **100 % locale** (`echoCancellation: false`, `noiseSuppression: false`, `autoGainControl: false`, jamais routée vers `destination`) faisant pulser les faisceaux aurora, les particules et un égaliseur radial autour du GIF sur la basse, avec fallback **Beat Virtuel** fluide.
- **Show TV Plein Écran chorégraphié** : suppression de l'effet "formulaire", timeline segmentée par phase, tampon choc `3 · 2 · 1 · GO!`, flash `⚡ MI-TEMPS`, coach à projecteur dynamique (**Posture** en sas 5s → **Respiration** pendant l'effort), swap d'exercice 1-clic (en aperçu et en direct), power-ups `+10s Bonus` / `+15s Récup`, **Sanctuaire Lotus 4-1-4** en récupération avec aperçu du prochain mouvement, **Mode Cinéma** auto-dim et raccourcis clavier/TV.
- **Audio Studio Web Audio** : synthétiseur natif sans aucun MP3 externe et sans couper Spotify.
- **Victoire & Mur de tes Matins** : feux d'artifice + double canon confettis, titre fun du jour débloqué, défi optionnel **`60s Finisher`**, et mosaïque visuelle colorée des séances terminées (`smm_wall`).
- **Zéro régression** : préserver toutes les règles métier existantes (`15/30/45 min`, blocs/tours sans yoyo debout/sol, sas 5s, voix FR + sélecteur, variété `Nuit courte / HS`, ajout méditation perso, favoris, rappel `ntfy.sh`, anti-répétition 48h `smm_recent`, Wake Lock, PWA offline).

### Non-Goals
- Aucun backend, aucun compte utilisateur, aucune intégration API/OAuth Spotify.
- Aucune dépendance npm runtime, aucun bundler/build step.
- Aucun enregistrement audio ni transmission réseau des données micro ou d'historique.

### Anti-Goals
- **Aucun compteur de streak punitif** (`docs/kb/02-decisions.md`). Le Mur de tes Matins ne remet jamais rien à zéro et ne culpabilise jamais.
- **Aucune coupure de Spotify** : l'analyseur micro n'est jamais routé vers `destination`, et les sons studio restent désactivables en 1 clic (`Sons : ON/OFF`).
- **Aucune dégradation perf/a11y** : `prefers-reduced-motion` respecté, pause sur `document.hidden`, pas de CSS `--beat` muté sur `:root` à 60Hz.

---

## 3. Constraints

- **Stack** : HTML5 / CSS3 / ES Modules natifs, `0` build, `0` dépendance npm, GitHub Pages, `localStorage`.
- **Dark-only studio** : `<meta name="color-scheme" content="dark">`, `manifest.json` `#04050a`.
- **GIFs fond blanc** : `ExerciseGymGifsDB@v1.1.0` encadrés dans un squircle blanc intentionnel bordé d'un halo lumineux.
- **Tests & SW** : tous les tests Node (`node --test tests/*.test.mjs`) verts ; `sw.js` en `shapememore-v9` incluant tous les nouveaux modules.

---

## 4. Approach Chosen

**Approche B — Modules ES Vanilla découpés** :
- `src/engine.js` (pur, testé Node) : `focus`, `missionName`, `swapExerciseInSession`, `computePhaseSegments`, `buildFinisherStep`, `loadMorningWall`/`recordMorningEntry`, `getCurrentWeekActivity`, `pickMorningTitle`, `summarizeSessionZones`, `toLocalDateKey`.
- `src/studio-audio.js` : `createStudioAudio` (Web Audio synth) + `createBeatEngine` (`"sim" | "mic" | "off"`).
- `src/studio-fx.js` : boucle Canvas 60fps unifiée (`#stage-canvas`, `#radial-eq`, `#fx-canvas`, GPU transforms sur cibles directes).
- `index.html`, `style.css`, `src/app.js`, `manifest.json`, `icon.svg`, `sw.js` (`v9`).

---

## 5. Settled Edge Cases

1. **Finisher & `smm_wall`** : `smm_wall` stocke 1 entrée par séance terminée (upsert par `id` pour que le choix de ressenti `⚡/😎/🔥` et `finisherDone: true` mettent à jour la tuile du jour sans doublon). Dates locales `YYYY-MM-DD` (jamais UTC). `Quitter` pendant un Finisher ramène à la vue Victoire, et le favori sauvegarde toujours la séance complète d'origine.
2. **Médias & Méditation** : en `Nuit courte / HS` + `focus === "all"`, l'Orbe Portail affiche un lotus calme au lieu du GIF si `kind === "meditation"`, et l'Aperçu masque l'inspecteur GIF.
3. **Focus & Catalogue** : en `energy === "low"`, le focus `cardio` est désactivé (`all` utilisé). `pickDistinct` partitionne les exercices correspondant au focus avant les autres ; `pickTheme` filtre `prevThemeId` d'abord pour éviter de rester bloqué sur un seul thème lors des rerolls.
4. **Lecteur TV** : `swapExerciseInSession` filtre sur `owningBlock.posture` (jamais `targetStep.posture` si `block.posture === null`). `stepTotalSec` gère les power-ups `+10s/+15s` sans muter `step.duration`. `MI-TEMPS` est protégé par `halfwayFired`. `Space` utilise `e.preventDefault()` pour éviter le double-clic sur le bouton focusé.
5. **Micro & Préfs** : `smm_prefs` ne restaure jamais `"mic"` au démarrage (rétrogradé en `"sim"`). `Sons: OFF` coupe uniquement les SFX, jamais le Beat Engine.
6. **Compatibilité** : `computePhaseSegments` renvoie `endIndex` inclusif et `durationSec` brut. Les anciens favoris sans `missionName`/`focus` retombent sur `themeName`/`title` et `"all"`.

---

## 6. Verification Gate

1. `node --test tests/*.test.mjs` : 100 % passant (16 existants + nouveaux tests).
2. Vérification navigateur réelle (Chrome DevTools MCP sur serveur local) : 0 erreur console, 0 exception, 0 404, parcours complet Desktop (`1440×900`) et Mobile (`390×844`).

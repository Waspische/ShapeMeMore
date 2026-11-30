# ShapeMeMore — Intégration Playlists Spotify (Design Spec)

**Date :** 2026-11-30  
**Mode :** Outil Perso (`Waspische/ShapeMeMore`)  
**Scope :** Intégration Playlists Spotify via Spotify IFrame API (indépendantes de l'énergie)

---

## 1. Intent & Why

Permettre à l'utilisateur de lancer sa playlist Spotify directement depuis ShapeMeMore sur tablette Android (connectée à Spotify dans le navigateur) ou bureau, sans basculer vers une autre app et sans sacrifier d'espace sur l'écran TV pendant la séance, tout en conservant le check-in manuel du matin et les rappels `ntfy.sh` classiques.

---

## 2. Goals, Non-Goals & Anti-Goals

### Goals
- **Bibliothèque libre de playlists (`localStorage`)** : stockée sous `smm_spotify_playlists`, pré-remplie au premier lancement avec la playlist de test (`2c9ceMk120EbDuvbxVTz0K`, nom par défaut `"Ma playlist matin"`), gérable par l'utilisateur (ajouter via lien Spotify, URI ou code `<iframe>` + nom libre ; supprimer).
- **Sélecteur sur le Portail (`4. Playlist Spotify`), indépendant de l'énergie** :
  - `🎲 Aléatoire` (défaut) : tire une playlist de la liste à l'ouverture et la précharge dans le contrôleur Spotify.
  - Chaque playlist enregistrée accessible en 1 tap.
  - `🔇 Sans` : désactive Spotify pour la séance.
  - `+ Gérer` (et entrée dans `⚙️ Options`) : ouvre la modale de gestion des playlists.
- **Lancement synchrone + lecteur invisible `80px`** : le clic `C'EST PARTI !` appelle `EmbedController.play()` en synchrone dans le handler du geste utilisateur (sauf `🔇 Sans` ou `session.kind === "meditation"`). L'iframe (`height: 80px`) est montée hors `view-section` et poussée hors-écran via CSS `transform` + `inert` (jamais `0px` ni `display: none`).
- **Filet anti-blocage Chrome Android** : écoute `playback_update` ; si aucune lecture active (`isPaused === false`) n'est observée sous `1500 ms` après `C'EST PARTI !`, le mini-bandeau `80px` glisse en bas de l'écran pour permettre 1 tap sur ▶, puis se replie automatiquement dès que la musique démarre.
- **Contrôles discrets & synchro séance** : bouton `🎵 Spotify` dans la topbar pour ouvrir/replier le mini-lecteur à tout moment ; Pause/Reprendre du lecteur TV met en pause/reprend Spotify uniquement si Spotify jouait au moment de la pause ; la musique continue sur l'écran Victoire.

### Non-Goals
- Aucun couplage playlist ↔ niveau d'énergie.
- Aucun format `5 min` ni changement au check-in manuel ou aux notifications `ntfy.sh` classiques.
- Aucun lancement automatique sans action utilisateur, aucun backend, aucun flux OAuth Spotify.

### Anti-Goals
- **Jamais `0px` ni `display: none` sur l'iframe Spotify** : casse l'initialisation du contrôleur et coupe le son.
- **Jamais d'appel `play()` après `setTimeout` ou `await`** : casse le jeton de geste utilisateur sur Chrome Android.
- **Aucune erreur bloquante hors-ligne** : si le script `iframe-api/v1` ne charge pas ou échoue, la séance démarre normalement sans blocage ni erreur non capturée.

---

## 3. Approaches Considered

- **Écartée — `<iframe>` statique seule** : ne permet ni `play()`/`pause()`, ni écoute `playback_update` pour le filet Android.
- **Écartée — Spotify Web Playback SDK + OAuth** : impose une app développeur Spotify, OAuth et gestion de tokens — contraire à la contrainte zéro maintenance / zéro serveur.
- **Retenue — Spotify IFrame API (`https://open.spotify.com/embed/iframe-api/v1`)** : `EmbedController` natif sans OAuth, pilotage synchrone `play()`/`pause()`, lecteur `80px` poussé hors-écran avec repli/dépli automatique (`src/spotify-player.js`).

---

## 4. Constraints

- **Stack** : HTML5 / CSS3 / ES Modules natifs, `0` build, `0` dépendance npm runtime, GitHub Pages, `localStorage`.
- **Service Worker** : `sw.js` en `shapememore-v14` avec `./style.css?v=14`, `./src/app.js?v=14` et `./src/spotify-player.js`.
- **Tests** : `node --test tests/*.test.mjs` 100 % vert + vérification navigateur Chrome DevTools MCP.

---

## 5. Settled Decisions & Edge Cases

1. **Nettoyage préalable** : restaurer les 3 fichiers modifiés prématurément avant démarrage de l'implémentation (`index.html`, `src/engine.js`, `style.css`).
2. **Validation stricte des entrées** : accepter lien web (`open.spotify.com/playlist/...` avec ou sans `/intl-*/` ou `/embed/`), URI (`spotify:playlist:...`), code `<iframe>` collé tel quel, ou ID nu ; valider l'ID sur `/^[a-zA-Z0-9]{10,40}$/` et rejeter tout hôte non-Spotify.
3. **Liste vide ou corrompue** : si `smm_spotify_playlists` est absent/corrompu, initialiser avec `"Ma playlist matin"` (`2c9ceMk120EbDuvbxVTz0K`). Si l'utilisateur supprime toutes ses playlists, la résolution retourne `null` et les séances démarrent sans erreur ni filet.
4. **Pause manuelle vs Pause séance** : `syncWorkoutPause(true)` met en pause uniquement si Spotify joue et mémorise `pausedByWorkout` ; `syncWorkoutPause(false)` ne relance que si `pausedByWorkout === true`.
5. **Méditation** : lancer une méditation ne démarre jamais Spotify et met Spotify en pause s'il jouait.
6. **Prérequis navigateur** : l'utilisateur doit être connecté à Spotify dans le navigateur de la tablette pour obtenir la lecture complète (sinon extraits 30s imposés par Spotify).

# ShapeMeMore — The Morning Show

PWA personnelle (0 €, zéro dépendance, GitHub Pages) pour une routine matinale de **15 à 45 min** sur tapis, pensée pour grand écran (AirPlay / Cast / TV / PS5) avec ta playlist Spotify en fond.

## Ce que ça fait
- **Portail du Matin :** État du matin (`Nuit courte / HS`, `Moyen`, `En forme`) × Durée (`15`, `30`, `45` min) × **Focus** (`Tout le corps`, `Dos & Posture`, `Cardio Boost`), Orbe Mission prêt à lancer et roulette `🎲`.
- **Aperçu & Swap 1-clic :** Inspecteur GIF live et remplacement individuel d'un exercice cohérent sur tout le bloc.
- **Show TV Plein Écran :** GIFs animés [`JahelCuadrado/ExerciseGymGifsDB@v1.1.0`](https://github.com/JahelCuadrado/ExerciseGymGifsDB), sas auto 5s (`3-2-1-GO!`), flash Mi-temps, coach dynamique Posture/Respiration, Sanctuaire Lotus en récup, `+10s/+15s`, Mode Cinéma (`F`), raccourcis clavier/télécommande (`Espace`, `←/→`, `S`, `+`, `F`, `M`).
- **Voix coach neurale + Sync Musique :** 90 clips FR pré-générés (`fr-FR-DeniseNeural` 1.08×) lus sur Web Audio API + synthé studio sans couper Spotify, et analyse rythmique FFT 100 % locale (`Beat` / `Micro Live` / `Anim OFF`).
- **Méditations guidées FR :** audio libre / YouTube FR + ajout de tes propres liens.
- **Victoire, Finisher & Mur de tes Matins :** feux d'artifice, défi optionnel `Finisher 60s`, galerie locale sans streak punitif, et séances favorites.

## Lancer en local & tests
```sh
node --test tests/*.test.mjs
python3 -m http.server 8080
```

## Déployer sur GitHub Pages
1. Push la branche `main` sur `https://github.com/Waspische/ShapeMeMore`.
2. Active **Settings → Pages → Deploy from branch (`main` / root)**.
3. Ouvre l'URL GitHub Pages sur ton téléphone ou ta TV (`https://waspische.github.io/ShapeMeMore/`).

## Rappel matinal via ntfy.sh (cron)
1. Installe l'app gratuite **ntfy** sur ton téléphone et abonne-toi à ton topic perso.
2. Ajoute une tâche `crontab -e` sur ton serveur (ex. tous les jours à 7h30) :
```cron
30 7 * * * curl -d "C'est l'heure de ton rituel matinal !" -H "Title: ShapeMeMore" -H "Click: https://waspische.github.io/ShapeMeMore/" https://ntfy.sh/TON-TOPIC
```

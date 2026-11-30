# Règles Métier

## Durée, Structure & Rythme
- **Plage de durée :** Toute séance proposée est calibrée sur **15**, **30** ou **45 min**.
- **Focus du jour :** Optionnel (`Tout le corps`, `Dos & Posture`, `Cardio Boost`) ; `Cardio Boost` est désactivé sur `Nuit courte / HS` (le catalogue `low` n'ayant pas d'exercices cardio), et tout focus physique sur `Nuit courte / HS` génère une séance tapis plutôt qu'une méditation aléatoire.
- **Structure coach par blocs :** Échauffement + 1 ou 2 blocs de circuit (4 exos répétés sur 2 à 3 tours avec 45–60s de récupération entre tours, posture homogène debout/sol sans yoyo) + Retour au calme au sol.
- **Swap 1-clic cohérent :** Le remplacement d'un exercice (en aperçu ou en direct, hors récup et hors Finisher) respecte la phase, le niveau et la posture imposée du bloc, et met à jour toutes les occurrences de l'exercice sur l'ensemble des tours du bloc.
- **Enchaînement automatique + sas 5s :** Chaque exercice est précédé de **5s de préparation** (`PRÉPARE-TOI` avec `3-2-1-GO!`), puis le chrono d'effort démarre et enchaîne automatiquement sur la suite. Contrôles `Précédent`, `Pause`, `Suivant`, `Swap`, `+10s Bonus` / `+15s Récup` et `Cinéma` disponibles.
- **Mi-temps automatique :** Pour tout exercice d'au moins 20s, un signal `Mi-temps` se déclenche une seule fois à 50 % (avec consigne vocale sur les mouvements unilatéraux).
- **Audio, Voix neurale & Sync Musique :** Synthétiseur Web Audio + **90 clips MP3 neuraux Denise 1.08×** préchargés sur Web Audio (fallback `speechSynthesis` hors-ligne), activables séparément via `Coach : ON/OFF` et `Sons : ON/OFF` pour laisser Spotify en fond. L'analyse rythmique `Beat / Micro Live / Anim OFF` reste 100 % locale (jamais routée vers les haut-parleurs, jamais réactivée en mode micro au chargement de page).
- **Thèmes visuels & Victoire :** Ambiance aurora dynamique par énergie et phase (`warmup`, `prep`, `main`, `rest` avec Sanctuaire Lotus 4-1-4, `cooldown`), feux d'artifice + fanfare en fin de séance, et défi optionnel **Finisher 60s** après les séances `Moyen` / `En forme`.
- **Variété sur `Nuit courte / HS` :** Avec `Focus = Tout le corps`, l'app alterne librement entre mobilité douce/étirements au sol et méditation guidée FR (jamais de méditation forcée à chaque fois), avec reroll en 1 clic.
- **Anti-répétition silencieuse :** Les exercices terminés sont mémorisés 48h en local (`smm_recent`) pour privilégier d'autres mouvements ; si tout le pool a été fait, la séance reste générée sans blocage.
- **Mur de tes Matins & Favoris :** Chaque séance terminée pose une tuile locale (`smm_wall`, dates locales, max 60 entrées, mise à jour en place pour le ressenti `⚡ / 😎 / 🔥` et `finisherDone`, zéro streak punitif). Toute séance terminée (hors Finisher isolé) peut être enregistrée sous un nom libre dans `smm_favorites`.

## Données & Confidentialité
- Usage strictement personnel, stockage 100 % `localStorage`, aucune donnée personnelle tierce ni audio micro transmis.
- Les URLs de méditations personnalisées doivent utiliser `http://` ou `https://`.

# Design Spec — ShapeMeMore (V1)

- **Date :** 2026-11-27
- **Nature :** Outil personnel (PWA web statique, 0 €, GitHub Pages)
- **Repo :** `https://github.com/Waspische/ShapeMeMore`

---

## 1. Intention & Pourquoi
Aider un utilisateur solo (niveau "un peu sportif mais pas trop", avec des matins parfois fatigués) à tenir une routine matinale quotidienne de **15 à 45 minutes** pour démarrer la journée en forme, sans subir le rythme rigide des apps fitness du marché ni la lassitude de séances répétitives.

## 2. Objectifs, Hors-scope & Anti-objectifs

### Objectifs (Goals)
- **Check-in 2 clics au réveil :** État du matin (`Nuit courte / HS`, `Moyen`, `En forme`) × Durée (`15`, `30`, `45` min).
- **Variété quotidienne sans lassitude :** composition dynamique en 3 phases (Réveil 20 %, Cœur 60 %, Calme 20 %) avec alternance des zones musculaires, anti-répétition silencieuse sur les 2 derniers jours, et bouton **"Autre proposition"** en 1 clic sur l'aperçu.
- **Vrais visuels d'exercices (tapis seul) :** photos départ/fin alternées en boucle (façon GIF) issues de [`yuhonas/free-exercise-db`](https://github.com/yuhonas/free-exercise-db) (domaine public, filtrées 100 % poids du corps / tapis) pour exécuter chaque mouvement sans se tromper.
- **Contrôle total du rythme :** timer par exercice, bip doux à `00:00`, puis **l'utilisateur clique "Suivant" quand il est prêt** (zéro enchaînement forcé).
- **Compatible Spotify en fond :** pas de coach vidéo ni de voix parlée sur les séances sport/étirements ; uniquement des bips courts optionnels.
- **Méditations guidées audio/vidéo FR :** proposées parmi les options douces (jamais forcées à chaque "nuit courte"), lues via pistes audio libres FR (MBSR / Radio France) ou liens/embeds YouTube FR (YouTube Premium sans pub), avec possibilité d'ajouter ses propres liens.
- **Enregistrement des séances favorites :** à la fin d'une séance appréciée, bouton **"Enregistrer en favori"** (nom modifiable) + accès **"Mes favoris"** sur l'accueil pour la relancer plus tard.
- **Rappels matinaux `ntfy.sh` :** panneau d'aide intégré pour configurer un topic `ntfy.sh`, tester l'envoi et copier la commande `curl` (cron serveur) avec lien direct vers l'app.
- **Affichage pensé pour le Cast TV :** gros contrastes, typographie fluide lisible à distance depuis le téléphone casté sur la TV, et `Screen Wake Lock` pour éviter la mise en veille.

### Hors-scope (Non-goals)
- Compteur de streak / gamification / statistiques de performance.
- Contrôle de tempo (vitesse d'exécution, BPM, métronome).
- Support dédié navigateur PS5 (cible unique : téléphone casté sur TV).
- Comptes utilisateurs, backend, base de données distante, IA générative payante.
- Matériel de musculation (tapis uniquement).

### Anti-objectifs (Anti-goals — ce qui ferait échouer l'outil même s'il marche)
- Imposer une méditation systématique dès qu'on choisit "Nuit courte / HS".
- Enchaîner automatiquement l'exercice suivant pendant que l'utilisateur reprend son souffle.
- Couper ou couvrir la musique Spotify pendant une séance de sport.
- Visuels abstraits où on ne comprend pas la posture à adopter.

---

## 3. Contraintes
- **Coût & Maintenance :** 0 € (hébergement statique GitHub Pages, stockage 100 % `localStorage`).
- **Offline / Résilience :** PWA installable ; fallback texte/consigne propre si une image distante ne charge pas.
- **Matériel :** tapis de sol uniquement (poids du corps, étirements, mobilité).

---

## 4. Approches étudiées & Choix retenu

1. **Approche 1 — Web App statique pure (HTML/CSS/JS, GitHub Pages) :**
   - *Pour :* 0 €, 0 build, ultra-simple.
   - *Contre :* pas d'anti-répétition ni de gestion de favoris/méditations perso dans l'UI.
2. **Approche 2 (Retenue) — PWA statique vanilla JS/HTML/CSS + mémoire locale (`localStorage`) :**
   - *Pour :* garde le 0 build / 0 dépendance / 0 € de l'Approche 1, tout en ajoutant l'installation PWA plein écran sur téléphone, l'anti-répétition silencieuse sur 2 jours, les **séances favorites** et l'ajout de liens méditation perso.
   - *Contre :* légèrement plus de logique client-side (toujours très contenue).
3. **Approche 3 — Orchestrateur n8n + lecteur web minimal :**
   - *Écartée :* dépendance serveur inutile et peu adaptée quand l'état du matin change au réveil.

---

## 5. Architecture & Flux utilisateur (Décisions verrouillées)

### Écrans (4 vues simples)
1. **Accueil (Check-in) :**
   - Sélection `État du matin` (`Nuit courte / HS` | `Moyen` | `En forme`) + `Durée` (`15` | `30` | `45` min) → bouton **"Proposer une séance"**.
   - Accès discret : **"Mes favoris"** (si ≥ 1 séance enregistrée) et **"Rappel ntfy.sh"**.
2. **Aperçu de la séance :**
   - Résumé (type, durée estimée, liste courte des étapes ou titre de la méditation guidée).
   - 2 actions : **"Démarrer"** | **"Autre proposition"** (regénère une variante, ex. bascule entre étirements au sol et méditation sur *Nuit courte*).
3. **Lecteur TV (Cast) :**
   - *Mode Sport / Étirements :* photo départ/fin alternée en boucle (`free-exercise-db`), nom + consigne courte en français, gros timer, bouton **"Suivant"** toujours accessible (et mis en avant à `00:00` avec bip doux), bouton **"Pause"**, bouton **"Quitter"**.
   - *Mode Méditation guidée :* lecteur `<audio>` (MP3 libre) ou lecteur/lien YouTube FR selon la source, + écran calme grand format lisible sur TV.
4. **Fin de séance :**
   - Message simple de fin (zéro streak).
   - Bouton **"Enregistrer en favori"** (champ nom pré-rempli éditable) + **"Retour à l'accueil"**.

### Logique de composition (Sport / Mobilité)
- **Répartition :** 20 % Réveil / mobilité · 60 % Cœur de séance (alternance Bas / Haut / Gainage-Dos / Cardio doux selon état) · 20 % Retour au calme / étirements.
- **Anti-répétition :** les IDs des exercices réalisés sont stockés avec la date dans `localStorage` (`smm_recent`) sur une fenêtre glissante de 2 jours afin de privilégier les autres exercices au tirage.
- **Stockage local (`localStorage`) :**
  - `smm_recent` : anti-répétition silencieuse (2 jours).
  - `smm_favorites` : liste des séances sauvegardées (nom, état, durée, liste exacte des étapes).
  - `smm_meditations` : catalogue par défaut + liens audio/YouTube ajoutés par l'utilisateur.
  - `smm_ntfy_topic` : topic `ntfy.sh` mémorisé.

---

## 6. Laissé à l'implémentation (Builder)
- Sélection exacte des ~35–45 exercices tapis/poids du corps vérifiés dans `yuhonas/free-exercise-db` (traduction FR des noms + consignes courtes 1 ligne).
- Sélection initiale de 4–6 pistes/liens de méditation guidée FR fiables (15 / 30 / 45 min).
- Mise en place du `manifest.json` PWA et des icônes minimalistes.
- Détails CSS (mode sombre/clair auto, contrastes TV, `Screen Wake Lock`, bips Web Audio courts compatibles Spotify).

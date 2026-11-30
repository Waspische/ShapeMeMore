export const GIF_CDN_BASE_URL =
  "https://cdn.jsdelivr.net/gh/JahelCuadrado/ExerciseGymGifsDB@v1.1.0";

export const ENERGY_LABELS = {
  low: "Nuit courte / HS",
  medium: "Moyen",
  high: "En forme"
};

export function exerciseGifUrl(gifFile) {
  return `${GIF_CDN_BASE_URL}/${gifFile}`;
}

// Catalogue 100 % tapis / poids du corps (GIFs animés vérifiés dans ExerciseGymGifsDB@v1.1.0)
export const EXERCISES = [
  // --- WARMUP / RÉVEIL ---
  {
    id: "spine-stretch",
    gifFile: "spine/spine-stretch.gif",
    nameFr: "Étirement de la colonne",
    postureFr: "Assis jambes tendues ou légèrement pliées, enroule le dos vertèbre par vertèbre vers l'avant.",
    breathFr: "Inspire dos grand, expire en t'allongeant vers l'avant sans forcer.",
    voiceCueFr: "Étirement de la colonne. Dos long à l'inspiration, enroule doucement en expirant.",
    phase: "warmup",
    zone: "mobility",
    posture: "floor",
    levels: ["low", "medium", "high"],
    defaultSec: 45
  },
  {
    id: "sphinx",
    gifFile: "spine/sphinx.gif",
    nameFr: "Posture du Sphinx",
    postureFr: "Sur le ventre, coudes sous les épaules, repousse le sol en ouvrant la poitrine sans casser la nuque.",
    breathFr: "Respire lentement par le ventre, épaules basses loin des oreilles.",
    voiceCueFr: "Posture du Sphinx. Coudes sous les épaules, ouvre la poitrine et respire calmement.",
    phase: "warmup",
    zone: "mobility",
    posture: "floor",
    levels: ["low", "medium", "high"],
    defaultSec: 45
  },
  {
    id: "dynamic-chest",
    gifFile: "pectorals/dynamic-chest-stretch-male.gif",
    nameFr: "Ouverture de poitrine",
    postureFr: "Debout, épaules relâchées, ouvre les bras sur les côtés en rapprochant les omoplates.",
    breathFr: "Inspire grand en ouvrant la cage thoracique, expire en refermant.",
    voiceCueFr: "Ouverture de poitrine. Inspire en ouvrant les bras, serre doucement les omoplates.",
    phase: "warmup",
    zone: "mobility",
    posture: "standing",
    levels: ["low", "medium", "high"],
    defaultSec: 45
  },
  {
    id: "lateral-stretch",
    gifFile: "lats/standing-lateral-stretch.gif",
    nameFr: "Étirement latéral debout",
    postureFr: "Pieds ancrés, bras tendu au-dessus de la tête, incline le buste sur le côté sans pivoter le bassin.",
    breathFr: "Expire doucement dans l'inclinaison, change de côté à mi-temps.",
    voiceCueFr: "Étirement latéral debout. Incline le buste sur le côté en expirant, change à mi-temps.",
    phase: "warmup",
    zone: "mobility",
    posture: "standing",
    levels: ["low", "medium", "high"],
    defaultSec: 45
  },
  {
    id: "ankle-circles",
    gifFile: "calves/ankle-circles.gif",
    nameFr: "Rotations des chevilles",
    postureFr: "Assis ou debout en équilibre, dessine de grands cercles lents avec chaque cheville.",
    breathFr: "Respiration libre et calme, change de pied à mi-temps.",
    voiceCueFr: "Rotations des chevilles. Grands cercles lents, change de côté à mi-temps.",
    phase: "warmup",
    zone: "mobility",
    posture: "floor",
    levels: ["low", "medium"],
    defaultSec: 40
  },
  {
    id: "knee-circles",
    gifFile: "calves/circles-knee-stretch.gif",
    nameFr: "Déverrouillage des genoux",
    postureFr: "Mains sur les genoux légèrement fléchis, petits cercles fluides dans un sens puis dans l'autre.",
    breathFr: "Respire naturellement, mouvements doux sans à-coups.",
    voiceCueFr: "Déverrouillage des genoux. Petits cercles souples dans les deux sens.",
    phase: "warmup",
    zone: "mobility",
    posture: "standing",
    levels: ["low", "medium", "high"],
    defaultSec: 40
  },
  {
    id: "inchworm",
    gifFile: "abs/inchworm.gif",
    nameFr: "Chenille (Inchworm)",
    postureFr: "Penche-toi mains au tapis, avance jusqu'en planche gainée sans creuser le dos, puis reviens.",
    breathFr: "Expire en avançant vers la planche, inspire en te redressant.",
    voiceCueFr: "Chenille. Avance sur les mains jusqu'en planche gainée, puis reviens vers les pieds.",
    phase: "warmup",
    zone: "mobility",
    posture: "standing",
    levels: ["medium", "high"],
    defaultSec: 50
  },
  {
    id: "world-greatest-stretch",
    gifFile: "hamstrings/world-greatest-stretch.gif",
    nameFr: "Mobilité complète (Fente + rotation)",
    postureFr: "En fente basse mains au sol, ouvre un bras vers le plafond en suivant la main du regard.",
    breathFr: "Inspire en ouvrant le bras vers le ciel, expire en revenant au sol.",
    voiceCueFr: "Fente avec rotation. Ouvre le bras vers le ciel à l'inspiration, alterne de côté.",
    phase: "warmup",
    zone: "mobility",
    posture: "floor",
    levels: ["medium", "high"],
    defaultSec: 50
  },

  // --- MAIN : FLOOR (MOBILITÉ, GAINAGE, HAUT DU CORPS, FESSIERS) ---
  {
    id: "iron-cross",
    gifFile: "glutes/iron-cross-stretch.gif",
    nameFr: "Croix de fer au sol",
    postureFr: "Allongé sur le dos bras en croix, bascule une jambe tendue vers la main opposée, épaules collées.",
    breathFr: "Expire doucement pendant la torsion, inspire en revenant au centre.",
    voiceCueFr: "Croix de fer au sol. Garde les épaules collées au tapis et expire dans la torsion.",
    phase: "main",
    zone: "mobility",
    posture: "floor",
    levels: ["low", "medium"],
    defaultSec: 50
  },
  {
    id: "upward-dog",
    gifFile: "spine/upward-facing-dog.gif",
    nameFr: "Chien tête en haut",
    postureFr: "Mains sous les épaules, ouvre la poitrine vers l'avant en gardant les fessiers légèrement engagés.",
    breathFr: "Inspire en ouvrant le buste, expire en relâchant doucement les épaules.",
    voiceCueFr: "Chien tête en haut. Épaules basses, ouvre la poitrine sur une grande inspiration.",
    phase: "main",
    zone: "mobility",
    posture: "floor",
    levels: ["low", "medium"],
    defaultSec: 50
  },
  {
    id: "butterfly-active",
    gifFile: "adductors/butterfly-yoga-pose.gif",
    nameFr: "Papillon actif (Hanches)",
    postureFr: "Assis plantes de pieds jointes, dos droit, laisse les genoux descendre vers le tapis.",
    breathFr: "Inspire dos long, expire en relâchant l'intérieur des cuisses.",
    voiceCueFr: "Papillon actif. Garde le dos bien droit et relâche les hanches à chaque expiration.",
    phase: "main",
    zone: "mobility",
    posture: "floor",
    levels: ["low"],
    defaultSec: 50
  },
  {
    id: "all-fours-quad",
    gifFile: "quads/all-fours-squad-stretch.gif",
    nameFr: "Mobilité hanches & quadriceps",
    postureFr: "À quatre pattes sur le tapis, mobilise doucement le bassin et l'avant de la cuisse.",
    breathFr: "Respiration lente et régulière, change de côté à mi-temps.",
    voiceCueFr: "Mobilité à quatre pattes. Mouvements lents, change de côté à mi-temps.",
    phase: "main",
    zone: "legs",
    posture: "floor",
    levels: ["low"],
    defaultSec: 50
  },
  {
    id: "butt-bridge",
    gifFile: "glutes/low-glute-bridge-on-floor.gif",
    nameFr: "Pont fessier au sol",
    postureFr: "Sur le dos pieds à plat, pousse dans les talons pour aligner genoux-bassin-épaules sans cambrer.",
    breathFr: "Expire en montant le bassin, inspire en redescendant contrôlé.",
    voiceCueFr: "Pont fessier. Pousse dans les talons en expirant, serre les fessiers en haut.",
    phase: "main",
    zone: "legs",
    posture: "floor",
    levels: ["low", "medium", "high"],
    defaultSec: 45
  },
  {
    id: "glute-bridge-march",
    gifFile: "glutes/glute-bridge-march.gif",
    nameFr: "Pont fessier alterné",
    postureFr: "Bassin levé et stable, lève un genou puis l'autre sans laisser tomber les hanches.",
    breathFr: "Expire à chaque levée de genou, garde le ventre engagé.",
    voiceCueFr: "Pont fessier alterné. Garde le bassin bien haut et stable en alternant les jambes.",
    phase: "main",
    zone: "legs",
    posture: "floor",
    levels: ["medium", "high"],
    defaultSec: 45
  },
  {
    id: "kneeling-pushups",
    gifFile: "pectorals/kneeling-push-up-male.gif",
    nameFr: "Pompes sur les genoux",
    postureFr: "Genoux au tapis, corps aligné des genoux aux épaules, coudes à 45° vers l'arrière.",
    breathFr: "Inspire en descendant la poitrine, expire en repoussant le sol.",
    voiceCueFr: "Pompes sur les genoux. Coudes à quarante-cinq degrés, expire en repoussant.",
    phase: "main",
    zone: "upper",
    posture: "floor",
    levels: ["medium"],
    defaultSec: 40
  },
  {
    id: "pushups",
    gifFile: "pectorals/push-up.gif",
    nameFr: "Pompes au sol",
    postureFr: "Corps gainé comme une planche, coudes à 45°, pose les genoux dès que le dos creuse.",
    breathFr: "Inspire à la descente, expire fort à la poussée.",
    voiceCueFr: "Pompes au sol. Ventre serré, inspire en descendant et expire en poussant.",
    phase: "main",
    zone: "upper",
    posture: "floor",
    levels: ["medium", "high"],
    defaultSec: 40
  },
  {
    id: "clock-pushup",
    gifFile: "pectorals/clock-push-up.gif",
    nameFr: "Pompes décalées",
    postureFr: "Décale légèrement une main devant l'autre à chaque répétition, bassin bien fixe.",
    breathFr: "Inspire en descendant, expire en repoussant.",
    voiceCueFr: "Pompes décalées. Alterne le placement des mains en gardant le buste gainé.",
    phase: "main",
    zone: "upper",
    posture: "floor",
    levels: ["high"],
    defaultSec: 40
  },
  {
    id: "body-up",
    gifFile: "forearms/modified-push-up-to-lower-arms.gif",
    nameFr: "Planche dynamique (Coudes / Mains)",
    postureFr: "Passe des avant-bras aux mains tendues en limitant le balancement du bassin.",
    breathFr: "Expire en montant sur les mains, respire fluide.",
    voiceCueFr: "Planche dynamique. Monte des avant-bras aux mains sans balancer les hanches.",
    phase: "main",
    zone: "upper",
    posture: "floor",
    levels: ["medium", "high"],
    defaultSec: 40
  },
  {
    id: "kneeling-shoulder-tap",
    gifFile: "abs/kneeling-plank-tap-shoulder-male.gif",
    nameFr: "Planche genoux touches épaules",
    postureFr: "En planche sur les genoux, viens toucher l'épaule opposée lentement sans vriller le bassin.",
    breathFr: "Expire à chaque touche d'épaule, nombril aspiré.",
    voiceCueFr: "Planche sur genoux touches épaules. Bassin immobile, expire à chaque touche.",
    phase: "main",
    zone: "core",
    posture: "floor",
    levels: ["low", "medium"],
    defaultSec: 45
  },
  {
    id: "shoulder-tap",
    gifFile: "abs/shoulder-tap.gif",
    nameFr: "Planche touches épaules",
    postureFr: "En planche haute pieds écartés, touche l'épaule opposée en gardant les hanches parallèles au sol.",
    breathFr: "Expire en décollant la main, inspire en reposant.",
    voiceCueFr: "Planche touches épaules. Écarte un peu les pieds pour bloquer les hanches.",
    phase: "main",
    zone: "core",
    posture: "floor",
    levels: ["medium", "high"],
    defaultSec: 45
  },
  {
    id: "dead-bug",
    gifFile: "abs/dead-bug.gif",
    nameFr: "Dead Bug (Gainage dos collé)",
    postureFr: "Sur le dos, bas du dos plaqué au tapis, tends lentement bras et jambe opposés.",
    breathFr: "Expire longuement en tendant bras et jambe, inspire en ramenant.",
    voiceCueFr: "Dead Bug. Plaque les lombaires au tapis et expire en tendant bras et jambe opposés.",
    phase: "main",
    zone: "core",
    posture: "floor",
    levels: ["low", "medium", "high"],
    defaultSec: 45
  },
  {
    id: "heel-touchers",
    gifFile: "abs/alternate-heel-touchers.gif",
    nameFr: "Touches talons obliques",
    postureFr: "Sur le dos genoux pliés, décolle légèrement les omoplates et va toucher chaque talon.",
    breathFr: "Expire à chaque flexion latérale, nuque détendue regard vers le haut.",
    voiceCueFr: "Touches talons. Nuque détendue, expire en allant chercher chaque talon.",
    phase: "main",
    zone: "core",
    posture: "floor",
    levels: ["low", "medium", "high"],
    defaultSec: 45
  },
  {
    id: "air-bike",
    gifFile: "abs/air-bike.gif",
    nameFr: "Vélo abdos (Air Bike)",
    postureFr: "Mains derrière les oreilles sans tirer sur la nuque, amène l'épaule vers le genou opposé.",
    breathFr: "Expire à chaque rotation, rythme lent et contrôlé.",
    voiceCueFr: "Vélo abdos. Ne tire pas sur la nuque, pivote les épaules en expirant.",
    phase: "main",
    zone: "core",
    posture: "floor",
    levels: ["medium", "high"],
    defaultSec: 45
  },
  {
    id: "reverse-crunch",
    gifFile: "abs/reverse-crunch.gif",
    nameFr: "Relevés de bassin",
    postureFr: "Sur le dos, enroule le bas du ventre pour décoller doucement les fesses du tapis sans élan.",
    breathFr: "Expire en enroulant le bassin, inspire en redescendant doucement.",
    voiceCueFr: "Relevés de bassin. Sans élan, expire en décollant doucement le bas du dos.",
    phase: "main",
    zone: "core",
    posture: "floor",
    levels: ["low", "medium", "high"],
    defaultSec: 45
  },
  {
    id: "crunches",
    gifFile: "abs/crunch-floor.gif",
    nameFr: "Enroulés abdominaux",
    postureFr: "Menton décollé de la poitrine, décolle les omoplates en contractant le ventre.",
    breathFr: "Expire en montant, inspire en contrôlant la descente.",
    voiceCueFr: "Enroulés abdominaux. Regard au plafond, expire en décollant les omoplates.",
    phase: "main",
    zone: "core",
    posture: "floor",
    levels: ["medium", "high"],
    defaultSec: 45
  },
  {
    id: "mountain-climbers",
    gifFile: "cardio/mountain-climber.gif",
    nameFr: "Mountain Climbers",
    postureFr: "Épaules au-dessus des poignets, dos plat, ramène les genoux sous la poitrine à ton rythme.",
    breathFr: "Respiration rapide et régulière, ne bloque jamais ton souffle.",
    voiceCueFr: "Mountain Climbers. Épaules au-dessus des mains, garde un souffle régulier.",
    phase: "main",
    zone: "cardio",
    posture: "floor",
    levels: ["medium", "high"],
    defaultSec: 40
  },

  // --- MAIN : STANDING (JAMBES, CARDIO, POSTURE DEBOUT) ---
  {
    id: "squat-reach",
    gifFile: "quads/squat-to-overhead-reach.gif",
    nameFr: "Squats + extension bras",
    postureFr: "Pieds largeur d'épaules, pousse les fesses en arrière genoux dans l'axe, lève les bras en remontant.",
    breathFr: "Inspire en descendant, expire en poussant dans les talons.",
    voiceCueFr: "Squats avec extension. Fesses en arrière à l'inspiration, expire en remontant.",
    phase: "main",
    zone: "legs",
    posture: "standing",
    levels: ["medium", "high"],
    defaultSec: 45
  },
  {
    id: "forward-lunge",
    gifFile: "glutes/forward-lunge-male.gif",
    nameFr: "Fentes avant alternées",
    postureFr: "Grand pas vers l'avant, buste bien droit, genou arrière descend vers le tapis sans heurter.",
    breathFr: "Inspire en descendant, expire en repoussant sur le pied avant.",
    voiceCueFr: "Fentes alternées. Buste droit, inspire en descendant et expire pour revenir.",
    phase: "main",
    zone: "legs",
    posture: "standing",
    levels: ["medium", "high"],
    defaultSec: 45
  },
  {
    id: "split-squats",
    gifFile: "quads/split-squats.gif",
    nameFr: "Fentes statiques",
    postureFr: "Un pied devant l'autre, descends verticalement, change de jambe à mi-temps.",
    breathFr: "Inspire à la descente, expire en remontant.",
    voiceCueFr: "Fentes statiques. Descends bien droit, change de jambe à mi-temps.",
    phase: "main",
    zone: "legs",
    posture: "standing",
    levels: ["medium", "high"],
    defaultSec: 45
  },
  {
    id: "lunge-twist",
    gifFile: "abs/lunge-with-twist.gif",
    nameFr: "Fente avec rotation du buste",
    postureFr: "Descends en fente stable puis pivote doucement le buste du côté de la jambe avant.",
    breathFr: "Expire dans la rotation, inspire en revenant debout.",
    voiceCueFr: "Fente avec rotation. Stabilise d'abord tes appuis, puis tourne le buste en expirant.",
    phase: "main",
    zone: "legs",
    posture: "standing",
    levels: ["medium", "high"],
    defaultSec: 45
  },
  {
    id: "curtsey-squat",
    gifFile: "glutes/curtsey-squat.gif",
    nameFr: "Fentes croisées (Fessiers)",
    postureFr: "Recule un pied en diagonale derrière l'autre en gardant le buste face à l'écran.",
    breathFr: "Inspire en descendant, expire en revenant au centre.",
    voiceCueFr: "Fentes croisées. Garde les épaules de face et pousse dans la jambe d'appui.",
    phase: "main",
    zone: "legs",
    posture: "standing",
    levels: ["medium", "high"],
    defaultSec: 45
  },
  {
    id: "isometric-chest",
    gifFile: "pectorals/isometric-chest-squeeze.gif",
    nameFr: "Pressions pectoraux debout",
    postureFr: "Debout épaules basses, paumes jointes devant la poitrine, presse fort 5s puis relâche 2s.",
    breathFr: "Expire lentement pendant la pression, inspire au relâchement.",
    voiceCueFr: "Pressions pectoraux. Épaules basses, presse les paumes fort en expirant.",
    phase: "main",
    zone: "upper",
    posture: "standing",
    levels: ["medium"],
    defaultSec: 45
  },
  {
    id: "high-knees",
    gifFile: "cardio/walking-high-knees-lunge.gif",
    nameFr: "Montées de genoux actives",
    postureFr: "Buste grand, monte les genoux à hauteur de hanches en synchronisant les bras.",
    breathFr: "Souffle rythmé et fluide, option sans saut si besoin de silence le matin.",
    voiceCueFr: "Montées de genoux. Garde le buste grand et un souffle bien rythmé.",
    phase: "main",
    zone: "cardio",
    posture: "standing",
    levels: ["medium", "high"],
    defaultSec: 40
  },
  {
    id: "jumping-jacks",
    gifFile: "cardio/jack-jump-male.gif",
    nameFr: "Jumping Jacks",
    postureFr: "Réception souple sur l'avant-pied (ou en pas chassés sans saut pour rester discret).",
    breathFr: "Respire librement sans bloquer, épaules relâchées.",
    voiceCueFr: "Jumping Jacks. Réception souple sur l'avant-pied ou pas chassés sans impact.",
    phase: "main",
    zone: "cardio",
    posture: "standing",
    levels: ["medium", "high"],
    defaultSec: 40
  },
  {
    id: "skater-hops",
    gifFile: "cardio/skater-hops.gif",
    nameFr: "Pas du patineur",
    postureFr: "Glisse d'un pied sur l'autre en fléchissant légèrement le genou pour amortir en douceur.",
    breathFr: "Expire à chaque transfert d'appui.",
    voiceCueFr: "Pas du patineur. Amortis souplement sur chaque jambe en gardant le dos droit.",
    phase: "main",
    zone: "cardio",
    posture: "standing",
    levels: ["high"],
    defaultSec: 40
  },
  {
    id: "star-jump",
    gifFile: "cardio/star-jump-male.gif",
    nameFr: "Sauts étoile",
    postureFr: "Démarre fléchi, ouvre bras et jambes en extension puis amortis genoux souples.",
    breathFr: "Expire dans l'extension, reprends ton souffle à la réception.",
    voiceCueFr: "Sauts étoile. Amortis bien avec les genoux souples, à ton rythme.",
    phase: "main",
    zone: "cardio",
    posture: "standing",
    levels: ["high"],
    defaultSec: 40
  },

  // --- COOLDOWN / RETOUR AU CALME ---
  {
    id: "childs-pose",
    gifFile: "lats/kneeling-lat-stretch.gif",
    nameFr: "Posture de l'enfant",
    postureFr: "Fesses vers les talons, bras allongés loin devant, front relâché vers le tapis.",
    breathFr: "Inspire profondément dans le bas du dos, expire longuement pour tout relâcher.",
    voiceCueFr: "Posture de l'enfant. Allonge les bras devant et prends de grandes expirations lentes.",
    phase: "cooldown",
    zone: "mobility",
    posture: "floor",
    levels: ["low", "medium", "high"],
    defaultSec: 55
  },
  {
    id: "seated-lower-back",
    gifFile: "lats/seated-lower-back-stretch.gif",
    nameFr: "Relâchement bas du dos assis",
    postureFr: "Assis sur le tapis, relâche doucement le buste vers l'avant, tête et épaules lourdes.",
    breathFr: "À chaque expiration, laisse le dos se détendre un peu plus.",
    voiceCueFr: "Relâchement du bas du dos. Tête lourde, relâche les tensions à chaque expiration.",
    phase: "cooldown",
    zone: "mobility",
    posture: "floor",
    levels: ["low", "medium", "high"],
    defaultSec: 55
  },
  {
    id: "side-lying-stretch",
    gifFile: "lats/side-lying-floor-stretch.gif",
    nameFr: "Torsion douce au sol",
    postureFr: "Allongé sur le côté, laisse l'épaule supérieure s'ouvrir vers le tapis sans forcer.",
    breathFr: "Respiration calme dans les côtes, change de côté à mi-temps.",
    voiceCueFr: "Torsion douce au sol. Respire calmement dans les côtes, change de côté à mi-temps.",
    phase: "cooldown",
    zone: "mobility",
    posture: "floor",
    levels: ["low", "medium", "high"],
    defaultSec: 55
  },
  {
    id: "hamstring-stretch",
    gifFile: "hamstrings/hamstring-stretch.gif",
    nameFr: "Étirement ischio-jambiers",
    postureFr: "Jambe tendue devant, penche le bassin vers l'avant en gardant le dos plutôt droit.",
    breathFr: "Expire doucement dans l'étirement, change de jambe à mi-temps.",
    voiceCueFr: "Étirement arrière de cuisse. Penche-toi en expirant, change de jambe à mi-temps.",
    phase: "cooldown",
    zone: "mobility",
    posture: "floor",
    levels: ["low", "medium", "high"],
    defaultSec: 55
  },
  {
    id: "runners-stretch",
    gifFile: "hamstrings/runners-stretch.gif",
    nameFr: "Étirement du coureur (Hanches)",
    postureFr: "Un genou au sol, avance doucement le bassin pour ouvrir l'avant de la hanche.",
    breathFr: "Respire profondément, change de jambe à mi-temps.",
    voiceCueFr: "Étirement du coureur. Ouvre doucement la hanche en expirant, change à mi-temps.",
    phase: "cooldown",
    zone: "mobility",
    posture: "floor",
    levels: ["low", "medium", "high"],
    defaultSec: 55
  },
  {
    id: "lying-quad-stretch",
    gifFile: "quads/lying-side-quads-stretch.gif",
    nameFr: "Étirement quadriceps allongé",
    postureFr: "Allongé sur le côté, ramène doucement le talon vers la fesse en gardant les genoux alignés.",
    breathFr: "Respiration calme, change de côté à mi-temps.",
    voiceCueFr: "Étirement quadriceps. Talon vers la fesse sans creuser le dos, change à mi-temps.",
    phase: "cooldown",
    zone: "mobility",
    posture: "floor",
    levels: ["low", "medium", "high"],
    defaultSec: 55
  }
];

// Thématiques structurées par niveau d'énergie (zéro yoyo debout/sol)
export const WORKOUT_THEMES = {
  low: [
    {
      id: "low-mobility",
      name: "Mobilité dos & hanches (100 % au sol)",
      blocks: [
        { title: "Circuit Mobilité au sol", posture: "floor", zones: ["mobility", "legs", "core"] },
        { title: "Circuit Déverrouillage doux", posture: "floor", zones: ["core", "mobility", "legs"] }
      ]
    },
    {
      id: "low-stretch",
      name: "Étirements & réveil doux",
      blocks: [
        { title: "Circuit Souplesse & dos", posture: "floor", zones: ["mobility", "legs"] },
        { title: "Circuit Gainage doux au sol", posture: "floor", zones: ["core", "legs", "mobility"] }
      ]
    }
  ],
  medium: [
    {
      id: "med-posture",
      name: "Posture, dos & gainage",
      blocks: [
        { title: "Bloc Au sol — Dos & Gainage", posture: "floor", zones: ["core", "upper", "legs"] },
        { title: "Bloc Debout — Jambes & Posture", posture: "standing", zones: ["legs", "upper", "cardio"] }
      ]
    },
    {
      id: "med-fullbody",
      name: "Full-Body doux en circuit",
      blocks: [
        { title: "Bloc Debout — Jambes & Cardio doux", posture: "standing", zones: ["legs", "cardio", "upper"] },
        { title: "Bloc Au sol — Renfo & Gainage", posture: "floor", zones: ["upper", "core", "legs"] }
      ]
    },
    {
      id: "med-mobility-strength",
      name: "Mobilité active & renfo léger",
      blocks: [
        { title: "Bloc Au sol — Hanches & Fessiers", posture: "floor", zones: ["mobility", "legs", "core"] },
        { title: "Bloc Debout — Équilibre & Jambes", posture: "standing", zones: ["legs", "upper", "cardio"] }
      ]
    }
  ],
  high: [
    {
      id: "high-fullbody",
      name: "Circuit Full-Body Tonique",
      blocks: [
        { title: "Bloc Debout — Jambes & Cardio", posture: "standing", zones: ["legs", "cardio"] },
        { title: "Bloc Au sol — Pompes & Gainage", posture: "floor", zones: ["upper", "core", "cardio"] }
      ]
    },
    {
      id: "high-cardio-core",
      name: "Cardio & Gainage",
      blocks: [
        { title: "Bloc Debout — Cardio actif", posture: "standing", zones: ["cardio", "legs"] },
        { title: "Bloc Au sol — Abdos & Planche", posture: "floor", zones: ["core", "cardio", "upper"] }
      ]
    },
    {
      id: "high-strength",
      name: "Force poids du corps",
      blocks: [
        { title: "Bloc Au sol — Haut du corps & Core", posture: "floor", zones: ["upper", "core", "legs"] },
        { title: "Bloc Debout — Jambes & Puissance", posture: "standing", zones: ["legs", "cardio"] }
      ]
    }
  ]
};

export const DEFAULT_MEDITATIONS = [
  {
    id: "med-15-bodyscan",
    title: "Bodyscan allongé (15 min) — Pleine conscience",
    durationMin: 15,
    kind: "audio",
    url: "https://opresent.fr/wp-content/uploads/2018/08/bodyscan15mn_allonge.mp3",
    source: "O'Présent (MP3 direct)"
  },
  {
    id: "med-15-bienveillance",
    title: "Bienveillance & auto-compassion (~13 min) — Pleine conscience",
    durationMin: 15,
    kind: "audio",
    url: "https://opresent.fr/wp-content/uploads/2018/09/bienveillance-pour-soi.mp3",
    source: "O'Présent (MP3 direct)"
  },
  {
    id: "med-30-assise",
    title: "Méditation assise guidée (30 min) — Pleine conscience",
    durationMin: 30,
    kind: "audio",
    url: "https://presence-relation.fr/wp-content/uploads/2024/05/Meditation_Assise_30min.mp3",
    source: "Présence & Relation — MBSR (MP3 direct)"
  },
  {
    id: "med-30-bodyscan",
    title: "Scan corporel MBSR (35 min) — Pleine conscience",
    durationMin: 30,
    kind: "audio",
    url: "https://presence-relation.fr/wp-content/uploads/2024/05/1b-Scan_corporel_35-mn.mp3",
    source: "Présence & Relation — MBSR (MP3 direct)"
  },
  {
    id: "med-45-bodyscan",
    title: "Grand scan corporel MBSR (44 min) — Pleine conscience",
    durationMin: 45,
    kind: "audio",
    url: "https://presence-relation.fr/wp-content/uploads/2024/05/1a-Scan-corporel-44-mn.mp3",
    source: "Présence & Relation — MBSR (MP3 direct)"
  },
  {
    id: "med-45-pleine-conscience",
    title: "Méditation pleine conscience (40 min) — MBSR",
    durationMin: 45,
    kind: "audio",
    url: "https://presence-relation.fr/wp-content/uploads/2024/05/4-Meditation-Pleine-Conscience-40-Min.mp3",
    source: "Présence & Relation — MBSR (MP3 direct)"
  }
];

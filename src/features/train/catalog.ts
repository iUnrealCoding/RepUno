export const MUSCLES = ['chest', 'back', 'shoulders', 'biceps', 'triceps', 'quads', 'hamstrings', 'glutes', 'calves', 'core', 'traps', 'forearms'] as const;
export const EQUIPMENT = ['barbell', 'dumbbell', 'machine', 'cable', 'bodyweight', 'smith', 'ez-bar'] as const;

export type Muscle = (typeof MUSCLES)[number];
export type Equipment = (typeof EQUIPMENT)[number];

export type CatalogExercise = {
  id: string;
  nameEn: string;
  nameDe: string;
  muscle: Muscle;
  equipment: Equipment;
};

const ROWS: [string, string, string, Muscle, Equipment][] = [
  ['bb-bench', 'Barbell Bench Press', 'Langhantel-Bankdrücken', 'chest', 'barbell'],
  ['incline-bb-bench', 'Incline Barbell Bench Press', 'Schrägbankdrücken', 'chest', 'barbell'],
  ['decline-bb-bench', 'Decline Barbell Bench Press', 'Negativbankdrücken', 'chest', 'barbell'],
  ['db-bench', 'Dumbbell Bench Press', 'Kurzhantel-Bankdrücken', 'chest', 'dumbbell'],
  ['incline-db-bench', 'Incline Dumbbell Press', 'Schrägbank Kurzhantel', 'chest', 'dumbbell'],
  ['decline-db-press', 'Decline Dumbbell Press', 'Negativbank Kurzhantel', 'chest', 'dumbbell'],
  ['db-fly', 'Dumbbell Fly', 'Kurzhantel-Fliegende', 'chest', 'dumbbell'],
  ['incline-db-fly', 'Incline Dumbbell Fly', 'Schrägbank Fliegende', 'chest', 'dumbbell'],
  ['cable-fly', 'Cable Fly', 'Kabel-Fliegende', 'chest', 'cable'],
  ['low-cable-fly', 'Low Cable Fly', 'Kabel-Fliegende unten', 'chest', 'cable'],
  ['pec-deck', 'Pec Deck', 'Butterfly', 'chest', 'machine'],
  ['machine-chest', 'Machine Chest Press', 'Brustpresse', 'chest', 'machine'],
  ['push-up', 'Push-Up', 'Liegestütz', 'chest', 'bodyweight'],
  ['db-pullover', 'Dumbbell Pullover', 'Kurzhantel-Pullover', 'chest', 'dumbbell'],
  ['deadlift', 'Conventional Deadlift', 'Kreuzheben', 'back', 'barbell'],
  ['bb-row', 'Barbell Row', 'Langhantelrudern', 'back', 'barbell'],
  ['pendlay', 'Pendlay Row', 'Pendlay-Rudern', 'back', 'barbell'],
  ['db-row', 'Dumbbell Row', 'Kurzhantelrudern', 'back', 'dumbbell'],
  ['chest-row', 'Chest-Supported Row', 'Brustgestütztes Rudern', 'back', 'dumbbell'],
  ['cable-row', 'Seated Cable Row', 'Kabelrudern', 'back', 'cable'],
  ['pulldown', 'Lat Pulldown', 'Latzug', 'back', 'cable'],
  ['wide-pulldown', 'Wide-Grip Pulldown', 'Latzug breit', 'back', 'cable'],
  ['pull-up', 'Pull-Up', 'Klimmzug', 'back', 'bodyweight'],
  ['chin-up', 'Chin-Up', 'Klimmzug Untergriff', 'back', 'bodyweight'],
  ['straight-arm', 'Straight-Arm Pulldown', 'Latzug gestreckte Arme', 'back', 'cable'],
  ['tbar', 'T-Bar Row', 'T-Bar-Rudern', 'back', 'barbell'],
  ['machine-row', 'Machine Row', 'Rudermaschine', 'back', 'machine'],
  ['one-arm-cable', 'Single-Arm Cable Row', 'Einarmiges Kabelrudern', 'back', 'cable'],
  ['hyperextension', 'Back Extension', 'Rückenstrecker', 'back', 'bodyweight'],
  ['rack-pull', 'Rack Pull', 'Rack Pull', 'back', 'barbell'],
  ['ohp', 'Overhead Press', 'Schulterdrücken', 'shoulders', 'barbell'],
  ['db-ohp', 'Seated Dumbbell Press', 'Kurzhantel-Schulterdrücken', 'shoulders', 'dumbbell'],
  ['arnold', 'Arnold Press', 'Arnold Press', 'shoulders', 'dumbbell'],
  ['lateral', 'Lateral Raise', 'Seitheben', 'shoulders', 'dumbbell'],
  ['cable-lateral', 'Cable Lateral Raise', 'Kabel-Seitheben', 'shoulders', 'cable'],
  ['machine-lateral', 'Machine Lateral Raise', 'Seitheben Maschine', 'shoulders', 'machine'],
  ['front-raise', 'Front Raise', 'Frontheben', 'shoulders', 'dumbbell'],
  ['rear-fly', 'Rear Delt Fly', 'Hintere Schulter', 'shoulders', 'dumbbell'],
  ['machine-shoulder', 'Machine Shoulder Press', 'Schulterpresse', 'shoulders', 'machine'],
  ['upright', 'Upright Row', 'Aufrechtes Rudern', 'shoulders', 'barbell'],
  ['landmine-press', 'Landmine Press', 'Landmine-Drücken', 'shoulders', 'barbell'],
  ['lu-raise', 'Lu Raise', 'Lu Raise', 'shoulders', 'dumbbell'],
  ['bb-curl', 'Barbell Curl', 'Langhantel-Curl', 'biceps', 'barbell'],
  ['ez-curl', 'EZ-Bar Curl', 'SZ-Curl', 'biceps', 'ez-bar'],
  ['db-curl', 'Dumbbell Curl', 'Kurzhantel-Curl', 'biceps', 'dumbbell'],
  ['hammer', 'Hammer Curl', 'Hammercurl', 'biceps', 'dumbbell'],
  ['incline-curl', 'Incline Dumbbell Curl', 'Schrägbank-Curl', 'biceps', 'dumbbell'],
  ['preacher', 'Preacher Curl', 'Scott-Curl', 'biceps', 'ez-bar'],
  ['cable-curl', 'Cable Curl', 'Kabelcurl', 'biceps', 'cable'],
  ['concentration', 'Concentration Curl', 'Konzentrationscurl', 'biceps', 'dumbbell'],
  ['bayesian', 'Bayesian Curl', 'Bayesian Curl', 'biceps', 'cable'],
  ['spider', 'Spider Curl', 'Spider Curl', 'biceps', 'dumbbell'],
  ['cgbp', 'Close-Grip Bench Press', 'Enges Bankdrücken', 'triceps', 'barbell'],
  ['skull', 'Skull Crusher', 'Stirndrücken', 'triceps', 'ez-bar'],
  ['oh-ext', 'Overhead Triceps Extension', 'Überkopf-Trizeps', 'triceps', 'dumbbell'],
  ['pushdown', 'Triceps Pushdown', 'Trizepsdrücken', 'triceps', 'cable'],
  ['rope', 'Rope Pushdown', 'Seildrücken', 'triceps', 'cable'],
  ['kickback', 'Dumbbell Kickback', 'Kickback', 'triceps', 'dumbbell'],
  ['dip', 'Dip', 'Dip', 'triceps', 'bodyweight'],
  ['jm', 'JM Press', 'JM Press', 'triceps', 'barbell'],
  ['diamond', 'Diamond Push-Up', 'Enge Liegestütze', 'triceps', 'bodyweight'],
  ['machine-dip', 'Machine Dip', 'Dip-Maschine', 'triceps', 'machine'],
  ['squat', 'Back Squat', 'Kniebeuge', 'quads', 'barbell'],
  ['front-squat', 'Front Squat', 'Frontkniebeuge', 'quads', 'barbell'],
  ['goblet', 'Goblet Squat', 'Goblet Squat', 'quads', 'dumbbell'],
  ['leg-press', 'Leg Press', 'Beinpresse', 'quads', 'machine'],
  ['hack', 'Hack Squat', 'Hackenschmidt', 'quads', 'machine'],
  ['split', 'Bulgarian Split Squat', 'Bulgarische Kniebeuge', 'quads', 'dumbbell'],
  ['lunge', 'Walking Lunge', 'Ausfallschritt', 'quads', 'dumbbell'],
  ['extension', 'Leg Extension', 'Beinstrecker', 'quads', 'machine'],
  ['sissy', 'Sissy Squat', 'Sissy Squat', 'quads', 'bodyweight'],
  ['smith-squat', 'Smith Squat', 'Multipresse Kniebeuge', 'quads', 'smith'],
  ['pause-squat', 'Pause Squat', 'Pause-Kniebeuge', 'quads', 'barbell'],
  ['belt-squat', 'Belt Squat', 'Gürtelkniebeuge', 'quads', 'machine'],
  ['rdl', 'Romanian Deadlift', 'Rumänisches Kreuzheben', 'hamstrings', 'barbell'],
  ['sldl', 'Stiff-Leg Deadlift', 'Gestrecktes Kreuzheben', 'hamstrings', 'barbell'],
  ['lying-curl', 'Lying Leg Curl', 'Liegender Beinbeuger', 'hamstrings', 'machine'],
  ['seated-curl', 'Seated Leg Curl', 'Sitzender Beinbeuger', 'hamstrings', 'machine'],
  ['nordic', 'Nordic Curl', 'Nordic Curl', 'hamstrings', 'bodyweight'],
  ['good-morning', 'Good Morning', 'Good Morning', 'hamstrings', 'barbell'],
  ['db-rdl', 'Dumbbell Romanian Deadlift', 'Kurzhantel Rumänisch', 'hamstrings', 'dumbbell'],
  ['ghr', 'Glute Ham Raise', 'Glute Ham Raise', 'hamstrings', 'bodyweight'],
  ['hip-thrust', 'Hip Thrust', 'Hip Thrust', 'glutes', 'barbell'],
  ['glute-bridge', 'Glute Bridge', 'Gesäßbrücke', 'glutes', 'bodyweight'],
  ['pull-through', 'Cable Pull-Through', 'Kabel-Durchzug', 'glutes', 'cable'],
  ['abduction', 'Hip Abduction', 'Abduktion', 'glutes', 'machine'],
  ['reverse-lunge', 'Reverse Lunge', 'Rückwärts-Ausfallschritt', 'glutes', 'dumbbell'],
  ['step-up', 'Step-Up', 'Step-Up', 'glutes', 'dumbbell'],
  ['sumo', 'Sumo Deadlift', 'Sumo-Kreuzheben', 'glutes', 'barbell'],
  ['glute-kick', 'Cable Kickback', 'Kabel-Kickback', 'glutes', 'cable'],
  ['stand-calf', 'Standing Calf Raise', 'Wadenheben stehend', 'calves', 'machine'],
  ['seat-calf', 'Seated Calf Raise', 'Wadenheben sitzend', 'calves', 'machine'],
  ['press-calf', 'Leg Press Calf Raise', 'Wadenheben Beinpresse', 'calves', 'machine'],
  ['donkey', 'Donkey Calf Raise', 'Donkey Calf Raise', 'calves', 'bodyweight'],
  ['plank', 'Plank', 'Unterarmstütz', 'core', 'bodyweight'],
  ['hanging', 'Hanging Leg Raise', 'Hängendes Beinheben', 'core', 'bodyweight'],
  ['cable-crunch', 'Cable Crunch', 'Kabel-Crunch', 'core', 'cable'],
  ['ab-wheel', 'Ab Wheel', 'Ab Wheel', 'core', 'bodyweight'],
  ['decline-sit', 'Decline Sit-Up', 'Negativ-Sit-Up', 'core', 'bodyweight'],
  ['pallof', 'Pallof Press', 'Pallof Press', 'core', 'cable'],
  ['twist', 'Russian Twist', 'Russian Twist', 'core', 'bodyweight'],
  ['dead-bug', 'Dead Bug', 'Dead Bug', 'core', 'bodyweight'],
  ['machine-crunch', 'Machine Crunch', 'Crunch-Maschine', 'core', 'machine'],
  ['side-plank', 'Side Plank', 'Seitstütz', 'core', 'bodyweight'],
  ['shrug', 'Barbell Shrug', 'Langhantel-Shrugs', 'traps', 'barbell'],
  ['db-shrug', 'Dumbbell Shrug', 'Kurzhantel-Shrugs', 'traps', 'dumbbell'],
  ['farmer', 'Farmer Carry', 'Farmer Walk', 'traps', 'dumbbell'],
  ['face-pull', 'Face Pull', 'Face Pull', 'traps', 'cable'],
  ['meadows', 'Meadows Row', 'Meadows Row', 'back', 'barbell'],
  ['seal', 'Seal Row', 'Seal Row', 'back', 'barbell'],
  ['inverted', 'Inverted Row', 'Inverted Row', 'back', 'bodyweight'],
  ['machine-pullover', 'Machine Pullover', 'Maschine Pullover', 'back', 'machine'],
  ['smith-bench', 'Smith Bench Press', 'Multipresse Bank', 'chest', 'smith'],
  ['smith-row', 'Smith Row', 'Multipresse Rudern', 'back', 'smith'],
  ['reverse-curl', 'Reverse Curl', 'Reverse Curl', 'biceps', 'ez-bar'],
  ['wrist', 'Wrist Curl', 'Handgelenkcurl', 'forearms', 'barbell'],
  ['landmine-row', 'Landmine Row', 'Landmine-Rudern', 'back', 'barbell'],
  ['v-squat', 'V-Squat', 'V-Squat', 'quads', 'machine'],
  ['zercher', 'Zercher Squat', 'Zercher Kniebeuge', 'quads', 'barbell'],
  ['adduction', 'Hip Adduction', 'Adduktion', 'glutes', 'machine'],
];

export const CATALOG: CatalogExercise[] = ROWS.map(([id, nameEn, nameDe, muscle, equipment]) => ({
  id,
  nameEn,
  nameDe,
  muscle,
  equipment,
}));

export const MUSCLE_LABEL: Record<'en' | 'de', Record<Muscle, string>> = {
  en: {
    chest: 'Chest',
    back: 'Back',
    shoulders: 'Shoulders',
    biceps: 'Biceps',
    triceps: 'Triceps',
    quads: 'Quads',
    hamstrings: 'Hamstrings',
    glutes: 'Glutes',
    calves: 'Calves',
    core: 'Core',
    traps: 'Traps',
    forearms: 'Forearms',
  },
  de: {
    chest: 'Brust',
    back: 'Rücken',
    shoulders: 'Schultern',
    biceps: 'Bizeps',
    triceps: 'Trizeps',
    quads: 'Quadrizeps',
    hamstrings: 'Beinbeuger',
    glutes: 'Gesäß',
    calves: 'Waden',
    core: 'Rumpf',
    traps: 'Nacken',
    forearms: 'Unterarme',
  },
};

export const EQUIPMENT_LABEL: Record<'en' | 'de', Record<Equipment, string>> = {
  en: {
    barbell: 'Barbell',
    dumbbell: 'Dumbbell',
    machine: 'Machine',
    cable: 'Cable',
    bodyweight: 'Bodyweight',
    smith: 'Smith',
    'ez-bar': 'EZ-bar',
  },
  de: {
    barbell: 'Langhantel',
    dumbbell: 'Kurzhantel',
    machine: 'Maschine',
    cable: 'Kabel',
    bodyweight: 'Körpergewicht',
    smith: 'Multipresse',
    'ez-bar': 'SZ-Stange',
  },
};

export function catalogById(id: string): CatalogExercise | undefined {
  return CATALOG.find((item) => item.id === id);
}

export function exerciseTitle(key: string, custom: { id: number; name: string }[], lang: 'en' | 'de'): string {
  if (key.startsWith('c:')) {
    const id = Number(key.slice(2));
    return custom.find((item) => item.id === id)?.name ?? key;
  }
  const item = catalogById(key);
  if (!item) return key;
  return lang === 'de' ? item.nameDe : item.nameEn;
}

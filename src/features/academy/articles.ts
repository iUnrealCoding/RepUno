export type ArticleCategory = 'training' | 'nutrition' | 'recovery';

export type Article = {
  id: string;
  category: ArticleCategory;
  titleEn: string;
  titleDe: string;
  bodyEn: string;
  bodyDe: string;
};

export const BUNDLED_ARTICLES: Article[] = [
  article('progressive-overload', 'training', 'Progressive overload', 'Progressive Überlastung', 'Add a little weight, a rep, or a cleaner set when the last session was solid. Leave the load alone when a lift was a grind. The log is the judge, not a calendar.', 'Nimm etwas Gewicht, eine Wiederholung oder einen saubereren Satz dazu, wenn die letzte Einheit saß. Bleib beim Gewicht, wenn es geknirscht hat. Das Tagebuch entscheidet, nicht der Kalender.'),
  article('rest-between-sets', 'training', 'Rest between sets', 'Pause zwischen Sätzen', 'For heavy compounds, two to three minutes keeps the next set honest. Isolation work can rest closer to a minute. The rest timer is a tool, not a race.', 'Bei schweren Grundübungen halten zwei bis drei Minuten den nächsten Satz ehrlich. Isolationsarbeit darf näher an eine Minute. Der Timer ist ein Werkzeug, kein Wettkampf.'),
  article('warm-up-sets', 'training', 'Warm-up sets', 'Aufwärmsätze', 'Warm-up sets prepare the joint and the groove. They are not volume. Mark them so they stay out of your e1RM and your PRs.', 'Aufwärmsätze bereiten Gelenk und Bewegung vor. Sie sind kein Volumen. Markiere sie, damit sie aus e1RM und PRs bleiben.'),
  article('full-range', 'training', 'Own the range you use', 'Den genutzten Bewegungsradius beherrschen', 'A shorter range you can control beats a longer one you bounce. Note the range in your head and repeat it next time so the numbers mean the same thing.', 'Ein kürzerer, kontrollierter Weg schlägt einen längeren, den du abfederst. Merk dir den Weg und wiederhole ihn, damit die Zahlen dasselbe bedeuten.'),
  article('weekly-split', 'training', 'How often to train a muscle', 'Wie oft einen Muskel trainieren', 'Most people progress hitting a muscle twice a week. Once can work if the session is hard and recovery is real. More than that only helps if the sets stay high quality.', 'Die meisten kommen voran, wenn ein Muskel zweimal pro Woche drankommt. Einmal reicht, wenn die Einheit hart und die Erholung echt ist. Öfter hilft nur bei hoher Satzqualität.'),
  article('e1rm', 'training', 'What e1RM means', 'Was e1RM bedeutet', 'The Epley estimate turns a set of several reps into a single-rep equivalent. A true one-rep set is just the weight you lifted. It is a trend line, not a promise you can lift that number tomorrow.', 'Die Epley-Schätzung macht aus mehreren Wiederholungen ein Einzelwiederholungs-Äquivalent. Ein echter Einzelversuch ist einfach das gehobene Gewicht. Es ist ein Verlauf, kein Versprechen für morgen.'),
  article('protein', 'nutrition', 'Protein, plainly', 'Protein, klar gesagt', 'A common working target is about two grams per kilogram of body weight. Spread it across meals. The ring is a target, not a moral score.', 'Ein übliches Arbeitsziel sind etwa zwei Gramm pro Kilogramm Körpergewicht. Verteile es über die Mahlzeiten. Der Ring ist ein Ziel, keine Note.'),
  article('calories', 'nutrition', 'Calories and the scale', 'Kalorien und die Waage', 'If weight is drifting the wrong way for two weeks, adjust food a little, not the whole plan. One loud day does not define the trend.', 'Wenn das Gewicht zwei Wochen in die falsche Richtung läuft, ändere das Essen ein wenig, nicht den ganzen Plan. Ein lauter Tag definiert den Verlauf nicht.'),
  article('weighing-food', 'nutrition', 'Weigh it when it matters', 'Wiege, wenn es zählt', 'Oils, nut butters, and dense carbs move the day more than vegetables. Weigh those. Eyeball the rest if you want the log to stay usable.', 'Öle, Nussmus und dichte Kohlenhydrate bewegen den Tag mehr als Gemüse. Wiege diese. Den Rest darfst du schätzen, wenn das Tagebuch nutzbar bleiben soll.'),
  article('raw-cooked', 'nutrition', 'Raw and cooked', 'Roh und gegart', 'A food changes weight when it cooks, not its story. Log the state you actually ate, and use the raw or cooked entry that matches.', 'Beim Garen ändert sich das Gewicht, nicht die Geschichte. Trag den Zustand ein, den du gegessen hast.'),
  article('adherence', 'nutrition', 'On target means close', 'Im Ziel heißt nah dran', 'UnoRep calls a day on target when calories land within about ten percent of the goal. Perfect is not the point. A week of close days is.', 'UnoRep nennt einen Tag im Ziel, wenn die Kalorien etwa zehn Prozent am Ziel liegen. Perfekt ist nicht der Punkt. Eine Woche nah dran schon.'),
  article('fiber', 'nutrition', 'Fibre is part of the day', 'Ballaststoffe gehören zum Tag', 'Vegetables, fruit, oats, and pulses carry fibre. If the bar is empty, the logged foods may simply not list it. That is a data gap, not a failure.', 'Gemüse, Obst, Hafer und Hülsenfrüchte bringen Ballaststoffe. Ist der Balken leer, fehlt der Wert in den Daten. Das ist eine Lücke, kein Versagen.'),
  article('sleep', 'recovery', 'Sleep is the main recovery tool', 'Schlaf ist das Hauptwerkzeug', 'Readiness leans on hours and how the night felt. Seven to nine hours is the usual range. A short night is a reason to keep the session easier, not a reason to skip the log.', 'Die Bereitschaft hängt an Stunden und am Gefühl der Nacht. Sieben bis neun Stunden sind der übliche Rahmen. Eine kurze Nacht ist ein Grund, die Einheit leichter zu halten.'),
  article('soreness', 'recovery', 'Soreness is information', 'Muskelkater ist Information', 'Mild soreness can sit beside training. Sharp pain, or a muscle that is still cooked from yesterday, is a reason to change the exercise or rest it.', 'Leichter Muskelkater darf neben dem Training stehen. Stechender Schmerz oder ein Muskel, der von gestern noch gar ist, ist ein Grund zu wechseln oder zu pausieren.'),
  article('deload', 'recovery', 'When to make it easy', 'Wann es leicht sein soll', 'A readiness score under 40 suggests rest. Between 40 and 60, keep the session but do not chase a PR. The suggestion is an estimate from what you reported.', 'Ein Wert unter 40 spricht für Ruhe. Zwischen 40 und 60 bleibt die Einheit, aber ohne PR-Jagd. Der Vorschlag ist eine Schätzung aus dem, was du angegeben hast.'),
  article('stress', 'recovery', 'Stress counts as load', 'Stress zählt als Last', 'A hard week outside the gym is still load. Log it in the check-in. The score treats high stress as a reason to pull back, not as a character flaw.', 'Eine harte Woche außerhalb des Gyms ist Last. Trag sie im Check-in ein. Der Wert nimmt hohen Stress als Grund, zurückzunehmen, nicht als Fehler.'),
  article('steps', 'recovery', 'Easy movement on rest days', 'Leichte Bewegung an Ruhetagen', 'A rest day can still include a walk. It is not a missed workout. It is part of being able to train again tomorrow.', 'Ein Ruhetag darf einen Spaziergang enthalten. Das ist kein verpasstes Training. Es hilft, morgen wieder zu trainieren.'),
  article('hydration', 'nutrition', 'Drink with the session', 'Trinken zur Einheit', 'Have water before and during training. There is no single litre target that fits every body and climate. Thirst and a pale urine colour are the practical checks.', 'Trink Wasser vor und während des Trainings. Es gibt kein Literziel für jeden Körper und jedes Klima. Durst und eine helle Urinfarbe sind die praktischen Checks.'),
  article('logging-habit', 'training', 'Log the set you did', 'Trag den Satz ein, den du gemacht hast', 'The useful number is the one you actually lifted. Rounding up makes the next suggestion lie. Warm-ups, missed reps, and all.', 'Die nützliche Zahl ist die, die du wirklich gehoben hast. Aufrunden lässt den nächsten Vorschlag lügen. Aufwärmen, verpasste Wiederholungen, alles.'),
  article('one-rep', 'training', 'One rep at a time', 'Eine Wiederholung nach der anderen', 'UnoRep is the log of the work, not a promise of a new body by Friday. Keep the next set clear. The score, the streak, and the badges only count what you recorded.', 'UnoRep ist das Tagebuch der Arbeit, kein Versprechen auf einen neuen Körper bis Freitag. Halt den nächsten Satz klar. Punkte, Serie und Abzeichen zählen nur, was du eingetragen hast.'),
];

function article(
  id: string,
  category: ArticleCategory,
  titleEn: string,
  titleDe: string,
  bodyEn: string,
  bodyDe: string,
): Article {
  return { id, category, titleEn, titleDe, bodyEn, bodyDe };
}

export function isArticle(value: unknown): value is Article {
  if (!value || typeof value !== 'object') return false;
  const row = value as Partial<Article>;
  return (
    typeof row.id === 'string' &&
    (row.category === 'training' || row.category === 'nutrition' || row.category === 'recovery') &&
    typeof row.titleEn === 'string' &&
    typeof row.titleDe === 'string' &&
    typeof row.bodyEn === 'string' &&
    typeof row.bodyDe === 'string'
  );
}

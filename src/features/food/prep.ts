export type PrepId =
  | 'raw'
  | 'boiled'
  | 'fried'
  | 'steamed'
  | 'baked'
  | 'grilled'
  | 'deep_fried'
  | 'braised'
  | 'roasted'
  | 'smoked';

const PREPS: { id: PrepId; raw: boolean; pattern: RegExp }[] = [
  { id: 'raw', raw: true, pattern: /\b(roh|raw)\b/gi },
  { id: 'boiled', raw: false, pattern: /\b(gekocht|gegart|boiled|cooked)\b/gi },
  { id: 'fried', raw: false, pattern: /\b(gebraten|angebraten|fried|pan-fried)\b/gi },
  { id: 'steamed', raw: false, pattern: /\b(gedünstet|gedaempft|gedämpft|gedampft|steamed)\b/gi },
  { id: 'baked', raw: false, pattern: /\b(gebacken|baked)\b/gi },
  { id: 'grilled', raw: false, pattern: /\b(gegrillt|grilled)\b/gi },
  { id: 'deep_fried', raw: false, pattern: /\b(frittiert|deep-fried|deep fried)\b/gi },
  { id: 'braised', raw: false, pattern: /\b(geschmort|braised)\b/gi },
  { id: 'roasted', raw: false, pattern: /\b(geröstet|geroestet|roasted)\b/gi },
  { id: 'smoked', raw: false, pattern: /\b(geräuchert|geraeuchert|smoked)\b/gi },
];

export function preparationOf(name: string): { id: PrepId; raw: boolean } | null {
  for (const prep of PREPS) {
    prep.pattern.lastIndex = 0;
    if (prep.pattern.test(name)) return { id: prep.id, raw: prep.raw };
  }
  return null;
}

export function baseName(name: string): string {
  let text = name;
  for (const prep of PREPS) {
    prep.pattern.lastIndex = 0;
    text = text.replace(prep.pattern, ' ');
  }
  return text.replace(/[(),]/g, ' ').replace(/\s+/g, ' ').trim();
}

export function samePreparedFood(a: string, b: string): boolean {
  const left = baseName(a).toLowerCase();
  const right = baseName(b).toLowerCase();
  return left.length >= 4 && left === right;
}

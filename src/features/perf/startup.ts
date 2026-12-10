const started = Date.now();
const marks: { name: string; ms: number }[] = [{ name: 'module', ms: 0 }];

export function markStartup(name: string): void {
  marks.push({ name, ms: Date.now() - started });
}

export function startupMarks(): { name: string; ms: number }[] {
  return marks.slice();
}

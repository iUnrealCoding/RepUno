import { CATALOG } from './catalog';

describe('exercise catalog', () => {
  it('ships a unique bodybuilding library', () => {
    expect(CATALOG.length).toBeGreaterThanOrEqual(120);
    expect(new Set(CATALOG.map((item) => item.id)).size).toBe(CATALOG.length);
    expect(CATALOG.every((item) => item.nameEn && item.nameDe && item.muscle && item.equipment)).toBe(true);
  });
});

import { foldSearch, ftsPrefixQuery, searchVariants, trigramQuery } from './normalize';

describe('search normalisation', () => {
  it('folds umlauts and ae/oe/ue/ss spellings onto one key', () => {
    expect(foldSearch('Hähnchen')).toBe('hahnchen');
    expect(foldSearch('haehnchen')).toBe('hahnchen');
    expect(foldSearch('Hänchen')).toBe('hanchen');
    expect(foldSearch('Straße')).toBe('strasse');
    expect(foldSearch('Käse')).toBe('kase');
    expect(foldSearch('Kaese')).toBe('kase');
  });

  it('keeps a real "ue" word alongside the collapsed form', () => {
    const variants = searchVariants('Quelle');
    expect(variants).toContain('quelle');
    expect(variants).toContain('qulle');
  });

  it('builds a quoted prefix query and drops FTS metacharacters', () => {
    expect(ftsPrefixQuery('  Hafer Flocken ')).toBe('("hafer"* AND "flocken"*)');
    expect(ftsPrefixQuery('haehnchen')).toBe('("haehnchen"*) OR ("hahnchen"*)');
    expect(ftsPrefixQuery('a"b')).toBe('("a"* AND "b"*)');
    expect(ftsPrefixQuery('   ')).toBeNull();
  });

  it('asks trigram search only when the folded query has three characters', () => {
    expect(trigramQuery('Ei')).toBeNull();
    expect(trigramQuery('Hähnchen')).toBe('hahnchen');
  });
});

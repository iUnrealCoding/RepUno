import { checksumMatches, parseFoodManifest } from './food-manifest';

const hash = '59c6e63919c5936c30ec5d5522a3273923dd93cd62795d8eb55246bfd8fa920b';

describe('food database manifest', () => {
  it('accepts a manifest only when the tag and checksums match the release', () => {
    const manifest = parseFoodManifest(
      {
        tag: 'fooddb-20261209-1',
        off: { url: 'https://example.com/off_de.sqlite.gz', sha256: hash },
        generic: { url: 'https://example.com/generic.sqlite.gz', sha256: hash },
      },
      'fooddb-20261209-1',
    );
    expect(manifest?.off.sha256).toBe(hash);
    expect(parseFoodManifest({ tag: 'other', off: {}, generic: {} }, 'fooddb-20261209-1')).toBeNull();
    expect(checksumMatches(hash.toUpperCase(), hash)).toBe(true);
    expect(checksumMatches('nope', hash)).toBe(false);
  });
});

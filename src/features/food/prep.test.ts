import { baseName, preparationOf, samePreparedFood } from './prep';

describe('raw and cooked variants', () => {
  it('recognises BLS preparation words', () => {
    expect(preparationOf('Hähnchenbrust, roh')?.id).toBe('raw');
    expect(preparationOf('Hähnchenbrust, gekocht')?.raw).toBe(false);
    expect(preparationOf('Brokkoli gedünstet')?.id).toBe('steamed');
    expect(preparationOf('Apfel')).toBeNull();
  });

  it('treats raw and cooked names as the same food', () => {
    expect(samePreparedFood('Hähnchenbrust, roh', 'Hähnchenbrust, gebraten')).toBe(true);
    expect(baseName('Hähnchenbrust, gedämpft')).toBe('Hähnchenbrust');
    expect(samePreparedFood('Apfel', 'Birne, roh')).toBe(false);
  });
});

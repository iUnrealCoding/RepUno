import { space } from './theme';

describe('design tokens', () => {
  it('keeps spacing on a 4-point scale', () => {
    for (const value of Object.values(space)) expect(value % 4).toBe(0);
  });
});
import { space } from './theme';

describe('design tokens', () => {
  it('keeps spacing on an 8-point scale', () => {
    for (const value of Object.values(space)) expect(value % 8).toBe(0);
  });
});
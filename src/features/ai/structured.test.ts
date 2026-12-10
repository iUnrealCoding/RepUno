import { extractJson, parseCoachResult } from './structured';

describe('coach JSON', () => {
  it('reads a fenced payload from any provider', () => {
    const parsed = parseCoachResult(extractJson('```json\n{"reply":"Rest.","includePlan":false,"planName":"","days":[]}\n```'));
    expect(parsed.reply).toBe('Rest.');
    expect(parsed.includePlan).toBe(false);
  });
});
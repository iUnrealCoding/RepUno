import { parseCsv, toCsv } from './table';

describe('csv', () => {
  it('round-trips quotes and commas', () => {
    const text = toCsv(['date', 'name'], [['2024-01-02', 'Oats, raw'], ['2024-01-03', 'Say "hi"']]);
    expect(parseCsv(text)).toEqual([
      ['date', 'name'],
      ['2024-01-02', 'Oats, raw'],
      ['2024-01-03', 'Say "hi"'],
    ]);
  });
});

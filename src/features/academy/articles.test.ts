import { BUNDLED_ARTICLES, isArticle } from './articles';

describe('academy', () => {
  it('ships twenty readable articles', () => {
    expect(BUNDLED_ARTICLES.length).toBeGreaterThanOrEqual(20);
    expect(BUNDLED_ARTICLES.every(isArticle)).toBe(true);
    expect(new Set(BUNDLED_ARTICLES.map((item) => item.id)).size).toBe(BUNDLED_ARTICLES.length);
  });
});
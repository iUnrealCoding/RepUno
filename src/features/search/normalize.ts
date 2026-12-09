/** Lowercase, ß → ss, strip diacritics. Umlauts become the base letter (ä → a). */
export function stripDiacritics(input: string): string {
  const lowered = input.toLowerCase().replace(/ß/g, 'ss');
  const stripped = lowered.normalize('NFKD').replace(/\p{M}/gu, '');
  return stripped.replace(/[^a-z0-9]+/g, ' ').trim();
}

/** ae/oe/ue stand-ins for ä/ö/ü, after diacritics are already stripped. */
export function collapseUmlautDigraphs(input: string): string {
  return input.replace(/ae/g, 'a').replace(/oe/g, 'o').replace(/ue/g, 'u');
}

/** Fold used for equality: "Hähnchen", "haehnchen", and "hänchen" share a key. */
export function foldSearch(input: string): string {
  return collapseUmlautDigraphs(stripDiacritics(input)).replace(/\s+/g, ' ').trim();
}

/**
 * Query variants for FTS. The original stripped form is kept so words that
 * merely contain "ue" (Quelle) still match, and the collapsed form is added
 * so "haehnchen" matches an index of "hahnchen".
 */
export function searchVariants(input: string): string[] {
  const base = stripDiacritics(input);
  const collapsed = collapseUmlautDigraphs(base).replace(/\s+/g, ' ').trim();
  return [...new Set([base, collapsed].filter((v) => v.length > 0))];
}

/** FTS5 prefix query. Tokens are quoted; variants are OR'd. */
export function ftsPrefixQuery(input: string): string | null {
  const groups = searchVariants(input)
    .map((variant) => {
      const tokens = variant
        .split(' ')
        .map((token) => token.replace(/["()*]/g, ''))
        .filter((token) => token.length > 0);
      if (tokens.length === 0) return null;
      return tokens.map((token) => `"${token}"*`).join(' AND ');
    })
    .filter((group): group is string => group != null);
  if (groups.length === 0) return null;
  return groups.map((group) => `(${group})`).join(' OR ');
}

/** Trigram queries stay as plain folded text; FTS5 trigram is a substring match. */
export function trigramQuery(input: string): string | null {
  const folded = foldSearch(input).replace(/["()*]/g, '').trim();
  return folded.length >= 3 ? folded : null;
}

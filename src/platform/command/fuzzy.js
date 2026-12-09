// Fuzzy match for the command menu (F26 9.9): a subsequence match with bonuses for word starts,
// consecutive runs and prefixes. Pure; a few microseconds per candidate, so 5 000 items stay under 5 ms.

/** Lower-case and strip accents so `cafe` finds `Café`. @param {string} s */
const fold = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/** @param {string} prev @param {string} cur */
const isWordStart = (prev, cur) =>
  prev === '' ||
  /[\s\-_./:]/.test(prev) ||
  (prev !== prev.toUpperCase() && cur === cur.toUpperCase());

/**
 * @param {string} query @param {string} text
 * @returns {number} a score above 0 (higher is better), or -1 when `query` is not a subsequence of `text`
 */
export function fuzzyScore(query, text) {
  const q = fold(query).replace(/\s+/g, '');
  if (!q) return 1;
  const lower = fold(text);
  if (lower.length !== text.length) return plainScore(q, lower, lower);
  return plainScore(q, lower, text);
}

/** @param {string} q @param {string} lower @param {string} original */
function plainScore(q, lower, original) {
  let score = 0;
  let from = 0;
  let run = 0;
  for (let i = 0; i < q.length; i++) {
    const at = lower.indexOf(q[i], from);
    if (at < 0) return -1;
    run = at === from && i > 0 ? run + 1 : 0;
    score += 1 + run * 2;
    if (isWordStart(at ? original[at - 1] : '', original[at])) score += 4;
    if (at === 0) score += 3;
    from = at + 1;
  }
  if (lower === q) score += 20;
  else if (lower.startsWith(q)) score += 10;
  // shorter candidates win ties
  return score + 1 / (1 + lower.length);
}

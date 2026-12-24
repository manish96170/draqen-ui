// Route matching (F26 9.4): static > :param > *splat, case-insensitive, no regex per route. Pure, no React.

/** @typedef {import('../features/defineFeature.js').RouteDef} RouteDef */
/** @typedef {{ route: RouteDef, segs: { k: 0 | 1 | 2, v: string }[] }} Compiled */

const MAX_PATH = 2048;

/** @param {string} path @returns {string[]} segments, no empty ones */
const split = (path) => path.split('/').filter(Boolean);

/**
 * Splits "/a/b?x=1#h" and checks the shape: it must start with a single "/" (RULE-9), stay short and
 * carry no control characters or backslashes.
 * @param {unknown} to @returns {{ path: string, search: string, hash: string } | null}
 */
export function parseTo(to) {
  if (typeof to !== 'string' || to.length > MAX_PATH || !/^\/(?![/\\])/.test(to)) return null;
  // biome-ignore lint/suspicious/noControlCharactersInRegex: rejecting control characters is the point
  if (/[\u0000-\u001f\u007f\\]/.test(to)) return null;
  const hash = to.indexOf('#');
  const noHash = hash < 0 ? to : to.slice(0, hash);
  const q = noHash.indexOf('?');
  const path = q < 0 ? noHash : noHash.slice(0, q);
  return {
    path: path.length > 1 ? path.replace(/\/+$/, '') || '/' : path,
    search: q < 0 || q === noHash.length - 1 ? '' : noHash.slice(q),
    hash: hash < 0 ? '' : to.slice(hash),
  };
}

/** @param {readonly RouteDef[]} routes @returns {Compiled[]} most specific first */
export function compileRoutes(routes) {
  const out = routes.map((route) => ({
    route,
    segs: split(route.path).map((s) =>
      s[0] === ':'
        ? { k: /** @type {const} */ (1), v: s.slice(1) }
        : s[0] === '*'
          ? { k: /** @type {const} */ (2), v: s.slice(1) || '*' }
          : { k: /** @type {const} */ (0), v: s.toLowerCase() },
    ),
  }));
  const rank = (/** @type {Compiled} */ c, /** @type {number} */ i) => c.segs[i]?.k ?? 3;
  return out.sort((a, b) => {
    for (let i = 0; i < Math.max(a.segs.length, b.segs.length); i++) {
      const d = rank(a, i) - rank(b, i);
      if (d) return d;
    }
    return 0;
  });
}

/** @param {string} s @returns {string | null} */
function decode(s) {
  try {
    return decodeURIComponent(s);
  } catch {
    return null;
  }
}

/** @param {Compiled} c @param {string[]} parts @returns {Record<string, string> | null} */
function test(c, parts) {
  /** @type {Record<string, string>} */
  const params = {};
  for (let i = 0; i < c.segs.length; i++) {
    const { k, v } = c.segs[i];
    if (k === 2) {
      const rest = decode(parts.slice(i).join('/'));
      if (rest === null) return null;
      params[v] = rest;
      return params;
    }
    if (i >= parts.length) return null;
    if (k === 0 ? parts[i].toLowerCase() !== v : false) return null;
    if (k === 1) {
      const value = decode(parts[i]);
      if (value === null) return null;
      params[v] = value;
    }
  }
  return c.segs.length === parts.length ? params : null;
}

/**
 * @param {Compiled[]} compiled @param {string} path
 * @returns {{ route: RouteDef, params: Record<string, string> } | null}
 */
export function matchPath(compiled, path) {
  if (path.includes('//')) return null;
  const parts = split(path);
  for (const c of compiled) {
    const params = test(c, parts);
    if (params) return { route: c.route, params };
  }
  return null;
}

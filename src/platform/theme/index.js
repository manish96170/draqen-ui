// Public theme API (re-exported by the @/platform barrel). Pure functions, no React.
export {
  bindTheme,
  DENSITIES,
  normalizeDensity,
  normalizeTheme,
  resolveTheme,
  THEME_SETTINGS,
} from './theme.js';
export {
  applyTextScale,
  createMemoryAdapter,
  DEFAULT_TEXT_SCALE,
  getTextScale,
  isTextScaleStep,
  setTextScale,
  TEXT_SCALES,
} from './text-scale.js';
export {
  BRAND_TOKENS,
  clearBranding,
  setBranding,
  suppressBranding,
  validateBranding,
} from './branding.js';
export { contrastRatio } from './color.js';

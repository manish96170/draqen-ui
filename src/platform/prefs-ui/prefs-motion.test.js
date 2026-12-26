import { describe, expect, it } from 'vitest';
import button from '@/ui-kit/components/Button/Button.css?dq';
import progress from '@/ui-kit/components/ProgressBar/ProgressBar.css?dq';
import skeleton from '@/ui-kit/components/Skeleton/Skeleton.css?dq';

describe('the application reduced-motion preference', () => {
  for (const variant of ['shadow', 'plain', 'layered']) {
    it(`stops fixed-duration motion in the ${variant} stylesheet`, () => {
      const key = /** @type {'shadow' | 'plain' | 'layered'} */ (variant);
      expect(skeleton[key]).toMatch(
        /\.dq-root\[data-motion=['"]?reduce['"]?\] \.dq-skeleton\s*\{[^}]*animation:\s*none/,
      );
      expect(progress[key]).toMatch(
        /\.dq-root\[data-motion=['"]?reduce['"]?\] \.dq-progress__bar\[data-indeterminate\]\s*\{[^}]*width:\s*100%[^}]*animation:\s*none/,
      );
      expect(progress[key]).not.toMatch(/opacity:\s*(?:0?\.45)/);
      expect(button[key]).toMatch(
        /\.dq-root\[data-motion=['"]?reduce['"]?\] \.dq-button__spin\s*\{[^}]*opacity:\s*1[^}]*animation:\s*none/,
      );
      expect(button[key]).toMatch(
        /\.dq-root\[data-motion=['"]?reduce['"]?\] \.dq-button\[data-pressed\]\s*\{[^}]*transform:\s*none/,
      );
    });
  }
});

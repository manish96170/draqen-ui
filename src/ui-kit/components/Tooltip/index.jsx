import { Tooltip as AriaTooltip, TooltipTrigger } from 'react-aria-components';
import { Kbd } from '../Kbd/index.jsx';
import { useKitStyles } from '../../primitives/use-kit-styles.js';
import css from './Tooltip.css?dq';

/**
 * Tooltip around one focusable child (a React Aria Button, IconButton, link with `Focusable`). Opens on hover after
 * `delay` and on keyboard focus; closes on blur, Esc or press. Never holds interactive content. The child keeps its
 * own accessible name: the tooltip is its description.
 * @param {{ content: import('react').ReactNode, shortcut?: string, side?: 'top' | 'bottom' | 'start' | 'end',
 *   delay?: number, disabled?: boolean, children: import('react').ReactNode }} props
 */
export function Tooltip({ content, shortcut, side = 'top', delay = 500, disabled, children }) {
  useKitStyles('tooltip', css);
  return (
    <TooltipTrigger delay={delay} closeDelay={150} isDisabled={disabled}>
      {children}
      <AriaTooltip className="dq-tooltip" placement={side} offset={6}>
        {content}
        {shortcut && <Kbd keys={shortcut} decorative />}
      </AriaTooltip>
    </TooltipTrigger>
  );
}

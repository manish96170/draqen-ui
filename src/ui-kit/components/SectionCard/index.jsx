import { useId } from 'react';
import { useKitStyles } from '../../primitives/use-kit-styles.js';
import css from './SectionCard.css?dq';

/** @param {{ title: string, description?: string, actions?: import('react').ReactNode,
 * children?: import('react').ReactNode, footer?: import('react').ReactNode, as?: 'h2'|'h3'|'h4' }} props */
export function SectionCard({ title, description, actions, children, footer, as: Heading = 'h3' }) {
  useKitStyles('section-card', css);
  const id = useId();
  return (
    <section className="dq-section-card" aria-labelledby={id}>
      <header className="dq-section-card__head">
        <div>
          <Heading id={id}>{title}</Heading>
          {description && <p>{description}</p>}
        </div>
        {actions}
      </header>
      <div className="dq-section-card__body">{children}</div>
      {footer && <footer className="dq-section-card__foot">{footer}</footer>}
    </section>
  );
}

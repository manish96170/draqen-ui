import { Heading, VisuallyHidden } from 'react-aria-components';
import { useT } from '@/platform/i18n/react.js';
import { IconButton } from '../components/IconButton/index.jsx';

/** Title and close button shared by Dialog and Drawer. `prefix` is the BEM block (`dq-dialog`, `dq-drawer`).
 * @param {{ prefix: string, title: string, hideTitle?: boolean, onClose?: () => void, closeLabel?: string }} props */
export function OverlayHead({ prefix, title, hideTitle, onClose, closeLabel }) {
  const t = useT();
  const heading = (
    <Heading slot="title" className={`${prefix}__title`}>
      {title}
    </Heading>
  );
  if (hideTitle) return <VisuallyHidden>{heading}</VisuallyHidden>;
  return (
    <header className={`${prefix}__head`}>
      {heading}
      {onClose && (
        <IconButton
          icon="x"
          size="sm"
          tooltip={false}
          label={closeLabel ?? t('a11y.overlay.close.aria')}
          onPress={onClose}
        />
      )}
    </header>
  );
}

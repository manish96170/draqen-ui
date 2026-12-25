import { KitFrame } from '../../test/kit-frame.jsx';
import { ReplyComposer } from './index.jsx';

const props = {
  canned: [
    {
      id: 'c1',
      title: 'Greeting',
      shortcut: 'hi',
      body: 'Hi {{customer.name}}, thanks for reaching out.',
    },
    { id: 'c2', title: 'Need logs', shortcut: 'logs', body: 'Could you share the logs?' },
  ],
  macros: [
    { id: 'm1', name: 'Close as duplicate' },
    { id: 'm2', name: 'Escalate to engineering' },
  ],
  sendOptions: [
    { id: 'pending', label: 'Send and set Pending', status: 'pending' },
    { id: 'resolve', label: 'Send and resolve', status: 'resolved' },
  ],
  mergeContext: { 'customer.name': 'Globex' },
  fromLine: 'Acme Support <support@acme.test>',
  translate: (/** @type {string} */ t) => `[es] ${t}`,
  translateLang: 'Spanish',
  onSend: () => {},
};
export const Default = () => (
  <KitFrame>
    <ReplyComposer {...props} />
  </KitFrame>
);
export const NoInternal = () => (
  <KitFrame>
    <ReplyComposer {...props} canInternal={false} translate={undefined} sendOptions={[]} />
  </KitFrame>
);
export const Dark = () => (
  <KitFrame theme="dark">
    <ReplyComposer {...props} />
  </KitFrame>
);

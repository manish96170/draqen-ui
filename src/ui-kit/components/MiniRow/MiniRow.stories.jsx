import { KitFrame } from '../../test/kit-frame.jsx';
import { PriorityIcon } from '../PriorityIcon/index.jsx';
import { Stack } from '../Stack/index.jsx';
import { StatusIcon } from '../StatusIcon/index.jsx';
import { MiniRow } from './index.jsx';

export const Rows = () => (
  <KitFrame>
    <Stack dir="col" align="stretch" gap="1">
      <MiniRow
        leading={<StatusIcon category="started" />}
        kicker="DQ-12"
        title="Fix the login redirect"
        meta="2d"
        trailing={<PriorityIcon level={2} />}
        onPress={() => {}}
      />
      <MiniRow
        leading={<StatusIcon category="completed" />}
        kicker="DQ-9"
        title="A very long title that truncates when the row is narrow"
        meta="1w"
        active
        onPress={() => {}}
      />
      <MiniRow leading={<StatusIcon category="backlog" />} kicker="DQ-3" title="Static row" />
    </Stack>
  </KitFrame>
);

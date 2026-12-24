import { KitFrame } from '../../test/kit-frame.jsx';
import { Checkbox } from '../Checkbox/index.jsx';
import { Input } from '../Input/index.jsx';
import { RadioGroup } from '../RadioGroup/index.jsx';
import { Select } from '../Select/index.jsx';
import { Stack } from '../Stack/index.jsx';
import { Switch } from '../Switch/index.jsx';
import { Textarea } from '../Textarea/index.jsx';
import { FormField } from './index.jsx';

export const Fields = () => (
  <KitFrame>
    <Stack dir="col" gap="6">
      <FormField label="Title" required hint="Short and specific">
        <Input />
      </FormField>
      <FormField label="Email" error="Enter a valid email address">
        <Input type="email" defaultValue="ada@" />
      </FormField>
      <FormField label="Notes" optional>
        <Textarea />
      </FormField>
      <FormField label="Priority" hint="Used for sorting">
        <Select options={[{ id: 'a', label: 'High' }]} placeholder="Choose" />
      </FormField>
      <FormField label="Plan">
        <RadioGroup
          options={[
            { id: 'a', label: 'Free' },
            { id: 'b', label: 'Team' },
          ]}
        />
      </FormField>
      <FormField label="Terms" error="You must accept">
        <Checkbox label="I accept" />
      </FormField>
      <FormField label="Notifications">
        <Switch label="Email me" />
      </FormField>
    </Stack>
  </KitFrame>
);

export const Dark = () => (
  <KitFrame theme="dark">
    <FormField label="Email" error="Enter a valid email address" hint="Work address">
      <Input type="email" />
    </FormField>
  </KitFrame>
);

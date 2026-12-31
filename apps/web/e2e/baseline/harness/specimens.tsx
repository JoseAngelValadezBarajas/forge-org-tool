import { useState, type ComponentType, type ReactNode } from 'react';
import {
  AlertV2,
  BadgeV2,
  Breadcrumbs,
  ButtonV2,
  CardV2,
  CheckboxV2,
  DialogV2,
  DropdownMenuV2,
  FeedbackStateV2,
  FilePicker,
  FormField,
  FormFieldV2,
  ListItemV2,
  MultiSelect,
  NavigationItemV2,
  ProgressV2,
  SearchField,
  SectionHeader,
  SelectV2,
  StatisticV2,
  SwitchV2,
  Textarea,
  TextareaV2,
  TextInputV2,
  TooltipV2,
} from './components';

function Row({ name, children }: { name: string; children: ReactNode }) {
  return (
    <section
      aria-label={name}
      style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginBottom: 16, alignItems: 'start' }}
    >
      {children}
    </section>
  );
}

const menu = [
  { id: 'rename', label: 'Rename' },
  { id: 'disabled', label: 'Unavailable', disabled: true },
  { type: 'separator' as const, id: 'line' },
  { id: 'delete', label: 'Delete', destructive: true },
];
const options = [
  { value: 'a', label: 'Alpha' },
  { value: 'b', label: 'Beta' },
  { value: 'c', label: 'Gamma (disabled)', disabled: true },
];

function Actions() {
  return (
    <>
      <Row name="ButtonV2">
        {(['primary', 'secondary', 'ghost', 'danger'] as const).map((variant) => (
          <ButtonV2 key={variant} variant={variant}>
            {variant}
          </ButtonV2>
        ))}
        <ButtonV2 size="sm">small</ButtonV2>
        <ButtonV2 size="lg">large</ButtonV2>
        <ButtonV2 disabled>disabled</ButtonV2>
        <ButtonV2 loading>loading</ButtonV2>
      </Row>
      <Row name="BadgeV2">
        {(['neutral', 'primary', 'success', 'warning', 'error', 'info'] as const).map((tone) => (
          <BadgeV2 key={tone} tone={tone}>
            {tone}
          </BadgeV2>
        ))}
        <BadgeV2 variant="solid">solid</BadgeV2>
        <BadgeV2 variant="outline">outline</BadgeV2>
      </Row>
      <Row name="CardV2">
        <CardV2 header="Default">Body</CardV2>
        <CardV2 variant="outlined" header="Outlined" footer="Footer">
          Body
        </CardV2>
        <CardV2 variant="elevated">Elevated</CardV2>
        <CardV2 variant="interactive">Interactive</CardV2>
      </Row>
      <Row name="AlertV2">
        {(['info', 'success', 'warning', 'error'] as const).map((tone) => (
          <AlertV2 key={tone} tone={tone} title={tone} description="Description" />
        ))}
      </Row>
      <Row name="FeedbackStateV2">
        {(['loading', 'empty', 'error', 'readOnly'] as const).map((state) => (
          <FeedbackStateV2 key={state} state={state} title={state} description="Description" />
        ))}
      </Row>
      <Row name="ProgressV2">
        <div style={{ width: 240 }}>
          <ProgressV2 label="Progress" value={40} />
        </div>
        <ProgressV2 shape="circular" aria-label="Circular" value={70} />
      </Row>
      <Row name="StatisticV2">
        <StatisticV2 label="Done" value="12" unit="items" />
        <StatisticV2
          variant="trend"
          label="Open"
          value="4"
          trend={{ direction: 'falling', delta: '-2', intent: 'positive' }}
        />
      </Row>
    </>
  );
}

function Forms() {
  return (
    <div style={{ maxWidth: 360 }}>
      <Row name="TextInputV2">
        <TextInputV2 aria-label="Text" defaultValue="Value" />
        <TextInputV2 aria-label="Invalid" aria-invalid defaultValue="Invalid" />
        <TextInputV2 aria-label="Disabled" disabled placeholder="Disabled" />
      </Row>
      <Row name="TextareaV2">
        <TextareaV2 aria-label="Notes" defaultValue="Notes" />
      </Row>
      <Row name="SelectV2">
        <SelectV2 aria-label="Choose" defaultValue="one">
          <option value="one">One</option>
        </SelectV2>
      </Row>
      <Row name="CheckboxV2 and SwitchV2">
        <CheckboxV2 defaultChecked>Checked</CheckboxV2>
        <CheckboxV2 indeterminate>Mixed</CheckboxV2>
        <CheckboxV2 shape="circle">Circle</CheckboxV2>
        <CheckboxV2 disabled>Disabled</CheckboxV2>
        <SwitchV2 defaultChecked>On</SwitchV2>
        <SwitchV2>Off</SwitchV2>
      </Row>
      <Row name="FormFieldV2">
        <FormFieldV2 label="Field V2" hint="Hint" required>
          <TextInputV2 />
        </FormFieldV2>
        <FormFieldV2 label="Field V2 error" error="Required">
          <TextInputV2 />
        </FormFieldV2>
      </Row>
      <Row name="FormField and Textarea">
        <FormField label="Field V1" hint="Hint">
          <Textarea defaultValue="V1 notes" />
        </FormField>
        <FormField label="Field V1 error" error="Required">
          <Textarea />
        </FormField>
      </Row>
      <Row name="SearchField">
        <SearchField aria-label="Search" defaultValue="query" clearable />
      </Row>
      <Row name="MultiSelect">
        <MultiSelect
          aria-label="Many"
          presentation="checkboxList"
          label="Many"
          options={options}
          defaultValue={['b']}
        />
      </Row>
      <Row name="FilePicker">
        <FilePicker aria-label="File" title="Choose file" description="JSON or ZIP" />
        <FilePicker aria-label="Bad file" state="error" title="Rejected" metadata="0 bytes" />
      </Row>
    </div>
  );
}

function Navigation() {
  return (
    <div style={{ maxWidth: 360 }}>
      <Row name="Breadcrumbs">
        <Breadcrumbs items={[{ label: 'Projects', href: '#' }, { label: 'Forge' }]} />
      </Row>
      <SectionHeader title="Section" eyebrow="Eyebrow" counter="3" />
      <Row name="NavigationItemV2">
        <NavigationItemV2 label="Current" current="page" active />
        <NavigationItemV2 label="Idle" trailing="4" />
        <NavigationItemV2 label="Disabled" disabled />
      </Row>
      <ul aria-label="ListItemV2" style={{ padding: 0, listStyle: 'none' }}>
        <ListItemV2 as="li" title="Title" secondary="Secondary" href="#" chevron />
        <ListItemV2 as="li" title="Pressable" onPress={() => {}} end="End" />
        <ListItemV2 as="li" title="Disabled" href="#" disabled />
      </ul>
    </div>
  );
}

/** DialogV2 and DropdownMenuV2 share one layer stack, so they are exercised nested. */
function Overlays() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <ButtonV2 onClick={() => setOpen(true)}>Open dialog</ButtonV2>
      <DialogV2
        open={open}
        onOpenChange={setOpen}
        title="Dialog title"
        description="Dialog description"
        footer={<ButtonV2 onClick={() => setOpen(false)}>Close dialog</ButtonV2>}
      >
        <DropdownMenuV2 trigger={<ButtonV2 variant="secondary">Menu</ButtonV2>} items={menu} />
      </DialogV2>
      <TooltipV2 content="Tooltip text" delay={0}>
        <ButtonV2 variant="ghost">Tooltip target</ButtonV2>
      </TooltipV2>
    </>
  );
}

export const VIEWS: Record<string, ComponentType> = {
  actions: Actions,
  forms: Forms,
  navigation: Navigation,
  overlays: Overlays,
};

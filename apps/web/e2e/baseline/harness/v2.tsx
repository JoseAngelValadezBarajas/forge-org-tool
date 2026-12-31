// Fixture for the V2 component contract, adapted from CoreFoundry packages-v1.3.0,
// packages/ui/scripts/ui-playground.browser.test.mjs.
import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { applyTheme, createTheme, presets } from '@forge-org/tokens/theme-v2';
import {
  BadgeV2,
  ButtonV2,
  CardV2,
  CheckboxV2,
  DialogV2,
  DropdownMenuV2,
  SelectV2,
  SwitchV2,
  TextInputV2,
  TooltipV2,
  type DialogV2Size,
} from '@forge-org/ui';

declare global {
  interface Window {
    setTheme: (mode: 'light' | 'dark' | 'high-contrast') => void;
  }
}

window.setTheme = (mode) =>
  applyTheme(document.querySelector('main')!, createTheme({ ...presets.forge, mode }));

const SIZES = ['sm', 'md', 'lg'] as const;
const PLACEMENTS = ['top', 'bottom', 'left', 'right'] as const;

function App() {
  const [dialog, setDialog] = useState<DialogV2Size | 'locked' | null>(null);
  const [chosen, setChosen] = useState('none');
  return (
    <main style={{ padding: 24 }}>
      {SIZES.map((size) => (
        <div key={size}>
          <TextInputV2 size={size} aria-label={`Text ${size}`} data-testid={`text-${size}`} />
          <SelectV2 size={size} aria-label={`Select ${size}`} data-testid={`select-${size}`}>
            <option>One</option>
          </SelectV2>
        </div>
      ))}
      <TextInputV2 aria-label="Invalid" aria-invalid data-testid="text-invalid" />
      <TextInputV2 aria-label="Disabled" disabled data-testid="text-disabled" />
      <CheckboxV2 defaultChecked aria-label="Checked" data-testid="checkbox-checked" />
      <SwitchV2 defaultChecked aria-label="On" data-testid="switch-on" />
      <CardV2 data-testid="card-default">Card</CardV2>
      <CardV2 variant="outlined" data-testid="card-outlined">
        Outlined
      </CardV2>
      <BadgeV2 tone="primary" variant="solid" data-testid="badge-primary">
        Badge
      </BadgeV2>
      {SIZES.map((size) => (
        <ButtonV2 key={size} data-testid={`dialog-${size}-open`} onClick={() => setDialog(size)}>
          Open {size}
        </ButtonV2>
      ))}
      <ButtonV2 data-testid="dialog-locked-open" onClick={() => setDialog('locked')}>
        Open locked
      </ButtonV2>
      {SIZES.map((size) => (
        <DialogV2
          key={size}
          size={size}
          open={dialog === size}
          onOpenChange={() => setDialog(null)}
          title={`Dialog ${size}`}
          data-testid={`dialog-${size}`}
        >
          Body
        </DialogV2>
      ))}
      <DialogV2
        open={dialog === 'locked'}
        onOpenChange={() => setDialog(null)}
        title="Locked"
        closeOnEscape={false}
        footer={<ButtonV2 onClick={() => setDialog(null)}>Cancel</ButtonV2>}
        data-testid="dialog-locked"
      >
        Body
      </DialogV2>
      <div style={{ display: 'flex', gap: 80, justifyContent: 'center', margin: '80px 0' }}>
        {PLACEMENTS.map((placement) => (
          <TooltipV2
            key={placement}
            placement={placement}
            delay={0}
            content={`Tip ${placement}`}
            data-testid={`tooltip-${placement}`}
          >
            <ButtonV2 data-testid={`tooltip-${placement}-trigger`}>{placement}</ButtonV2>
          </TooltipV2>
        ))}
      </div>
      <DropdownMenuV2
        data-testid="menu"
        trigger={<ButtonV2 data-testid="menu-trigger">Menu</ButtonV2>}
        items={[{ id: 'duplicate', label: 'Duplicate', onSelect: () => setChosen('duplicate') }]}
      />
      <output data-testid="menu-result">{chosen}</output>
    </main>
  );
}

createRoot(document.getElementById('root')!).render(<App />);

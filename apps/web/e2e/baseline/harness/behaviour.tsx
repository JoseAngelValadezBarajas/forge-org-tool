// Fixture ported from CoreFoundry packages-v1.3.0, scripts/shared-components.browser.test.mjs.
import { createRoot } from 'react-dom/client';
import { Button } from '@corefoundry-labs/forge-ui';
import { applyTheme, createTheme, presets } from '@corefoundry-labs/forge-tokens/theme-v2';
import { FeedbackStateV2, ThemeScope } from '@forge-org/ui';

type Mode = 'light' | 'dark' | 'high-contrast';

declare global {
  interface Window {
    setFeedbackTheme: (mode: Mode, primary: string) => Record<string, string>;
  }
}

window.setFeedbackTheme = (mode, primary) => {
  const theme = createTheme({
    ...presets.forge,
    mode,
    colors: { ...presets.forge.colors, primary },
  });
  applyTheme(document.querySelector('main')!, theme);
  return theme.roles as unknown as Record<string, string>;
};

const STATES = [
  ['loading', 'Loading projects'],
  ['empty', 'No projects yet'],
  ['error', 'Could not load projects'],
  ['readOnly', 'Projects are read only'],
] as const;

createRoot(document.getElementById('root')!).render(
  <main>
    <Button data-testid="primary-default">Save feature</Button>
    {STATES.map(([state, title]) => (
      <FeedbackStateV2
        key={state}
        state={state}
        title={title}
        description="Project state details."
        actions={state === 'error' ? <Button size="small">Retry</Button> : undefined}
        data-testid={`feedback-${state}`}
      />
    ))}
    <ThemeScope
      theme={createTheme({ ...presets.autofund, mode: 'light' })}
      data-testid="theme-outer"
    >
      <FeedbackStateV2
        state="empty"
        title="Outer light scope"
        headingLevel={2}
        data-testid="scope-outer-feedback"
      />
      <ThemeScope
        theme={createTheme({ ...presets.formiai, mode: 'dark' })}
        data-testid="theme-inner"
      >
        <FeedbackStateV2
          state="empty"
          title="Inner dark scope"
          data-testid="scope-inner-feedback"
        />
      </ThemeScope>
    </ThemeScope>
    <FeedbackStateV2
      state="loading"
      title="Outer loading panel"
      description={
        <FeedbackStateV2 state="empty" title="Nested empty panel" data-testid="nested-feedback" />
      }
    />
  </main>,
);

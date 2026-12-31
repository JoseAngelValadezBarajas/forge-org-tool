import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@corefoundry-labs/forge-tokens/tokens.css';
import '@corefoundry-labs/forge-tokens/theme-v2/tokens.css';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import '../../../src/app/global.css';
import { ThemeProvider, useTheme, type ThemeMode } from '../../../src/app/theme';
import { ThemeScope } from './components';
import { VIEWS } from './specimens';

const params = new URLSearchParams(window.location.search);
const View = VIEWS[params.get('view') ?? 'actions'];

function Scoped() {
  const { forgeTheme, resolvedTheme } = useTheme();
  return (
    <ThemeScope
      theme={forgeTheme}
      data-theme={resolvedTheme}
      data-cf-mode={forgeTheme.mode}
      style={{ minHeight: '100vh', padding: 24, background: 'var(--cf-v2-surface)' }}
    >
      <View />
    </ThemeScope>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider
      initialTheme={(params.get('theme') ?? 'dark') as ThemeMode}
      storageKey={null}
      applyToDocument
    >
      <Scoped />
    </ThemeProvider>
  </StrictMode>,
);

# @forge-org/tokens

Private workspace with the Forge design tokens and Theme Engine V2, internalized from `@corefoundry-labs/forge-tokens` 1.3.0 (ADR-0005). It carries two independent systems.

## V1 tokens

`tokens.json` is authoritative and generates the `--forge-*` CSS variables in `src/tokens.css` (`npm run generate:tokens`). Dark is the default on `:root`; `data-theme="light"` scopes light tokens.

```css
@import '@forge-org/tokens/tokens.css';
```

## Theme Engine V2

`@forge-org/tokens/theme-v2` generates accessible color themes from brand seeds, and `theme-v2/tokens.css` ships the Forge preset as the default.

```ts
import { applyTheme, createTheme, presets } from '@forge-org/tokens/theme-v2';

applyTheme(element, createTheme({ ...presets.forge, mode: 'light' }));
```

Semantic roles such as `--cf-v2-surface` are public. Component tokens such as `--cf-v2-button-height-md` are internal. V2 follows `data-theme`, and `data-cf-theme-mode` overrides it with `light`, `dark`, or `high-contrast`.

## Development

```bash
npm run build --workspace=@forge-org/tokens
npm test --workspace=@forge-org/tokens
```

Applications import the package exports, not its source directory. The browser test of the upstream package is not ported: it drives the CoreFoundry playground.

## License

Apache-2.0, see [LICENSE](LICENSE). Source copied from [forge-org-packages](https://github.com/JoseAngelValadezBarajas/forge-org-packages), tag `packages-v1.3.0`, commit `11f02a1`.

# CF-001 — Inventario de dependencias de CoreFoundry

Fecha: 2026-12-30. Forge: commit `5d6b2ea` (`feature/forge-0.2.0-product-evolution`). CoreFoundry: commit `11f02a1` de `forge-org-packages` (release 1.3.0).

## Cómo reproducirlo

Desde la raíz de Forge, con `npm ci` hecho y el repositorio de paquetes clonado al lado:

```sh
node docs/evidence/cf-001/inventory.cjs . ../forge-org-packages
node docs/evidence/cf-001/bundle-baseline.mjs <directorio-temporal>         # línea base
node docs/evidence/cf-001/bundle-baseline.mjs <directorio-temporal> shake   # experimento
```

Ninguno de los dos modifica archivos versionados. El inventario analiza el AST de TypeScript; clasifica cada archivo como producción, galería (`app/component-gallery`, solo DEV) o test.

## Paquetes

| Paquete | Versión | Relación | Dependencias |
| --- | --- | --- | --- |
| `@corefoundry-labs/forge-ui` | 1.3.0 exacta | directa | `forge-icons` 1.3.0, `forge-tokens` 1.3.0; peer `react ^19` |
| `@corefoundry-labs/forge-icons` | 1.3.0 exacta | directa y vía `ui` | peer `react ^19` |
| `@corefoundry-labs/forge-tokens` | 1.3.0 exacta | directa y vía `ui` | `@material/material-color-utilities` 0.3.0 |

Son **3 paquetes compartidos**. La única dependencia transitiva de terceros que aportan es `@material/material-color-utilities`. Se instalan desde `registry.npmjs.org` con integridad en `package-lock.json`. `@forge-org/api-client` es un workspace local, no es CoreFoundry y queda fuera.

## Imports

| Clase | Archivos | Declaraciones |
| --- | --- | --- |
| Producción | 54 | 59 (52 `ui`, 3 `icons`, 2 `theme-v2`, 2 CSS) |
| Galería DEV | 11 | 13 |
| Tests | 2 | 2 |
| **Total** | **67** | **74** |

De los 54 archivos de producción, **4 no llegan al bundle**: `PageHeader`, `OrganizationEmptyState`, `DependencyGroup` y `ProjectCard` (en `app/shell` y `features/*/components`). `PageHeader` solo lo usan la galería y su test; para los otros tres no se encontró ningún import en `apps/web/src`. Quedan **50 archivos** con efecto en producción.

## Consumo de `forge-ui` (72 exports de valor)

**27 valores importados por código de producción**: 26 componentes y el hook `useSystemTheme`.

- V2 (18): `ButtonV2`, `CardV2`, `BadgeV2`, `AlertV2`, `FeedbackStateV2`, `ProgressV2`, `StatisticV2`, `ListItemV2`, `NavigationItemV2`, `TextInputV2`, `TextareaV2`, `SelectV2`, `CheckboxV2`, `SwitchV2`, `FormFieldV2`, `DialogV2`, `DropdownMenuV2`, `TooltipV2`.
- V1 (7): `FormField`, `Textarea`, `SearchField`, `MultiSelect`, `FilePicker`, `Breadcrumbs`, `SectionHeader`.
- Layout (1): `ThemeScope`.

`Breadcrumbs` solo lo importa `PageHeader`, así que no está en el bundle: **25 componentes llegan a producción**. `MultiSelect` usa internamente `Checkbox` V1, que hay que incluir en cualquier copia.

**Solo galería o test (32):** `Button`, `IconButton`, `Input`, `Checkbox`, `Select`, `FormActions`, `Radio`, `Switch`, `Tabs`, `MenuItem`, `StepperStep`, `Card`, `MetricCard`, `StatusChip`, `Badge`, `Alert`, `StatePanel`, `Progress`, `Tooltip`, `Skeleton`, `Toast`, `EmptyState`, `LoadingState`, `ErrorState`, `RecordRow`, `KeyValueRow`, `TableRow`, `Table`, `Dialog`, `Popover`, `Divider`, `CodeLabel`.

**Sin ningún uso (13):** `TextInput`, `TabsV2`, `SkeletonV2`, `SnackbarV2`, `SnackbarStackV2`, `AvatarV2`, `AvatarGroupV2`, `PopoverV2`, `KbdV2`, `ToggleButtonV2`, `ToolbarV2`, `ToolbarSeparatorV2`, `TableV2`.

## Iconos, tokens y estilos

- `forge-icons` (67 valores): producción usa 4 (`ChevronDown`, `Settings`, `PanelLeft`, `PanelRight`); 33 solo en galería; 30 sin uso. Los iconos de producto ya son propios (`design/figmaIcons.tsx`).
- `theme-v2` (13 valores): producción usa `createTheme`, `applyTheme`, `presets` y el tipo `Theme`; `validateTheme` solo en tests.
- CSS global: `tokens.css` y `theme-v2/tokens.css` desde `main.tsx`.
- La app referencia 37 variables `--forge-*` distintas (711 usos en 50 archivos CSS) y 10 variables `--cf-v2-*` (25 usos).
- `forge-ui` usa en sus CSS 41 variables `--forge-*` y 388 `--cf-v2-*`.

## Tamaño

Fuente de CoreFoundry (sin tests):

| Conjunto | Archivos TS / líneas | Archivos CSS / líneas |
| --- | --- | --- |
| `ui` completo | 142 / 4 725 | 66 / 4 266 |
| `ui`: cierre de lo importado por producción | 60 / 2 501 | 26 / 2 348 |
| `tokens` | 15 / 772 | 1 / 196 |
| `icons` completo | 138 / 742 | 67 / 322 |

Los 27 componentes del cierre (con `ThemeScope`) tienen 27 archivos de test en origen, 2 319 líneas.

Bundle de producción (bytes; gzip nivel 9):

| Medición | JS | JS gzip | CSS | CSS gzip |
| --- | --- | --- | --- | --- |
| Actual | 670 044 | 199 743 | 210 088 | 33 629 |
| Experimento: JS de `ui` e `icons` sin efectos secundarios | 646 746 | 193 157 | 184 457 | 30 133 |

El bundle actual incluye 43 hojas de estilo de componentes de `ui`; con el experimento, 25. La causa es que `forge-ui` no declara `sideEffects`. Ese ahorro (6 586 B de JS y 3 496 B de CSS en gzip) **no depende de internalizar**: puede obtenerse en el paquete o en la configuración de Vite. El experimento no se validó visualmente.

## Pipeline actual

**CoreFoundry** (`publish.yml`, con tag `packages-v*` o manual): `npm ci` → Chromium → `npm run quality` (build, tests, compatibilidad V1, certificación V2, `pack --dry-run`) → publicación en npm de los paquetes cuya versión no exista → GitHub Release. `quality.yml` certifica además Firefox y WebKit.

**Forge:** `npm ci` (compila `api-client` en `postinstall`); `quality.yml` con jobs web, API y escritorio Windows; `android-debug.yml` en PR; `release-preview.yml` con tags.

Guardas de Forge ligadas a CoreFoundry: `package-consumer.test.mjs` (fija 1.3.0), `public-package-boundary.mjs`, `component-directory-architecture.test.mjs`, `check-token-references*.mjs` (leen `node_modules`), `forge-v2-usage.test.mjs`, `check-boundaries.mjs` y `validate-design-system-parity.mjs`.

Historial: el repositorio de paquetes pasó de 1.0.2 a 1.3.0 entre el 2026-10-24 y el 2026-12-03; Forge cambió la versión de `forge-ui` en 3 commits (`266cba8`, `42405fc`, `f253967`), todos mezclados con trabajo de producto, por lo que no permiten aislar el coste de actualizar.

## Verificación de la línea base

| Comprobación | Resultado |
| --- | --- |
| `check:architecture`, `check:design-system`, `check:tokens`, `typecheck` | pasan |
| `test:architecture` | 73/73 |
| `test:acceptance:tooling` | 18/18 |
| `test:packages` | pasa |
| `test:ui` | 490/490 (58 archivos) |
| CSS Modules instalados frente a fuente de CoreFoundry | 66/66 iguales |
| `test:e2e:full` (Chromium, entorno aislado) | 82 pasan, 29 omitidas, **1 falla** (ver abajo) |

El fallo es `capture-reference.spec.ts:168` (`chromium-desktop`): el enlace «Certificar release» de la región «Upcoming days» no apareció en 5 s. Al repetir esa prueba sola, pasó (1/1). Es una inestabilidad o dependencia del estado de la suite; la causa no se determinó.

No ejecutado: tests de la API Python, Rust, instalador NSIS, APK Android, lint y formato de todo el repositorio, comparación con Figma. No se comparó el JavaScript publicado con una compilación del fuente.

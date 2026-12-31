# CF-001 — Evaluación arquitectónica

Las cifras salen de [dependency-inventory.md](dependency-inventory.md).

## Acoplamiento

**Amplio en superficie, superficial en profundidad.**

- Amplio: 54 archivos de producción importan CoreFoundry; el mayor grupo es `features/planning` (23), después `app/shell` (10).
- Superficial: todos los imports usan exports públicos. Ningún import profundo, y `check-boundaries.mjs` lo prohíbe. No hay contexto de React compartido entre la app y los componentes consumidos.

### Contratos que la app da por hechos

| Contrato | Dónde | Riesgo al internalizar |
| --- | --- | --- |
| Props de 26 componentes y 2 tipos (`BreadcrumbItem`, `DropdownMenuV2Item`) | features y shell | Bajo si se copia el fuente sin cambios; `tsc` lo comprueba |
| Forma del tema (`Theme`, `roles`) | `theme.tsx`, `navigationTheme.ts` | Bajo |
| Variables `--forge-*` y `--cf-v2-*`, atributos `data-cf-theme-mode`, `data-theme`, `data-cf-mode` | CSS de la app y E2E | Medio: nada falla en compilación si cambia un nombre |
| Nombres de clase internos, vía `[class*='title']`, `[class*='secondary']`, `[class*='main']` | `MoreView`, `SettingsView` sobre `ListItemV2` | Medio: depende de cómo se nombren las clases generadas |
| Orden y especificidad del CSS (`.submit[class]`) | `NewTaskPage` y otros overrides | Medio: el orden de carga puede cambiar al mover módulos |

### Estado y dependencias entre componentes

- `overlays/layer.ts` guarda estado de módulo: pila de capas para Escape, mapa de anclas y contador de bloqueo de scroll. Lo comparten `DialogV2` y `DropdownMenuV2`. **Con dos copias cargadas (una publicada y otra local) habría dos pilas** y Escape, foco y scroll podrían comportarse mal. Los overlays deben migrar en un solo paso.
- `TooltipV2` guarda el tooltip visible en una variable de módulo y usa `position.ts`.
- `MultiSelect` → `Checkbox` V1. `ListItemV2` y `NavigationItemV2` → `inertLink`. `CheckboxV2` y `SwitchV2` → `selectionControl`.
- `ui` → 5 iconos propios del paquete (`Check`, `Close`, `Search`, `ChevronRight`, `AlertTriangle`) y el CSS de `theme-v2` de `tokens`.

## Riesgos por área

| Área | Estado y riesgo |
| --- | --- |
| Accesibilidad | El comportamiento de foco, Escape, ARIA y enlaces deshabilitados vive en los paquetes. Copiar el código lo conserva; copiar sin sus tests lo deja sin red. |
| Temas | Dos sistemas conviven (`--forge-*` V1 y `--cf-v2-*` V2). El motor de temas (772 líneas) pasaría a ser mantenimiento de Forge, incluidas sus reglas de contraste. |
| Responsive | Sin cambio esperado si el CSS se copia igual. Hoy no hay líneas base de captura (`toHaveScreenshot`) para detectar una diferencia. |
| Windows (WebView2) | Los overlays V2 requieren Popover API. Sin cambio por la migración. |
| Android | `minSdkVersion` 24, pero Popover API exige WebView/Chrome 114 o posterior (ADR-0004). Es un riesgo **previo**, que esta auditoría no verificó en dispositivo. |
| Otros navegadores | CoreFoundry certifica Firefox y WebKit; Forge solo prueba Chromium. Internalizar pierde esa certificación salvo que se porte. |
| Datos | Ningún paquete toca API ni base de datos. La preferencia `forge-theme` en `localStorage` y sus valores deben conservarse. |
| Figma | No se consultó ni modificó. No se afirma paridad. La migración debe compararse contra la app actual, no contra Figma. |

## ¿Internalizar reduce el mantenimiento?

**Solo si los paquetes publicados dejan de evolucionar.**

Desaparece: publicar tres paquetes para un cambio visual, fijar y subir versiones, y el contrato de compatibilidad pública V1/V2.

Aparece: Forge pasa a mantener unas 2 500 líneas de TS y 2 350 de CSS de componentes, el motor de temas, los tokens, sus tests (2 319 líneas solo de componentes) y el tiempo de CI correspondiente.

Si CoreFoundry sigue publicándose para otros consumidores, la copia en Forge es un fork: cada arreglo se hace dos veces y el coste total sube. Esta auditoría no puede saber quién más consume los paquetes (son públicos). No hay datos para cuantificar horas ahorradas.

## Conflicto con la arquitectura vigente

La dirección propuesta contradice reglas actuales, que habría que cambiar de forma explícita:

- `AGENTS.md`, reglas 3 y 12: `forge-ui` y `forge-tokens` son paquetes publicados consumidos por versión exacta, no carpetas del workspace.
- ADR-0002 y ADR-0004.
- `public-package-boundary.mjs`: solo admite los workspaces `apps/web` y `packages/api-client`.

## Guardas que dejarían de proteger sin fallar

- `forge-v2-usage.test.mjs` busca literalmente `from '@corefoundry-labs/forge-ui'`: tras renombrar, pasa sin revisar nada.
- `check-boundaries.mjs` filtra por ese mismo prefijo.
- `check-token-references.mjs` y su test seguirían leyendo `node_modules` mientras el paquete esté instalado.

## Hallazgos previos (no corregidos en esta fase)

- 4 archivos sin uso en producción (ver inventario), en tensión con la regla 15 de `AGENTS.md`.
- `FormField` (12 archivos) y `Textarea` (8) siguen en V1 aunque 1.3.0 ofrece `FormFieldV2` y `TextareaV2`; la guarda V2 no los incluye.
- ADR-0004 cita la versión 1.1.0; se usa 1.3.0.
- `README.md` dice que los paquetes se publican en GitHub Packages; se instalan y publican en npm.

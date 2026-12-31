# CF-001 — Alternativas y plan de migración

## Alternativas

| Criterio | A. Mantener paquetes | B. Internalizar lo consumido | C. Internalizar todo y podar |
| --- | --- | --- | --- |
| Código de `ui` que entra en Forge | 0 | 60 TS / 26 CSS | 142 TS / 66 CSS |
| Mantenimiento en Forge | Bajo dentro de Forge; el ciclo de publicación sigue | Medio | Alto hasta terminar la poda |
| Esfuerzo de migración | Ninguno | Medio | Medio al copiar, más la poda |
| Riesgo de regresión | Bajo | Medio | Medio, con un segundo riesgo al podar |
| Complejidad | Dos repositorios y versiones | Un repositorio | Un repositorio con código muerto temporal |
| Reversibilidad | No aplica | Alta mientras 1.3.0 siga en npm | Media: la poda dificulta volver a comparar |

Las valoraciones son juicios relativos, no mediciones.

**Recomendada: B**, con las condiciones de [decision-report.md](decision-report.md). C solo compensa si se quiere conservar la galería completa (32 valores y 33 iconos que solo ella usa).

## Diseño de la opción B

- Dos o tres workspaces locales, como `api-client`: `packages/ui` (`@forge-org/ui`, con los 9 iconos necesarios dentro) y `packages/tokens` (`@forge-org/tokens`). Conservan la frontera: no importan `app`, `features` ni API.
- Copiar desde el **fuente** del commit `11f02a1`, con sus tests y sin cambiar código, clases ni nombres de variables. Añadir la atribución Apache-2.0 en `NOTICE`.
- Sin mejoras, renombres ni paso de V1 a V2 durante la migración.
- Cada fase es un PR independiente que se revierte con `git revert`. Los paquetes publicados no se tocan.

Orden: los tokens van **al final**, porque el `forge-ui` publicado carga su propio CSS de tokens; hasta entonces la copia local usa el `forge-tokens` publicado y no se duplica CSS.

## Fases

Criterios comunes a todas (puerta de salida):

1. `npm test`, `typecheck`, `lint`, `format:check` y `build` en verde.
2. `test:e2e:full` sin fallos nuevos respecto a la línea base de F0.
3. Cero diferencias de captura contra la línea base de F0, o cada diferencia revisada y aceptada por una persona.
4. Jobs de escritorio Windows y APK Android de CI en verde.
5. El bundle no crece respecto a la línea base sin una explicación.

| Fase | Contenido | Aceptación específica | Pruebas de regresión |
| --- | --- | --- | --- |
| **F0. Preparación** (sin cambiar producto) | ADR nuevo y cambios a `AGENTS.md`; líneas base de captura en oscuro, claro y alto contraste, escritorio y 390 px; comparar el build de `11f02a1` con lo instalado | ADR aprobado; capturas estables en dos ejecuciones seguidas; diferencias fuente/publicado documentadas ; fallo intermitente de `capture-reference.spec.ts` explicado o corregido en un PR aparte | E2E completo; capturas |
| **F1. Andamiaje e iconos** | Crear workspaces; 9 iconos; adaptar las guardas para que reconozcan el nombre viejo y el nuevo | Cada guarda adaptada falla con una infracción sembrada en el paquete nuevo | `test:architecture`; test de cada icono |
| **F2. Base y visualización** | `ThemeScope`, `useSystemTheme`, `ButtonV2`, `CardV2`, `BadgeV2`, `AlertV2`, `FeedbackStateV2`, `ProgressV2`, `StatisticV2`, `ListItemV2`, `NavigationItemV2` | Ningún import de producción de esos nombres desde CoreFoundry | Tests de componente portados; shell, tema y overrides de `MoreView` y `SettingsView` |
| **F3. Formularios y navegación** | `TextInputV2`, `TextareaV2`, `SelectV2`, `CheckboxV2`, `SwitchV2`, `FormFieldV2`, `FormField`, `Textarea`, `SearchField`, `MultiSelect` + `Checkbox`, `FilePicker`, `SectionHeader`, `Breadcrumbs` | Igual que F2 | Tests portados; captura de tareas, organizar, transferir (selección de archivo); axe |
| **F4. Overlays (atómica)** | `DialogV2`, `DropdownMenuV2`, `TooltipV2`, `layer`, `position` | Una sola copia de `layer` en el bundle | Tests portados; Escape anidado, retorno de foco, bloqueo de scroll; prueba manual en Windows y en un Android real |
| **F5. Galería y retirada de `ui` e `icons`** | Ajustar galería, `design-system-parity.json` y `App.test.tsx`; quitar las dos dependencias | `npm ls` no muestra `forge-ui` ni `forge-icons`; el validador de paridad refleja la realidad | E2E de Component Host; `check:design-system`; `check:production-host` |
| **F6. Tokens** | Motor, CSS, JSON y generador; `material-color-utilities` 0.3.0 pasa a dependencia del workspace; retirar `forge-tokens` | CSS de tokens generado idéntico byte a byte al publicado | `check:tokens`; tests del motor portados; contraste; capturas de los tres modos |

F5 necesita una decisión: el validador exige exactamente 100 filas y 72 de ellas apuntan a `@corefoundry-labs` (37 core, 35 iconos). Opciones: reducir galería y registro a lo internalizado, o mantener los paquetes como `devDependencies` solo para la galería (entonces la dependencia no desaparece del repositorio).

Fuera de la migración, para después: eliminar los 4 archivos sin uso, pasar `FormField` y `Textarea` a V2, unificar los dos sistemas de tokens, y la corrección de `sideEffects`.

## Compatibilidad de datos

No hay migraciones de base de datos ni cambios de API. Conservar la clave `forge-theme` y sus cuatro valores; F6 lo comprueba arrancando con cada valor guardado.

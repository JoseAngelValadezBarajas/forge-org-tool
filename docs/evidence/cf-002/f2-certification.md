# CF-002 / F2 — Certificación

Fecha: 2026-12-31. Base: `main` en `303fc2e` (F1 integrada). Rama: `chore/cf-002-f2-base-components`.

## Veredicto

F2 cumple la puerta de salida del ADR-0005 en local; el resultado de CI consta en el PR. **F3 no empieza sin aprobación.**

## Qué se movió

`ThemeScope`, `useSystemTheme`, `ButtonV2`, `CardV2`, `BadgeV2`, `AlertV2`, `FeedbackStateV2`, `ProgressV2`, `StatisticV2`, `ListItemV2` y `NavigationItemV2`, con sus tipos, pruebas y el utilitario `inertLink`. La app y el arnés de referencias los toman ahora de `@forge-org/ui`.

No cambian CoreFoundry, FormiAI, Figma ni las versiones del producto; no se publicó nada. Los tres paquetes publicados siguen como dependencias. #54, #55 y #56 no se tocaron. La galería de componentes sigue usando los publicados hasta F5.

## Fidelidad y licencia

De 83 archivos en `packages/ui/src` (incluidos los iconos de F1), 78 son idénticos a `packages-v1.3.0` (`11f02a1`) salvo formato de Prettier. Los 5 con cambios:

| Archivo | Cambio |
| --- | --- |
| `index.ts` | Exporta solo lo movido, con las sentencias y el orden originales |
| `AlertV2.tsx`, `ListItemV2.tsx` | Importan los iconos locales |
| `ListItemV2.test.tsx` | Toma `CheckboxV2` del paquete publicado; se mueve en F3 |
| `NavigationItemV2.test.tsx` | Desactiva una regla de lint para sus enlaces de prueba |

El paquete incluye la `LICENSE` Apache-2.0 original y `NOTICE` mantiene la atribución.

### Pruebas originales

| Origen | Estado |
| --- | --- |
| Pruebas unitarias de lo movido y de los iconos | Portadas: 120 pasan |
| Arquitectura: V2 sin tokens V1, colores ni medidas fijas | Portada (`ui-v2-tokens.test.mjs`) |
| Navegador: `FeedbackStateV2`, `ThemeScope` | Portadas 4 (`behaviour.spec.ts`); corren en CI |
| Navegador sobre `Button` y `Card` V1 | No aplican: no se movieron |
| Navegador sobre la galería de CoreFoundry (`ButtonV2` con el Theme Engine, `NavigationItemV2` y `ListItemV2` adaptables) | **No portadas**: dependen de su playground |
| Distribución CSS agregada (`styles.css`) | No aplica: no se distribuye |
| Certificación en Firefox y WebKit | **No portada** |

## Guardas

- Nueva: ningún código de producción puede volver a importar de CoreFoundry un nombre ya movido (con caso negativo).
- Directorios de componentes: también revisa `componentsV2/`.

## Referencias visuales

Las **144 capturas coinciden píxel a píxel**, sin regenerar ni modificar ninguna. Prueba negativa: cambiar el radio de `ButtonV2` en la copia local hace fallar las capturas, así que ejercitan el código nuevo.

### Orden del CSS de producción

Las capturas usan el servidor de desarrollo, así que también se comparó el CSS compilado con el de `main`. Entre reglas de igual especificidad hay 237 cambios de orden, todos con la regla base de los iconos (`.icon`: `display`, `flex`, `vertical-align`). Solo importa en un elemento que lleve esa clase y otra: la flecha del selector de workspace, `SearchField` y `FormFieldV2`. Sus reglas declaran `flex` con un valor equivalente y no declaran `display`, así que el estilo calculado no cambia. La comparación cubre reglas de selector simple presentes en ambos builds.

## Puertas locales (Windows)

| Comprobación | Resultado |
| --- | --- |
| `npm test` | pasa: arquitectura 82, herramientas 18, UI 490, contrato 64, `@forge-org/ui` 120, límite y consumidor 5 |
| lint web, `format:check` web, typecheck, build | pasan |
| `test:e2e:full` | 88 pasan, 34 omitidas, 0 fallan |
| `test:e2e:baseline` | 19 pasan, 19 omitidas (proyecto móvil) |

## Impacto en el bundle

| Archivo | `main` | F2 | Diferencia |
| --- | --- | --- | --- |
| JS | 671 646 B | 682 810 B | +11 164 B (gzip +2 274) |
| CSS | 210 332 B | 220 791 B | +10 459 B (gzip +1 789) |

El crecimiento es duplicación temporal: `forge-ui` publicado sigue incluido entero en el bundle, con sus versiones de lo movido, y la copia local se suma. Se elimina en F5, cuando se retira la dependencia. Cada fase hasta entonces añadirá más.

## Rollback

En un worktree desechable, F2 integrada como un commit y revertida: 0 archivos distintos de `main`; `npm ci`, `npm test` y `npm run build` pasan.

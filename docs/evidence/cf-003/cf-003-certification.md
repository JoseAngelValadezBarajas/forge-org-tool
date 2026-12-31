# CF-003: certificación final y preparación para release

Base certificada: `main` en `3621009` (2026-12-31). Versión del producto: 0.2.0. No se publicó ningún release ni se creó ningún tag.

## Veredictos

| Ámbito | Veredicto |
| --- | --- |
| Design System Migration | **PASS_WITH_FOLLOWUPS** |
| Product Release Readiness | **NO_GO** |

El NO_GO no viene de la migración. Viene de un fallo funcional del modo nube, anterior a CF, y de que la distribución de Android no está configurada.

### Bloqueos de release

1. **En modo nube no se puede mover un elemento de trabajo entre proyectos.** Afecta a la app Android, que solo funciona en nube, y a Windows con Supabase. SQLite local funciona. Detalle abajo.
2. **La firma de Android no está configurada.** El único intento de release (`v0.2.0-preview.1`, run `47440293701`) falló con `ANDROID_SIGNING_PENDING: ANDROID_KEYSTORE_BASE64 is not configured`. Hoy no hay secretos en el repositorio ni en el environment `release`. Las notas de `v0.2.0-preview.1` afirman un APK firmado que no llegó a producirse, y no existe ningún GitHub Release.

### Camino a GO_WITH_CONDITIONS

Una preview **solo de Windows** es viable si: las notas declaran que en modo nube no se puede mover elementos entre proyectos, se publica como sin firma con su SHA-256, y el propietario acepta los pendientes de la tabla «Deuda aceptable». Incluir Android exige además corregir el bloqueo 1, configurar la firma y probar el APK en un dispositivo.

## Bug de movimiento de tareas entre proyectos

- **Estado: abierto y reproducido.**
- **Causa:** el trigger `forge_assert_active_project` de `supabase/migrations/20261026_byoc_0002.sql` rechaza todo cambio de `project_id` en `features`. Las migraciones posteriores no lo sustituyen. El cliente (`packages/api-client/src/supabase-planning.ts`) sí intenta el cambio.
- **Reproducción:** las 7 migraciones aplicadas a un Postgres en proceso (PGlite), con esquemas `auth` y `storage` simulados y datos sintéticos. El cambio de proyecto devuelve `23514 records cannot move between projects`, tanto para el dueño de la base como para un usuario con sesión y rol `owner`. Una edición dentro del mismo proyecto funciona. No se probó contra un proyecto real de Supabase.
- **Por qué no lo detectaron las pruebas:** `packages/api-client/test/supabase.test.mjs` simula el servidor y las pruebas de contrato SQL no ejecutan el SQL.
- **Impacto:** la operación falla entera. No hay pérdida ni corrupción de datos.
- **Corrección propuesta (no aplicada):** una migración `0008` que permita el cambio de proyecto de un elemento dentro del mismo workspace, sin dependencias ni adjuntos, con una prueba que ejecute las migraciones de verdad. Cada propietario de un proyecto Supabase tendría que aplicarla.

## Dependencias de CoreFoundry

| Comprobación | Resultado |
| --- | --- |
| Manifiestos y `package-lock.json` | 0 entradas `@corefoundry-labs` |
| `npm ls --all` | 0 |
| Imports en `apps/` y `packages/` | 0 |
| `apps/web/dist` y `packages/*/dist` | 0 apariciones |
| APK de depuración descomprimido | 0 apariciones |
| Guarda | `public-package-boundary.test.mjs` falla si vuelven |

Quedan menciones de texto en documentación histórica, notas de origen y pruebas de las guardas.

## Gates

Ejecutados en local (Windows) sobre `3621009`; todos terminaron con código 0 y sin fallos intermitentes en esta ejecución.

| Gate | Resultado |
| --- | --- |
| `npm ci`, `format:check`, `lint` (web, Python, Rust) | pasan |
| `npm test` | arquitectura 83, herramientas 18, aplicación 474, contrato 64, tokens 30, `@forge-org/ui` 250, límite 5 |
| API (pytest) | 149 |
| Rust | desktop 15, Tauri 4 |
| Registro de aceptación | pasa |
| Build de producción | pasa |
| Línea base visual | 19 pasan, 19 omitidas, ninguna captura modificada |
| E2E completo, incluida accesibilidad (PA-A11Y-01, WCAG 2.1 A/AA con axe) | 88 pasan, 34 omitidas |
| CI `Quality` en `main` | `a7bdda5` y `3621009` en verde |
| CI Android (`workflow_dispatch` sobre `3621009`) | run `53048962973` en verde |

## Componentes, tokens y temas

- Tokens y Theme Engine compilados idénticos byte a byte a `forge-tokens` 1.3.0 (comprobado en CF-002/F6).
- Los componentes proceden de `packages-v1.3.0`; las únicas ediciones repuntan imports y añaden anotaciones de lint.
- Contraste y temas efectivos: `FID-THEMES` en la suite E2E; roles V2 en claro, oscuro y alto contraste en la prueba recuperada.

## Cobertura original no portada

### Recuperada en CF-003

`apps/web/e2e/baseline/v2-contract.spec.ts` (6 pruebas, corren en CI, que no ejecuta las capturas):

- roles de tema en claro, oscuro y alto contraste para TextInput, Checkbox, Switch, Card y Badge;
- alturas 32/40/48 de TextInput y Select;
- DialogV2: anchos, Escape, devolución del foco, diálogo no descartable y ancho de 320 px;
- las cuatro posiciones de TooltipV2 y selección por teclado en DropdownMenuV2.

Comprobación negativa: al cambiar el fondo de CardV2 en el paquete compilado, la prueba falla en oscuro. En claro no lo detecta porque `surface-container` y `surface-sunken` tienen el mismo valor.

### No recuperada, con motivo

| Prueba original | Motivo |
| --- | --- |
| Unitarias de componentes e iconos que Forge no usa | El código no se copió |
| `shared-components.browser` sobre Button y Card V1 | Esos componentes se retiraron |
| PopoverV2, TabsV2 y demás V2 no usados | No se copiaron |
| `ui-playground.browser` (catálogo) y `theme-v2.browser` | Prueban el playground de CoreFoundry, no el producto |
| `css-distribution` | Ya no se distribuye el `styles.css` agregado |
| `package-exports`, `public-compatibility`, `standalone-build-contract`, `icon-catalog` | Verifican la publicación de paquetes, que ya no existe |
| `component-architecture` | Sustituida por `ui-v2-tokens.test.mjs` y la guarda de directorios |
| Adaptación visual de NavigationItemV2 y ListItemV2 | Sus unitarias originales están portadas; la geometría del shell la cubren `PA-SHELL-03` a `06` |
| Firefox y WebKit | Forge distribuye WebView2 y Android WebView, ambos Chromium |

Las pruebas V1 de la galería retiradas en F5 probaban vistas previas que ya no existen.

## Seguridad

| Área | Resultado |
| --- | --- |
| npm, dependencias de producción | 0 avisos |
| npm, incluidas las de desarrollo | 13 (2 críticos, 3 altos, 8 moderados) |
| Python (`uv.lock`, consulta a OSV) | 34 paquetes, 0 avisos |
| Rust (`Cargo.lock`, consulta a OSV) | 479 paquetes, 12 con avisos, ninguno calificado como alto |
| Secret scanning de GitHub | activo con protección de push, 0 alertas |
| Búsqueda de claves en archivos versionados | solo valores de prueba |
| Permisos de Tauri | escritorio: diálogo de apertura, lectura del archivo elegido y notificaciones; Android: notificaciones |

- El crítico de `vite` (8.3.0 a 8.3.6) afecta al servidor de desarrollo expuesto a la red, que solo ocurre con `FORGE_ANDROID_DEV=1`. No se distribuye. El PR #64 de Dependabot sube `vite` a 8.4.6.
- En Rust, entre lo que se distribuye hay avisos en `serde_json`, `url` y `cookie`. El PR #51 actualiza el grupo cargo; no se comprobó que los resuelva.
- Alertas de Dependabot desactivadas, sin code scanning, `main` sin protección de rama y environment `release` sin revisores, aunque [releasing-preview.md](../../operations/releasing-preview.md) pide revisores obligatorios.

## Artefactos

| Artefacto | Origen | Tamaño | SHA-256 | Estado |
| --- | --- | --- | --- | --- |
| `FORGE Org Tool_0.2.0_x64-setup.exe` | run `53040107968` | 21 962 793 B | `49a6c76466e86e01737f0ef3b0bcd2ec70332a3a30b4408ee761ba100f82b317` | sin firma Authenticode; smoke de instalación en CI en verde |
| APK de depuración (arm64-v8a) | run `53048962973` | 135 551 087 B | `21ec8f54fe1c9cd1235bb3b8fc6916fca648f56803b34f6caa0ff85408861322` | no distribuible; sin URL de desarrollo fuera de la librería y la configuración de Tauri |

Son artefactos de CI, no de release: el workflow de release vuelve a construir desde el tag.

## Pendientes de certificaciones anteriores

| Pendiente | Clasificación |
| --- | --- |
| Mover elementos en modo nube | **Bloqueo** |
| Firma de Android (secretos) | **Bloqueo** para Android |
| Android instalado y probado en un dispositivo (NOT_RUN) | **Bloqueo** para Android: nunca se ha ejecutado en hardware |
| Supabase real: RLS, storage, errores de sesión (NOT_RUN) | **Condición** para anunciar el modo nube; el bloqueo 1 muestra el riesgo de no haberlo hecho |
| Firma Authenticode de Windows | Condición declarada en las notas |
| Actualización de instalador sobre instalador 0.1.3 | Deuda aceptable: no existe instalador oficial 0.1.3; la actualización de datos está verificada |
| Extras nativos de Windows (atajos, temas, escalado, recordatorios, import/export, recuperación) | Deuda aceptable para preview; checklist manual |
| #54 buscador de Epics recortado, #55 botón superpuesto en Transfer a 390 px | Deuda aceptable, visible para el usuario |
| #56 `ux11-visual` falla oculto por `continue-on-error` | Deuda técnica |
| Orden del CSS distinto en desarrollo y producción (filtros de Planning) | Deuda técnica |

## Fallos intermitentes

No se añadieron reintentos, tolerancias ni límites más altos.

| Fallo | Dónde | Estado |
| --- | --- | --- |
| `net::ERR_CONNECTION_TIMED_OUT`: una pantalla carga sin datos | local, pruebas de navegador (varias veces en CF-001 y CF-002) | causa desconocida; confirmado en la traza cada vez |
| `layout.spec.ts` supera 120 s | CI, runner lento, una vez en F3 | margen estrecho (~60 s normales, 1,1 min en CI) |
| Ruta no introducida en el diálogo nativo de archivos | CI `desktop`, una vez en F6 | pasó al reintentar |
| Primera prueba de la galería fuera de 1 s | F4 | causa encontrada y corregida; desapareció en F5 |
| `PA-ORG-001` y prueba de estrés | FEAT-008 | no reproducidos |

## Telemetría de AgentFoundry 1.6.0

Sesión de la campaña CF (CF-001 a CF-003), métricas observadas en los registros locales, leídas el 2026-12-31 durante CF-003. La sesión seguía abierta.

| Métrica | Valor |
| --- | --- |
| Modelo observado | `claude-sonnet-5-6` (1 sesión) |
| Turnos enrutados | 28 (6 con varias skills) |
| Duración de turnos | 12 100 105 ms en 27 turnos medidos (~3 h 22 min) |
| Llamadas a herramientas | 356 |
| Tokens (contabilidad del proveedor) | entrada 666; caché leída 67 888 544; caché creada 1 221 853; salida 325 642 |
| Subagentes | 0 |
| Skills observadas | engineering-quality-gate, systematic-debugging, ce-code-review, differential-review |
| Enrutado de modelo recomendado | directo 9, delegar 2; `opus` 6 veces, `haiku` 1; no se aplicó, la sesión siguió en `sonnet` |

No hay datos de cuota ni de ahorro, y no se afirma ninguno.

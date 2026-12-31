# CF-002 / F0 — Certificación

Fecha: 2026-12-31. Base: `origin/main` en `3f925d1` (árbol idéntico al de `5d6b2ea`, sobre el que se hizo la auditoría). Rama: `chore/cf-002-f0-design-system`. No incluye Dependabot ni `feat/due-date-transfer`.

## Veredicto: F0 completa; F1 bloqueada hasta la aprobación humana

Las puertas automáticas de CI pasan en Linux sobre `f56ff67`. Eso no aprueba las referencias visuales (CI no las ejecuta) ni explica los fallos intermitentes locales (sección 2).

No se internalizó ningún componente. No cambiaron `apps/web/src`, las versiones, las dependencias, CoreFoundry, Figma ni datos reales; no se publicó nada.

## Otros consumidores de los paquetes

| Comprobación | Resultado |
| --- | --- |
| Proyectos locales del propietario (`package.json`) | Forge y **FormiAI-App** |
| Repositorios de la cuenta, rama por defecto | Forge y FormiAI-App; uno no se pudo leer |
| Organización `corefoundry-labs`, rama por defecto | Solo los manifiestos del propio repositorio de paquetes |
| Búsqueda de código de GitHub | No sirve: solo devolvió Forge |
| Descargas de npm (30 días) | ~430 por paquete; no distinguen consumidores, CI ni réplicas |

**FormiAI-App** (público): fija 1.2.0 de los tres paquetes, usa `DialogV2`, `KbdV2`, `TableV2`, `ToggleButtonV2` y `ToolbarV2`, entre otros. Último push el 2026-11-07; hay ramas locales del 2026-11-09. Congelar en 1.3.0 no lo rompe (versiones exactas e inmutables), pero no recibiría arreglos ni funciones. **Si necesita que los paquetes sigan evolucionando, solo lo sabe el propietario.**

No verificado: otras ramas, repositorios fuera de la cuenta y de `corefoundry-labs`, y consumidores anónimos de npm.

**Decisión del propietario (2026-12-31):** se congela la evolución funcional en 1.3.0; FormiAI permanece temporalmente en 1.2.0 y tendrá su propia migración; no se retira ningún paquete publicado.

## 1. Referencias visuales

144 capturas en `apps/web/e2e/baseline/baseline.spec.ts-snapshots/`:

| Grupo | Capturas | Cubre |
| --- | --- | --- |
| Componentes (arnés sin datos) | 18 | Los 26 componentes consumidos (25 visibles y `ThemeScope`), con variantes y estados |
| Overlays (arnés) | 18 | Tooltip, diálogo y menú dentro del diálogo |
| Foco y hover | 6 | `ButtonV2` |
| Pantallas de la app | 96 | 16 rutas con datos sintéticos |
| Overlays en la app | 6 | Menú de workspaces y diálogo Organize |

Temas oscuro, claro y alto contraste; escritorio y 390 px (los overlays de la app, solo escritorio). `ThemeScope` envuelve las del arnés. Un guarda falla si la app empieza a usar un componente sin muestra.

```sh
npm run test:e2e:baseline                          # comparar
npm run test:e2e:baseline -- --update-snapshots    # regenerar, solo con revisión humana
```

### Reproducibilidad, sin tolerancia ni reintentos

La comparación es exacta (`threshold: 0`, `maxDiffPixels: 0`) y no hay reintentos. Una versión anterior de F0 usaba `threshold: 0.01` y una recarga ante fallos de conexión; **ambos se retiraron** porque ocultaban fallos.

| Configuración de Chromium | Pasadas limpias | Fallos |
| --- | --- | --- |
| Solo `--disable-lcd-text` | 0 de 5 | 1–21 píxeles distintos en pantallas de la app |
| Además `--disable-gpu`, `--disable-partial-raster`, `--disable-skia-runtime-opts` | 4 de 5 | 0 diferencias de píxel; 1 fallo de conexión (sección 2) |

El ruido de píxeles venía del renderizado y se corrigió en su origen. Prueba negativa: cambiar 1 px el radio de los botones produce 119 píxeles distintos; al revertirlo, pasa.

Límites:

- Generadas en Windows. **CI no las ejecuta** (Linux; etiqueta `@visual`). El test de comportamiento de overlays sí corre en CI.
- Las claves `US-XXXXXXXX` (UUID aleatorios) se sustituyen en el DOM de la prueba antes de capturar.
- El reloj del navegador está fijo; el del servidor no. La estabilidad en otro día no se comprobó.
- No son paridad con Figma ni evidencia de WebView2 o Android.
- **Pendientes de aprobación humana:** [hojas agrupadas](visual-review/README.md).

## 2. Fallos intermitentes de conexión local

**Causa inmediata:** una petición `GET …/planning/overview` falló con `net::ERR_CONNECTION_TIMED_OUT` a los 957 ms; la app mostró «Failed to fetch» con botón Retry. No es un fallo de fechas ni de la aserción.

- Se reprodujo la misma firma en la suite nueva: 1 petición de 1 047, a los 976 ms.
- 8 ejecuciones aisladas sin tocar archivos: 8/8. Una tanda anterior dio 7/8; ese fallo (recarga de página) coincidió con ediciones bajo Vite y no se cuenta.
- En la puerta completa se repitió en otras pruebas:

| Pasada de `test:e2e:full` | Pasan | Fallan | Omitidas | Petición caída en cada fallo |
| --- | --- | --- | --- | --- |
| CF-001 | 82 | 1 | 29 | `planning/overview` |
| F0, primera | 81 | 3 | 30 | `dependencies`, `planning/overview`, `workspaces` |
| F0, segunda | 83 | 1 | 30 | `POST projects/import` |

Los cinco fallos tienen una petición con `ERR_CONNECTION_TIMED_OUT` en su traza (0,78–1,04 s). Cada prueba fallida pasó en otra pasada.

- Fuera de Forge **no se reprodujo**: 6 000 conexiones con Node ([loopback-node.cjs](loopback-node.cjs)) y 6 000 peticiones de Chromium a un servidor mínimo ([loopback-chromium.cjs](loopback-chromium.cjs)), 0 fallos en ambos. Queda por separar Vite, la API y la carga de la suite, o algo en la máquina.
- **La causa raíz no se determinó.** Ocurre al abrir la conexión TCP local en el entorno de pruebas; los puertos efímeros no estaban agotados (3 234 en `TIME_WAIT` de 16 384).
- Ninguna prueba existente se modificó, y **pueden volver a fallar**. Un CI en verde no demuestra la causa del problema local: solo indica que no apareció en Linux en esas pasadas.
- Ninguna suite reintenta ante este error.
- Hallazgo aparte: la prueba no admite `--repeat-each` (nombre de workspace fijo sobre una base compartida).

## 3. Arquitectura

- Nuevo [ADR-0005](../../architecture/decisions/0005-internalize-design-system.md); enmiendas en ADR-0002 y 0004; reglas 3 y 12 de `AGENTS.md`.

## 4. Guardas

| Guarda | Cambio |
| --- | --- |
| `forge-v2-usage` | AST; nombres publicado y local; detecta alias, `export … from`, `* as` e `import()`; añade `Tooltip`, `Popover`, `Progress`, `Skeleton`, `Table`, `FormField`, `Textarea` |
| Unidad de overlays | `DialogV2`, `DropdownMenuV2`, `PopoverV2` de un solo paquete; test de Escape, foco y bloqueo de scroll |
| `check-boundaries`, grafo de dependencias | Cubren `packages/ui` y `packages/tokens` |
| Tokens y directorios de componentes | Leen el artefacto que la app realmente carga, o ambos |
| Límite de paquetes y consumidor | Congelan 1.3.0; admiten el reemplazo solo como workspace privado |
| Orden de workspaces, paridad, CI Android | Admiten los workspaces nuevos |

Deuda registrada: 12 archivos usan `FormField` y 8 `Textarea`; la lista solo puede reducirse. Las ramas para paquetes locales tienen infracciones sembradas en los tests de límites, uso V2 y límite de paquetes; las de tokens y directorios no se pueden probar hasta F1. `validate-design-system-parity` conserva un destino literal `@corefoundry-labs/…`, que fallará de forma visible en F5.

## 5. Secuencia y rollback

Secuencia en ADR-0005; los overlays se mueven juntos en F4.

Rollback ensayado en un worktree desechable con [rollback-rehearsal.sh](rollback-rehearsal.sh):

| Ensayo | Resultado |
| --- | --- |
| A. Integrar F0 como un commit squash y revertirlo | 181 archivos cambiados; **0 diferencias** con la base |
| B. Fase simulada (workspace vacío y cambio de lockfile) y revertirla | lockfile **idéntico**; `npm ci`, `npm test` y `npm run build` pasan; no queda enlace del workspace |

El ensayo B no internaliza componentes: prueba el mecanismo, no una fase real, y F1 debe repetirlo con su propio commit.

Hallazgos del ensayo:

- **`package-lock.json` arrastra tres entradas `extraneous`** (`packages/icons`, `packages/tokens`, `packages/ui`, versión `0.1.0-bootstrap`), de una etapa anterior. Ocupan las rutas y nombres previstos: añadir `packages/ui` hace fallar `npm install` con `E404` de `@forge-org/icons`. F1 debe eliminarlas en su commit; F0 no toca el lockfile.
- Un test de guarda suponía que `packages/ui` no existía; se corrigió.

## 6. Entregables de CF-001

`docs/evidence/cf-001/` se conserva sin cambios. Se cierra además una incógnita de CF-001: compilar `11f02a1` produce `.js` y `.d.ts` idénticos a lo instalado (282 de `ui`, 274 de `icons`, 30 de `theme-v2`; 0 diferencias).

## Puertas locales (Windows)

| Comprobación | Resultado |
| --- | --- |
| `npm test` y `npm run build` | pasan (en el worktree del ensayo, tras revertir) |
| `format:check`, lint web y Python, typecheck (incluye el arnés) | pasan |
| `pytest apps/api/tests` | 149 pasan |
| `test:e2e:full` | **no pasó entera** en ninguna de las pasadas (sección 2) |
| `test:e2e:baseline` | 4 de 5 pasadas limpias; 15 pasan y 15 se omiten (proyecto móvil) |

## Puertas de CI

[PR #53](https://github.com/JoseAngelValadezBarajas/forge-org-tool/pull/53), commit `f56ff67`, primer intento (sin relanzamientos). Los commits posteriores solo cambian este informe.

| Trabajo | Resultado | Detalle |
| --- | --- | --- |
| Quality / `web` (Ubuntu) | pasa, 21 min 32 s | formato, lint, build; `test:e2e:full`: **84 pasan, 30 omitidas, 0 fallan**; `test:acceptance:local`: 84 y 30; arquitectura 79/79, herramientas 18/18, UI 490/490 |
| Quality / `api` | pasa, 18 s | `pytest` 149 pasan; Ruff y mypy (61 archivos) sin errores |
| Quality / `desktop` | pasa, 14 min 56 s | 19 pruebas de Rust y 11 de Python |
| Android Debug APK | pasa, 6 min 32 s | |
| Snyk | pasa | |

- El registro de `web` no contiene `ERR_CONNECTION`, «Failed to fetch» ni pruebas marcadas como inestables.
- El test de comportamiento de overlays se ejecutó y pasó en escritorio.

### Un paso falla dentro de un trabajo en verde

`test:e2e:ux11-visual` (geometría frente a Figma) **falla**: no encuentra el título «Appearance» en `/settings`. Es consultivo (`continue-on-error: true`), por eso `web` aparece en verde con una anotación de error.

No lo introduce esta rama: falla igual, en la misma línea, en la última ejecución de `main` (`3f925d1`). Mientras no se arregle, ese paso no aporta evidencia visual. F0 no lo modifica.

## Bloqueos para F1

1. **Aprobar las referencias visuales** ([hojas](visual-review/README.md)), incluidas las dos observaciones anotadas allí.
2. **Revisar e integrar el PR #53.** Sigue en borrador; no se ha integrado.
3. **Autorizar F1.**

Condiciones que F1 debe cumplir o asumir:

- Eliminar las tres entradas `extraneous` del lockfile y ensayar la reversión de su propio commit.
- Ejecutar `test:e2e:baseline` en Windows: CI no lo hace.
- La causa raíz de `ERR_CONNECTION_TIMED_OUT` en local sigue sin determinar; la puerta local puede fallar por ella.
- `ux11-visual` está roto en `main`; no sirve como señal de regresión.

Antes de F5: decidir el alcance de la galería y del registro de paridad, que aún apuntan a `@corefoundry-labs`.

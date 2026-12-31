# CF-002: certificación consolidada

Internalización del sistema de diseño que consume Forge Org Tool, según [ADR-0005](../../architecture/decisions/0005-internalize-design-system.md). Origen del código: `forge-org-packages`, tag `packages-v1.3.0` (commit `11f02a1`, Apache-2.0).

## Fases integradas

| Fase | PR | Commit en `main` | CI |
| --- | --- | --- | --- |
| F0, preparación | #53 | `16cd314` | verde |
| F1, workspaces e iconos | #57 | `303fc2e` | verde |
| F2, tema y componentes base | #59 | `32854f0` | verde |
| F3, formularios, SectionHeader, Breadcrumbs | #60 | `0181a63` | verde en el segundo intento del job `web` |
| F4, overlays y pila de capas | #61 | `9c51cde` | verde tras corregir la carga de una prueba |
| F5, galería y registro; sin `forge-ui` ni `forge-icons` | #62 | `f2cb121` | verde |
| F6, tokens y Theme Engine; sin `forge-tokens` | #63 | `a7bdda5` | verde tras un reintento del job `desktop` |

Sobre el primer intento de F3: `responsive/layout.spec.ts` superó el límite de 120 s del test. Los demás pasos del mismo runner fueron entre un 20 % y un 40 % más lentos que en F2, y en local el test tarda igual antes y después (58–60 s). Se reintentó el job una vez, sin cambiar límites ni añadir reintentos. El margen de ese test es estrecho.

Sobre el primer intento de F4: dos pruebas de `App.test.tsx` no encontraron la galería a tiempo, y se reprodujo en local. F4 quitó el último import estático de `forge-ui` fuera de la galería diferida, y su carga pasó a contar dentro de la primera prueba, con 1 s de espera (~600 ms antes, ~1 100 ms después). Se corrigió cargando la biblioteca en el propio archivo de pruebas, sin cambiar límites; F5 elimina esa línea al retirar el paquete.

Sobre el primer intento de F6: el job `desktop` falló en la prueba de humo del instalador, al no llegar la ruta pegada al campo del diálogo nativo de archivos de Windows. La fase no cambia ese script ni los archivos de tokens compilados. Se reintentó el job una vez, sin cambios.

## Verificación final en `main` (`a7bdda5`, local en Windows)

`npm ci`, `npm test`, lint, formato, typecheck y build pasan. En las pruebas de navegador hubo dos fallos por `ERR_CONNECTION_TIMED_OUT`, confirmado en la traza de cada uno:

- línea base: 18 de 19 en la primera ejecución y 19 de 19 al repetirla, sin capturas modificadas;
- suite completa: 87 pasan, 1 falla (`PA-TODAY-001`, móvil) y 34 omitidas; la prueba que falló pasa al repetirla.

## Criterios finales

| Criterio | Resultado |
| --- | --- |
| Sin dependencias de paquetes publicados de CoreFoundry | 0 entradas en manifiestos y `package-lock.json`; `public-package-boundary.test.mjs` lo exige |
| Componentes y tokens locales | `packages/ui` y `packages/tokens`, privados |
| Tokens idénticos al artefacto publicado | `packages/tokens/dist` igual byte a byte a `forge-tokens` 1.3.0 (CSS, JSON, tipos y Theme Engine) |
| Guardas de arquitectura | pasan (83 pruebas de arquitectura, 18 de herramientas) |
| Referencias visuales | 19 pruebas pasan, ninguna captura modificada |
| Build de producción | capturas de las pantallas de la aplicación iguales a las de producción previa a la migración (`16cd314`) |
| Pruebas | aplicación 474, `@forge-org/ui` 250, tokens 30, contrato 64, límite y consumidor 5 |
| Lint, formato, typecheck, build | pasan |
| Licencias | `LICENSE` Apache-2.0 en ambos workspaces; origen y commit en `NOTICE` y en cada README |

## Bundle: F0 frente a F6

Ambos construidos y medidos con el mismo método (gzip nivel 9).

| Archivo | F0 (`16cd314`) | F6 | Diferencia |
| --- | --- | --- | --- |
| JS | 670 044 B (gzip 199 206) | 646 754 B (gzip 192 385) | −23 290 B (gzip −6 821) |
| CSS | 210 088 B (gzip 33 602) | 184 411 B (gzip 30 120) | −25 677 B (gzip −3 482) |

El crecimiento temporal de F1 a F4 era duplicación y desapareció en F5.

## Rollback

En un worktree desechable se revirtieron F6, F5, F4 y F3 en ese orden: 0 archivos distintos de `32854f0` (F2), y `npm ci`, `npm test` y `npm run build` pasan. F1 y F2 se ensayaron al integrarlas. Los paquetes 1.3.0 siguen publicados sin cambios.

## Cobertura original no portada

Todo módulo portado conserva su prueba unitaria original. No se portaron:

- las pruebas unitarias de componentes e iconos que Forge no usa (no se copió su código);
- `theme-v2.browser.test.mjs`, `shared-components.browser.test.mjs` y `ui-playground.browser.test.mjs`, que dependen del playground de CoreFoundry. Cuatro comportamientos de navegador se reescribieron en `apps/web/e2e/baseline/behaviour.spec.ts`; el motor de temas de ButtonV2 y la adaptación de NavigationItemV2 y ListItemV2 quedan sin prueba de navegador propia;
- `css-distribution.test.mjs`: ya no se distribuye el `styles.css` agregado;
- `component-architecture.test.mjs`: portada en parte (`ui-v2-tokens.test.mjs` y la guarda de directorios);
- `icon-catalog.browser.test.mjs`, `package-exports.test.mjs`, `public-compatibility.test.mjs` y `standalone-build-contract.test.mjs`: verifican la publicación de paquetes, que ya no existe;
- la certificación en Firefox y WebKit.

En F5 se quitaron o adaptaron las pruebas de la galería que dependían de componentes V1 retirados (variantes de Card y estados, diálogo modal V1, botón en carga y las vistas previas de acciones y overlays).

## Limitaciones residuales

- Las referencias visuales aprobadas son una línea base de regresión, no una certificación de calidad visual ni de paridad con Figma. Solo corren en Windows y no en CI.
- En producción, el orden del CSS ya difería del de desarrollo en los filtros de Planning antes de la migración (cuatro capturas). No se corrigió.
- No hubo prueba manual en un Android real; la puerta de salida fue el job de CI.
- La galería lista como `NOT_IMPLEMENTED` los componentes e iconos de Figma que Forge no usa.
- En local aparece a veces `ERR_CONNECTION_TIMED_OUT` en las pruebas de navegador, con causa desconocida. Se comprobó en la traza y se repitió la ejecución; no se añadieron reintentos ni tolerancia.
- Siguen abiertos #54, #55 y #56.
- FormiAI sigue en 1.2.0; CoreFoundry y Figma no se modificaron. No se publicó ningún release.

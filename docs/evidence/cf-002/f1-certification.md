# CF-002 / F1 — Certificación

Fecha: 2026-12-31. Base: `main` en `16cd314` (F0 integrada). Rama: `chore/cf-002-f1-ui-workspaces`.

## Veredicto

F1 cumple la puerta de salida del ADR-0005 en local; el resultado de CI consta en el PR. **No se inicia F2 sin aprobación.**

## Qué cambió

- Workspaces privados `@forge-org/ui` y `@forge-org/tokens`, construidos por `build:packages`.
- `@forge-org/ui` contiene los 9 iconos: los 4 que usa la app (`ChevronDown`, `Settings`, `PanelLeft`, `PanelRight`) y los 5 que necesitarán F2 y F3 (`AlertTriangle`, `Check`, `ChevronRight`, `Close`, `Search`).
- `@forge-org/tokens` está vacío hasta F6.
- Tres archivos de la app importan los iconos desde `@forge-org/ui`.
- `NOTICE` atribuye el código copiado (Apache-2.0).
- `package-lock.json`: se eliminan las tres entradas `extraneous` y se enlazan los dos workspaces. Ninguna dependencia de terceros cambia.

Fidelidad: de 41 archivos copiados de `packages-v1.3.0` (`11f02a1`), 39 son idénticos y 2 (`PanelLeft` y `PanelRight`, CSS) solo cambian de formato. `index.ts` exporta únicamente los 9 iconos.

No cambian CoreFoundry, FormiAI, Figma, las versiones del producto ni la galería de componentes; no se publicó nada. `forge-ui`, `forge-icons` y `forge-tokens` siguen como dependencias.

## Guardas

| Cambio | Motivo |
| --- | --- |
| Directorios de componentes: admite `icons/` además de `components/` | El paquete local exporta solo iconos |
| Cobertura visual: no exige muestra propia a los iconos locales | No tienen estados; su referencia son las capturas de la app |

Infracciones sembradas en `packages/ui`, todas rechazadas: variable `--forge-*` inexistente, CSS de un icono ausente en `dist` e import de `@forge-org/api-client`. La guarda de tokens contra `packages/tokens/dist` no se puede probar hasta F6.

La excepción de cobertura tiene un límite: no todos los iconos locales aparecen en alguna captura.

## Puertas locales (Windows)

| Comprobación | Resultado |
| --- | --- |
| `npm test` | pasa: arquitectura 79, herramientas 18, UI 490, contrato 64, iconos 9, límite y consumidor 5 |
| lint web, `format:check` web, typecheck, build | pasan |
| `test:e2e:full` | 84 pasan, 30 omitidas, 0 fallan |
| `test:e2e:baseline` | 3 pasadas seguidas 15/15, sin cambiar ninguna referencia |

La primera pasada de `test:e2e:baseline` falló en una captura (`app-project-dark-desktop`, 20 píxeles): faltaban los contadores de Today e Inbox. La traza contiene `ERR_CONNECTION_TIMED_OUT`, el fallo local documentado en F0. No impide certificar y no se investigó más.

## Tamaño del bundle

| Archivo | Sin F1 | Con F1 | Diferencia (gzip) |
| --- | --- | --- | --- |
| JS | 670 044 | 671 646 | +1 602 B (+706) |
| CSS | 210 088 | 210 332 | +244 B (+32) |

Los iconos están duplicados: la copia local entra y `forge-icons` sigue incluido porque `forge-ui` depende de él. Se retira en F5.

## Rollback de la fase real

[f1-rollback.sh](f1-rollback.sh), en un worktree desechable: F1 integrada como un commit (`e853fe2` sobre `16cd314`) y revertida.

| Comprobación tras revertir | Resultado |
| --- | --- |
| Archivos distintos de la base | 0 |
| `npm ci`, `npm test`, `npm run build` | pasan |
| `test:e2e:baseline` | pasa |
| Enlaces de los workspaces en `node_modules` | ninguno |

Revertir restaura también las tres entradas obsoletas del lockfile; `npm ci` funciona con ellas, como en `main`.

## Pendientes independientes

- [#54](https://github.com/JoseAngelValadezBarajas/forge-org-tool/issues/54): buscador de Epics cortado.
- [#55](https://github.com/JoseAngelValadezBarajas/forge-org-tool/issues/55): «Review import» tapa texto en móvil.
- [#56](https://github.com/JoseAngelValadezBarajas/forge-org-tool/issues/56): `ux11-visual` falla en `main`.

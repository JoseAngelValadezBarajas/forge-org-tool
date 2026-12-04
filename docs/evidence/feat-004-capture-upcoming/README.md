# Certificación de Inbox, Nueva tarea y Upcoming

PR #50. Alcance FEAT-003B y FEAT-004. Comparación con `328e462` y con `77515fa` en un worktree aislado.

## FUNCTIONAL_GATE

**PASS_WITH_FOLLOWUPS** para la entrega. Chromium y Tauri/WebView2 verifican los flujos de esta entrega. Cuatro comprobaciones de geometría de Planning siguen fallando con baselines anteriores al shell aprobado. Android nativo queda pendiente de un dispositivo o emulador.

## DESIGN_FIDELITY_GATE

**READY_FOR_REVIEW**. Las seis tablas contienen 35 mediciones geométricas dentro de ±1 CSS px y 34 comprobaciones tipográficas conformes. La aprobación visual final corresponde al Product Owner.

## Comparación con Figma

Se usó DESIGN-DRIVEN-002 con Chromium, escala de dispositivo 1, Inter local y locale `es-MX`. Solo se recortó el chrome de las referencias para alinearlas con el contenido: 45 px arriba en Windows, 32 px arriba y 18 px abajo en Android. Las dimensiones resultantes son 1120 × 715 y 390 × 794. Cada referencia original conserva resolución y contenido. Las comparativas usan el estado de reposo. La prueba comprueba también el foco inicial de Nueva tarea antes de rellenar y quitar el foco para la captura.

| Pantalla | Original | Comparativa | Overlay 50 % | Diferencial | Mediciones |
| --- | --- | --- | --- | --- | --- |
| Inbox Windows | [394:121](reference/figma-394-121.png) | [Lado a lado](certification/chromium-inbox-windows-dark--side-by-side.png) | [Overlay](certification/chromium-inbox-windows-dark--overlay-50.png) | [Diferencia](certification/chromium-inbox-windows-dark--difference.png) | [Tabla](certification/measurements-inbox-windows.md) |
| Inbox Android | [394:262](reference/figma-394-262.png) | [Lado a lado](certification/chromium-inbox-android-dark--side-by-side.png) | [Overlay](certification/chromium-inbox-android-dark--overlay-50.png) | [Diferencia](certification/chromium-inbox-android-dark--difference.png) | [Tabla](certification/measurements-inbox-android.md) |
| Nueva tarea Windows | [394:349](reference/figma-394-349.png) | [Lado a lado](certification/chromium-new-task-windows-dark--side-by-side.png) | [Overlay](certification/chromium-new-task-windows-dark--overlay-50.png) | [Diferencia](certification/chromium-new-task-windows-dark--difference.png) | [Tabla](certification/measurements-new-task-windows.md) |
| Nueva tarea Android | [394:494](reference/figma-394-494.png) | [Lado a lado](certification/chromium-new-task-android-dark--side-by-side.png) | [Overlay](certification/chromium-new-task-android-dark--overlay-50.png) | [Diferencia](certification/chromium-new-task-android-dark--difference.png) | [Tabla](certification/measurements-new-task-android.md) |
| Upcoming Windows | [394:586](reference/figma-394-586.png) | [Lado a lado](certification/chromium-upcoming-windows-dark--side-by-side.png) | [Overlay](certification/chromium-upcoming-windows-dark--overlay-50.png) | [Diferencia](certification/chromium-upcoming-windows-dark--difference.png) | [Tabla](certification/measurements-upcoming-windows.md) |
| Upcoming Android | [394:848](reference/figma-394-848.png) | [Lado a lado](certification/chromium-upcoming-android-dark--side-by-side.png) | [Overlay](certification/chromium-upcoming-android-dark--overlay-50.png) | [Diferencia](certification/chromium-upcoming-android-dark--difference.png) | [Tabla](certification/measurements-upcoming-android.md) |

La base SQLite desechable se pobló por API con **Evaluar nuevo componente** y **Mejorar carga inicial** en Inbox y **Certificar release** (4 dic), **Revisar roadmap** (7 dic) y **Evaluar resultados** (9 dic) en Upcoming. La captura de Nueva tarea contiene el título y las notas del frame. Después de fotografiar el formulario, se envió por el flujo normal y se comprobaron ambos campos por API. El reloj del navegador fija diciembre de 2026. Las dos tareas de Inbox conservan la fecha real de creación que asigna la API y aparecen como «Captured today».

Las capturas por tema incluyen Dark, Light, High Contrast y System con preferencia del sistema clara y oscura. La prueba selecciona la preferencia en Settings y comprueba el modo efectivo V2 y la superficie V1 antes de la captura. El [reporte de temas](certification/themes.json) conserva las muestras de contraste y los colores calculados. El fixture de estrés se ejecuta por separado a 320, 360, 375, 390 y 1120 px con 1×, 1.5× y 2× de escalado de texto emulado. Comprueba ausencia de desbordamiento del documento, el foco de captura y la navegación del calendario mediante teclado. A 390 px, las celdas conservan 48 × 32 px. En las anchuras estrechas comprobadas, los días superan 24 × 24 px y las flechas miden 44 × 44 px sin solapamiento horizontal.

| Modo efectivo | Texto, mínimo muestreado | Borde de captura de Inbox |
| --- | ---: | ---: |
| Dark, incluida la preferencia oscura de System | 5.27:1 | 1.53:1 |
| Light, incluida la preferencia clara de System | 4.59:1 | 1.28:1 |
| High Contrast | 10.23:1 | 16.22:1 |

## Clasificación de `detail-pages.spec.ts`

La misma prueba, sin modificar, produjo 3 aprobadas, 1 omitida y los mismos 6 fallos en los dos commits. La columna final indica el resultado después del ajuste.

| Prueba y proyecto | `77515fa` y `328e462` | Clasificación | Resultado |
| --- | --- | --- | --- |
| UX-03 Epic board, escritorio | x=273 frente a 268 | Baseline obsoleto por el shell aprobado | Pendiente de aprobación de baseline |
| UX-03 Board shells, escritorio | documento 1199 px para viewport de 1196 px | Preexistente, desbordamiento real | Resuelto |
| UX-04 Story, escritorio | x=273 frente a 268 | Baseline obsoleto por el shell aprobado | Pendiente de aprobación de baseline |
| UX-05 Bug, escritorio | x=273 frente a 268 | Baseline obsoleto por el shell aprobado | Pendiente de aprobación de baseline |
| UX-03 Board shells, proyecto móvil | documento 1199 px para viewport de 1196 px | Preexistente, desbordamiento real | Resuelto |
| UX-10 Epic, móvil | x=24 frente a 18 | Baseline obsoleto por el shell aprobado | Pendiente de aprobación de baseline |

La expectativa de escritorio proviene de la composición de `42405fc` (sidebar 244 + padding 24). El shell aprobado mide 224 px de sidebar, 1 px de separador y 48 px de padding, total 273. El layout móvil anterior centraba un ancho de `100% - 36px`, con x=18. El shell aprobado usa `100% - 48px`, con x=24. El error de 3 px provenía del enlace «Import Epic» al final de la barra de Planning, que alcanzaba x=1199 mientras el tablero ya quedaba contenido en 1148. El campo de búsqueda de esa barra puede ceder ancho y ambas pruebas originales superan la comprobación de overflow. Los cuatro fallos de coordenadas se detienen antes de las siguientes aserciones de sus pruebas.

## Diferencias para revisión

- La copia de interfaz sigue en inglés. Workspace, inicial, orden de proyectos, contadores, iconos y navegación reflejan el shell aprobado y los datos reales. El rasterizado de Inter conserva la diferencia de densidad documentada para DESIGN-DRIVEN-002.
- En Inbox, «Organize all tasks» explicita el alcance cuando no hay una selección. Con una selección, se anuncia el número de tareas y se muestra «Organize selection». La interfaz conserva la acción de completar en el círculo y coloca la selección en el menú de fila.
- En Nueva tarea, los bordes de CoreFoundry se distinguen más que los bordes de Figma en reposo. Se conserva el indicador del único campo obligatorio. El chevron usa una caja de 13 px y respeta la forma del vector de diseño. El raster de Figma dibuja algunos vectores más allá de su caja. En escritorio, el ancho de los botones depende de la copia inglesa. En móvil, las acciones conservan su orden visual y el teclado recorre Cancel antes de Capture task.
- Upcoming usa títulos reales abreviados por el espacio del calendario. El calendario móvil conserva celdas de 48 × 32 px a 390 px. Los centros de las flechas se desplazan para alojar sus objetivos de 44 px y se mantiene el icono de 24 px. Durante el escalado de texto, los títulos de las filas largas pueden truncarse visualmente. El nombre accesible conserva el título completo.
- El campo de captura de Inbox conserva el borde tenue del diseño en temas estándar. El foco utiliza un borde de acento. La captura comparativa muestra el foco neutral y el stress test verifica foco y teclado.

## Validación

| Comprobación | Resultado |
| --- | --- |
| Web unitario | 468 pasaron, 8 omitidas |
| API Python | 149 pasaron |
| Rust de escritorio | 8 pruebas de política y 4 del host Tauri pasaron |
| Typecheck, build web, ESLint, arquitectura, tokens y sincronización OpenAPI | Pasaron |
| Pruebas de arquitectura, tooling y paquetes | 66 de arquitectura, 18 de tooling, 64 de contrato TypeScript y 4 de artefactos de paquetes pasaron |
| Capture → Inbox → Organize → Upcoming → Complete → Reload | Pasó en Chromium y en Windows WebView2 |
| Selección táctil de Inbox | Pasó en el proyecto Chromium con touch. Dos tareas se movieron y se comprobó por API que la tercera mantuvo íntegros sus datos |
| Suite Chromium completa, configuración estándar | 63 pasaron, 27 omitidas por configuración y 4 fallaron por las coordenadas de Planning descritas arriba |
| Migración de Epic, configuración legacy | Pasó en los dos proyectos Chromium con una base desechable por proyecto |
| Captura histórica UX 1.1, ejecución explícita | Ambos proyectos fallan buscando el selector «Appearance» retirado del shell. En escritorio se reprodujo también en `77515fa` |
| Android nativo | Sin ejecución. No había dispositivo ni emulador |

El test de artefactos publicado aún esperaba CoreFoundry 1.1.0 y falló también en el worktree de `77515fa`. Se actualizó su pin esperado a 1.3.0, la versión aprobada en FEAT-001. El check de tokens conserva la distinción entre los tokens publicados y la superficie de selección local de esta aplicación.

## Reproducción

```powershell
$env:FORGE_EVIDENCE_DIR = 'test-results/feat-003b-004'
node tooling/e2e/run-playwright-isolated.mjs
npm run build
npm run tauri -- build --debug --no-bundle --config apps/desktop/src-tauri/tauri.conf.json
node tooling/e2e/capture-webview2.mjs test-results/webview2
```

El [reporte de WebView2](certification/native-webview2-report.json) incluye las 18 comprobaciones del lote anterior y las 2 comprobaciones de los nuevos flujos, ejecutadas en el host Windows reconstruido. [Inbox](certification/native-webview2-inbox.png) · [Nueva tarea](certification/native-webview2-new-task.png) · [Upcoming](certification/native-webview2-upcoming.png).

Las seis capturas antiguas junto a este informe pertenecen al flujo funcional de `328e462`. La evidencia de certificación está en `certification/`.

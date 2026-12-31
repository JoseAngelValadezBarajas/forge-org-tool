# CF-001 — Informe de decisión

## Estado: GO_WITH_CONDITIONS

Se puede pasar a CF-002 con la opción **B (internalizar solo lo consumido)**, empezando únicamente por F0, si se cumplen las condiciones.

## Por qué

- El consumo está acotado: 3 paquetes, 27 de 72 exports de valor de `ui`, 4 de 67 iconos, 3 funciones del motor de temas.
- El acoplamiento es por API pública y no hay contexto de React compartido.
- Copiar el cierre consumido trae 60 archivos TS y 26 CSS, frente a 142 y 66 del paquete `ui` completo.
- La línea base medida pasa salvo una prueba E2E intermitente (ver inventario), y cada fase es reversible.

El beneficio principal es dejar de coordinar publicaciones entre dos repositorios. El tamaño del bundle no es argumento: su ahorro se consigue sin migrar.

## Condiciones

1. **Decidir el futuro de CoreFoundry como paquetes.** Confirmar que quedan congelados en 1.3.0 para Forge y que no hay otro consumidor que obligue a seguir evolucionándolos. Si se van a seguir publicando, la recomendación cambia a **A (NO_GO para CF-002)**.
2. **Aprobar el cambio de arquitectura** (ADR nuevo, `AGENTS.md` 3 y 12, guardas) antes de mover código.
3. **Crear líneas base de captura** antes de la primera fase que toque la interfaz. Hoy no existen.
4. **Decidir el alcance de la galería y del registro de paridad** antes de F5.
5. **Separar del hotfix** y partir de una base ya integrada, sin cambios de producto en paralelo sobre los mismos archivos.

## Lo que no se sabe

- Cuánto tiempo cuesta hoy mantener los paquetes: no hay datos, así que no se afirma ningún ahorro.
- Si el JavaScript publicado equivale al fuente de `11f02a1` (solo se comparó el CSS).
- El comportamiento de los overlays en WebView de Android anteriores a la 114.
- La paridad con el Figma vigente.

## Alcance respetado

Sin cambios en código de producto, dependencias, CoreFoundry ni Figma; sin merges, tags ni releases; sin datos reales. Solo se añadió `docs/evidence/cf-001/`. No se cambió la configuración de telemetría. No se delegó en subagentes.

**Siguiente paso: aprobación humana.** No se inicia la implementación.

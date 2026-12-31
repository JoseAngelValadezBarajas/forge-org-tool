# Referencias visuales para aprobación humana

144 capturas del Forge actual (Chromium en Windows, datos sintéticos). Aprobarlas significa: **«este es el aspecto que la migración debe conservar»**. No certifica que el diseño sea correcto ni que coincida con Figma.

Regenerar las hojas: `node docs/evidence/cf-002/visual-review/sheets.cjs .`

| Grupo | Oscuro | Claro | Alto contraste | Aprobado |
| --- | --- | --- | --- | --- |
| 1. Componentes, estados, foco y hover | [ver](1-components-dark.jpg) | [ver](1-components-light.jpg) | [ver](1-components-high-contrast.jpg) | ☐ |
| 2. Overlays (tooltip, diálogo, menú) | [ver](2-overlays-dark.jpg) | [ver](2-overlays-light.jpg) | [ver](2-overlays-high-contrast.jpg) | ☐ |
| 3. App, escritorio (16 rutas) | [ver](3-app-desktop-dark.jpg) | [ver](3-app-desktop-light.jpg) | [ver](3-app-desktop-high-contrast.jpg) | ☐ |
| 4. App, móvil 390 px (16 rutas) | [ver](4-app-phone-dark.jpg) | [ver](4-app-phone-light.jpg) | [ver](4-app-phone-high-contrast.jpg) | ☐ |

## Observado al revisar (comportamiento actual, no corregido)

- Planning en escritorio: el buscador de Epics se ve cortado («Search E»).
- Transfer en móvil: el botón «Review import» tapa parte del texto del selector de archivo.

Si alguno es un defecto, conviene corregirlo en un PR aparte y regenerar solo esas capturas antes de F1.

Las claves `US-00000000` son un reemplazo de la prueba sobre claves aleatorias.

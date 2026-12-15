## Context

La regla flex de la leyenda obliga a mantener una fila aunque la suma de los anchos de iconos, etiquetas y separaciones supere el contenedor. El zoom CSS conserva las media queries de escritorio.

## Decisions

Usar flex-wrap en la leyenda para adaptar las filas al espacio real, manteniendo iconos y texto juntos. Las vistas que usan grid conservan sus columnas.

## UI Mockups

Design system revision: 1
Decision: yes (2026-12-15)
Mockups: [resumen](mockups/index.html)
Approval: approved (2026-12-15, by user)
Preview: rendered (2026-12-15, [móvil](mockups/previews/mobile.png), [escritorio](mockups/previews/desktop.png), [zoom](mockups/previews/zoom.png))
Visual verify: passed (2026-12-15)

El jurado debe poder leer y seleccionar los cuatro niveles en Overview con teclado y zoom. El mockup usa el resumen sintético y los tokens de la revisión 1. A 1440 × 900 y 390 × 844 se mantienen los tamaños predeterminados. El caso de 200 % fuerza Verdana para comprobar el límite de ancho.

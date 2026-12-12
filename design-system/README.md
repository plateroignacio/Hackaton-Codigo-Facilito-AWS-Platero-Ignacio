# NUVARKIS · Sistema visual

Mode: system-and-mockups
Revision: 1
Approval: approved (2026-12-12, by user)

El usuario aprobó la dirección visual y el uso del monograma provisional en la revisión 1. Los mockups requieren una revisión independiente.

El usuario eligió esta política el 12/12/2026 para todo el proyecto. Requiere aprobación de esta base antes de diseñar mockups, y aprobación de los mockups antes de Apply.

## Revisión sin conexión

Abrir [components.html](components.html) en el navegador conservando la carpeta completa. Seleccionar Component state y pulsar Preview state. Reset vuelve a Ready. Run audit está deshabilitado. Los componentes son muestras independientes. No hay sesión, llamadas de red ni cambios de cuenta.

Capturas completas inspeccionadas con Playwright el 12/12/2026 desde [escritorio 1440×900](previews/desktop.png) y [móvil 390×844](previews/mobile.png). Sin desbordamiento horizontal en ambos tamaños. Se comprobaron los cinco mensajes del selector. Las pruebas de accesibilidad del producto corresponden a C-04.

## Fuentes y decisiones

Brief del usuario de C-04 del 12/12/2026, [diseño](../openspec/changes/implement-security-dashboard/design.md), [contratos](../contracts/openapi.json) y [ejemplo de puntuación C-03](../docs/private-api.md). La interfaz usa inglés. El ejemplo sintético de 80/100 y cobertura 100% corresponde a NUV-001 incumplido y los demás controles satisfactorios. No se calcula score ni se estima inventario.

## Sustituciones

- Nombre visible en HTML mediante data-brand-name. Editar brandName una sola vez en brand.js.
- Logotipo definitivo (TBD). Sustituir assets/logo.svg conservando viewBox 0 0 48 48 y actualizar el texto provisional en components.html solo al aprobarlo.
- Cambiar colores, tipografía, espaciado, radios, sombras, foco y movimiento en tokens.css. Los SVG independientes conservan sus propios colores. Si cambia el acento revisar también el SVG.
- La iconografía de ejemplo está en components.html. No requiere servicios ni fuentes externas. Consultar [brand.md](brand.md).

Al modificar valores compartidos, incrementar Revision, restablecer Approval a pending y regenerar ambas capturas y las vistas afectadas. [Mockups de C-04](../openspec/changes/implement-security-dashboard/mockups/README.md).

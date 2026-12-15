## ADDED Requirements

### Requirement: Reflujo de la leyenda de severidad
El resumen MUST permitir que la leyenda se distribuya en más de una fila cuando la suma de anchos supere el espacio disponible.

#### Scenario: Zoom con fuentes anchas
- **WHEN** el usuario aplica 200 % de zoom en una ventana de 1440 × 900
- **THEN** la leyenda conserva las cuatro etiquetas completas y sus recuentos sin desbordar la sección ni el contenido principal.

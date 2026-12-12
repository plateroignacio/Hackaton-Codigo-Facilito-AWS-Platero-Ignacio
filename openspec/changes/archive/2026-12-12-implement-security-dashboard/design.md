# Design

## Context

NUVARKIS se dirige al jurado de la hackathon, a desarrolladores y a responsables de una cuenta AWS. La primera lectura debe responder qué se revisó, qué falta comprobar y qué revisar primero. Las dos entradas actuales de frontend/src solo exportan el modo. Vite produce bibliotecas y la prueba de aislamiento espera un único módulo. No hay logo, paleta, tipografía, vistas, movimiento ni componentes de UI existentes. Se conservan los contratos, fixtures contractuales, dependencias y frontera entre compilaciones.

## Goals / Non-Goals

**Objetivo.** Cuatro vistas en inglés con dos fuentes excluyentes y un detalle de hallazgo. Desktop 1440×900 y móvil 390×844 como referencias de revisión. Reutilizar resultados v1 de C-03 sin inferir seguridad ni ejecutar recomendaciones.

**Fuera de alcance.** Desplegar, crear sesión Cognito, cambiar la API, automatizar correcciones, añadir IA, exportaciones o comparar dos auditorías. El selector de auditoría permite consultar resultados existentes.

## Decisions

### 1. Jerarquía e identidad propuesta

- Cabecera compacta con marca tipográfica NUVARKIS, distintivo de fuente, selección de auditoría y fecha. Acción privada Nueva auditoría solo con permiso. Demo con selector de escenarios locales. No hay interruptor entre público y privado.
- Fondo tinta #090F1B, superficies #101A2A, texto #F2F6FF, secundario #B4C2D8 y acento azul eléctrico #478BFF. Sistema aprobado, revisión 1. Reservar el azul para selección, enlaces y foco. Botones azules con texto oscuro sujeto a contraste verificado. No confundir acento con severidad. Logotipo provisional aprobado para la revisión 1. Sans del sistema y números tabulares, monoespaciada para identificadores. Sin dependencias remotas.
- Primera franja con puntuación numérica y arco SVG discreto, cobertura, estado, región e indicadores de inventario. Barra segmentada de severidades con leyenda y recuentos que también permiten filtrar. Cuando el total es cero ocultar el relleno. El gráfico refleja toda la auditoría y la tabla anuncia el subconjunto.
- Seis filas compactas NUV-001 a NUV-006 con nombre, servicio, estado y evidencia expandible. PASS Pass, FAIL Fail, UNKNOWN Unknown, ERROR Error y NOT_APPLICABLE Not applicable. Mostrar etiqueta e icono junto al color. Los motivos desconocidos reciben texto seguro.
- Tabla de hallazgos con encabezados, búsqueda y filtros. Orden por severidad y después por regla e ID. Botón de detalle por fila. Panel lateral modal con título accesible, gravedad, referencia abreviada expandible, evidencia, recomendación y verificación manual. Conservar texto como texto plano. Sin botones de ejecución.
- En móvil apilar resumen y leyenda, plegar filtros secundarios y presentar filas como lista de pares etiqueta-valor con la misma acción. Detalle a pantalla completa, cierre visible y aviso demo dentro del diálogo. Conservar foco, orden y posición al volver. Acciones táctiles de 44 px, enlace para saltar al contenido, regiones semánticas, avisos discretos y foco visible. Sin animación de conteo ni destellos. Respetar prefers-reduced-motion y comprobar zoom al 200 %.

### 2. Fuente de verdad e indicadores

[OpenAPI](../../../../contracts/openapi.json), [API privada](../../../../docs/private-api.md), [contratos de auditoría](../../../specs/audit-contracts/spec.md) y [ejecución](../../../specs/audit-execution/spec.md) gobiernan los datos. Validar Scan, Page, Analysis y Error con Ajv 2020 y formatos ya disponibles. Presentar score y coverage con formato local, sin redondear de nuevo más allá de la precisión contractual. Nunca importar pesos ni deducir score por color, conteos o filtros.

| Indicador | Fuente | Límite |
|---|---|---|
| Puntuación y cobertura | score, coverage y provisional | null no es cero. FAILED no es error de red |
| Controles evaluados | Cantidad de PASS y FAIL sobre seis | No equivale a cobertura ponderada |
| Referencias afectadas | resourceRef distintos de findings | Puede representar identidades o alcance regional |
| Recursos evaluados | evidenceSummary por control cuando existe | Total único no disponible en v1. No analizar texto libre ni sumar inventarios solapados |
| Severidad | Un recuento por finding y severity | Un recurso puede tener varios hallazgos |

Para un total global exacto se requeriría acordar una métrica estructurada con el backend en otro cambio. En C-04 mostrar la evidencia de inventario por control y una explicación junto a «Total evaluated unavailable». La demo no debe inventar un campo exclusivo.

### 3. Separación de paquetes

```mermaid
flowchart LR
  F[Fixtures sintéticos v1] --> D[Entrada demo]
  A[API privada v1] --> P[Cliente privado]
  P --> I[Entrada privada]
  D --> V[Validación y presentación compartidas]
  I --> V
  V --> S[Resumen y controles]
  V --> T[Tabla filtrable]
  T --> H[Detalle y recomendación]
```

Generar dos aplicaciones HTML con Vite, una por modo, y sus propios activos locales. Fallar ante modo de distribución desconocido. Compartir componentes React sin dependencias de sesión, transporte ni inventarios. Inyectar un proveedor por entrada. Prohibir importaciones privadas en demo y fixtures en privado. No usar un selector de modo basado en la URL. Mantener orígenes separados y política de conexión restrictiva para la demo. No guardar auditorías ni tokens en almacenamiento persistente.

Revisar [prueba de aislamiento](../../../../frontend/tests/isolation.test.ts) para permitir React, CSS y módulos compartidos con lista acotada, inspeccionando todo el grafo, importaciones dinámicas y archivos emitidos. Complementar con interceptación de red y detección de acceso a sesión en navegador. Un fallo privado nunca cambia a datos de muestra.

### 4. Integración privada y estados

Depende de [private-audit-api](../../../specs/private-audit-api/spec.md), [audit-storage](../../../specs/audit-storage/spec.md) y [access-boundaries](../../../specs/access-boundaries/spec.md). Inyectar transporte, origen permitido y proveedor de token en memoria. Si falta sesión, mostrar acceso requerido. El backend sigue siendo autoridad. Usar red simulada en Verify.

| Acción | Operación | Condición |
|---|---|---|
| Historial paginado | GET /v1/scans | scans:read, continuar con cursor opaco hasta null |
| Selección | GET /v1/scans/{id} | scans:read, hallazgos en controls[].findings[] |
| Crear | POST /v1/scans | scans:write, cuerpo {}, acción explícita, bloquear doble envío |
| Explicación | POST /v1/scans/{id}/analysis | analysis:write, enviar solo findingId, mostrar source LOCAL o BEDROCK según respuesta |

Abortar lecturas obsoletas y descartar resultados por generación de sesión y selección. Limpiar filtros, cursores, análisis y detalle al cambiar de identidad. No reutilizar resultados de otra auditoría durante carga. Si falla solo el análisis, conservar la evidencia. En demo usar ejemplos locales de Analysis marcados como simulados. No disparar solicitudes de análisis en masa.

400 permite restablecer solicitud o cursor, 401 limpia sesión, 403 indica falta de permiso, 404 ofrece volver a la lista y 429 pide esperar. Ante 503, PARTIAL_INVENTORY, timeout o respuesta incierta de creación, consultar historial antes de repetir. Permitir reintento manual de lecturas. Error de transporte sin JSON recibe mensaje genérico. No registrar tokens, respuestas, cursores ni rutas con IDs.

## Risks / Trade-offs

- La demo de portfolio debe poder entenderse sin cuenta. Preparar fixtures validados de auditoría mixta, provisional, fallida y sin hallazgos. Diferenciar explícitamente ausencia de auditorías, ausencia de coincidencias y falta de evidencia.
- El cliente privado se puede comprobar con dobles. Autenticación real y despliegue siguen fuera de C-04.
- El conteo de recursos únicos y el texto de recomendaciones dependen del contrato y del permiso de análisis. No sustituirlos por estimaciones.

## UI Mockups

- Design system revision: 1 ([approved foundation](../../../../design-system/README.md), provisional logo).
- Decision: yes (2026-12-12), system-and-mockups. User brief for C-04, English interface.
- Mockups: [mockups/](mockups/README.md) · [Security Overview](mockups/security-overview.html).
- Approval: approved (2026-12-12, by user)
- Preview: rendered (2026-12-12, [Playwright captures](mockups/previews/), 1440×900 and 390×844).
- Visual verify: passed (2026-12-12). [Report and minor differences](verify.md) · [Captures](mockups/verify/).

History and AI Assistant remain reserved. Approved adjustments: keep the monogram without its provisional caption, improve secondary text and avoid duplicate or unsupported metrics.

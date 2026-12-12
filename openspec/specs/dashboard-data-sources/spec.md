# dashboard-data-sources Specification

## Purpose

Mantener dos experiencias aisladas con los mismos contratos y respuestas comprensibles ante datos ausentes o fallos.

## Requirements

### Requirement: Demo sintética aislada
El paquete demo MUST mostrar de forma persistente DEMO · Synthetic data, usar ejemplos locales v1 y carecer de credenciales, cliente privado, URLs privadas y llamadas de autenticación, auditoría o inferencia.

#### Scenario: Sesión privada existente
- **WHEN** un visitante recorre la demo, cambia un escenario y abre un detalle con sesión privada previa
- **THEN** el aviso permanece visible incluso dentro del detalle y se registran cero accesos a la sesión y cero solicitudes privadas.

#### Scenario: Selección manipulada
- **WHEN** se intenta cambiar el modo mediante query, hash o almacenamiento local
- **THEN** el paquete sigue usando exclusivamente datos ficticios.

### Requirement: Cliente privado v1
El cliente MUST usar las cuatro operaciones y scopes de C-03, validar respuestas, aislar sesiones y no sustituir errores con datos demo.

#### Scenario: Lectura y detalle
- **WHEN** se recibe una página con nextCursor y se selecciona una auditoría
- **THEN** la continuación utiliza el cursor opaco y el detalle se obtiene por ID. Cada análisis autorizado envía solo findingId y muestra la fuente recibida.

#### Scenario: Auditoría explícita
- **WHEN** un usuario con permiso confirma el inicio y pulsa dos veces
- **THEN** se envía un solo POST con {}. Solo un 201 válido sustituye el resultado tras la creación. No se repite automáticamente un POST incierto.

#### Scenario: Cambio de sesión
- **WHEN** caduca la identidad, cambia el usuario o llega una respuesta tardía del anterior
- **THEN** se borran resultados, cursores y detalle anteriores y ninguna respuesta obsoleta repuebla la vista.

#### Scenario: Contrato incompatible
- **WHEN** una respuesta contiene una versión desconocida o una regla duplicada
- **THEN** se muestra error de compatibilidad sin representar datos parciales inventados.

### Requirement: Carga, recuperación y ausencia
La interfaz MUST distinguir carga, historial vacío, resultado sin hallazgos, filtros vacíos, incertidumbre y errores de transporte.

#### Scenario: Sin registros
- **WHEN** se pasa de carga a Page vacía
- **THEN** se anuncia carga y después ausencia de auditorías, sin score ni métricas inventadas.

#### Scenario: Sin hallazgos con incertidumbre
- **WHEN** no hay hallazgos pero hay UNKNOWN o ERROR
- **THEN** se indica que no hay hallazgos confirmados y la cobertura es incompleta sin declarar la cuenta segura.

#### Scenario: Errores HTTP
- **WHEN** se simulan 400, 401, 403, 404, 429, 503, timeout y error sin cuerpo v1
- **THEN** se ofrece la acción segura específica y un mensaje legible sin datos privados. Ante 503 o timeout de creación se ofrece consultar historial antes de repetir.

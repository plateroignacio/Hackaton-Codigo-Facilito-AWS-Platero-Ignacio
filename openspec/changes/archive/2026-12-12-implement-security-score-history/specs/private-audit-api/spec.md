# Spec Delta

## ADDED Requirements

### Requirement: Consulta de compatibilidad de auditorías
El backend MUST aceptar GET /v1/scans/{id}/compatibility?baselineId=... con scans:read y dos identificadores distintos, sin aceptar propietario, cuenta ni rol del cliente.

#### Scenario: Par propio
- **WHEN** ambas auditorías pertenecen al solicitante
- **THEN** se devuelve 200 con los dos IDs y estado COMPATIBLE, INCOMPATIBLE o UNVERIFIED sin revelar el marcador interno.

#### Scenario: Acceso ajeno
- **WHEN** falta identidad, falta scope o uno de los resultados no existe en la partición propia
- **THEN** se devuelve respectivamente 401, 403 o 404 indistinguible de ausencia. No se lee otra partición.

#### Scenario: Contrato estricto
- **WHEN** se envía un parámetro extra, repetido o un ID vacío
- **THEN** se responde 400. Los cuatro contratos previos siguen pasando sus pruebas sin cambios de forma.

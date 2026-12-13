# private-audit-api Specification

## Purpose

Exponer al futuro dashboard las auditorías autorizadas a través de las cuatro operaciones ya definidas en v1.

## Requirements

### Requirement: Identidad y autorización por ruta
La API MUST exigir identidad de acceso validada, propietario derivado de sub y scope exacto de la operación antes de iniciar trabajo privado.

#### Scenario: Sesión inválida
- **WHEN** falta el contexto confiable, el token venció, es de identidad o proviene de otro emisor o cliente
- **THEN** la respuesta es 401 y no hay consultas, persistencia ni ejecución del motor.

#### Scenario: Scopes independientes
- **WHEN** una identidad válida con scans:read intenta crear una auditoría o analizar un hallazgo
- **THEN** recibe 403 sin efectos. Una coincidencia parcial del nombre de scope tampoco autoriza.

#### Scenario: Demo pública
- **WHEN** se realiza la regresión de los paquetes de demo y se prueba una petición anónima directa
- **THEN** la demo no incorpora el cliente privado ni solicita auditorías y la petición directa devuelve 401.

### Requirement: Operaciones y validación v1
La aplicación MUST validar solicitudes y respuestas según contracts/openapi.json y sus scopes. Los hallazgos se consultan dentro de Scan.

#### Scenario: Creación
- **WHEN** POST /v1/scans recibe {} y scans:write con un resultado representable confirmado en almacenamiento
- **THEN** responde 201 y un Scan válido con identificador único, fecha UTC, alcance y versiones.

#### Scenario: Listado y detalle
- **WHEN** el propietario usa scans:read en GET /v1/scans y GET /v1/scans/{id}
- **THEN** obtiene 200 con Page y 200 con Scan respectivamente. Los hallazgos están en controls[].findings[].

#### Scenario: Análisis local autorizado
- **WHEN** POST /v1/scans/{id}/analysis recibe analysis:write y un findingId perteneciente a esa auditoría propia
- **THEN** devuelve 200 con explanation y source LOCAL sin inferencia externa, cambios de veredicto ni escrituras.

#### Scenario: Solicitud inválida
- **WHEN** se envía JSON malformado, campos extra, propietario, cuenta, rol, query no declarada, cursor duplicado o falta findingId
- **THEN** devuelve 400 antes de consultar el motor o persistir.

#### Scenario: Objeto ajeno
- **WHEN** se solicita una auditoría ajena, un ID inexistente o un hallazgo que no pertenece al Scan autorizado
- **THEN** devuelve el mismo 404 sin indicar la existencia del objeto ni ejecutar análisis.

### Requirement: Errores y registros mínimos
Cada error emitido por la aplicación MUST validar como Error v1 con code, message seguro y requestId. Los registros MUST permitir correlación sin exponer datos de usuario.

#### Scenario: Cuota
- **WHEN** la cuota local inyectada indica exceso de solicitudes
- **THEN** devuelve 429 sin invocar la operación limitada.

#### Scenario: Salida inválida
- **WHEN** el repositorio devuelve un Scan incompatible o falla una dependencia esencial
- **THEN** responde 503 sin devolver datos parciales malformados ni detalles internos.

#### Scenario: Privacidad
- **WHEN** una prueba inyecta marcadores privados en cuerpo, token, cursor y excepción
- **THEN** se registra un evento JSON con ruta plantilla, estado, duración, código y requestId sin marcadores, sub, identificadores reales ni trazas crudas.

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

### Requirement: Explicación asistida opcional
POST /v1/scans/{id}/assistant MUST exigir analysis:write y AnalysisInput con solo findingId, verificar propiedad antes de inferir y devolver Analysis con source LOCAL o BEDROCK sin modificar el análisis local existente.

#### Scenario: Hallazgo autorizado
- **WHEN** el hallazgo pertenece al Scan propio y hay permiso
- **THEN** se responde 200 con explicación y origen veraz, sin escrituras ni cambios de score.

#### Scenario: Entrada no permitida
- **WHEN** falta identidad, scope, auditoría propia o hallazgo en la auditoría
- **THEN** se responde respectivamente 401, 403, 404 o 404 sin invocar al proveedor. Los campos extra producen 400.

#### Scenario: Límite de consumo
- **WHEN** se agota la cuota del propietario
- **THEN** la petición recibe 429 antes de inferencia y sin filtrar identificadores en logs.

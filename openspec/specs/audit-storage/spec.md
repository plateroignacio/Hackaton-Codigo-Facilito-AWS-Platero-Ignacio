# audit-storage Specification

## Purpose

Mantener resultados v1 privados, inmutables y consultables con las mismas garantías en memoria y en DynamoDB.

## Requirements

### Requirement: Creación condicional e integridad
El repositorio MUST crear un resultado inmutable por propietario e ID, sin sobrescribir resultados ni truncar evidencia.

#### Scenario: Colisión
- **WHEN** dos creaciones intentan escribir contenidos distintos con la misma clave
- **THEN** la segunda se rechaza, se conserva el primer contenido y no se comunica éxito para el segundo.

#### Scenario: Exceso de tamaño
- **WHEN** el ítem serializado supera el límite preventivo del diseño
- **THEN** se devuelve 503 antes de escribir, sin recortar hallazgos.

### Requirement: Consultas por propietario
El repositorio MUST exigir propietario en creación, listado y detalle. Nunca debe recorrer resultados de otros propietarios para filtrarlos en la aplicación.

#### Scenario: Dos usuarios
- **WHEN** se almacenan dos auditorías con el mismo identificador bajo propietarios distintos
- **THEN** cada usuario recibe únicamente su copia. La ausencia en la partición propia devuelve 404 aunque exista en otra.

#### Scenario: Paridad local
- **WHEN** se ejecutan las mismas pruebas contra memoria y el adaptador DynamoDB simulado
- **THEN** coinciden los datos observables, la semántica de creación y el tratamiento de ausencias.

### Requirement: Paginación privada
El listado MUST devolver Page con cursor opaco protegido y acotado al propietario, sin exponer claves internas.

#### Scenario: Dos páginas
- **WHEN** un inventario estable excede la primera página
- **THEN** la siguiente petición recupera los restantes sin duplicados ni omisiones y termina con nextCursor nulo.

#### Scenario: Cursor inválido
- **WHEN** el cursor se altera, vence o corresponde a otro propietario
- **THEN** la petición recibe 400 sin consultar la partición ajena.

### Requirement: Continuidad de referencias privada
El repositorio MUST conservar junto al Scan nuevo un marcador interno de continuidad si hay contexto fiable, dentro de la misma escritura condicional y del límite total del ítem.

#### Scenario: Registro anterior
- **WHEN** un registro carece del marcador
- **THEN** sigue siendo legible como Scan v1, sin migración implícita y sin certificar continuidad.

#### Scenario: Rotación o destino diferente
- **WHEN** se cambia la clave o el destino manteniendo el propietario
- **THEN** los marcadores difieren y no se permite inferir resoluciones. No se devuelve el marcador en Page, Scan ni logs.

#### Scenario: Coste acotado
- **WHEN** se lista una página y se valida un par con dobles de DynamoDB
- **THEN** se usa una Query por página bajo la partición propia y hasta dos lecturas por par, sin Scan de tabla, índice nuevo ni escrituras de comparación.

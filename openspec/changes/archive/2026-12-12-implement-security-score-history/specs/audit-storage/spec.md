# Spec Delta

## ADDED Requirements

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

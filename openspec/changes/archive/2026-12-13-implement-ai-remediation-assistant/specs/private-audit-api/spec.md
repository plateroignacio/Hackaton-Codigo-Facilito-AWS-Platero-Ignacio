# Spec Delta

## ADDED Requirements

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

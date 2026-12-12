# audit-contracts Specification

## Purpose

Permitir al cliente y al motor interpretar resultados parciales sin atribuir seguridad falsa.

## Requirements

### Requirement: Resultados versionados
Cada resultado MUST incluir versión, alcance, identificador, fecha UTC, estado, cobertura, puntuación y controles identificables.

#### Scenario: Respuesta válida
- **WHEN** se valida una auditoría completa v1 con las seis reglas únicas NUV-001 a NUV-006
- **THEN** el consumidor acepta el resultado y conserva los identificadores.

#### Scenario: Versión desconocida
- **WHEN** se recibe una versión mayor no admitida
- **THEN** el consumidor indica incompatibilidad y no calcula ni compara resultados.

### Requirement: Evidencia incompleta
El contrato MUST distinguir PASS, FAIL, UNKNOWN, ERROR y NOT_APPLICABLE. Solo se admite PASS con evidencia suficiente.

#### Scenario: Permiso denegado
- **WHEN** un control aplicable no puede leerse y los demás se completan
- **THEN** ese control queda UNKNOWN, la auditoría PARTIAL, la cobertura inferior a 100 y la puntuación provisional.

#### Scenario: Fallo total
- **WHEN** todos los controles fallan por errores técnicos
- **THEN** cada control queda ERROR, cobertura cero, estado FAILED y puntuación nula.

#### Scenario: Comparación incompleta
- **WHEN** un FAIL anterior solo tiene evidencia UNKNOWN o ERROR en la segunda lectura
- **THEN** la comparación devuelve UNVERIFIED y nunca RESOLVED.

### Requirement: Análisis opcional
El análisis MUST mantener intactos el veredicto, el score y la cobertura.

#### Scenario: Modelo indisponible
- **WHEN** el proveedor de IA no responde
- **THEN** se muestra una explicación local identificada como tal y se conserva la auditoría.

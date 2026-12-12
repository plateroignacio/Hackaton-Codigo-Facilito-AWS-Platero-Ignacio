# audit-execution Specification

## Purpose

Convertir el resultado del motor privado en un Scan válido dentro del presupuesto temporal de una solicitud.

## Requirements

### Requirement: Ejecución síncrona acotada
La creación MUST respetar el menor plazo restante del request y Lambda, reservar margen para guardar y responder y evitar trabajo en segundo plano.

#### Scenario: Sin margen
- **WHEN** el reloj simulado indica que se agotó el presupuesto antes de ejecutar o escribir
- **THEN** devuelve 503 sin iniciar la etapa siguiente ni anunciar una auditoría creada.

#### Scenario: Finalización a tiempo
- **WHEN** el motor entrega seis controles y queda tiempo para validar y guardar
- **THEN** se hace una sola creación lógica, 201 tras confirmación, sin 202 ni tarea pendiente.

#### Scenario: Escritura incierta
- **WHEN** la escritura no puede confirmarse a tiempo
- **THEN** no se devuelve 201 ni se reintenta con un identificador diferente. El cliente puede consultar su historial.

### Requirement: Composición reproducible de Scan v1
El ensamblador MUST conservar los seis controles de C-02 y aplicar una política versionada de score y cobertura aprobada. UNKNOWN y ERROR no aportan puntos. NOT_APPLICABLE justificado se excluye del denominador.

#### Scenario: Resultado completo
- **WHEN** solo NUV-001 falla y los otros cinco controles pasan con los pesos propuestos
- **THEN** se obtiene COMPLETE, score 80, coverage 100 y provisional falso.

#### Scenario: Parcial representable
- **WHEN** NUV-001 es UNKNOWN y los demás son PASS
- **THEN** se obtiene PARTIAL, score 80, coverage 80 y provisional verdadero. Si hay margen se guarda y responde 201.

#### Scenario: Sin controles evaluables
- **WHEN** las seis lecturas producen ERROR antes del límite y queda margen para confirmar persistencia
- **THEN** el Scan es FAILED con score nulo, coverage 0 y provisional verdadero.

#### Scenario: No aplicable
- **WHEN** solo NUV-005 es NOT_APPLICABLE y los demás pasan
- **THEN** score y coverage son 100. Para el fixture contractual de seis no aplicables ambos son nulos.

### Requirement: Protección de inventario incompleto
El backend MUST pasar por Result.for_scan() y rechazar la publicación de un FAIL parcial que el contrato no represente.

#### Scenario: Pérdida de página tras un hallazgo
- **WHEN** C-02 entrega FAIL con PARTIAL_INVENTORY y los demás controles pasan
- **THEN** se conserva el diagnóstico dentro de la ejecución, se responde 503 y no se persiste ni se presenta un Scan completo.

#### Scenario: Resultado mal formado
- **WHEN** falta una regla, hay duplicados o la evidencia de PASS está ausente
- **THEN** la respuesta es 503 sin escribir datos inválidos.

# audit-collection Specification

## Purpose

Obtener evidencia de una cuenta y una región sin alterar el inventario ni depender de servicios reales en pruebas.

## Requirements

### Requirement: Frontera de lectura
El motor MUST aceptar sesión temporal o rol de ejecución resuelto por el proveedor de credenciales, usar solo operaciones documentadas y mantener la demo sin acceso al motor.

#### Scenario: Sesión temporal
- **WHEN** se inyecta una sesión de prueba con token y región permitida
- **THEN** se consultan únicamente las lecturas previstas por los stubs, sin pedir claves ni asumir otro rol.

#### Scenario: Modo demo
- **WHEN** se solicita una demostración
- **THEN** se usan exclusivamente datos ficticios y no se crea ningún cliente AWS.

#### Scenario: Credencial vencida
- **WHEN** la sesión no se puede renovar
- **THEN** las lecturas afectadas quedan UNKNOWN con motivo de autenticación, sin imprimir secretos ni sustituir resultados por fixtures.

### Requirement: Inventario paginado
Cada recolector MUST recorrer páginas completas, conservar evidencia confirmada y distinguir fin de inventario de pérdida de cobertura.

#### Scenario: Segunda página
- **WHEN** la primera página no contiene riesgos y hay un incumplimiento en la segunda
- **THEN** se incluye el recurso de la segunda página una sola vez.

#### Scenario: Página denegada
- **WHEN** existe un FAIL confirmado y se deniega una página posterior
- **THEN** se conserva FAIL con hallazgos y motivo de inventario parcial, se marca incompletitud interna y se impide declarar cobertura completa.

#### Scenario: Cursor inválido
- **WHEN** la API repite un cursor o indica truncamiento sin continuación
- **THEN** se detiene el bucle con ERROR de paginación si no existe incumplimiento probado.

### Requirement: Recuperación acotada
Las lecturas MUST limitar los intentos transitorios a tres en total por petición y aislar fallos entre controles.

#### Scenario: Throttling recuperable
- **WHEN** dos respuestas de limitación preceden a una válida
- **THEN** se evalúa la respuesta del tercer intento sin duplicar hallazgos.

#### Scenario: Agotamiento
- **WHEN** los tres intentos fallan por limitación o indisponibilidad
- **THEN** el control sin fallo probado devuelve ERROR, no hay cuarto intento y se evalúan las demás reglas.

#### Scenario: Acceso insuficiente
- **WHEN** una lectura imprescindible responde AccessDenied
- **THEN** sin incumplimiento confirmado se devuelve UNKNOWN, sin repetir esa petición ni inferir ausencia de recursos.

### Requirement: Salida determinista y extensible
El motor MUST devolver exactamente seis Control v1 ordenados y únicos en el perfil MVP. El dominio MUST poder evaluar una regla adicional en un perfil de prueba sin cambiar el orquestador ni publicar un séptimo ID en v1.

#### Scenario: Estabilidad
- **WHEN** se repite la auditoría cambiando el orden de páginas con la misma evidencia y contexto
- **THEN** coinciden estados, severidades, referencias y orden de hallazgos. Los seis controles pasan el esquema de C-01.

#### Scenario: Identificador repetido
- **WHEN** se registran dos reglas con el mismo identificador
- **THEN** se rechaza el registro antes de iniciar lecturas.

#### Scenario: Regla de prueba
- **WHEN** se agrega una séptima regla al perfil experimental
- **THEN** el orquestador la ejecuta con entradas simuladas y el perfil v1 permanece intacto.

### Requirement: Evidencia y recomendaciones
Cada FAIL MUST identificar el recurso de forma opaca, conservar ubicación regional o global y hechos permitidos, severidad y remediationId con recomendación manual y criterio de relectura. PASS exige evidencia y ningún estado distinto de FAIL lleva hallazgos.

#### Scenario: Salida segura
- **WHEN** una respuesta contiene un ARN, una política, un nombre privado y un token ficticios
- **THEN** ninguno aparece en resultados, errores, logs ni recomendaciones. El hallazgo permite resolver una recomendación sin ejecutar cambios.

#### Scenario: Fallo general
- **WHEN** las seis reglas fallan técnicamente
- **THEN** se entregan seis ERROR, compatibles con un Scan FAILED de score nulo y cobertura cero en la prueba contractual.

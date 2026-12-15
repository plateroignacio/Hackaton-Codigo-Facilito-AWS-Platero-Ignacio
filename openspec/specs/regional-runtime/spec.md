# regional-runtime Specification

## Purpose

Conservar la integridad de las auditorías y limitar el consumo en todas las instancias del servicio privado.

## Requirements

### Requirement: Aislamiento de responsabilidades
El servicio MUST separar permisos de inventario, consulta e inferencia y proteger datos y claves durante todo su ciclo de vida.

#### Scenario: Privilegios cruzados
- **WHEN** se evalúan los roles de ejecución
- **THEN** ninguno puede mutar recursos auditados, la auditoría no puede invocar modelos y el asistente no puede recorrer inventarios ni escribir resultados.

#### Scenario: Historial persistente
- **WHEN** se consulta tras cambiar de instancia o destino
- **THEN** el resultado sigue siendo propio e inmutable y la pérdida de continuidad impide declarar una resolución.

#### Scenario: Diagnóstico privado
- **WHEN** se inspeccionan trazas con marcadores sintéticos
- **THEN** solo quedan métricas y campos permitidos, sin identificadores de negocio ni contenido privado, con retención máxima de siete días para los logs de la aplicación.

### Requirement: Admisión distribuida
Las operaciones costosas MUST consumir cuota atómica compartida y respetar topes globales, temporales y por propietario.

#### Scenario: Última plaza
- **WHEN** dos instancias compiten por una sola plaza
- **THEN** a lo sumo una ejecuta la operación y el exceso recibe 429 antes de consumir el proveedor.

#### Scenario: Fallo de control
- **WHEN** no se puede determinar el presupuesto de consumo
- **THEN** no se inicia auditoría ni inferencia y se indica indisponibilidad sin reintento automático.

#### Scenario: Modelo incompatible
- **WHEN** el modelo requiere perfil multirregional, está apagado o falla su respuesta
- **THEN** no se deriva trabajo a otra región y se conserva la explicación LOCAL sin modificar evidencia.

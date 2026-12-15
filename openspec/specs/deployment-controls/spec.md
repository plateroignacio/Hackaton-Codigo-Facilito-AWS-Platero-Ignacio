# deployment-controls Specification

## Purpose

Separar la validación local de los permisos y del control de costos para aprovisionar.

## Requirements

### Requirement: Autorización previa
El aprovisionamiento MUST requerir presupuesto y alerta comprobados, plan revisado y autorización explícita para la cuenta y región previstas.

#### Scenario: Respuesta vacía
- **WHEN** la consulta de presupuestos no permite verificar una alerta con destinatario
- **THEN** se bloquea el aprovisionamiento y se permite el desarrollo local.

#### Scenario: Aprobación ausente
- **WHEN** existe alerta pero falta autorización para el plan vigente
- **THEN** no se ejecuta ningún cambio AWS.

#### Scenario: Revisión completa
- **WHEN** se documentan alerta, destinatario verificado, límites, costo previsto y aprobación del plan vigente
- **THEN** solo ese plan queda habilitado para ejecución manual.

### Requirement: Consumo acotado
El servicio MUST limitar concurrencia, frecuencia y tamaño de inferencia antes de invocar proveedores.

#### Scenario: Cuota agotada
- **WHEN** una solicitud supera la cuota de análisis configurada
- **THEN** se devuelve 429 sin invocar el modelo.

### Requirement: Entrega reproducible y reversible
Cada entrega MUST relacionar versiones, artefactos, estado protegido, costes y aprobación de un plan concreto antes de habilitar cambios.

#### Scenario: Validación sin identidad
- **WHEN** CI comprueba un cambio
- **THEN** contratos, tests, builds, detección de secretos, OpenSpec y validación Terraform funcionan sin sesiones AWS ni publicación.

#### Scenario: Plan no vigente
- **WHEN** cambia el estado, hash del paquete, plan, cuenta o región o falta verificar la alerta
- **THEN** se detiene la entrega y se exige nueva revisión.

#### Scenario: Regresión de servicio
- **WHEN** se pierde aislamiento, crecen errores o se supera un umbral aprobado
- **THEN** se contiene el tráfico, se puede recuperar la versión conocida sin destruir historial y se exige verificarla antes de reabrir.

### Requirement: Entrega verificable de la hackathon
La entrega MUST distinguir la demo sintética de las pruebas privadas y vincular el código, la arquitectura y las limitaciones conocidas sin exponer datos de auditoría.

#### Scenario: Revisión del jurado
- **WHEN** se consulta el README público
- **THEN** hay un enlace a la demo sin autenticación, instrucciones de recorrido y una referencia a la evidencia saneada.

#### Scenario: Preparación del envío
- **WHEN** se prepara el formulario
- **THEN** el material incluye descripción, guion inferior a cinco minutos y una lista que diferencia lo comprobado de la grabación y el envío manuales.

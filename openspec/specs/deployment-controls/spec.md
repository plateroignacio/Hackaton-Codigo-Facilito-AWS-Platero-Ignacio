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

# Spec Delta

## ADDED Requirements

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

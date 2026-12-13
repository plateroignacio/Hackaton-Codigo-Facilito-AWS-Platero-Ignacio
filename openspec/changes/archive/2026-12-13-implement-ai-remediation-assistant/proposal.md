# Proposal

## Why

Un hallazgo requiere contexto de riesgo, pasos revisables y una forma de comprobarlos. El análisis local actual combina dos frases y la demo solo ilustra algunos controles. La generación libre podría filtrar evidencia o inventar cambios peligrosos.

## What Changes

- Integrar un asistente en el detalle de C-04 y C-05 con guías en inglés para los seis controles, fuente explícita, ejemplos inertes y advertencias.
- Ofrecer bajo demanda una explicación estructurada mediante Amazon Bedrock o una alternativa local. El modelo solo compone una explicación con cláusulas permitidas por regla. Nunca redacta comandos ni recibe evidencia.
- Preservar el análisis v1 local y los contratos de auditoría, sin cambiar score, cobertura o datos históricos.

## Capabilities

### New Capabilities

- `remediation-assistant`: guía contextual, seguridad de inferencia, alternativa local y presentación accesible.

### Modified Capabilities

- `private-audit-api`: nueva operación opcional para solicitar la explicación asistida de un hallazgo propio.

## Impact

Adaptador Python, contratos y pruebas, interfaz privada y demo local. Sin IAM, infraestructura, credenciales nuevas, acceso a AWS, invocaciones reales, chatbot abierto ni ejecución de remediaciones.

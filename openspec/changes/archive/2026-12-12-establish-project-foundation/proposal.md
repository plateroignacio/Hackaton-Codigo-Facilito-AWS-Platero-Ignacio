# Proposal

## Why

NUVARKIS necesita demostrar una auditoría AWS real sin abrir la cuenta privada a visitantes ni convertir una lectura fallida en una garantía de seguridad. Acordar ahora los contratos permite desarrollar y probar localmente mientras se resuelven permisos y costos.

## What Changes

- Establecer un monorepo reproducible con controles locales y de integración continua.
- Separar la demo sintética del cliente autenticado y acotar la autoridad de cada servicio.
- Fijar contratos iniciales de auditoría, historial, análisis y recomendaciones.
- Separar la preparación local de la autorización para aprovisionar en AWS.

## Capabilities

### New Capabilities

- `development-workflow`: compilación y pruebas reproducibles sin cuenta AWS.
- `audit-contracts`: intercambio versionado de resultados y errores.
- `access-boundaries`: aislamiento público, propiedad de auditorías y permisos por función.
- `deployment-controls`: condiciones de despliegue y límites de consumo.

### Modified Capabilities

## Impact

C-01 define las bases locales y criterios para C-02 a C-10. Su futura implementación se limita al esqueleto, documentación, contratos y pruebas con datos sintéticos. Las pantallas, llamadas AWS, políticas ejecutables, recursos y publicación quedan para cambios posteriores. OpenSpec conserva la autoridad sobre los requisitos. No existen contratos previos que migrar.

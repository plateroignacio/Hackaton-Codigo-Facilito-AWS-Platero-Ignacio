# Proposal

## Why

El jurado necesita una URL que funcione sin cuenta ni costes de inferencia. La demostración privada requiere identidad verificable, evidencia persistente y límites económicos antes de exponer las seis operaciones v1. Hoy los builds y el motor se prueban localmente. El diagnóstico del 13 de diciembre detectó cero presupuestos y solo diez ejecuciones concurrentes regionales de Lambda.

## What Changes

- Proponer publicación manual del build sintético en Amplify Hosting y una entrada HTTPS privada independiente con CloudFront, S3, Cognito y HTTP API.
- Separar auditoría, consulta y explicación asistida en funciones de mínimo privilegio. Conservar los contratos, el alcance regional, el historial y la alternativa LOCAL.
- Definir estado remoto, artefactos inmutables, límites distribuidos, observabilidad, alerta inicial de 5 USD y recuperación por versiones.
- Ampliar CI local y en GitHub sin acceso AWS. Someter cada cambio cloud a aprobación posterior y pruebas explícitamente autorizadas.

## Capabilities

### New Capabilities

- `hosted-access` — experiencia pública aislada y acceso privado autenticado por el mismo origen.
- `regional-runtime` — ejecución regional separada, control de consumo compartido y protección de datos.

### Modified Capabilities

- `deployment-controls` — añadir trazabilidad de entregas, comprobaciones sin credenciales y reversión verificable.

## Impact

Afectará a infrastructure/terraform, empaquetado Python, integración privada de sesión, adaptadores de cuota y CI. Sin cambios de forma en OpenAPI. Esta etapa entrega exclusivamente planificación. No habilita recursos, usuarios, IAM, auditorías, inferencia, publicación, pagos ni despliegue continuo.

[Diseño y diagnóstico](design.md) · [Costes](costes.md) · [Permisos](iam.md) · [Operación y pruebas](operacion.md) · [Tareas](tasks.md)

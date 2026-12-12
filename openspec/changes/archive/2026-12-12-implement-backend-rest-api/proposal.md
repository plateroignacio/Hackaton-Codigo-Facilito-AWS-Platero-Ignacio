# Proposal

## Why

El motor de C-02 produce seis controles, pero el dashboard necesita una auditoría privada persistida que pueda consultar por ID. Publicar resultados sin comprobar su propietario, su cobertura y el tiempo disponible podría exponer datos o comunicar una seguridad falsa.

## What Changes

- Proponer una API REST v1 mediante eventos HTTP API 2.0 de API Gateway y handlers Python compatibles con Lambda. Reutilizar los cuatro contratos y scopes de C-01.
- Orquestar C-02 con plazo acotado. Persistir solo resultados válidos y devolver 201 tras confirmación. No añadir estados en cola, rutas, campos ni servicios.
- Definir una interfaz de almacenamiento por propietario con implementaciones en memoria y DynamoDB, consultas paginadas y creación condicional.
- Definir validación de identidad Cognito, datos de entrada y salida, errores uniformes y registros mínimos para CloudWatch.
- Someter a aprobación la política numérica mínima necesaria para formar Scan v1. Separarla del motor y de la capa HTTP. Conservar Result.for_scan() como barrera ante inventarios parciales no representables.

## Capabilities

### New Capabilities

- `private-audit-api`: acceso HTTP autenticado, operaciones v1, consultas de hallazgos y errores seguros.
- `audit-execution`: composición de controles, plazos, resultados parciales y límites de publicación.
- `audit-storage`: persistencia inmutable y paginación aislada por propietario.

### Modified Capabilities

## Impact

Depende de access-boundaries, audit-contracts, audit-collection, aws-security-rules, development-workflow y deployment-controls. Conserva OpenAPI y las especificaciones vigentes. Los nuevos deltas precisan el comportamiento de backend. El código futuro afectará backend, pruebas y documentación. Sin cambios de frontend, infraestructura, IAM, pools de usuarios, recursos DynamoDB, integración real con Bedrock ni ejecución de auditorías AWS. La validación propuesta será local y sin red.

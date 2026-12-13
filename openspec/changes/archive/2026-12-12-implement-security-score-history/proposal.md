# Proposal

## Why

C-04 permite revisar un resultado a la vez. Para evaluar progreso, un auditor necesita distinguir mejoras observadas de pérdidas de visibilidad. Una disminución de hallazgos después de perder permisos puede producir una conclusión falsa.

## What Changes

- Añadir Security History en inglés al dashboard, con serie temporal, evolución por severidad, selección de dos auditorías y navegación a la evidencia original.
- Reutilizar los resultados inmutables de weighted-v1. Separar el cambio de puntuación de la clasificación de hallazgos.
- Comprobar el alcance y la continuidad de referencias antes de comparar. Mostrar los casos no verificables y los cambios de severidad explícitamente.
- Paginar a demanda y mantener la demo exclusivamente sintética. Incorporar una comprobación privada de compatibilidad para evitar comparar tras una rotación de referencias o un cambio de destino.

## Capabilities

### New Capabilities

- `security-history`: exploración paginada, tendencia accesible y comparación integrada en C-04.
- `audit-comparison`: compatibilidad, emparejamiento determinista y tratamiento de incertidumbre.

### Modified Capabilities

- `private-audit-api`: operación adicional de lectura autorizada para comprobar la compatibilidad de un par sin exponer identidad o claves.
- `audit-storage`: metadato privado de continuidad junto a nuevos resultados, sin alterar los Scan v1 ni reescribir registros históricos.

## Impact

Frontend, adaptador privado, OpenAPI aditivo, aplicación y repositorio DynamoDB con dobles locales. Las cuatro operaciones originales y sus cuerpos permanecen estables. La ampliación propuesta requiere revisión antes de Apply. Sin despliegue, cambios IAM, sesiones reales, credenciales nuevas, escrituras en AWS, inferencia, remediación ni recálculo de scores. No se introduce un índice ni una tabla de histórico adicional.

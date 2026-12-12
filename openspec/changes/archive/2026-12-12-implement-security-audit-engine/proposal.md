# Proposal

## Why

NUVARKIS necesita evaluar seis configuraciones de AWS con evidencia reproducible, incluso cuando el inventario sea parcial. Un resultado seguro sin lecturas suficientes sería engañoso.

## What Changes

- C-02 reúne el motor y las seis reglas que el roadmap inicial repartía entre dominio y escáner. Evitar duplicarlas en otro cambio.
- Proponer recolectores Boto3 de solo lectura, evaluadores puros y una salida compatible con Control v1, verificados sin red mediante Pytest y Botocore Stubber.
- Documentar permisos mínimos por operación, evidencia reducida y pasos manuales para comprobar una corrección.
- Conservar UNKNOWN para evidencia insuficiente según C-01. Entregar controles al futuro ensamblador de Scan. Pesos, puntuación y cobertura numérica quedan para una decisión independiente antes de integrar la API.

## Capabilities

### New Capabilities

- `audit-collection`: obtención acotada, paginada y aislada de observaciones AWS.
- `aws-security-rules`: evaluación determinista de NUV-001 a NUV-006 y orientación de remediación.

### Modified Capabilities

## Impact

Afectará a backend/src/nuvarkis, backend/tests, dependencias Python y documentación de permisos. Se reutilizan audit-contracts, access-boundaries, development-workflow y deployment-controls sin modificar sus requisitos. No cambia el contrato público ni se incorporan endpoints, interfaz, persistencia, IA, políticas desplegables, recursos, remediaciones ejecutables o llamadas reales durante la verificación.

# Motor de auditoría · C-02

El motor privado de Python entrega controles de contrato v1. No tiene interfaz pública, persistencia ni cálculo de puntuación. La demo se compila de forma independiente y no llama al motor.

## Pruebas sin AWS

Desde backend con Python 3.14 y las dependencias ya sincronizadas, ejecutar `uv run --offline --frozen pytest -q`. El entorno de pruebas usa credenciales sintéticas, Botocore Stubber, comprobación de respuestas pendientes y bloqueo de DNS, conexión de sockets y transporte HTTP de Botocore. El modo offline de uv solo afecta al gestor de dependencias. No se necesitan perfiles reales.

## Componentes

- application/audit.py recibe desde una capa de confianza una sesión Boto3, un propietario validado, us-east-2 y una clave independiente de al menos 32 bytes. Admite credenciales temporales o del rol del proceso. No aceptar estos parámetros desde el navegador. No habilitar logs de depuración del SDK.
- adapters/reader.py limita operaciones, clientes y paginación. adapters/collectors.py reduce respuestas y conserva cada identificador original solo durante la lectura.
- domain/rules.py evalúa observaciones y contiene el catálogo RECOMMENDATIONS. Cada remediationId identifica texto con una acción manual y una comprobación posterior. No existe una función que lo ejecute.
- Para añadir una regla, registrar en un perfil de prueba un descriptor Rule con ID único, tipo, severidad, recolector, evaluador y versión. Añadir recomendación, lecturas revisadas y casos Pytest con respuestas simuladas. Antes de ampliar el perfil MVP, acordar el cambio contractual en OpenSpec. v1 permite únicamente los seis identificadores originales.

Las referencias HMAC incluyen propietario, tipo, ubicación y recurso. La clave debe ser estable, privada, ajena a las credenciales AWS y proporcionada por la capa de confianza. Cambiarla rompe la continuidad histórica. Su provisión y custodia en producción requieren revisión posterior.

## Lecturas mínimas y límites

Matriz de acciones que usa el motor. No concede permisos. Antes de un despliegue, revisar las condiciones y los recursos permitidos para cada operación. Las lecturas globales de inventario requieren alcance de listado. Restringir los detalles por ARN donde corresponda y las operaciones regionales por región, contemplando HomeRegion en CloudTrail.

| Control | IAM | Evidencia y limitación |
|---|---|---|
| NUV-001 HIGH | s3:ListAllMyBuckets, s3:GetBucketPolicyStatus, s3:GetBucketAcl | Buckets generales de la región. Publicidad potencial por política o ACL efectiva. Sin objetos, access points ni prueba de accesibilidad real. |
| NUV-002 HIGH | ec2:DescribeSecurityGroups | Ingreso mundial IPv4 o IPv6 por TCP 22/3389, incluido protocolo -1. No analiza CIDR combinados, rutas, interfaces ni conectividad. |
| NUV-003 HIGH | iam:ListUsers, iam:GetLoginProfile, iam:ListMFADevices | Usuarios IAM globales con consola. Un dispositivo asignado no demuestra uso por sesión. Excluye root, federación y usuarios sin consola confirmados. |
| NUV-004 CRITICAL | iam:GetAccountAuthorizationDetails | Lectura global sensible. Considera Allow incondicional con comodines globales en la misma sentencia de políticas en línea o adjuntas vigentes. Detecta concesiones potenciales, sin simular permisos efectivos, SCP, límites, confianza, sesión, políticas de recurso o precedencia de Deny. |
| NUV-005 MEDIUM | ec2:DescribeVolumes | Atributo Encrypted de cada volumen regional. No evalúa claves, snapshots ni la configuración predeterminada. |
| NUV-006 HIGH | cloudtrail:DescribeTrails, cloudtrail:GetTrailStatus | Un trail regional o multirregional aplicable con IsLogging verdadero basta. Consulta el estado en la región de origen. No verifica entrega, integridad o selectores. |

## Lecturas parciales

Se recorren ContinuationToken, NextToken y Marker con IsTruncated. Un ciclo o truncamiento inválido produce PAGINATION. En errores transitorios, 429, 5xx o timeout, hasta tres intentos totales por petición con espera exponencial aleatoria. El SDK se configura con un intento por llamada. El plazo compartido por defecto es de 30 segundos. Se comprueba antes y después de la llamada y antes de esperar. No cancela una petición en vuelo. Hay límites de conexión y lectura independientes.

Una denegación o evidencia ambigua queda UNKNOWN. Un fallo técnico produce ERROR. Un inventario confirmado sin sujetos queda NOT_APPLICABLE, salvo CloudTrail, donde la ausencia es FAIL. Cuando se demuestra incumplimiento y la lectura queda incompleta, se conserva FAIL con PARTIAL_INVENTORY. El diagnóstico Result.incomplete se mantiene fuera del esquema v1. Usar Result.for_scan() en la integración. Rechaza el perfil experimental y los FAIL parciales para impedir que se comunique cobertura falsa. Resolver su representación antes de integrar la API.

## Ejemplo sintético

La prueba test_independent_correction reproduce seis configuraciones inseguras y después seis corregidas mediante stubs. Ejemplo de resumen del segundo control en la primera lectura, con identificadores opacos omitidos para facilitar la lectura.

| Regla | Estado | Severidad | Evidencia | Relectura |
|---|---|---|---|---|
| NUV-002 | FAIL | HIGH | us-east-2 · TCP 22 · origen mundial IPv4 | PASS sin ingreso mundial administrativo |

La segunda lectura solo cambia los datos simulados. No hubo acciones de remediación ni acceso a servicios reales.

## Verificación local del 12 de diciembre de 2026

- Python 3.14.7 con Boto3 y Botocore 1.44.23. Pasaron 114 pruebas de Pytest, incluidos los contratos v1, los esquemas y la matriz de 11 acciones. ListBuckets es la operación correspondiente a s3:ListAllMyBuckets.
- En los cuatro módulos nuevos se observaron 376 de 395 líneas ejecutables con sys.monitoring y trace de Python. Es una medición local de líneas, sin cobertura de ramas.
- Pasaron las 16 pruebas de Vitest, el tipado estricto y las dos compilaciones de C-01. OpenSpec validó cuatro especificaciones y el cambio activo en modo estricto.
- Los stubs verifican las llamadas esperadas. No acreditan permisos efectivos, latencia, completitud de una cuenta real ni despliegue.

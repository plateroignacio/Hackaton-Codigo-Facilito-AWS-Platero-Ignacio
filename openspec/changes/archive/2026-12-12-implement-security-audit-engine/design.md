# Design

## Context

C-01 consolidó [audit-contracts](../../../specs/audit-contracts/spec.md) y [access-boundaries](../../../specs/access-boundaries/spec.md). El contrato [OpenAPI](../../../../contracts/openapi.json) cierra propiedades adicionales. El usuario redefine C-02 como motor. Esta propuesta reemplaza la división anterior entre motor y escáner. No ejecutar un C-03 duplicado.

## Goals / Non-Goals

**Objetivo.** Evaluar una cuenta mediante una sesión autorizada, una región configurada (inicialmente us-east-2) e IAM global. Las pruebas no salen del proceso. La consulta a la región de origen de un trail que cubre el alcance solo verifica ese trail.

**Exclusiones.** Sin despliegue, creación de sesiones desde credenciales del navegador, asunción entre cuentas, UI, escrituras, pruebas de conectividad, inspección de objetos, ejecución de recomendaciones, IA, persistencia ni cálculo de pesos. El futuro ensamblador de Scan debe resolver score y cobertura antes de exponer la API. C-02 entrega Control v1, no inventa un Scan puntuado.

## Decisions

### Flujo y límites

```mermaid
flowchart LR
  D[Demo pública] --> F[Datos ficticios locales]
  A[Aplicación privada] --> O[Orquestador de auditoría]
  O --> R[Registro de seis reglas]
  O --> C[Recolectores Boto3]
  C -->|Lecturas autorizadas| W[AWS]
  C --> N[Observaciones minimizadas]
  N --> E[Evaluadores puros]
  R --> E
  E --> V[Controles v1 y diagnóstico interno]
  T[Pytest con Stubber] -. respuestas sintéticas .-> C
```

En backend/src/nuvarkis, application recibe un contexto de propietario validado, región permitida, sesión inyectada y plazo. adapters crea clientes y normaliza respuestas. domain define registro, observaciones, evaluadores y catálogo de recomendaciones. Un descriptor asocia ID, versión, recolector, evaluador, severidad y remediationId. Rechazar IDs duplicados antes de abrir clientes. Ordenar por ID y referencia estable. Priorizar recorrido secuencial para limitar llamadas y facilitar la reproducción. No incorporar plugins dinámicos ni endpoints.

Usar la cadena de proveedores Boto3 del proceso autorizado, compatible con token temporal y rol de ejecución. No persistir ni imprimir credenciales, no aceptar perfiles, endpoints, roles o regiones arbitrarios del cliente. La demo nunca importa el adaptador. En pruebas se proveen credenciales ficticias en memoria, metadatos desactivados, clientes interceptados con Stubber y bloqueo de transporte real, incluso ante llamadas inesperadas. Sin fallback de datos reales a demo.

### Evidencia y semántica

Mantener identificadores AWS solo en memoria durante la lectura. Inyectar un servicio de referencias opacas estable por propietario, tipo, región e identificador de origen, con doble determinista en pruebas. Para producción proponer HMAC con clave gestionada fuera del repositorio y separada del material AWS, sujeto a revisión de seguridad posterior. Sin referencia segura disponible, abortar la emisión privada. Nunca usar nombres ni ARN como referencia pública.

Mapear a ruleId, status, reasonCode, evidenceSummary y findings. Cada Finding contiene findingId estable por regla, recurso y condición, resourceRef, severity, summary y remediationId. Solo incluir ubicación regional o global, tipo, contadores y hechos permitidos en los resúmenes. Descartar mensajes crudos, nombres, políticas, etiquetas, cuentas, direcciones específicas y tokens. Ejemplo sintético de evidencia permitida para NUV-002, «us-east-2 · TCP 22 · origen mundial IPv6». Ningún campo nuevo en v1.

- Un incumplimiento probado produce FAIL con hallazgos deduplicados. Ante lectura parcial conservarlo con reasonCode PARTIAL_INVENTORY y diagnóstico interno incomplete=true. Un trail activo demuestra por sí solo la condición existencial de NUV-006.
- Sin veredicto concluyente, ERROR por error técnico agotado o paginación rota, luego UNKNOWN por permisos, datos faltantes o ambigüedad. No confundir una colección vacía válida con un atributo necesario ausente.
- NOT_APPLICABLE requiere inventario completo sin sujetos aplicables. PASS requiere comprobación suficiente y resumen. Solo FAIL lleva hallazgos.
- Entregar a la capa superior seis controles ordenados y un diagnóstico interno separado. Comprobar cada Control contra v1 y usar ejemplos sintéticos de Scan para casos completos, parciales, fallidos y sin alcance. El esquema actual impide PARTIAL si solo hay FAIL y PASS. Cuando haya FAIL parcial sin UNKNOWN ni ERROR, conservar evidencia interna y bloquear la emisión de un Scan completo hasta resolver el contrato en una decisión posterior. No ocultar cobertura perdida ni cambiar v1 en este cambio.

### Paginación y errores

Usar cursores de servicio y tamaños limitados. S3 usa ContinuationToken en ListBuckets con MaxBuckets y BucketRegion en el endpoint correspondiente. EC2 usa NextToken. IAM usa Marker mientras IsTruncated, incluso con página corta. DescribeTrails y lecturas individuales no llevan paginación. Detectar cursor repetido, faltante con truncamiento, fin de plazo y fallos tardíos. No registrar cursores. Deduplicar observaciones por recurso y condición.

Un solo responsable de reintentos en el adaptador. Limitar Botocore a un intento total por llamada interna para evitar multiplicación. Máximo tres intentos de aplicación por petición, espera exponencial con jitter y reloj inyectable, sin superar el plazo. Solo limitación, errores 5xx transitorios y timeouts son reintentables. AccessDenied, UnauthorizedOperation o sesión vencida sin renovación producen UNKNOWN sin reintento de aplicación. Una desaparición concurrente deja evidencia incierta. Un fallo inesperado se aísla por regla, sin exponer la excepción. La ejecución no debe capturar errores de aserción de los stubs como respuestas AWS válidas.

### Permisos mínimos propuestos y alcance

Solo documentación. Cada acción corresponde a una lectura en la estrategia elegida. Validar los recursos admitidos y revisar IAM antes de cualquier despliegue. No usar ReadOnlyAccess genérico ni comodines de acción.

| Regla | Acciones IAM requeridas | Límite y evidencia |
|---|---|---|
| NUV-001 | s3:ListAllMyBuckets, s3:GetBucketPolicyStatus, s3:GetBucketAcl | Listado global con filtro regional, lecturas sobre ARN de buckets generales autorizados. Estado de política y ACL efectiva. Sin GetObject |
| NUV-002 | ec2:DescribeSecurityGroups | Describe sobre * limitado a región prevista. Solo IpPermissions de ingreso, TCP o 6 y -1, rangos inclusivos y CIDR mundiales |
| NUV-003 | iam:ListUsers, iam:GetLoginProfile, iam:ListMFADevices | Listado global, detalle sobre usuarios del alcance. Ante NoSuchEntity en perfil reconfirmar presencia por segunda enumeración para distinguir usuario eliminado |
| NUV-004 | iam:GetAccountAuthorizationDetails | Lectura global sobre *. Filtrar usuarios, grupos, roles, políticas locales y AWS administradas. Respuesta amplia y sensible solo en memoria |
| NUV-005 | ec2:DescribeVolumes | Describe sobre * limitado a región prevista. Únicamente indicador de cifrado y referencia |
| NUV-006 | cloudtrail:DescribeTrails, cloudtrail:GetTrailStatus | Enumeración regional sobre *, estado por ARN del trail aplicable en HomeRegion. Incluir shadow trails y deduplicar por ARN |

NUV-001 clasifica publicidad configurada, no accesibilidad anónima efectiva. GetBucketAcl informa permisos efectivos. Una política marcada pública puede estar limitada por otros controles. NoSuchBucketPolicy solo descarta esa vía. No evaluar ACL de objetos, access points ni buckets de directorio. NUV-002 no evalúa rutas, interfaces asociadas, redes equivalentes compuestas por varios CIDR ni conectividad de instancias. NUV-003 excluye root, federación y usuarios sin consola.

NUV-004 agrupa todas las páginas antes de resolver vínculos. Usar documentos en línea de cada identidad y versión predeterminada de políticas adjuntas, sin contar políticas huérfanas. Normalizar Statement único o lista, cadena o lista de Action y Resource y documento ya decodificado o codificado. Exigir ambos comodines en la misma sentencia Allow sin Condition. Una política de grupo genera un hallazgo de grupo. Sin resolver vínculos o versiones, UNKNOWN. No simular SCP, boundaries, políticas de sesión o recurso, confianza, condiciones ni precedencia de Deny. Un FAIL identifica una concesión amplia y no prueba privilegios efectivos. NUV-006 no acredita cobertura de selectores, entrega al destino ni integridad de logs.

### Recomendaciones inertes y aceptación posterior

| ID de recomendación | Acción manual sugerida | Evidencia exigida al repetir |
|---|---|---|
| NUV-001 | Revisar política y concesiones colectivas del bucket | Sin política pública ni ACL colectiva |
| NUV-002 | Limitar orígenes de acceso administrativo | Ningún rango mundial cubre 22 o 3389 por TCP |
| NUV-003 | Asociar MFA a la identidad con consola | Perfil y dispositivo confirmados o exclusión justificada |
| NUV-004 | Sustituir la concesión global por permisos delimitados | Releer adjuntos y versiones activas sin patrón amplio ni ambigüedad |
| NUV-005 | Planificar migración a almacenamiento cifrado con revisión de datos | Volúmenes del alcance con Encrypted verdadero |
| NUV-006 | Solicitar registro de actividad para la región | Trail aplicable con IsLogging verdadero |

Solo texto. Las pruebas representan el antes y después mediante stubs independientes. Nunca aprovisionar recursos para comprobar una corrección.

## Risks / Trade-offs

La instantánea IAM simplifica la resolución de políticas a costa de recibir más datos. Descartar inmediatamente campos no usados. Si se deniega, no ampliar privilegios automáticamente. La futura gestión de referencias y la representación de FAIL parcial requieren resolución antes de integrar la API. Confirmar que el SDK elegido modela la paginación regional de S3 antes de fijar versiones.

## Referencias técnicas

- [Acciones S3](https://docs.aws.amazon.com/service-authorization/latest/reference/list_amazons3.html)
- [Bloqueo de acceso público](https://docs.aws.amazon.com/AmazonS3/latest/userguide/access-control-block-public-access.html)
- [IpPermission](https://docs.aws.amazon.com/AWSEC2/latest/APIReference/API_IpPermission.html)
- [Autorizaciones IAM](https://docs.aws.amazon.com/IAM/latest/APIReference/API_GetAccountAuthorizationDetails.html)
- [Perfil de consola](https://docs.aws.amazon.com/IAM/latest/APIReference/API_GetLoginProfile.html)
- [Cobertura de trails](https://docs.aws.amazon.com/awscloudtrail/latest/APIReference/API_DescribeTrails.html)
- [Estado de registro](https://docs.aws.amazon.com/awscloudtrail/latest/APIReference/API_GetTrailStatus.html)
- [Volúmenes](https://docs.aws.amazon.com/AWSEC2/latest/APIReference/API_DescribeVolumes.html)
- [MFA](https://docs.aws.amazon.com/IAM/latest/APIReference/API_ListMFADevices.html)
- [ListBuckets regional](https://docs.aws.amazon.com/AmazonS3/latest/API/API_ListBuckets.html)

## UI Mockups

Decision: no (no UI)

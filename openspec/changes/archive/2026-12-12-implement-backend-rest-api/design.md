# Design

## Context

C-01 define [OpenAPI](../../../../contracts/openapi.json) y [audit-contracts](../../../specs/audit-contracts/spec.md). C-02 entrega [Result](../../../../backend/src/nuvarkis/application/audit.py) sin puntuación. Su lector comprueba el plazo entre llamadas y no interrumpe una lectura en curso. Las demás dependencias son [audit-collection](../../../specs/audit-collection/spec.md), [aws-security-rules](../../../specs/aws-security-rules/spec.md), [access-boundaries](../../../specs/access-boundaries/spec.md), [development-workflow](../../../specs/development-workflow/spec.md) y [deployment-controls](../../../specs/deployment-controls/spec.md).

## Goals / Non-Goals

**Objetivos.** Integración local de extremo a extremo con eventos sintéticos, respuestas v1, repositorio intercambiable y reglas de autorización comprobables. Definir lo que consumirá el dashboard sin construirlo.

**Exclusiones.** Sin pantallas, autenticación interactiva, clientes de navegador, recursos, Terraform, cambios IAM, cuentas reales, invocaciones AWS, inferencia, comparación histórica, remediación ejecutable o exposición pública. No desplegar C-04 a C-06. El diagrama representa límites previstos y sus dobles locales.

## Decisions

### 1. Capas y dependencias

```mermaid
flowchart LR
  D[Demo pública] --> F[Fixtures locales]
  P[Cliente privado futuro] --> G[HTTP API con autorizador JWT]
  C[Cognito] -. emisor de confianza .-> G
  G --> H[Adaptador Lambda v2]
  T[Eventos sintéticos de prueba] --> H
  H --> A[Casos de uso con propietario validado]
  A --> M[Motor C-02]
  M --> B[Ensamblador Scan v1]
  B --> R[Puerto de auditorías]
  A --> R
  A --> L[Explicación local]
  R --> I[Memoria en pruebas]
  R --> Y[Adaptador DynamoDB con Stubber]
```

En backend/src/nuvarkis, handlers traduce eventos y errores, application coordina crear, listar, consultar y explicar. domain contiene la política de composición pura. adapters implementa almacenamiento y dependencias técnicas. Inyectar reloj, generador de ID, autorizador de prueba, cuota, repositorio y motor. Ningún handler construye sesiones por datos del navegador. Conservar el contexto de C-02 con región us-east-2, propietario confiable y clave privada estable. Sin configuración segura, fallar cerrado. No importar frontend ni infraestructura. Mantener funciones de entrada separables por privilegio sin crear funciones AWS.

### 2. API Gateway HTTP API y Cognito

Usar la interfaz REST v1 con el [formato de evento 2.0 de HTTP API](https://docs.aws.amazon.com/apigateway/latest/developerguide/http-api-develop-integrations-lambda.html). Resolver ruta por método y plantilla. Decodificar cuerpo una vez, manejar isBase64Encoded, invalidar JSON duplicado, constantes no finitas, campos extra, tipos incorrectos y parámetros inesperados. Examinar rawQueryString para rechazar cursores duplicados. Validar entrada y salida con los esquemas locales 2020-12 y FormatChecker, sin referencias de red. No devolver objetos internos. Responder con JSON, código HTTP y Cache-Control no-store.

| Operación | Scope lógico | Entrada | Éxito |
|---|---|---|---|
| POST /v1/scans | scans:write | Start exactamente {} | 201 Scan persistido |
| GET /v1/scans | scans:read | cursor opcional | 200 Page de Scan completos como documentos |
| GET /v1/scans/{id} | scans:read | ID opaco | 200 Scan, incluidos controls[].findings[] |
| POST /v1/scans/{id}/analysis | analysis:write | AnalysisInput con findingId | 200 Analysis con explicación LOCAL del catálogo C-02 |

No hay endpoint de hallazgos independiente. No aceptar texto de políticas o prompts. Resolver el hallazgo en el resultado propio y usar remediationId, sin mutar el resultado. Mantener el formato de [C-01](../../../specs/access-boundaries/spec.md).

La frontera exterior prevista es el [autorizador JWT de HTTP API](https://docs.aws.amazon.com/apigateway/latest/developerguide/http-api-jwt-authorizer.html). Valida firma, emisor, audiencia o cliente y vigencia. El handler solo consume contexto verificado de una invocación restringida a ese gateway. Exigir sub no vacío, token_use=access, emisor y cliente previstos, audiencia prevista cuando exista, expiración vigente y scope exacto. No confiar en cabeceras de identidad ni decodificar JWT sin validar. Un evento local simula ese contexto, no acredita verificación criptográfica real. Impedir invocación directa no confiable será requisito previo al despliegue.

[Cognito califica los scopes propios](https://docs.aws.amazon.com/cognito/latest/developerguide/cognito-user-pools-define-resource-servers.html) con el identificador del servidor de recursos. Proponer mapeo explícito de un único prefijo configurado por entorno a los tres nombres lógicos OpenAPI. Ejemplo nuvarkis/scans:read corresponde a scans:read. No aceptar sufijos arbitrarios ni scopes sin el prefijo esperado en el adaptador Cognito. Verificar el mapeo antes de conectar un cliente real. CORS no autoriza peticiones. La demo carece de cliente, token y ruta hacia la API.

### 3. Plazos y alternativa asíncrona

El [límite de integración de HTTP API](https://docs.aws.amazon.com/apigateway/latest/developerguide/http-api-quotas.html) es 30 s. Aumentar el [timeout de Lambda](https://docs.aws.amazon.com/lambda/latest/dg/configuration-timeout.html) no amplía el plazo HTTP. Conservar el POST síncrono de C-01 y probar inicialmente un objetivo de respuesta a los 25 s desde la recepción por el gateway.

1. Calcular el saldo inicial como el mínimo entre 25 s menos edad del evento y el tiempo restante de Lambda menos 1 s. Rechazar tiempos inválidos. Convertir a plazo monotónico. Los valores son parámetros de diseño, no mediciones.
2. Reservar 7 s para una llamada en curso y 4 s para validación, escritura y respuesta. Pasar a audit el menor entre 14 s y el saldo menos esas dos reservas. Si no hay saldo, devolver 503 antes de comenzar. No usar el valor predeterminado de 30 s de C-02.
3. Comprobar de nuevo antes de persistir. Con menos de 4 s, devolver 503 sin iniciar escritura. Limitar timeouts y reintentos del adaptador de almacenamiento al saldo. No reintentar POST automáticamente. Tras un timeout incierto consultar historial antes de repetir, pues v1 no define clave de idempotencia entre solicitudes.
4. Cuando C-02 entregue un resultado parcial representable y haya margen, guardarlo y responder 201. Un 201 afirma creación del registro, no seguridad de la cuenta. Ningún trabajo en segundo plano al terminar la invocación.

Los márgenes no garantizan cancelar llamadas bloqueantes ni arranques fríos. Un timeout externo puede llegar al cliente sin pasar por el handler. Medir con latencias sintéticas y posteriormente en entorno autorizado. Si el inventario objetivo no cabe de forma repetible o pierde cobertura, proponer un cambio separado con 202, ID de trabajo, estados en curso y terminales, sondeo autorizado, deduplicación, expiración y recuperación. Evaluar entonces invocación asíncrona de Lambda con DynamoDB existente antes de añadir cola u orquestador. No simular 202 con 201 ni dejar un hilo trabajando tras responder.

### 4. Composición y dependencia de puntuación

C-01 requiere valores numéricos para controles evaluables. No existen aún pesos normativos. Se solicita aprobación explícita de la siguiente política mínima junto con la propuesta. Si se difiere, el ensamblador queda dependiente de una política aprobada y no podrá emitir éxitos con puntuaciones ficticias. No introducir campos ni modificar el esquema.

- Generar scanId UUIDv7 con Python 3.14 una vez por ejecución, createdAt UTC terminado en Z y alcance real del motor. Versionar reglas y score por separado. Usar Result.for_scan() antes de construir la respuesta. Validar seis IDs, evidencias de PASS y catálogo de recomendaciones.
- Política propuesta weighted-v1. Pesos NUV-001 a NUV-006 de 20, 20, 15, 20, 10 y 15. Denominador igual a la suma aplicable sin NOT_APPLICABLE justificado. Score igual a 100 por peso PASS dividido por denominador. Cobertura igual a 100 por peso PASS más FAIL dividido por denominador. Decimal con dos decimales y redondeo de mitades hacia arriba. Contar cada regla una vez.
- COMPLETE sin UNKNOWN ni ERROR, provisional falso. PARTIAL con incertidumbre, provisional verdadero. Sin PASS ni FAIL, score nulo y cobertura cero si hay alcance. Seis ERROR producen FAILED provisional. Todo NOT_APPLICABLE produce COMPLETE con ambos valores nulos para la prueba de compatibilidad. NUV-006 impide este último caso en el perfil real.
- Si se confirma un FAIL y se pierde una página, C-02 bloquea for_scan(). Responder 503 con código PARTIAL_INVENTORY, no escribir ni perder el motivo en la telemetría. La evidencia interna es efímera. Habilitar su consulta exigiría aprobar una evolución explícita de v1.

### 5. Persistencia

Puerto con create(owner, scan), get(owner, id) y list_page(owner, cursor). Un único documento por auditoría para evitar escrituras parciales. En memoria, copias independientes. En DynamoDB, PK derivada de forma opaca de emisor y sub, SK basada en scanId ordenable. Crear con PutItem condicional de no existencia. GetItem por ambas claves, Query descendente por partición propia, nunca Scan de tabla. Usar lectura consistente en tabla base y JSON canónico UTF-8 para conservar el contrato y evitar conversiones numéricas del SDK. No almacenar tokens, respuestas crudas ni atributos de autorización. En conflicto, no sobrescribir ni reintentar con otro ID. 503 seguro ante falta de confirmación.

Aplicar un límite conservador de 350 KiB al ítem completo incluyendo nombres, claves y contenido, por debajo del [máximo de DynamoDB de 400 KB](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/Constraints.html). Exceso implica 503 sin truncar. Limitar cada página a diez elementos y un presupuesto de 800 KiB serializados. Respetar LastEvaluatedKey y reanudar desde el último elemento entregado si el límite local corta antes. No prometer instantáneas concurrentes.

Cursor opaco con versión, último ID, expiración y autenticación HMAC ligada al propietario y a la ruta, con clave separada de la de C-02. No incluir PK, sub ni datos privados. Reconstruir la clave de continuación desde la identidad verificada. Firma inválida, expiración o propietario distinto producen 400. Sin secreto configurado no activar el servicio privado.

### 6. Errores y observabilidad

Validar Error con code, message y requestId. 400 entrada, 401 identidad, 403 scope, 404 objeto ausente o ajeno indistinguible, 429 límite, 503 servicio indisponible o resultado no publicable. Mapear excepciones sin incluir contenido del SDK. Los rechazos nativos de API Gateway anteriores a Lambda pueden tener otro cuerpo. Antes de publicar verificar ese límite de integración y acordar normalización si se necesita. No prometer que el handler controla errores externos.

Emitir un evento JSON de campos permitidos por solicitud hacia stdout para CloudWatch. Solo requestId generado o confiable, método, plantilla, estado, código, duración y contadores. Sin JWT, cuerpo, query, ruta expandida, ARN, ID de auditoría, sub, nombres ni mensajes de excepción. Los tests deben inspeccionar el registro completo en éxito y error.

## Risks / Trade-offs

- El contrato síncrono permite terminar el MVP sin más servicios, pero un inventario grande puede exigir ejecución asíncrona y otra versión.
- La paginación entrega documentos completos por contrato. Presupuestar bytes y no recortar hallazgos.
- Las pruebas con dobles no prueban firmas reales, permisos, cuotas ni latencias cloud. El control de cuota inyectado no garantiza coordinación distribuida.
- La aplicación solo podrá publicarse tras revisión de autorización, configuración de secretos, presupuesto, límites y permisos. Este cambio no autoriza aprovisionar.

## UI Mockups

Decision: no (no UI)

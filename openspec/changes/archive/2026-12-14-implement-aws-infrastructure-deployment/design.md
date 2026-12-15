# Design

## Context

Exploración del 13 de diciembre de 2026, base local C-06 en `61a8ebc`. Se aplicaron las instrucciones AGENTS suministradas en la sesión. No existe AGENTS.md físico en la raíz. Referencias de partida: [límites](../../../../docs/controls.md), [API](../../../../docs/private-api.md), [frontend](../../../../frontend/README.md), [autorización](../../../../backend/src/nuvarkis/handlers/authorization.py), [motor](../../../../backend/src/nuvarkis/adapters/reader.py), [contratos](../../../../contracts/openapi.json) y [especificaciones consolidadas](../../../specs/). Engram confirma la continuidad de C-05 y el selector acotado de C-06. Diagrama y decisiones propuestos, sin despliegue.

### Evidencia de diagnóstico

AWS MCP configurado localmente, con llamadas de lectura por su herramienta run_script. No se conservan respuestas crudas, ARN, direcciones ni números de cuenta.

| Comprobación | Resultado confirmado | Límite |
|---|---|---|
| STS GetCallerIdentity, EC2 DescribeRegions | Sesión válida de rol asumido. Configuración MCP y destino us-east-2, región habilitada sin opt-in | El titular debe cotejar la cuenta prevista en privado. El endpoint MCP de control no define la región de las cargas |
| ListApps, GetApis, GetRestApis, ListFunctions, ListTables, ListUserPools | Cero apps, APIs HTTP/WebSocket y REST, funciones, tablas y pools visibles en Ohio | Inventario del alcance, no de todas las regiones o servicios |
| DescribeLogGroups, DescribeAlarms, ListTopics, DescribeParameters, ListBuckets, ListDistributions | Cero grupos, alarmas, temas, parámetros propios y buckets visibles, cero distribuciones globales | Una primera agregación no interpretó la respuesta vacía de CloudFront. Se repitió la consulta y se confirmó el resultado |
| Parámetros públicos de infraestructura SSM y operaciones de listado | Presencia regional de Lambda, DynamoDB, API Gateway, Cognito IDP, Amplify, Logs, CloudWatch, SNS, SSM y Bedrock Runtime. S3 regional consultable. STS, IAM, CloudFront y Budgets respondieron | La presencia del servicio no garantiza acceso a todas sus funciones bajo el plan actual |
| DescribeBudgets y GetAccountPlanState | Cero presupuestos. FREE activo, crédito USD positivo y vencimiento informado para 2027-06-09 | No se presume saldo utilizable por servicio. Agotar créditos puede anticipar el cierre. No se autoriza pasar a pago |
| GetAccountSettings | Concurrencia Lambda total 10, sin reservar 10 | No contar con reserva positiva. [AWS exige dejar 100 sin reservar](https://docs.aws.amazon.com/lambda/latest/dg/configuration-concurrency.html). No pedir aumentos automáticamente |
| ListFoundationModels y GetFoundationModelAvailability | 104 entradas en catálogo regional. Nova Lite y Micro v1 activas, autorizadas y disponibles según el plano de control | Solo Lite anuncia ON_DEMAND además de INFERENCE_PROFILE. Micro anuncia únicamente perfil. Sin verificación de inferencia |
| IAM GetRole y SimulatePrincipalPolicy | 12 acciones de muestra permitidas al indicar aws:RequestedRegion=us-east-2. Seis denegaciones explícitas sin ese contexto | [Matriz](iam.md). No prueba SCP, límites de sesión, políticas de recursos ni permisos del futuro rol |
| Herramientas en PATH | Git, gh, uv 0.13.14, Node 24.20.0, Python y OpenSpec 2.2.0 | Terraform, OpenTofu, TFLint, Checkov, Gitleaks y TruffleHog no detectados. Sin instalaciones. Sin origin |

## Goals / Non-Goals

Una cuenta aprobada, una región de trabajo, usuarios invitados y dos orígenes distintos. La demo permanece funcional incluso si todo el backend se desactiva. El cliente y la API privados comparten origen. No se incluye alta pública, escaneo programado, remediación, red privada gestionada, VPC con NAT, bases provisionadas ni pipeline de publicación. AWS IAM es global y CloudTrail puede requerir leer el estado en la región de origen de un trail aplicable. No expandir inventario ni inferencia fuera del alcance aprobado.

## Decisions

### Arquitectura local de C-07

```mermaid
flowchart TB
  J[Jurado] --> A[Amplify Hosting]
  A --> D[Build demo y muestras locales]
  U[Operador invitado] --> F[CloudFront privado HTTPS]
  U -. Login visual pendiente .-> C[Cognito y MFA]
  F -->|Estáticos vía OAC| S[S3 privado]
  F -->|Solo POST del mismo origen| W[CloudFront Function]
  W -->|Token sin caché| C
  F -->|/v1 sin caché| G[HTTP API y autorizador JWT]
  C -. Claves públicas .-> G
  G -->|Crear Scan| X[Lambda Scan]
  G -->|Lecturas y análisis local| R[Lambda Read]
  G -->|Solicitud explícita| I[Lambda Assist]
  X -->|Solo lectura habilitable| V[Inventario aprobado]
  X -->|Referencia| M[SSM SecureString por versión]
  R -->|Cursor| M
  X -->|Put condicional| T[DynamoDB auditorías]
  R -->|Query y Get| T
  I -->|Get propio| T
  X --> Q[DynamoDB cuotas]
  R --> Q
  I --> Q
  I -->|Opcional regional| B[Bedrock Nova Lite]
  X --> L[CloudWatch]
  I --> L
  R --> L
  L --> N[SNS operativo]
  K[AWS Budgets] --> E[Correo de coste verificado]
  P[Terraform local sin aplicar] -. Backend futuro .-> H[S3 estado aislado]
  P -. Modela .-> G
  P -. Modela .-> F
  P -. Modela .-> A
```

Estado a 13 de diciembre. [Código local y procedimiento](../../../../infrastructure/terraform/README.md). Tres raíces, seis módulos y roles separados. Las flechas modelan flujos previstos, sin recursos activos. CloudFront Function filtra el intercambio porque CloudFront agrupa métodos al habilitar POST. No usa red ni incorpora otro proveedor. PKCE se verificó como protocolo aislado. La interacción y el callback de producción esperan la aprobación visual.

Se implementó un empaquetador Linux con uv, ruedas bloqueadas y dos builds idénticos en WSL, en lugar de requerir el daemon Docker que no respondió localmente. El presupuesto y el bucket usan bootstrap separado, la raíz del entorno declara S3. Las funciones leen parámetros por versión y no administran su ciclo de vida. Los límites diarios protegen intentos de ruta, incluidos los que acaban en LOCAL o denegación por propiedad. La concurrencia se asegura con arrendamientos de 40 segundos, mayores que el timeout configurado de cada Lambda.

### Orígenes y sesión

1. Publicar manualmente solo dist/demo en la URL HTTPS de Amplify Hosting, sin repositorio conectado, SSR, backend de Amplify ni variables privadas. Aviso DEMO persistente, CSP connect-src 'none', sin cookies compartidas, autenticación, acceso al almacenamiento de sesión ni reglas hacia /v1. Verificar URL limpia y con sesión previa.
2. Para el privado usar dominio gestionado de CloudFront, raíz index.html en bucket S3 REST con [OAC](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/private-content-restricting-access-to-s3.html), acceso público bloqueado y permiso limitado al ARN de distribución. Los estáticos pueden ser descargables y nunca contienen material privado. La protección del contenido de negocio reside en la API. HTML sin caché persistente, assets con hash, CSP self, HSTS, frame-ancestors none, Referrer-Policy no-referrer. No contratar dominio, Route 53 ni certificado propio para el MVP.
3. /v1/* va a HTTP API regional, stage predeterminado, TLS, sin modificar ruta. CachingDisabled y errores con TTL cero, sin compresión de respuestas sensibles ni fallback HTML. Preservar Authorization, Content-Type, query, POST y estados. [AllViewerExceptHostHeader](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/using-managed-origin-request-policies.html) conserva Authorization y sustituye Host por el del destino. También reenvía cookies si existen. Usar origen dedicado sin cookies, credentials omit, ignorar cookies y headers de identidad no confiables y verificar en destino. CloudFront agrupa métodos al habilitar POST, Gateway solo admite las seis rutas exactas. CORS deshabilitado y sin orígenes comodín. La URL directa de Gateway exige idéntico JWT, cuota y autorización. No atribuir seguridad a CORS.
4. [Amplify soporta rewrites HTTPS](https://docs.aws.amazon.com/amplify/hosting/userguide/redirect-rewrite-examples.html), pero falta prueba de reenvío, tratamiento de errores y aislamiento de caché para esta API. Se descarta depender de ese proxy privado y conectar el navegador directamente a otro origen, incompatible con location.origin y connect-src 'self'.
5. Cognito Essentials por invitación sin autorregistro, TOTP obligatorio, cliente público sin secreto, sin implicit ni contraseña directa. [Authorization Code con PKCE S256](https://docs.aws.amazon.com/cognito/latest/developerguide/authorization-endpoint.html), redirect y logout HTTPS exactos. Propuesta sin cambio de pantalla propia: apertura privada inicia login gestionado mediante acción explícita del host. Generar state, nonce y verifier por intento. Mantener el verifier en RAM en la ventana principal. Popup dedicado y callback estático en el mismo origen sin scripts externos. Validar origen, canal BroadcastChannel específico de cada intento y state antes del intercambio, limpiar URL de inmediato, impedir replay y no registrar query. Si se bloquea la ventana, mantener acceso denegado. Cognito corta window.opener mediante COOP same-origin. Se mantiene la ventana con un canal de mismo origen ligado al state aleatorio de 256 bits. Una redirección de página completa requeriría persistir el verifier entre documentos. Sin relajar CSP o COOP. Un intento abandonado vence a los 180 segundos.
6. Intercambiar código por POST same-origin /oauth2/token reenviado únicamente al endpoint fijo de Cognito con Host del destino, sin caché, cookies, Authorization, query ni logs de contenido. Restringir método en el borde y comprobar compatibilidad con Origin y redirect_uri antes de publicar. Sin relajar CSP. Descartar refresh e ID tokens no usados. Si se utiliza ID token validar también nonce y firma. Pasar a setAuditSession solo access token en RAM, expiración y scopes lógicos sin prefijo. Limpiar al salir, expirar, cambiar identidad o recibir 401. Cerrar sesión gestionada, tokens cortos de 5 minutos, sin asumir revocación inmediata de JWT emitido.
7. [Autorizador JWT de HTTP API](https://docs.aws.amazon.com/apigateway/latest/developerguide/http-api-jwt-authorizer.html) con emisor exacto del pool, JWKS, firma RSA, kid, vigencia, iat, nbf y aud o client_id según presencia. Sin resource binding inicialmente, configurar audiencia del cliente. Cada ruta requiere su scope nuvarkis/ exacto. El handler actual vuelve a comprobar iss, client_id, aud cuando exista, token_use=access, exp, sub y scope. No confiar en eventos directos. Restringir integraciones y rol de invocación por ruta y alias. Solo invitados autorizados a las operaciones concedidas, sin usar la selección de scopes del navegador como control. Verificar que las respuestas 401/403 de borde se manejan aunque no tengan el cuerpo v1.

### Funciones, persistencia y límites

- Separar la fábrica monolítica actual en tres puntos de entrada con lista cerrada de rutas. Scan recibe POST /v1/scans con scans:write. Read recibe GET de página, detalle y compatibilidad con scans:read y POST /analysis con analysis:write. Assist solo POST /assistant con analysis:write. Ningún rol de runtime despliega o modifica recursos auditados. [Detalle IAM](iam.md).
- Python 3.14 x86_64 en [Amazon Linux 2023](https://docs.aws.amazon.com/lambda/latest/dg/lambda-runtimes.html). Proponer 512 MiB y 27 s para Scan, 256 MiB y 8 s para Read, 256 MiB y 12 s para Assist. Gateway 29 s para Scan. El cliente actual vence a 15 s frente al presupuesto HTTP de 25 s. Ajustar solo creación a 30 s y probar respuestas inciertas, sin reintentar POST. Conservar límites internos de C-03.
- DynamoDB Standard bajo demanda por entorno, sin índices. PK derivada del emisor y sub validados, SK UUIDv7, PutItem condicional, lecturas consistentes, Query descendente, límites actuales 350 KiB por ítem y 800 KiB por página. Cifrado administrado, TLS, protección contra borrado y PITR de 7 días para auditorías. Proponer 30 días de retención de evidencias sujetos a aprobación, ocultar vencidos por lógica antes del borrado eventual TTL. No purgar datos anteriores sin autorización.
- Dos SecureString estándar separados en Parameter Store para claves aleatorias independientes de al menos 32 bytes. Inyectar fuera de Terraform y del ZIP mediante procedimiento autorizado. Leer por nombre y versión al iniciar, caché acotada, fallo cerrado. Vinculación UUIDv4 opaca estable por destino. Ante rotación de destino o clave, C-05 conserva historial y UNVERIFIED. Rotar la clave de cursor invalida páginas en curso.
- Gateway con throttling inicial 2 rps y ráfaga 4 en lecturas, 1 rps y ráfaga 2 en POST. Complementar con tabla independiente de admisión. Usar [transacciones condicionales](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/transaction-apis.html) sobre contadores de ventana UTC y plazas con vencimiento, identificador de solicitud idempotente, liberación condicionada al titular y TTL solo para limpieza. Las cuotas operativas nunca escriben en auditorías. Rechazar exceso 429 o fallo de admisión 503 antes del trabajo. Comprobar propiedad antes del proveedor. Límite 30 lecturas por minuto y propietario, 5 POST por minuto por ruta y propietario, 2 escaneos simultáneos y 1 inferencia global. Topes globales por día de 50 Scan, 100 inferencias y 1.000 lecturas. No reservar concurrencia Lambda con la cuota observada. La admisión limita trabajo útil, las solicitudes rechazadas todavía pueden facturar.
- Mantener LOCAL predeterminado. Habilitar por separado solo amazon.nova-lite-v1:0 en Ohio con una autorización de prueba. Mantener selector de C-06, un intento, entrada 4096 bytes, salida 128 tokens y 2048 bytes, sin datos de evidencia ni herramientas. Bloquear perfiles y Micro en Terraform. Apagar por configuración ante coste o indisponibilidad.
- Logs JSON con requestId aleatorio, método, ruta plantilla, código, duración y categoría, siete días. Sin acceso detallado de CloudFront ni logging de prompts. Alarmas CloudWatch de errores Lambda por función con SNS por correo y revisión de métricas nativas de 4xx, throttling y duración. [Presupuesto y límites](costes.md).

### Terraform y empaquetado previstos

| Ruta futura bajo infrastructure/terraform | Responsabilidad |
|---|---|
| bootstrap/budget y bootstrap/state | Aprobación independiente para alerta y verificación primero. Después bucket de estado exclusivo con versionado, cifrado, bloqueo de acceso público, TLS y lock nativo |
| environments/hackathon | Raíz del único entorno cloud inicial. versions.tf, providers.tf, backend.tf, variables.tf, main.tf, outputs.tf. Desarrollo local sin recursos. Separar claves y roles si se autoriza otro entorno |
| modules/data, identity, runtime, gateway | Tablas, parámetros referenciados, pool y cliente, roles, funciones y alias, logs, JWT y rutas |
| modules/hosting, monitoring | Amplify, S3 web, CloudFront, alarmas y SNS. Presupuesto administrado en la raíz separada |
| scripts de build futuros fuera del estado | ZIP de Lambda y dos builds web con manifiestos SHA-256 y versión de Git |

Fijar versión exacta de Terraform compatible con [use_lockfile](https://developer.hashicorp.com/terraform/language/backend/s3) y proveedor AWS tras validar checksums y compatibilidad regional. Versionar .terraform.lock.hcl. Instalar binarios solo en entorno aislado aprobado. Configurar allowed_account_ids mediante entrada privada, us-east-2 y etiquetas de proyecto/entorno. Separar servicios globales y facturación cuando requieran us-east-1. Entradas sin secretos para memoria, cuotas, retención, dominio gestionado, referencias SSM, hashes y bandera de IA apagada. Outputs mínimos con URL demo y versión. Compartir identificadores de integración únicamente por canal privado.

El presupuesto puede iniciarse manualmente con permiso exclusivo, sin infraestructura previa. Si no existe backend, plan bootstrap revisado en disco efímero cifrado con acceso exclusivo, migrar y verificar serial y lineage antes del plan principal. Importar presupuesto solo con aprobación, destinatario en estado protegido. Bloqueo .tflock, clave por entorno, historial de versiones, protección de borrado y copia recuperable. Excluir también archivos de plan arbitrarios, ZIP, estados de respaldo, exports y logs de CI. Marcar sensitive no elimina datos del estado. No leer valores secretos con data sources ni colocar valores en variables Lambda.

Construir desde uv.lock sin dependencias dev en contenedor Linux 3.14 fijado por digest, incluir SDK y dependencias nativas de arquitectura correcta, módulos y contracts/openapi.json. El cálculo parents[4] de application/contracts.py depende del árbol del repositorio. Conservar backend/src y contracts bajo la raíz del ZIP con loader mínimo o resolver el recurso empaquetado explícitamente. Probar import de cada handler desde el ZIP descomprimido sin checkout. Normalizar orden, modos y fecha, comparar hashes de dos builds limpios. Node 24 y npm ci por lock, generar dist/demo y dist/private separados. Crear distribución inicialmente con origen estático y API, después fijar callback del cliente sin ciclo entre pool, URL y distribución. No activar tráfico hasta completar las comprobaciones.

## Risks / Trade-offs

El control regional y las restricciones del plan pueden bloquear creación aunque la simulación sea favorable. Si no se cumple el contrato de proxy, pausa privada, nunca abrir CORS. Riesgo de bloqueo de cuentas ante vencimiento del plan, exposición por caché, abuso anónimo y coste de tráfico descritos en [operación](operacion.md) y [estimación](costes.md).

## Migration Plan

[Orden, pruebas reales y rollback](operacion.md). No hay migración autorizada de datos. Aprobar Apply local por separado de presupuesto, plan, publicación e inferencia.

## UI Mockups

- Design system revision: 1
- Decision: yes (2026-12-13), system-and-mockups
- Mockups: [acceso privado](mockups/access.html) y [estados](mockups/README.md)
- Approval: approved (2026-12-13, by user). Revisión 1 con marca ampliada, PRIVATE · Authenticated access y Sign in with Amazon Cognito.
- Preview: rendered (2026-12-13, [capturas](mockups/previews/), 390×844 y 1440×900)
- Visual verify: passed (2026-12-13). [Seis capturas](mockups/verify/) y [comparación](verify.md).

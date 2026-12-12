# Design

## Context

C-01 parte de un repositorio con OpenSpec spec-driven sin código ni especificaciones consolidadas. El diagnóstico del 12/12/2026 confirmó identidad AWS y región us-east-2. Budgets devolvió una respuesta vacía. Terraform no estaba en PATH. La entrega vence el 15/12 a las 02:59 ART.

## Goals / Non-Goals

**Goals**

Dejar una base local verificable y contratos que permitan construir por separado el cliente y el motor. El MVP posterior cubre una cuenta, una región para EC2/EBS y tratamiento explícito de IAM global, ubicación de buckets y cobertura de trails. Toda exclusión geográfica debe figurar en el alcance.

C-02 define Score y cobertura. C-03 evalúa acceso público S3, SSH/RDP abierto, consola IAM sin MFA, concesiones administrativas amplias, EBS sin cifrar y trail activo, en orden NUV-001 a NUV-006. C-04 añade demo y dashboard. C-05 prepara infraestructura, C-06 integra Scan, C-07 compara auditorías, C-08 propone Fix, C-09 añade AI y C-10 publica aplicación, repositorio, README y video de hasta cinco minutos.

**Non-Goals**

C-01 no implementa esas funciones, pantallas ni infraestructura. Quedan fuera del MVP multiempresa, roles entre cuentas, barrido multirregión, programación, exportaciones y certificación de cumplimiento. Se excluye la ejecución automática de remediaciones.

## Decisions

### 1. Monorepo y dependencias

| Ruta prevista | Responsabilidad | Límite |
|---|---|---|
| frontend/src | React, TypeScript estricto, Vite, Tailwind, clientes demo y privado separados | Sin credenciales AWS, Boto3 ni decisiones de seguridad |
| backend/src/nuvarkis/domain | Modelos, reglas, score y recomendaciones puras | Sin red, SDK ni reloj implícito |
| backend/src/nuvarkis/application | Coordina casos de uso mediante interfaces | Sin dependencias de transporte |
| backend/src/nuvarkis/adapters y handlers | Boto3, persistencia y traducción HTTP | Validar entradas y reducir evidencia antes de cruzar límites |
| contracts | OpenAPI y esquemas JSON derivados de OpenSpec, ejemplos sintéticos | Sin datos de cuenta |
| infrastructure/terraform | Entorno hackathon y permisos por función desde C-05 | Estado privado fuera de Git |
| docs y .github/workflows | Guías y controles reproducibles | CI sin despliegue ni secretos cloud |

Crear rutas bajo demanda. Un solo repositorio permite revisar cambios de contrato junto con ambos consumidores. Usar nombres en inglés, snake_case en Python, camelCase en TypeScript y JSON, PascalCase en componentes. Documentar en español. Ramas cortas y commits convencionales con referencia C-XX. Cambios incompatibles requieren delta OpenSpec y nueva versión mayor. Revisar primero el delta si difieren contrato y especificación.

Fijar Node 24, npm con package-lock y Python con uv.lock. Confirmar compatibilidad con Lambda antes de fijar la versión menor de Python. No asumir que el intérprete local determina el runtime.

### 2. Frontera de confianza

```mermaid
flowchart LR
  V[Visitante] --> D[Demo estática en Amplify]
  D --> F[Fixtures sintéticos locales]
  U[Usuario autorizado] --> P[Cliente privado en Amplify]
  P --> C[Cognito]
  C -->|Token de acceso| P
  P -->|JWT| G[HTTP API con autorizador]
  G --> S[Lambda Scan]
  G --> H[Lambda History]
  G --> A[Lambda AI]
  S -->|Solo lectura| R[S3, EC2, IAM y CloudTrail]
  S -->|Guardar resultado| T[(DynamoDB)]
  H -->|Lectura por propietario| T
  A -->|Lectura por propietario| T
  A -->|Campos permitidos| B[Bedrock]
```

Separar compilaciones y orígenes. La demo no incorpora cliente privado, sesión, URLs privadas ni datos reales. Usar política de conexión restringida al propio origen, fixtures incluidos y aviso persistente. Una bandera en la URL nunca concede autoridad. El cliente privado usa Cognito con registro cerrado, usuarios autorizados y flujo de código con PKCE. Verificar firma, emisor, audiencia o cliente previsto, expiración y alcance por ruta. Exigir token de acceso. Restringir CORS al origen privado y comprobar propiedad en cada handler. No confiar en CORS como autorización.

### 3. IAM propuesto para revisión en C-05

| Principal | Permitir únicamente | Comprobación negativa |
|---|---|---|
| Visitante y navegador | Sin credenciales IAM. Usuario privado con scopes de API | Sin acceso directo a DynamoDB ni a servicios auditados |
| Scan | Lecturas de configuración S3, descripción de grupos y volúmenes EC2, consulta IAM de usuarios, MFA y políticas, descripción y estado CloudTrail. PutItem sobre tabla de resultados con condición de no sobrescritura | Sin leer objetos S3, modificar recursos, asumir roles ni invocar Bedrock |
| History | GetItem y Query en tabla de resultados con partición del propietario autenticado | Sin Scan de tabla ni escrituras |
| AI | GetItem por propietario y bedrock:InvokeModel sobre modelo aprobado | Sin acceso al inventario ni herramientas de ejecución |
| Despliegue | Identidad temporal separada, limitada al plan revisado y roles concretos | Sin confianza desde las funciones o CI de pruebas |

Cada Lambda solo escribe eventos en su grupo CloudWatch predefinido. Restringir invocación al origen de API autorizado. Antes de provisionar, mapear cada llamada Boto3 a acción, recurso y condición. Prohibir comodines de acción y justificar individualmente recursos globales cuando la operación no admita ARN específico. La identidad compartida de Lambda no distingue usuarios por sí sola. Construir claves a partir de sub validado y probar acceso cruzado. Revisión humana obligatoria de IAM y autenticación antes de escribir políticas o código de seguridad.

Referencias de revisión [IAM](https://docs.aws.amazon.com/IAM/latest/UserGuide/best-practices.html) y [autorizador JWT](https://docs.aws.amazon.com/apigateway/latest/developerguide/http-api-jwt-authorizer.html).

### 4. Contrato v1 propuesto

HTTP JSON bajo /v1. Rechazar campos inesperados. Derivar cuenta y región del entorno. El cliente nunca proporciona rol ni propietario.

| Método y ruta | Entrada | Éxito |
|---|---|---|
| POST /scans | Objeto vacío, scope scans:write | 201 con Scan persistido |
| GET /scans | cursor opaco opcional, scans:read | 200 con items del propietario y nextCursor nullable |
| GET /scans/{id} | Identificador opaco, scans:read | 200 con Scan propio |
| POST /scans/{id}/analysis | findingId, analysis:write | 200 con explanation y source BEDROCK o LOCAL |

Scan incluye schemaVersion 1, scanId, createdAt UTC ISO 8601, scope con región y exclusiones sin ID de cuenta, rulesVersion, scoreVersion, status COMPLETE/PARTIAL/FAILED, score y coverage de 0 a 100, ambos anulables, provisional booleano y controls con seis ruleId únicos. Cada control contiene ruleId, status, reasonCode, evidenceSummary minimizado obligatorio para PASS y findings. Cada hallazgo incluye findingId, referencia opaca estable dentro del propietario, severity, resumen permitido y remediationId para texto manual. Sin ARN ni políticas completas. La comparación local requiere dos resultados propios con alcance y versiones compatibles. Rechazar comparaciones incompatibles.

C-02 fija pesos y redondeo. Excluir solo NOT_APPLICABLE justificado. UNKNOWN y ERROR no suman y reducen cobertura. Sin controles evaluables, score nulo. Con todos no aplicables, cobertura nula y explicación de ausencia de alcance. Un FAIL confirmado es compatible con COMPLETE. La IA solo recibe regla, severidad y categoría normalizada, sin texto libre del recurso. Tratar la salida como texto sin ejecución.

Errores con code, message seguro y requestId. 400 entrada inválida, 401 token ausente o inválido, 403 scope insuficiente, 404 recurso ausente o ajeno, 429 cuota y 503 dependencia esencial indisponible. Una denegación parcial del inventario queda en el resultado. Si falla la persistencia no devolver 201. Logs limitados a correlación, códigos, duración y contadores.

### 5. Pruebas y entrega

C-01 valida contratos con fixtures positivos y negativos en Pytest y Vitest, comprueba tipos, compilación y exclusiones en GitHub Actions sin AWS. C-02/03 prueban reglas con respuestas simuladas, paginación y denegaciones. C-04 inspecciona red y paquetes de demo. C-05/06 revisan plan, permisos, JWT y propiedad con dos identidades. C-07/09 prueban regresiones de comparación y caída de IA. C-10 verifica acceso anónimo y privado por separado. Registrar evidencia sin datos reales.

El desarrollo local no requiere Budgets. Antes del primer aprovisionamiento verificar en privado presupuesto mensual, alerta y destinatario confirmado. Propuesta de USD 5 con avisos reales al 50, 80 y 100 por ciento y previsión al 100. La alerta no corta gasto. Si falta, solicitar autorización independiente para configurarla. Revisar estimación, plan Terraform y aprobación del plan exacto. Cualquier cambio exige nueva revisión. Publicación separada y manual.

Proponer DynamoDB bajo demanda, logs de siete días, concurrencia limitada, cuota inicial de cinco análisis por minuto por usuario y máximos de 1024 tokens de entrada y 512 de salida. Confirmar modelo, límites y precio antes de habilitar IA. Si falla, conservar explicación local. Ante incidente retirar acceso, volver a la última versión aprobada y revisar por separado cualquier destrucción o restauración de datos.

## Risks / Trade-offs

- Una auditoría síncrona simplifica el MVP. Medir duración con inventario acotado antes de C-06. Si excede el presupuesto de tiempo, proponer contrato asíncrono por separado. Nunca omitir páginas silenciosamente.
- Dos compilaciones aumentan pruebas pero evitan mezclar sesiones. Revisar red y artefactos en cada release.
- Terraform, permisos efectivos, runtime, disponibilidad de modelo y costos siguen pendientes. Las pruebas locales no acreditan acceso real.

## UI Mockups

Decision: no (no UI)

C-01 no cambia interfaces. C-04 debe consultar la política visual antes de diseñar.

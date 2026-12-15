# Matriz de acceso propuesta

Diseño para revisión humana por acción y recurso. Sin políticas aplicadas. Cada identidad corresponde a un entorno. Usar credenciales temporales, confianza explícita y límites de permisos. No adjuntar AdministratorAccess ni conceder iam:* o s3:*.

## Evidencia del diagnóstico

La simulación de IAM del rol asumido sobre recursos genéricos devolvió explicitDeny sin contexto para lambda:CreateFunction, apigateway:POST, cognito-idp:CreateUserPool, dynamodb:CreateTable, amplify:CreateApp y s3:CreateBucket. Con aws:RequestedRegion igual a us-east-2 esas seis devolvieron allowed. En ambas simulaciones devolvieron allowed iam:PassRole, iam:CreateRole, budgets:ModifyBudget, bedrock:InvokeModel, cloudfront:CreateDistribution y logs:CreateLogGroup.

Es una muestra del rol de diagnóstico y no una delegación de permisos. No se atribuye la causa a una política concreta. Revalidar con la identidad de despliegue, ARN, etiquetas, región de firma de servicios globales, SCP, límites de sesión, restricciones del plan y políticas de recurso. La simulación no creó nada ni invocó el modelo. No reutilizar este rol amplio para ejecutar funciones.

## Ejecución y datos

| Identidad | Acciones necesarias | Recurso y restricciones |
|---|---|---|
| API Gateway | lambda:InvokeFunction | Solo alias activo por función, principal apigateway.amazonaws.com, SourceAccount y SourceArn exactos de API, stage, método y ruta. Sin URL de función ni invocadores humanos |
| Scan · S3 | s3:ListAllMyBuckets, s3:GetBucketPolicyStatus, s3:GetBucketAcl | Listado global por necesidad de API, lecturas solo de buckets del titular en alcance, acotar por s3:ResourceAccount donde proceda. Sin leer objetos |
| Scan · EC2 | ec2:DescribeSecurityGroups, ec2:DescribeVolumes | Recurso global exigido por operaciones de listado, aws:RequestedRegion Ohio |
| Scan · IAM | iam:ListUsers, iam:GetAccountAuthorizationDetails, iam:GetLoginProfile, iam:ListMFADevices | Dos primeras globales para enumeración. Restantes sobre usuarios de la cuenta. Nunca leer credenciales ni persistir políticas completas |
| Scan · CloudTrail | cloudtrail:DescribeTrails, cloudtrail:GetTrailStatus | Descubrimiento global por API, estado acotado a trails aplicables y regiones de origen aprobadas. Denegación produce evidencia incompleta |
| Scan · almacenamiento | dynamodb:PutItem, ssm:GetParameter | Solo tabla de auditorías, escritura condicional de alta. Solo parámetro de referencia y vinculación de destino. Sin consultar historial ni modelo |
| Read | dynamodb:Query, dynamodb:GetItem, ssm:GetParameter | Tabla de auditorías, dos lecturas como máximo por par, parámetro de cursor propio. Sin Scan de tabla, inventario ni modelo |
| Assist | dynamodb:GetItem, bedrock:InvokeModel | Tabla de auditorías solo por clave. Invocación solo si se aprueba, recurso regional foundation-model/amazon.nova-lite-v1:0. Sin streaming, perfiles, escritura de hallazgos ni acceso a inventario |
| Funciones privadas | dynamodb:UpdateItem | Exclusivamente tabla de cuotas, claves por operación y ventana. Transacciones formadas por Update con condiciones integradas, incluida liberación del arrendamiento. [Permisos por operación subyacente](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/transaction-apis-iam.html) |
| Cada Lambda | logs:CreateLogStream, logs:PutLogEvents | Solo streams de su grupo precreado con retención de siete días. Sin crear grupos ni administrar retención |
| Scan y Read | kms:Decrypt si lo exige el cifrado de parámetros | Solo vía SSM regional, contexto del parámetro permitido. Con clave administrada de SSM restringir especialmente GetParameter, sin acceso por ruta ni historial |
| CloudFront OAC | s3:GetObject | Solo objetos del bucket web, distribución y cuenta aprobadas, nunca estado o auditorías |
| CloudWatch | sns:Publish | Política del tema operativo restringida a alarmas y cuenta previstas. Correo confirmado |
| Navegador | Ninguna acción IAM | El cliente privado usa access token de Cognito. Demo sin sesión, sin SDK AWS ni integración de backend |

El rol compartido por entorno no identifica al usuario final. El repositorio debe derivar la partición del JWT validado antes de cada lectura. No confiar en filtros posteriores ni asumir que LeadingKeys aísla usuarios con un rol estático. Probar accesos cruzados incluyendo cursores, compatibilidad y análisis. Mantener límites entre control de cuota y datos de negocio.

## Administración separada

| Titular | Capacidades propuestas | Controles |
|---|---|---|
| Responsable financiero | budgets:ViewBudget y budgets:ModifyBudget para el presupuesto aprobado. Lecturas de notificación y destinatario | Sin acciones automáticas ni acceso de runtime. Autorización independiente antes del primer presupuesto |
| Bootstrap de estado | Crear bucket dedicado y configurar PublicAccessBlock, cifrado, versionado y política TLS | Temporal, sin acceso a resultados. Migración verificada y cierre del privilegio inicial |
| Plan | Get/List/Describe sobre recursos del proyecto, sts:GetCallerIdentity, s3:ListBucket por prefijo y GetObject del estado | PutObject y DeleteObject solo sobre .tflock cuando se requiera. Nada de publicación ni modificación de roles |
| Operador de infraestructura | Estado GetObject y PutObject más lock. Crear y actualizar tablas, pool, cliente, dominio, resource server, funciones, permisos, alias, API, rutas, integraciones, stage, distribución, OAC, app, rama, logs y alarmas | Extraer lista exacta por recurso del plan. Ejemplos lambda:CreateFunction, lambda:UpdateFunctionCode, dynamodb:CreateTable, apigateway:POST/PATCH sobre rutas de gestión, cognito-idp:CreateUserPool, amplify:CreateApp, cloudfront:CreateDistribution, logs:PutRetentionPolicy. Excluir borrados, salvo autorización separada |
| Administrador IAM | iam:CreateRole y políticas limitadas al path del proyecto, límite de permisos obligatorio. Operador con iam:PassRole solo para los roles aprobados | iam:PassedToService=lambda.amazonaws.com. No modificar confianza propia ni permitir que Lambda asuma el rol de despliegue |
| Custodio de claves | ssm:PutParameter sobre nombres reservados por entorno | Generación fuera de Terraform, sin valor en comandos registrados, rotación con revisión de continuidad |
| Publicador manual | amplify:CreateDeployment, amplify:StartDeployment, amplify:GetJob y s3:PutObject de web privada | Solo versión verificada, rama y prefijos previstos, sin permisos de código Lambda o identidad |
| CI de pruebas | contents:read en GitHub, cero AWS | Un rol OIDC futuro de plan requiere una revisión separada. Sin credenciales permanentes |

Pendiente antes de desplegar: contrastar cada acción con la [referencia de autorización AWS](https://docs.aws.amazon.com/service-authorization/latest/reference/reference_policies_actions-resources-contextkeys.html), verificar uso de comodines justificables, simular permisos negativos y revisar el resultado reducido del plan. Esta matriz no es una política lista para adjuntar.

## Revisión del código local

La política por rol está en [runtime](../../../../infrastructure/terraform/modules/runtime/main.tf), las invocaciones en [gateway](../../../../infrastructure/terraform/modules/gateway/main.tf) y la comprobación de acciones permitidas en [offline.tftest.hcl](../../../../infrastructure/terraform/environments/hackathon/tests/offline.tftest.hcl). El contrato permite UpdateItem exclusivamente en cuotas. El acceso a Scan y al modelo se retira al apagar sus banderas. Las políticas de invocación acotan origen, cuenta y alias. Mantener además la prohibición de InvokeFunction directo en las identidades de usuario y despliegue. Una política de recurso que autoriza a Gateway no impide por sí sola permisos directos concedidos por otras políticas de la misma cuenta.

A falta de autorización real no se evaluaron políticas efectivas ni claves KMS de cliente. Solo se ha modelado SecureString estándar con clave administrada. Las variables de referencia no contienen el contenido del parámetro. Revisar antes del plan los roles de administración y el acceso global a IAM.

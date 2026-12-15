# C-07 · Verificación local

13 de diciembre de 2026. Base 61a8ebc. Solo grupos 1 a 3 de [tasks.md](tasks.md). Se comprobaron 16 de las 16 tareas autorizadas. Los grupos 4 y 5 están fuera de esta autorización. No se consultó la cuenta ni se ejecutaron operaciones reales de AWS. No se publicó, archivó ni realizó commit.

## Evidencia

| Tareas | Resultado local y reproducción |
|---|---|
| 1.1 y 1.2 | [Terraform](../../../../infrastructure/terraform/README.md). CLI 1.17.3 descargado por HTTPS y verificado por SHA-256. Proveedor 6.75.0 firmado, locks Windows/Linux iguales. fmt recursivo, init sin backend con lock de solo lectura y validate en las tres raíces. Análisis estático de 14 archivos y 8 pruebas con mock_provider, todas command = plan. Sin Apply, Destroy ni plan conectado |
| 1.3 | [Empaquetador](../../../../scripts/package_lambda.py) ejecutado en WSL Ubuntu con CPython 3.14.10 x86_64. Dos ZIP idénticos de 19.249.176 bytes, imports desde directorio temporal y comprobación de tres handlers. SHA-256 base64 +4l0Oq/WSYukv6cdJSzl/iv4w/8ipNG+Q0H8Mb58TbE= |
| 1.4 | [Workflow de cinco jobs](../../../../.github/workflows/validate.yml) comprobado con actionlint 1.7.9 y pasos locales. uv audit sin alertas para 45 paquetes, npm audit sin vulnerabilidades informadas. Gitleaks 8.28.0 sobre seis commits y árbol publicable sin detecciones. Sin ejecutar GitHub Actions remoto |
| 2.1 y 2.2 | [Pruebas regionales](../../../../backend/tests/test_regional.py) y [tests Terraform](../../../../infrastructure/terraform/environments/hackathon/tests/offline.tftest.hcl) para seis rutas, JWT, alias, confianza, acciones permitidas y prohibición de mezclar inventario, consulta y modelo. Las políticas efectivas de la cuenta están fuera del ensayo |
| 2.3 | Tablas bajo demanda, borrado protegido en auditorías, PITR siete días, TTL de evidencia a 30 días con ocultación antes de la eliminación física. Pruebas de lectura propia, partición, continuidad, marcador y SecureString con versión fija |
| 2.4 | Ocho competidores sobre un cupo de Assist, dos plazas de Scan, vencimiento y liberación condicional. Límites por propietario y día con doble atómico y Stubber. Los errores de transporte impiden ejecutar el servicio. Un conflicto transaccional ambiguo devuelve 503 y no repite la solicitud |
| 2.5 y 2.6 | Entradas y ZIP probados, modelo apagado por defecto. Terraform simula configuración cerrada, habilitada y rechazo de Micro y perfil. Stubber simula Lite, errores y truncamiento. Logs a siete días, tres alarmas y cuatro avisos del presupuesto de 5 USD. Pruebas de contrato y marcadores sin datos privados |
| 3.1 | JWT RS256 firmado con claves efímeras de pruebas. Casos de firma ajena, algoritmo no admitido, iss, aud, client_id, exp, iat, nbf, token_use, sub y scope. La validación criptográfica de producción se delega al autorizador configurado de HTTP API. El doble no demuestra el servicio real ni la rotación de JWKS |
| 3.2 | [Maqueta aprobada](mockups/access.html), sistema y maqueta revisión 1. Comparación de [referencias](mockups/previews/) con [implementación](mockups/verify/) en Chromium a 390×844 y 1440×900. Acceso, espera y error sin diferencias visibles relevantes en ambas medidas. Marca, insignia y botón aprobados presentes. Reproducir con npm run e2e en frontend tras build. Pantallas externas Cognito y MFA sin comprobar |
| 3.3 | [PKCE S256](../../../../frontend/src/private-client/pkce.ts) y [recorrido interceptado](../../../../frontend/tests/access.browser.ts). Origen, ventana, state, uso único, callback, cancelación, configuración inválida, expiración, sesión en RAM, salida y aislamiento al cambiar sesión. Se envía nonce y se descartan ID y refresh tokens. No se autentica mediante ID token ni se verifica su nonce. JWT de acceso sujeto al autorizador de la API |
| 3.4 | Proxy HTTPS modelado, CSP self, métodos, origen, cookie, no-store, query, 30 s para creación y 15 s para lectura. Pruebas del filtro de borde y transporte. Falta contraste con CloudFront y Cognito reales, reservado a etapa posterior |
| 3.5 y 3.6 | Dos builds reproducibles, manifiestos y ZIP independientes, importaciones y conexiones demo comprobadas. Chromium interceptado con axe, teclado, zoom y dos viewports. Regresión C-01 a C-06 y validación estricta de 14 specs más el cambio activo |

## Totales

- Pytest 239/239, incluidas pruebas de contratos OpenAPI y JSON Schema.
- TypeScript strict sin errores. Vitest 51/51. Playwright 29/29.
- Terraform 8/8 en tres raíces. Total combinado de pruebas 327.
- Build demo ZIP SHA-256 a35f4b1d619ea4fa1c259497d192418f2705a99f505de49a25fa29a1a941acc4.
- Build privado ZIP SHA-256 6794ab8247fad9f8df7d932d971b7fdf44e2b9f5cae06c0e164674ef6a16d2ae.

Se corrigió una referencia al contrato de respuesta que se había quedado fuera de ámbito tras separar la admisión, detectada por seis fallos de regresión. La suite final pasó completa. Los hashes son evidencia de esta ejecución y no autorizan una publicación.

## Límites y continuación

Las pruebas del navegador usaron orígenes interceptados. No se verificaron cuenta, facturación, suscripciones, permisos efectivos, despliegue, persistencia cloud, ejecución real de Lambda ni disponibilidad de inferencia. Reanudación del 13/12. Se repitieron builds web, suites, controles de archivos, Gitleaks, Terraform y OpenSpec. El ZIP Lambda conserva el digest previo. Su doble construcción Linux, actionlint y auditorías de dependencias son evidencia anterior. La publicación de los seis commits archivados se verificó posteriormente en 4.1. Consultar [procedimiento de operación](operacion.md) y [control económico](costes.md).

## 4.1 · Diagnóstico de solo lectura, 13/12/2026

GitHub público [repositorio oficial](https://github.com/plateroignacio/Hackaton-Codigo-Facilito-AWS-Platero-Ignacio). Sin referencias antes del push. Gitleaks sin detecciones, revisión de rutas históricas, datos sintéticos y patrones de prueba. API de GitHub confirmó f685a66, 3d571e8, 9afc44b, b485658, bd1fd80 y 61a8ebc. main sigue origin/main, divergencia 0/0. Sin C-07 remoto.

AWS MCP confirmó por STS sesión temporal de rol y región us-east-2 habilitada. Sin identificadores privados en este informe. Plan FREE activo con crédito positivo y vencimiento informado 09/06/2027. Consumo estimado del 1 al 13 de diciembre cubierto por créditos según Cost Explorer al consultar. Cero presupuestos. No inferir gratuidad futura. Cotejar cuenta con el titular en privado antes de escribir. No hay identificador esperado en el repositorio para comparar ni garantía de elegibilidad FREE por operación.

Listados vacíos en Ohio de aplicaciones Amplify, API Gateway v2 y REST, Lambda, tablas DynamoDB, pools Cognito, grupos de logs, alarmas métricas, temas SNS y parámetros propios. Sin buckets S3 ni distribuciones CloudFront visibles. Doce roles IAM visibles sin coincidencias NUVARKIS. Sin conflicto observado en ese alcance. Permanecen sin reservar los nombres globales S3 y dominio Cognito. No es inventario multirregional.

Parámetros públicos regionales SSM confirmados para Amplify, Lambda, DynamoDB, Cognito IDP, API Gateway, SSM, Logs, CloudWatch, SNS, Bedrock Runtime y S3. Lambda 10 ejecuciones concurrentes sin reserva, ZIP directo 50 MiB y descomprimido 250 MiB. API Gateway 10.000 rps y ráfaga 5.000, superiores al límite de aplicación. Nova Lite v1 ACTIVE, AUTHORIZED, AVAILABLE con ON_DEMAND. Micro v1 solo perfil. No se identificó cuota directa Lite en el listado. Los 400 RPM interregionales no son aplicables. Mantener LOCAL hasta prueba autorizada.

SimulatePrincipalPolicy sobre recurso genérico y aws:RequestedRegion Ohio permitió 22/22 acciones de muestra para presupuesto, bucket y objetos, roles y PassRole, Lambda, tablas, API, pool, distribución, Amplify, logs, SNS, alarmas, SSM e inferencia. En us-east-1 denegó explícitamente 15/22, incluidas las cinco de S3. Permitió las tres de IAM, ModifyBudget, CreateDistribution, CreateLogGroup e InvokeModel en simulación. No mover cargas fuera de Ohio. [Matriz](iam.md). Sin prueba de permisos efectivos sobre ARN finales, SCP, políticas de sesión o límites del plan.

Terraform 1.17.3, AWS 6.75.0, allowed_account_ids privado, estado S3 Ohio con use_lockfile, bootstrap separado y presupuesto en us-east-1. Confirmar permisos de bloqueo y versiones, custodio, destinatario y elegibilidad antes de cada fase. [Costes actualizados](costes.md). Sin plan conectado, escrituras, auditorías ni inferencia.

## 4.2 · Verificación previa del 13/12/2026

Autorización financiera recibida para un único NUVARKIS-Monthly-Budget. STS confirmó rol temporal, plan FREE y vencimiento concordante con 4.1. La evidencia saneada no permite cotejar por sí sola el identificador de cuenta. DescribeBudgets devolvió cero presupuestos sin página siguiente. Simulación en us-east-1 permitió ViewBudget, ModifyBudget, DescribeBudgetAction y las cuatro operaciones de contactos de verificación. No prueba permisos efectivos. Módulo local alineado con el nombre autorizado. fmt, validate y prueba gross con proveedor simulado correctos.

## 4.2 · Alta y lectura posterior del 13/12/2026

El titular confirmó el destino. STS coincidió con la terminación aprobada. DescribeBudgets sin paginación pasó de cero a uno. Única operación de escritura solicitada a AWS MCP, CreateBudget con cuatro notificaciones. Sin SNS, infraestructura de aplicación, cambios IAM ni acciones de presupuesto. No aplicar la raíz budget como recurso nuevo. Una eventual importación requiere permiso y custodia cifrada del estado fuera de Git.

DescribeBudget confirmó NUVARKIS-Monthly-Budget, COST mensual de USD 5, sin filtros de cuenta, IncludeCredit e IncludeRefund desactivados. DescribeNotificationsForBudget devolvió ACTUAL 50, 80 y 100 y FORECASTED 100, todos GREATER_THAN en OK, sin alarmas. La respuesta de listado omitió ThresholdType. Se especificó PERCENTAGE al crear y se repitieron las cuatro consultas DescribeSubscribersForNotification con PERCENTAGE explícito. Un suscriptor directo por regla, todos coincidentes con la dirección autorizada. DescribeBudgetActionsForBudget devolvió cero acciones.

ListEmailContacts devolvió inactive para el contacto. Pendiente de activación por el destinatario y de evidencia de entrega de una alerta real. No se generó gasto de prueba. Mantener abierta 4.2 y sin ejecutar 4.3.

## Reanudación del 14/12/2026

AWS MCP solo lectura. STS, DescribeBudget, DescribeNotificationsForBudget, cuatro DescribeSubscribersForNotification y ListEmailContacts. Gasto indicado USD 0,031 de 5. Los cuatro umbrales anteriores siguen OK con un suscriptor cada uno que coincide con el contacto inactive. Sin prueba de entrega. ListBuckets sin buckets. No hay backend S3 de esta cuenta que consultar ni archivos tfstate encontrados en el checkout. No ejecutar init, apply ni import.

Los SHA-256 de los tres archivos de demo.zip y los cinco de private.zip coinciden con sus manifiestos y los contenidos con frontend/dist. No implica publicación. GitHub main 61a8ebc con validación exitosa 49149870136. Se mantienen las pruebas locales anteriores. Sin nuevas aprobaciones cloud.

### 4.2 · Diagnóstico de activación del 14/12

Relectura de AWS Budgets y Notifications Contacts, COST mensual USD 5, gasto indicado USD 0,031, cuatro reglas OK, mismo contacto inactive. CloudTrail en us-east-1 registra CreateEmailContact y SendActivationCode sin error el 13/12 a las 20:30 UTC, sin ActivateEmailContact observado. El enlace original venció 12 horas después. No se conoce la causa de la falta de confirmación en el buzón. Usar [SendActivationCode](https://docs.aws.amazon.com/notificationscontacts/latest/APIReference/API_SendActivationCode.html) con el ARN existente una sola vez tras autorización. [Verificación de Budgets](https://docs.aws.amazon.com/cost-management/latest/userguide/budgets-email-recipients.html). La activación no acredita entrega de alerta. Primer umbral de gasto real superior a USD 2,50. Sin gasto inducido.

4.3 autorizada condicionalmente según tasks.md. Revisados main.tf del bootstrap y versions.tf del entorno, configuración local consistente. Sin reenvío, apply ni prueba remota del bloqueo. Pendiente confirmar entrega antes de abrir la puerta de operación.

### Actualización del titular del 14/12 a las 22:22 ART

4.2 exige configuración completa y activación. Entrega natural pendiente sin bloquear 4.3. Reconfirmados COST mensual de USD 5 sin filtros, créditos ni reembolsos, umbrales porcentuales ACTUAL 50/80/100 y FORECASTED 100, comparación estricta, un mismo destinatario EMAIL y cero acciones. SendActivationCode aceptado una vez para el contacto original. Autorización consumida. No repetir. Esperar estado active.

### Evidencia de desarrollo guiado por especificaciones

El equipo eligió SDD con OpenSpec, Active Stack, Engram y Codex. La alternativa SDD fue comunicada por el titular. Los seis [cambios archivados](../) permiten seguir la evolución hasta el commit 61a8ebc. En C-07 la [propuesta](proposal.md) delimita el alcance, las [especificaciones](specs/) definen escenarios, el [diseño](design.md) recoge decisiones y las [tareas](tasks.md) enlazan la ejecución con esta verificación. Engram conserva los puntos de reanudación y autorizaciones fuera del repositorio. Active Stack separa aprobación local y operaciones cloud.

Preparación local de 4.3. Terraform 1.17.3 y proveedor 6.75.0 presentes. Directorio vacío fuera de OneDrive con EFS y acceso exclusivo del usuario. ListBuckets sin buckets tras el reenvío. Sin plan ni apply. Validación OpenSpec estricta y Gitleaks del cambio correctos.

### 14/12 · Sustitución del criterio anterior por el titular

4.2 cerrada con presupuesto de USD 5 y suscripciones verificadas. Contacto inactive y entrega pendientes, sin nuevos reenvíos. Antes de 4.3 AWS Budgets indicó USD 0,031 y ListBuckets devolvió cero. Plan revisado, un bucket y cuatro configuraciones propias. Sin IAM. Riesgo de cargos sin aviso y datos diferidos. Aplicar controles manuales de operacion.md.

### 4.3 completada y 4.4 en revisión · 14/12 ART

Apply de plan SHA-256 02EB1537A081E66DECF696A6E48999E49BF72E208BF3767D8D288D1F3D773DD7. Cinco altas Terraform correspondientes a un único bucket y sus ajustes. S3 confirmó titular esperado, us-east-2, AES256, versiones activas, cuatro bloqueos públicos, política no pública y denegación sin TLS. Sin cambios IAM. Plan de control sin deriva. Gasto informado antes y después USD 0,031. Las alertas siguen sin entrega acreditada.

Estado bootstrap y copia v1 cifrados fuera de Git y OneDrive. Hash, serial y lineage coincidentes. Terraform leyó cinco recursos de la copia. Backend del entorno inicializado con cifrado y use_lockfile. Dos procesos concurrentes, segundo rechazado con precondición fallida, primero finalizó correctamente. Dos versiones de bloqueo con marcadores de borrado y cero objetos vigentes. Aún no hay estado principal que restaurar. No se realizó restauración destructiva.

Plan principal SHA-256 9BD5C5EF94C8E80A22B0CA68959FBCA13F58CC01205CFF880BC1A36D8F10BEA1 generado 14/12 22:28:26 ART sobre 61a8ebc más cambios locales C-07, workspace default. Caduca en 24 horas o ante cambios de entradas, estado o infraestructura. 46 altas, sin reemplazos, cambios ni bajas. Sin apply. Tres roles y tres políticas para Lambda, tres funciones y alias, dos tablas, Cognito, API sin rutas, hosting sin publicar, monitoreo y SNS. Se propuso el mismo correo del presupuesto para SNS, pendiente de aprobación. El apply enviaría una solicitud de confirmación independiente. Sin Scan ni inferencia. Versiones SSM propuestas 1 para reference y cursor. DescribeParameters devolvió cero bajo el prefijo. Se necesita autorización separada antes de generar secretos. Revisar elegibilidad del plan FREE y permisos efectivos antes de ejecutar. No ejecutar sin aprobación.

### A y B · 14/12

Antes de aplicar se verificaron hash del plan guardado, cuenta y región, digest del ZIP, controles deshabilitados y 46 altas sin cambios destructivos. Confianza IAM limitada a Lambda. Coste informado USD 0,031. KMS GenerateRandom, 32 bytes independientes por parámetro. PutParameter sin sobrescritura y DescribeParameters confirmaron reference y cursor Standard SecureString v1 con alias/aws/ssm. Gasto informado antes y después de B USD 0,031.

Comprobaciones durante Apply. Tablas audits y quota ACTIVE, cifrado y TTL habilitados, PITR en audits. PutItem condicional sintético en quota y lectura consistente idéntica, con TTL de una hora. No repetir. No se escribieron auditorías. Cognito Essentials con MFA obligatorio y altas solo administrativas. Tres roles, cada uno con una política runtime y cero políticas administradas adjuntas. CloudWatch Logs, actualización de cuotas y acceso diferenciado a auditorías. Solo read y scan con lectura SSM. Sin acciones administrativas, inventario real ni Bedrock. Suscripción SNS pendiente de confirmación.

### Resultado A · 14/12 22:38 ART

Apply del plan aprobado 9BD5C5EF completado con 46 altas, cero actualizaciones y cero bajas. Gasto AWS Budgets posterior USD 0,031, sujeto a retraso. S3 contiene el estado principal y no hay bloqueo vigente. Terraform registra 46 pares tipo e ID distintos y tres fuentes de datos. Sin duplicados detectados en el inventario revisado. Dos buckets privados, bloqueo público completo, AES256 y versiones. Tres alarmas. CloudFront Deployed y deshabilitado. Amplify jury sin trabajos de publicación.

Tres alias live Python 3.14 activos en versión 1, mismo SHA-256 que el paquete revisado. Invoke directo sin identidad devolvió 401 en los tres sin errores de ejecución. No prueba lógica autorizada. HTTP API con una etapa, tres integraciones, autorizador JWT con una audiencia y cero rutas. Sin auditoría, inferencia ni flujo de invitados.

Plan posterior 0 altas, 1 actualización, 0 bajas. Solo custom_headers de Amplify. El plan usa un mapa YAML customHeaders y AWS devuelve la lista JSON. Coinciden patrón y dos pares de cabecera tras normalizar espacios de plegado YAML. Diferencia de representación documentada, sin aplicar ni ocultar. Verificar cabeceras HTTP al publicar. No afirmar plan vacío.

Próxima decisión del titular. Publicar solo demo.zip SHA-256 A35F4B1D619EA4FA1C259497D192418F2705A99F505DE49A25FA29A1A941ACC4 en jury. Separar permisos de plan de acceso privado, dos invitados, dos auditorías acotadas, una inferencia regional y cierre. Sin permisos nuevos hasta confirmación.

### C

Amplify jury job 1 SUCCEED. https://jury.d2odj53ivobp4n.amplifyapp.com HTTPS 200 anónimo, 3 hashes coincidentes, CSP connect-src none, cuatro vistas y cero llamadas privadas. Gitleaks limpio. USD 0,031 antes y después. D en planificación.

### D

USD 0,031 antes y después. Plan EB96CE0B, seis rutas JWT y seis permisos limitados, stage y CloudFront activados. 12 altas 2 cambios sin bajas. Dos invitados MFA confirmados, PKCE independiente 200 en ambos. Cognito envía COOP same-origin y rompe window.opener en el cliente privado. Pendiente corrección autorizada. No repetir altas.

### E

Plan D3BFB5E4 tres cambios sin altas ni bajas. USD 0,031 antes y después. Dos POST 201 consumidos, no repetir. Seis controles, score numérico, historial y par 200, otro usuario vacío y detalle ajeno 404. Sin publicar datos reales.

### F

Plan B8729C9C tres cambios solo assist, modelo regional Nova Lite. USD 0,031 antes y después. Una única solicitud de asistente consumida, HTTP 200 LOCAL y explicación local comprobada. No reintentar. Inferencia válida sin acreditar.

### G

CloudWatch confirmó una invocación regional, 149 tokens de entrada y 72 de salida. Validación rejected y retorno LOCAL, sin reintento. Plan 41A42B95 retiró permisos temporales y desactivó Scan y Bedrock con seis actualizaciones y cero bajas. Alias live v3 confirmados. USD 0,031 antes y después. API directa sin JWT 401, JWT sin alcance 403, detalle ajeno 404. Dos auditorías conservadas, score y cobertura coinciden entre resumen y detalle. Sin nuevos escaneos.

### Límites de cierre

5.2 y 5.5 continúan abiertas. Autenticación real con PKCE y MFA comprobada con un cliente de prueba independiente. Cognito devuelve Cross-Origin-Opener-Policy same-origin, callback.html se carga con window.opener nulo y la aplicación privada no recibe el resultado. El aislamiento de objetos se comprobó con dos usuarios, sin cursor real porque dos elementos no alcanzan la página de diez. No se verificó toda la caché del cliente privado. No generar más auditorías.

5.4 sigue abierta por ausencia de una explicación aceptada de Nova Lite. CloudWatch registró rejected, sin capturar la salida ni el prompt. Sin permiso para otra llamada. 5.6 pendiente de acordar retirada. La revisión de eventos recientes de los tres grupos Lambda no detectó indicadores de credenciales o identificadores de auditoría en la muestra. No asegura ausencia universal. Plan de control sin aplicar, solo persiste la diferencia de representación de Amplify. SNS y correo presupuestario sin entrega acreditada.

### Corrección privada autorizada del 14/12 · sustituye la incidencia COOP anterior

Se conservaron MFA, PKCE S256, state, nonce y validación JWT en API Gateway. Se descartan los tokens ID y refresh. En lugar de depender de window.opener, el callback limpia la URL y usa un canal de mismo origen por intento. No hay secretos guardados por el cliente en almacenamiento web. Se publicaron solo dos scripts privados y dos HTML, con invalidación de tres rutas CloudFront. AWS Budgets informó USD 0,031 antes y después, sujeto a demora. Se mantuvo intacta la demo de Amplify, HTTP 200 sin sesión, tres hashes y cuatro vistas confirmados de nuevo.

Cognito real desde la interfaz, TOTP, callback, canje 200, Security Overview, historial y detalle 200. JWT manipulado 401. Al cerrar sesión se vuelve a Access required. En el mismo navegador, dos resultados para el primer usuario y cero para el segundo. Cache-Control no-store y almacenamiento web vacío. Para comprobar cursores sin crear registros, se ejecutó localmente el adaptador DynamoAudits contra la tabla real, con paginación de un elemento solo en el proceso y clave aleatoria efímera. El primer usuario recorrió dos páginas distintas y el otro recibió INVALID_CURSOR. No se cambió el tamaño de página desplegado ni se usó la clave de producción. Con dos elementos y límite diez, el API desplegado no emite cursor.

5.4. El registro rejected acredita rechazo de formato o contenido, sin salida guardada para atribuir una causa exacta. Una explicación plausible es copiar el objeto entero con phrases. Se separaron descripciones y objetos permitidos en el prompt local. La validación conserva las dos claves exactas, los pares compatibles y el rechazo de duplicados, Markdown y texto adicional. Se probaron ambas elecciones para las seis reglas y respuestas inválidas. Sin despliegue de backend ni invocación nueva. 244 pytest, 51 Vitest, typecheck y tres Playwright de acceso y proxy correctos.

La colección de archivos se cotejó por HTTPS contra los manifiestos SHA-256. Tres respuestas de Amplify y cinco de CloudFront, todas 200 y coincidentes. En una muestra secuencial, los tiempos de descarga por archivo fueron 26–293 ms y 25–555 ms respectivamente. Seis ejecuciones Lambda de lectura registraron entre 21,83 y 1435,03 ms. No son garantías de latencia. Archivo privado corregido SHA-256 950e918bf4f9b0f6b0c633d9139f5b072e0ff8c7c8fbf1692b9e9d10640b1f25. No se publicó el ZIP local del backend.

La sesión del segundo invitado expiró de forma natural tras el intervalo configurado de cinco minutos. Se restauró Access required, sin entradas en localStorage ni sessionStorage. El mismo JWT vencido obtuvo 401. Se cierran 5.2 y 5.5. El procedimiento de retirada se encuentra en operacion.md. No se ejecutó. El registro previo de incidencias se conserva como historial.

## Decisión final del titular · 14/12/2026

Aprobados el cierre y archivo de C-07. Se acepta 5.4 con una inferencia real y fallback validado, sin acreditar una respuesta aceptada. No desplegar el cambio de prompt ni repetir la inferencia. Para 5.6 se aprueba el procedimiento de [retirada](operacion.md). Mantener los sitios disponibles durante la evaluación. La autorización no incluye eliminar recursos. Los apartados anteriores conservan la cronología de la verificación.

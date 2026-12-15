# Presupuesto del MVP

Modelo del 13 de diciembre de 2026 en USD, Ohio y distribución privada a Norteamérica como referencia. Estimación bruta previa a descuentos e impuestos. Tarifas de ejemplo publicadas por AWS y supuestos de planificación indicados abajo. No es una cotización de la cuenta. Sustituir precios regionales, geografía del jurado, volúmenes y condiciones de plan antes de aprobar.

| Servicio | Inicial 1 día | Evento 3 días | Bajo tráfico 30 días | Inactivo 30 días |
|---|---:|---:|---:|---:|
| Amplify builds y almacenamiento | 0.02004 | 0.10012 | 0.20115 | 0.00115 |
| Amplify transferencia pública | 0.00150 | 0.30000 | 0.75000 | 0.00000 |
| CloudFront HTTPS y salida privada | 0.00095 | 0.02000 | 0.05250 | 0.00000 |
| S3 estáticos y estado | 0.00069 | 0.00236 | 0.00870 | 0.00460 |
| API Gateway HTTP | 0.00000 | 0.00030 | 0.00300 | 0.00000 |
| Lambda | 0.00000 | 0.00219 | 0.01360 | 0.00000 |
| DynamoDB, cuotas y PITR | 0.00008 | 0.00355 | 0.06500 | 0.04500 |
| Cognito Essentials | 0.00000 | 0.03000 | 0.07500 | 0.00000 |
| Bedrock Lite | 0.00000 | 0.00200 | 0.02002 | 0.00000 |
| CloudWatch | 0.01106 | 0.04060 | 0.35300 | 0.30000 |
| SNS y margen de avisos | 0.00000 | 0.01000 | 0.01000 | 0.00000 |
| Total USD | 0.03432 | 0.51111 | 1.55197 | 0.35075 |

Redondeo a cinco decimales. Las columnas son escenarios separados. Inicial más evento supone unos 0,55 USD. El mes inactivo conserva alarmas, sitios, estado, 0,1 GB en tablas y su protección. Es una previsión sin visitantes, no un mínimo garantizado. Eliminar únicamente hosting de demo no detiene cargos del resto.

## Volúmenes reproducibles

| Cantidad | Inicial | Evento | Mensual | Inactivo |
|---|---:|---:|---:|---:|
| Minutos de build presupuestados | 2 | 10 | 20 | 0 |
| GB demo / privados | 0,01 / 0,01 | 2 / 0,2 | 5 / 0,5 | 0 / 0 |
| Solicitudes HTTPS privadas | 100 | 3000 | 10000 | 0 |
| API totales / Scan / inferencias | 0 / 0 / 0 | 300 / 20 / 30 | 3000 / 100 / 300 | 0 / 0 / 0 |
| Usuarios activos | 0 | 2 | 5 | 0 |
| GB medios DynamoDB / GB de logs ingeridos | 0,005 / 0,002 | 0,03 / 0,02 | 0,1 / 0,1 | 0,1 / 0 |
| S3 PUT / GET | 100 / 100 | 300 / 1000 | 500 / 4000 | 0 / 0 |

## Bases del cálculo y fuentes

- [Amplify Hosting](https://aws.amazon.com/amplify/amplifyhosting/). 0,01 por minuto estándar, 0,023 por GB-mes sobre 0,05 GB y 0,15 por GB servido. Subir ZIP precompilado puede evitar los minutos imputados. Sin SSR, WAF contratado ni builds por push.
- [CloudFront](https://aws.amazon.com/cloudfront/pricing/) y [S3](https://aws.amazon.com/s3/pricing/). Supuestos de pago por consumo de 0,085 por GB y 0,01 por 10.000 HTTPS, 0,2 GB S3 Standard a 0,023 por GB-mes, 0,005 por mil PUT y 0,0004 por mil GET. Confirmar tarifa por ubicación, opción de distribución y elegibilidad del origen. Se cuenta la salida privada una sola vez. Si se factura además el origen, reservar 0,09 por GB adicional. Sin dominio comprado ni invalidaciones masivas.
- [HTTP API](https://aws.amazon.com/api-gateway/pricing/) a 1 por millón de solicitudes pequeñas. [Lambda](https://aws.amazon.com/lambda/pricing/) x86 a 0,20 por millón y 0,0000166667 por GB-s. Scan 512 MiB × 10 s, Assist 256 MiB × 2 s, restantes 256 MiB × 0,2 s. Incluir arranque al recalibrar.
- [DynamoDB Standard](https://aws.amazon.com/dynamodb/pricing/on-demand/) con [referencia de unidades](https://aws.amazon.com/blogs/database/cost-effective-bulk-processing-with-amazon-dynamodb/). 0,625 por millón de WRU y 0,125 por millón de RRU. Aproximar ocho de cada una por petición incluyendo cuotas transaccionales y 32 WRU adicionales por Scan. Almacenamiento y PITR estimados en 0,25 + 0,20 por GB-mes sobre todo el volumen por prudencia. Una página de 800 KiB o ítems de 350 KiB cuestan más que el promedio.
- [Cognito Essentials](https://aws.amazon.com/cognito/pricing/). Valorar cada usuario directo a 0,015 por MAU incluso si entra en la franquicia. Sin SMS, federación empresarial ni clientes máquina a máquina. Revisar correo de invitación y límites de envío.
- [Bedrock](https://aws.amazon.com/bedrock/pricing/) y [referencia Nova Lite](https://aws.amazon.com/blogs/machine-learning/prompting-for-the-best-price-performance/). 600 tokens de entrada y 128 de salida por llamada a 0,06 y 0,24 por millón respectivamente. Son tokens estimados, el límite de entrada de C-06 es en bytes. Con LOCAL el coste de inferencia es cero.
- [CloudWatch](https://aws.amazon.com/cloudwatch/pricing/). Supuestos de tres alarmas estándar a 0,10 por mes, 0,50 por GB ingerido más 0,03 por GB almacenado, imputando un mes de almacenamiento aunque se retenga siete días. [SNS](https://aws.amazon.com/sns/pricing/) con provisión de 0,01 por escenario activo, sin SMS. Prorratear partidas mensuales por días sobre 30.
- [Parameter Store estándar](https://aws.amazon.com/systems-manager/pricing/) con rendimiento normal, sin claves KMS de cliente, IAM sin cuota base, Terraform CLI local y [Budgets de seguimiento](https://aws.amazon.com/aws-cost-management/aws-budgets/pricing/) sin acciones ni informes de pago. Coste incremental supuesto cero. Sin NAT, IPv4 dedicada ni runners AWS. Facturación de GitHub fuera del modelo.

## Contención

El plan FREE activo tiene crédito positivo observado y vencimiento informado para 2027-06-09. [Condiciones de AWS](https://docs.aws.amazon.com/awsaccountbilling/latest/aboutv2/free-tier-plans.html) contemplan fin anticipado al agotar crédito, restricciones de servicios y cierre de cuenta. La [oferta pública](https://aws.amazon.com/free/) anuncia hasta 200 USD para altas elegibles. No implica ese saldo disponible aquí. Verificar crédito consumible y exportación segura de datos antes del evento. No cambiar de plan sin decisión económica expresa.

Proponer un presupuesto mensual de cuenta de 5 USD, coste bruto excluyendo créditos y reembolsos, alerta real al 50 %, 80 % y 100 % y prevista al 100 % cuando haya datos. Confirmar destinatario real fuera del repositorio y evidencia de suscripción y entrega. [Budgets puede avisar tarde](https://docs.aws.amazon.com/cost-management/latest/userguide/budgets-managing-costs.html) y no es un límite duro.

A 2,50 USD revisar consumo y bloquear builds no esenciales. A 4 USD suspender inferencia y nuevas auditorías con autorización operativa previamente acordada. A 5 USD o crecimiento anómalo contener la publicación y escalar al responsable. Verificar saldo y costes al abrir y cerrar cada jornada. Mantener cuotas y límites aun con créditos. El riesgo dominante es el tráfico público. 35 GB de Amplify a tarifa bruta ya representan 5,25 USD. El límite de llamadas privadas no corta esa transferencia. Definir ventana de publicación y responsable de retirada. Tras el evento deshabilitar acceso y revisar recursos residuales mediante plan aparte.

## Actualización de Apply local

Los builds salen de la máquina local y Amplify no tiene ejecución automática. Conservar la tabla como margen. Si se eliminan los minutos de build imputados, los escenarios inicial y evento suman aproximadamente 0,43 USD y el mes de bajo tráfico 1,35 USD. Sin inferencia serían unos 1,33 USD mensuales. Reservar además 0,01 USD por escenario activo como margen para el filtro de CloudFront Functions de /oauth2/token y validar la [tarifa de distribución](https://aws.amazon.com/cloudfront/pricing/) antes del plan. No se realizan conexiones de red en esa función. Con la provisión adicional y manteniendo los minutos de la tabla, redondear a 0,57 USD inicial más evento, 1,56 USD por mes activo y 0,35 USD por mes inactivo.

Se mantienen las tres alarmas sobre Errors de Lambda y la revisión manual de respuestas 4xx y 5xx. Los errores manejados dentro de una respuesta HTTP pueden no disparar Errors. La cuota limita trabajo admitido, no todos los costes de recepción ni de transacciones fallidas. El escenario de retirada conserva los costes recurrentes mientras existan versiones de objetos, tablas, PITR, alarmas y almacenamiento. No se volvió a consultar la cuenta en Apply.

## Revisión 4.1 · 13/12/2026

Esta previsión sustituye los totales de Apply. USD brutos sin exenciones, créditos ni impuestos. Se conservan tarifas y supuestos de las fuentes AWS anteriores, no una cotización contractual. Se añade una [consulta de Cost Explorer](https://aws.amazon.com/aws-cost-management/aws-cost-explorer/pricing/) por escenario. Evento de tres días sin el día inicial. Las columnas son independientes.

| Partida | Evento | Mes reducido | Mes alto |
|---|---:|---:|---:|
| Amplify | 0.40011 | 0.95115 | 8.10115 |
| CloudFront y margen de función | 0.03000 | 0.06250 | 0.53500 |
| S3 incluido estado | 0.00236 | 0.00870 | 0.04560 |
| HTTP API | 0.00030 | 0.00300 | 0.03000 |
| Lambda | 0.00219 | 0.01360 | 0.13600 |
| DynamoDB y PITR | 0.00355 | 0.06500 | 0.65000 |
| Cognito Essentials | 0.03000 | 0.07500 | 0.75000 |
| Bedrock Lite | 0.00200 | 0.02002 | 0.20016 |
| CloudWatch | 0.04060 | 0.35300 | 0.83000 |
| SNS (reserva) | 0.01000 | 0.01000 | 0.01000 |
| Cost Explorer (1 consulta) | 0.01000 | 0.01000 | 0.01000 |
| Total USD | 0.53111 | 1.57197 | 11.29791 |

El mes alto supone 60 minutos de build, 50 GB públicos, 5 GB privados, 100.000 HTTPS, 30.000 API con 1.000 Scan y 3.000 inferencias, 50 MAU, 1 GB de tablas y 1 GB de logs, 5.000 PUT y 40.000 GET. Se asume reparto uniforme. El estado comparte la estimación S3 de 0,2 GB totales más operaciones, incluidos bloqueo y versiones. Budgets solo de seguimiento, IAM y SSM estándar sin cargo base adicional según las condiciones anteriores. Revisar KMS, transferencias por geografía, retención y llamadas adicionales. Cada 10 GB públicos extra añade 1,50 USD a tarifa de referencia. Solo 50 GB servidos por Amplify ya superarían el presupuesto. Revisar transferencia y errores manualmente, sin builds por push, cerrar publicación con autorización si se dispara el tráfico. Los topes privados no protegen el hosting público.

## Control 4.2 · 13/12/2026

Autorizado NUVARKIS-Monthly-Budget de coste mensual USD 5 para toda la cuenta, sin créditos ni reembolsos. Alertas reales 50 %, 80 %, 100 % y prevista 100 % por correo directo. Sin SNS, acciones ni informes. [Tarifa AWS](https://aws.amazon.com/aws-cost-management/aws-budgets/pricing/) de seguimiento y notificaciones sin cargo adicional. Estimaciones sin cambio. No constituye tope de gasto. La facturación y los avisos pueden demorarse y la previsión depende del historial.

[Verificación del correo](https://docs.aws.amazon.com/cost-management/latest/userguide/budgets-email-recipients.html). Si está pendiente, abrir el enlace de AWS con sesión en la cuenta que registró el destinatario. Un contacto ya verificado puede activarse directamente. Una regla configurada, un destinatario activo y la recepción de una alerta por umbral son evidencias distintas. No guardar correos, enlaces ni identificadores en Git.

Alta verificada en AWS el 13/12/2026. Un presupuesto y cuatro reglas directas en OK, cero acciones. El contacto inicialmente figuró inactivo. Consultar [estado de entrega](verify.md) antes de aprovisionar. Sin cambio en la estimación. No repetir el alta mediante Terraform.

14/12. El titular acepta temporalmente operar sin correo activo. Activación y entrega pendientes, sin reenvíos. Consultar y registrar manualmente ActualSpend de AWS Budgets antes y después de cada fase. Un valor idéntico no prueba coste cero. Revisar de nuevo al actualizarse la facturación. Sin aumentos del límite ni permisos implícitos por disponer de saldo.

# C-07 · Informe operativo del 13/12/2026

**16/16 locales, 17/26 totales.** [Evidencia](verify.md) y [arquitectura editable e inventario histórico](design.md). Diagnóstico 4.1 completado. 4.2 con presupuesto creado, pendiente de activación del correo y entrega. [Propuesta 4.3](bootstrap.md) sin ejecutar. Este informe no habilita operaciones.

## Destino y alcance

Cuenta del rol temporal de la exploración, identificador reservado. Comparar por canal privado con el titular antes de fijar allowed_account_ids. Ohio (us-east-2). Diagnóstico 4.1 en [verify.md](verify.md). FREE con crédito positivo y vencimiento informado 09/06/2027, sin recursos visibles en el inventario inicial del diseño. Posteriormente se creó un presupuesto en 4.2. Reconfirmar identidad, inventario, restricciones FREE, saldo, vigencia, cuotas, permisos efectivos y precios. Ante discrepancia detenerse. No cambiar de plan.

## Inventario objetivo con todas las rutas habilitadas

- Un presupuesto mensual y un bucket S3 de estado con versionado, cifrado, bloqueo público y use_lockfile. Estados de bootstrap de presupuesto y estado separados bajo custodia cifrada externa. Probar bloqueo y recuperación de versión antes del entorno.
- Un bucket S3 de sitio privado, una distribución CloudFront con OAC y una función de borde. Una app Amplify y una rama manual exclusivamente para demo sintética.
- Un pool Cognito con dominio, servidor de recursos, tres scopes y cliente público con MFA obligatorio. Una HTTP API, un stage, un autorizador JWT, seis rutas y tres integraciones Lambda.
- Tres funciones Scan, Read y Assist con versiones, tres alias, tres roles con políticas individuales y tres grupos de logs a siete días. Dos tablas DynamoDB de auditorías y admisión. Preparar externamente dos referencias SSM SecureString versionadas para Scan y Read y el binding por destino. Tres alarmas, un tema SNS y una suscripción por confirmar.
- Son cantidades funcionales. El plan autorizado determinará las instancias y políticas auxiliares por fase. [Matriz IAM por acción y recurso](iam.md). Separar operador de presupuesto, bootstrap, planificación, despliegue y publicación. Scan inventaría y escribe, Read consulta, Assist accede al hallazgo propio y solo con permiso invoca el modelo.

## Control económico

[Desglose por servicio, volúmenes y tarifas de referencia](costes.md). USD brutos con margen de borde y minutos de build incluidos. Tres días 0,53, mes de bajo tráfico 1,57 y mes alto 11,30, incluida una consulta de costes. Escenarios independientes. Recalcular antes de aprobar, especialmente transferencia pública y logs. Presupuesto mensual de 5 USD con avisos reales a 2,50, 4 y 5 más previsión al 100 %. Verificar correo y entrega. [AWS Budgets](https://docs.aws.amazon.com/cost-management/latest/userguide/budgets-managing-costs.html) puede demorar avisos. No limita el gasto. Revisar consumo durante el evento y retirar enlaces y cerrar rutas con autorización ante abuso.

Gateway lectura 2 rps y ráfaga 4, POST 1 y 2. Por propietario y minuto 30 lecturas y 5 POST por ruta. Global diario 1000 lecturas, 50 Scan y 100 inferencias. Simultáneos 2 Scan y 1 inferencia. Rechazos también pueden generar costes. LOCAL por defecto. Solo amazon.nova-lite-v1:0 directo en Ohio tras confirmar disponibilidad y permiso, un intento de hasta 4096 bytes de entrada y 128 tokens de salida. Ante fallo volver a LOCAL. Micro y perfiles excluidos.

## Secuencia de liberación

Seguir el [procedimiento numerado, pruebas reales y rollback](operacion.md). Primero 4.1, después autorización financiera, presupuesto verificado y seguimiento manual del consumo, bootstrap separado, revisión y aprobación de cada plan con hashes. Mantener rutas, sitio, Scan y modelo cerrados durante la preparación. Aprovisionar dependencias en el orden del paso 5. Comprobar callbacks, proxy y /auth-config.json privado con origin exacto, domain y clientId. Probar dos invitados, MFA, 401/403/404, separación entre propietarios, TTL y cuotas. Auditorías e inferencia requieren permisos propios. Publicar solo demo.zip en Amplify con permiso, verificar recorrido sin tráfico privado antes de compartir URL. Nunca publicar dist completo.

Ante fallo cerrar exposición y volver al alias y manifiesto anteriores. Sin versión previa mantener cerrado. Para retirada autorizada seguir la [guía Terraform](../../../../infrastructure/terraform/README.md). Retirar primero accesos y hosting, después cómputo, permisos y datos según retención y aprobación específica. Reconciliar facturas e inventario antes de retirar presupuesto y estado. Migrar y verificar el estado antes de retirar su bucket.

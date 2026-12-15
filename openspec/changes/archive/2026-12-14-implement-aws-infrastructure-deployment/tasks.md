# Tasks

## Reanudación del 14/12/2026

4.2 cerrada por criterio revisado del titular. Activación y entrega pendientes, sin más reenvíos. 4.3 aplicada y verificada, un bucket privado en Ohio sin IAM. 4.4 y 5.1 ejecutadas. Ver verify.md para la diferencia de formato de Amplify. Fases C a G autorizadas y ejecutadas con limitaciones documentadas. Corrección de retorno autorizada y publicada solo en el entorno privado. Retirada sin ejecutar. Control manual de consumo antes y después de cada fase.

El [informe local](verify.md) distingue tareas verificadas, revisión visual y pasos cloud. La aprobación de Apply local no concede autorización para escribir en AWS. Consultar [diseño](design.md), [matriz](iam.md), [costes](costes.md) y [procedimiento](operacion.md).

## 1. Base local reproducible

- [x] 1.1 Tras aprobar Apply local, fijar versiones y checksums de Terraform y proveedor sin instalación global. Verificar inicialización sin backend y lock reproducible.
- [x] 1.2 Diseñar raíces aisladas de presupuesto, estado y entorno con exclusiones de material privado. Probar fmt, validate y rechazo de estados, planes y secretos ficticios.
- [x] 1.3 Construir ZIP Linux con SDK, contratos y tres entradas. Verificar imports fuera del checkout e igualdad de hashes en dos builds.
- [x] 1.4 Extender CI sin credenciales ni publicación. Verificar contratos, suites, builds, detección histórica de secretos, IaC y OpenSpec en ejecución aislada.

## 2. Runtime y seguridad en local

- [x] 2.1 Separar Scan, Read y Assist por rutas y dependencias. Probar denegación de rutas cruzadas y conservar las seis operaciones v1.
- [x] 2.2 Modelar roles, confianza y permisos por recurso según matriz. Validar con pruebas negativas de mutación, invocación directa e inferencia desde Scan.
- [x] 2.3 Modelar tablas, cifrado, protección de borrado, PITR, retención y claves SSM. Comprobar consistencia, vencimiento, rotación y UNVERIFIED con dobles.
- [x] 2.4 Implementar admisión distribuida y límites de Gateway. Probar carreras, ventanas, liberación, expiración, fallo cerrado y 429 sin trabajo extra.
- [x] 2.5 Configurar funciones, alias, bandera regional y límites. Probar rechazo de Micro y perfiles, fallback LOCAL y plazos sin invocar AWS.
- [x] 2.6 Modelar logs, métricas, tema, alarmas y presupuesto. Comprobar retención, marcadores privados ausentes y umbrales mediante tests estáticos.

## 3. Acceso y entrega web en local

[Criterios visuales verificados en ambos tamaños](mockups/verify/)

[Maqueta aprobada](mockups/access.html) · [Capturas](mockups/previews/) · [Verificación visual y límites](verify.md)

- [x] 3.1 Modelar pool, aplicación pública, JWT, scopes e integraciones exactas. Probar firma y claims inválidos con claves efímeras y contrato del autorizador.
- [x] 3.2 Revisar la política visual antes de cambiar la interacción privada. Registrar aprobación de mockups aplicables antes del código y verificar su revisión.
- [x] 3.3 Conectar login gestionado con PKCE y sesión efímera. Probar callback, replay, cancelación, salida, expiración y cambio de identidad sin almacenamiento persistente.
- [x] 3.4 Modelar front privado y proxy. Verificar CSP, HTTPS, Authorization, query, POST, no-store, errores y timeout de creación sin reenvío.
- [x] 3.5 Modelar Amplify manual solo para demo. Verificar manifiestos disjuntos, recorrido sintético y cero conexiones privadas en Playwright.
- [x] 3.6 Ejecutar regresiones locales C-01 a C-06, accesibilidad y validación estricta. Documentar resultados y límites antes de pedir cualquier escritura cloud.

## 4. Puertas de autorización cloud

[Diagnóstico 4.1](verify.md) y [previsión](costes.md). 4.2 autorizada el 13/12/2026 solo para un presupuesto y sus cuatro avisos directos. Presupuesto creado. Pendientes activación del correo y evidencia de entrega. [Verificación](verify.md). [Propuesta 4.3 sin ejecutar](bootstrap.md).

- [x] 4.1 Reconfirmar destino, permisos y restricciones del plan con diagnóstico autorizado. Entregar informe saneado y previsión recalculada.
- [x] 4.2 Solo con permiso financiero específico, configurar presupuesto y verificar configuración, umbrales y suscripciones. Activación pendiente no bloqueante. Registrar aparte la primera alerta natural sin inducir gasto.
- [x] 4.3 Solo con autorización del bootstrap, establecer estado protegido. Verificar bloqueo, versionado y procedimiento de recuperación.
- [x] 4.4 Revisar plan vigente, acciones y ARN, costes y hashes. Obtener aprobación explícita por fase con evidencia de cuenta y región fuera del repositorio.

## 5. Ejecución y validación real condicionadas

- [x] 5.1 Ejecutar únicamente los planes aprobados. Verificar recursos, versiones, acceso cerrado y ausencia de deriva inesperada.
- [x] 5.2 Validar integración Cognito y DynamoDB con dos invitados autorizados. Demostrar 401, 403, 404 y aislamiento de cursores y cachés.
- [x] 5.3 Tras permisos independientes, comprobar los seis controles existentes y dos auditorías acotadas sin crear exposiciones. Contrastar persistencia, comparación y score.
- [x] 5.4 Aceptada por el titular con limitación. Una inferencia regional real, respuesta rechazada y fallback LOCAL. Sin respuesta aceptada ni despliegue del ajuste local.
- [x] 5.5 Con permiso de publicación, desplegar los dos builds. Verificar E2E privado, tiempos y demo pública sin sesión ni variación del consumo privado.
- [x] 5.6 Costes, registros, alarmas y reversión de permisos revisados. Procedimiento aprobado para después de la evaluación. Sin autorización de eliminación.

## Workflow follow-up

- Presentar Verify y solicitar aprobación de Archive únicamente después de revisar las pruebas y limitaciones reales.

## Punto de control A y B

El titular aprobó el plan exacto de 46 altas, SNS e IAM, más dos parámetros SSM. Apply completado, 46 altas. No repetir. Antes de cualquier cambio revisar la diferencia de formato de cabeceras. Ambos parámetros confirmados en versión 1. Autorización posterior C a G consumida para dos auditorías y una inferencia. No repetir.

- C · Amplify jury job 1 SUCCEED. https://jury.d2odj53ivobp4n.amplifyapp.com HTTPS 200 anónimo, 3 hashes coincidentes, CSP connect-src none, cuatro vistas y cero llamadas privadas. Gitleaks limpio. USD 0,031 antes y después. D se detalla debajo.

- D · USD 0,031 antes y después. Plan EB96CE0B, seis rutas JWT y seis permisos limitados, stage y CloudFront activados. 12 altas 2 cambios sin bajas. Dos invitados MFA confirmados, PKCE independiente 200 en ambos. Cognito envía COOP same-origin y rompe window.opener en el cliente privado. Corregido después en el cliente privado. No repetir altas.

- E · Plan D3BFB5E4 tres cambios sin altas ni bajas. USD 0,031 antes y después. Dos POST 201 consumidos, no repetir. Seis controles, score numérico, historial y par 200, otro usuario vacío y detalle ajeno 404. Sin publicar datos reales.

- F · Plan B8729C9C tres cambios solo assist, modelo regional Nova Lite. USD 0,031 antes y después. Una única solicitud de asistente consumida, HTTP 200 LOCAL y explicación local comprobada. No reintentar. Invocación comprobada en G, sin respuesta aceptada.

- G · CloudWatch confirmó una invocación regional, 149 tokens de entrada y 72 de salida. Validación rejected y retorno LOCAL, sin reintento. Plan 41A42B95 retiró permisos temporales y desactivó Scan y Bedrock con seis actualizaciones y cero bajas. Alias live v3 confirmados. USD 0,031 antes y después. API directa sin JWT 401, JWT sin alcance 403, detalle ajeno 404. Dos auditorías conservadas, score y cobertura coinciden entre resumen y detalle. Sin nuevos escaneos.

## Cierre de comprobaciones privadas del 14/12

5.2 y 5.5 verificadas con los límites descritos en verify.md. Sesión real vencida, pantalla de acceso restaurada, JWT vencido 401. Sin auditorías ni inferencias adicionales. El titular aceptó los límites de 5.4 y aprobó el procedimiento de 5.6. El ajuste de prompt solo existe localmente. Priorizar grabación con presentacion.md. Archivo aprobado el 14/12/2026.

# NUVARKIS · Entrega de la hackathon AWS desde Cero

## Descripción para pegar en el formulario

NUVARKIS ayuda a equipos pequeños a evaluar la seguridad de su cuenta AWS. Examina seis controles de S3, EC2, IAM y CloudTrail. Muestra la puntuación junto con la cobertura, compara auditorías y explica qué hallazgos aparecieron, persistieron o se resolvieron. Cuando falta evidencia, evita presentar una mejora engañosa. Cada hallazgo incluye una guía de corrección manual.

La demo pública de Amplify usa datos sintéticos. La aplicación privada utiliza CloudFront, Cognito con MFA, API Gateway, Lambda y DynamoDB. Verificamos dos auditorías reales y el aislamiento entre usuarios. En una prueba con Amazon Bedrock, el validador rechazó la respuesta de Nova Lite y el asistente ofreció la explicación local. El desarrollo siguió SDD con OpenSpec, Active Stack, Engram y Codex.

## Enlaces

- [Demo para el jurado](https://jury.d2odj53ivobp4n.amplifyapp.com)
- [Repositorio público](https://github.com/plateroignacio/Hackaton-Codigo-Facilito-AWS-Platero-Ignacio)
- [Diagrama editable y recorrido](../README.md#arquitectura-desplegada-de-c-07)
- [Guion de 4 min 20 s](../openspec/changes/archive/2026-12-14-implement-aws-infrastructure-deployment/presentacion.md)
- [Evidencias de pruebas y metodología](../openspec/changes/archive/2026-12-14-implement-aws-infrastructure-deployment/verify.md)

## Convocatoria y comprobaciones

La [convocatoria pública](https://codigofacilito.com/aws/hackathon) y el [anuncio del organizador](https://6.codigofacilito.com/articulos/aprende-aws-desde-cero-bootcamp-hackathon-info) describen el evento. El registro consultado estaba cerrado. No se pudo cotejar el formulario final completo. La tabla distingue sus fuentes para no atribuir condiciones al organizador sin confirmación.

| Punto | Fuente | Situación |
|---|---|---|
| Desarrollar y desplegar un proyecto con AWS | Anuncio | Cumplido. Demo y entorno privado verificados. |
| Elegir una vertical | Convocatoria | Inteligencia de Datos encaja con el análisis de hallazgos. Confirmar la vertical registrada. |
| Uso de Kiro o alternativa SDD | Convocatoria y titular | La página menciona Kiro. El titular indicó que SDD era una alternativa. Se utilizó SDD y no se acredita uso de Kiro. Confirmar la opción en el formulario. |
| Fecha de entrega | Convocatoria y titular | La página indica 14 de diciembre. El titular informó 15/12/2026 a las 02:59 de Argentina. Confirmar zona y enviar cuanto antes. |
| Repositorio, README, diagrama, demo y descripción | Alcance de entrega indicado por el titular | Preparados. El acceso privado requiere invitación y no es necesario para evaluar la demo. |
| Video inferior a cinco minutos | Titular | Guion listo. Faltan grabación, publicación y enlace visible para el jurado. |
| Envío | Titular | Pendiente. Revisar campos adicionales y guardar comprobante. |

## Última revisión

Grabar solo la demo sintética y el diagrama. Evitar consola de AWS, correos, credenciales y resultados reales. Probar demo, repositorio y video en una ventana privada. La inferencia y las nuevas auditorías están deshabilitadas. El ajuste local del prompt no se desplegó. Mantener los sitios disponibles durante la evaluación.

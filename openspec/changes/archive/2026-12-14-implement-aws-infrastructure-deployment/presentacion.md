# NUVARKIS · Guion de demostración

Duración prevista de 4 min 20 s con navegación. Grabar solo la demo sintética y el diagrama del README. Ocultar sesiones, cuentas y notificaciones.

## 0:00–0:30 · Overview

«Al revisar una cuenta AWS, ¿cómo sabemos si mejoró la seguridad o si simplemente pudimos observar menos recursos? NUVARKIS muestra la puntuación junto con la cobertura. Vamos a comprobarlo con datos sintéticos, sin conectar una cuenta del jurado.»

## 0:30–1:20 · Findings

Abrir un hallazgo. Leer su título y señalar una evidencia concreta. Desplegar la guía y mostrar cómo verificar la corrección.

«El motor evalúa seis controles. Desde este resultado podemos revisar qué se observó y decidir qué hacer. La guía deja la decisión en manos del equipo. NUVARKIS no modifica los recursos.»

## 1:20–2:20 · History

Elegir Baseline del 6 de diciembre y Current del 12. Abrir Review changes y señalar un hallazgo persistente.

«Ganamos 15 puntos. Al comparar las dos fechas aparecen dos hallazgos resueltos, dos persistentes y uno nuevo. Aunque el resultado global mejoró, este problema sigue presente. La comparación muestra lo observado en ambos extremos del período.»

## 2:20–3:05 · Cobertura incompleta

Cambiar Baseline al 9 de diciembre. Mantener el aviso visible.

«Ahora falta evidencia para comparar. Si interpretáramos la ausencia de datos como una corrección, podríamos celebrar una mejora ficticia. Por eso dejamos la diferencia sin calcular.»

## 3:05–4:00 · Arquitectura desplegada

Mostrar el diagrama y seguir primero la rama pública y después la privada.

«La demo pública se sirve desde Amplify con datos sintéticos. El cliente privado usa CloudFront y Cognito con segundo factor. API Gateway valida el acceso y las funciones Lambda guardan las auditorías en DynamoDB. Probamos dos auditorías reales sin modificar los recursos. También probamos Nova Lite. El validador rechazó su respuesta y se activó la explicación local. Las auditorías nuevas y la inferencia quedaron deshabilitadas después de la prueba.»

## 4:00–4:20 · Cierre

«La próxima vez que cambie la puntuación, podremos ver qué se resolvió, qué sigue pendiente y cuándo faltan datos para sacar conclusiones.» Mostrar el repositorio y https://jury.d2odj53ivobp4n.amplifyapp.com sin credenciales.

## Antes de enviar

- Declarar la metodología SDD utilizada y confirmar la vertical y hora en el formulario. La [página del evento](https://codigofacilito.com/aws) menciona Kiro y el 14 de diciembre. Falta contrastar el formulario con el límite indicado por el titular, 15/12 a las 02:59 de Argentina.
- Sustituir la descripción de despliegue únicamente con resultados verificados. Comprobar los enlaces de demo, repositorio y video en una ventana privada y la duración final inferior a cinco minutos.
- Confirmar que GitHub muestra la revisión entregada y guardar comprobante del envío.

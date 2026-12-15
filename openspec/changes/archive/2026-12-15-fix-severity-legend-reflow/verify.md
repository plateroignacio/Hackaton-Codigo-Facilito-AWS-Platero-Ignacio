# Diagnóstico de calidad

[GitHub Actions en Ubuntu](https://github.com/plateroignacio/Hackaton-Codigo-Facilito-AWS-Platero-Ignacio/actions/runs/49444820972) detectó desbordamiento en main y section.dist en la prueba de reflujo al 200 %. Los otros 28 casos pasaron.

## Simulación previa en Chromium

A 1440 × 900 y zoom CSS 200 %, la leyenda dispuso de 249 px. Con Verdana necesitó 279 px y se reprodujo el desbordamiento en ambos contenedores. Con DejaVu Sans necesitó 259 px. La fuente concreta del runner no quedó registrada. En el prototipo con ajuste de fila, ambas mediciones quedaron en 249 px. Los PNG del dashboard a 390 × 844, 1440 × 900 y 1440 × 900 con zoom 200 % y fuente local predeterminada coincidieron byte a byte con la referencia previa.

## Documentación

Comprobados enlaces locales de README y docs, demo y repositorio públicos. Actualizado el enlace del anuncio al dominio principal del organizador. Corregida la descripción de los builds independientes. Sin cambios en los despliegues.

## Verificación final del 15/12

El titular aprobó exclusivamente flex-wrap: wrap. Ambos builds compilaron y pasó la prueba original de reflujo, teclado y movimiento reducido sin modificarla. Las cinco capturas del resultado coincidieron byte a byte con el prototipo. Sin errores de página ni solicitudes fallidas. Sin cambios AWS.

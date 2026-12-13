# C-05 · Verificación local

Se contrastaron los 26 escenarios de las cuatro capacidades con pruebas locales. Las lecturas privadas usan respuestas interceptadas y DynamoDB simulado. No hay un destino real configurado ni una comparación de datos reales.

| Criterios | Evidencia |
| --- | --- |
| security-history · 11 | pagination.test.ts, comparison.test.ts, history.browser.ts. Orden UTC y desempate, solapamiento, cursor repetido, error y recarga, vacío y una observación. Series de cero y nulo, parciales y diferencias en centésimas. Evidencia inicial con retorno de foco y filtros, cambio de sesión, dos tamaños y demo aislada. |
| audit-comparison · 9 | comparison.test.ts y history.browser.ts. Versiones, alcance, pares inválidos, prueba de continuidad, diferencias de claves, transición de severidad, varios hechos sobre un recurso y ausencia en parciales, fallos o cambios de aplicabilidad. |
| private-audit-api · 3 | test_http.py, test_contracts.py, test_structure.py y api.test.ts. Autorización, consultas estrictas, IDs vinculados a la respuesta, privacidad de errores y compatibilidad previa. |
| audit-storage · 3 | test_storage.py. Registros históricos, cambio de destino o clave, tamaño, paridad de memoria y Stubber, una Query por página y hasta dos GetItem por par sin escrituras. |

## Comparación visual

Abrir History, seleccionar Dec 6 y Dec 12, desplegar Review changes, consultar la evidencia de un resuelto y cerrar con Escape. Cambiar la base a Dec 9 para reproducir la incertidumbre. Comparar [referencias](mockups/README.md) y [capturas finales](mockups/verify/) a 390×844 y 1440×900.

Las diferencias menores en ambos tamaños incluyen fechas y región en la tabla, ausencia del selector exclusivo de la maqueta, aviso de cobertura con cantidades no verificadas y estados de paginación que conservan las filas ya leídas. La línea solo conecta puntos adyacentes con continuidad comprobada. La navegación conserva los iconos de C-04. Los datos iniciales de la demo cubren toda la ventana, la selección de la maqueta es reproducible. Se corrigieron el recorte de fechas y la columna Low oculta en móvil. Sin diferencias mayores pendientes.

Regresión C-01 a C-04 incluida. Playwright en Chromium con axe, foco, teclado, zoom CSS y movimiento reducido, sin lector humano. La validación en nube queda fuera de esta entrega.

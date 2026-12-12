# C-04 · Informe de Apply y Verify

12 de diciembre de 2026 · Revisión visual 1 aprobada · Archive pendiente de autorización.

## Implementación

Las dos entradas React comparten la presentación y los validadores de OpenAPI v1 compilados con Ajv. La demo bloquea conexiones con CSP. La entrada privada requiere sesión en memoria y un proxy HTTPS del mismo origen. La sesión se sustituye completa al cambiar de identidad. El adaptador rechaza redirecciones, omite cookies y limita cada solicitud a 15 segundos. Solo un 201 con Scan válido confirma la creación. Tras un resultado incierto se bloquea otra creación hasta consultar el historial.

El backend sigue siendo la fuente del score y la cobertura. Se cuentan referencias distintas de hallazgos y controles PASS o FAIL. El inventario global no se infiere del texto de evidencia. El resumen prioriza hasta cinco hallazgos y la tabla permite consultar todos. La explicación se solicita al abrir el detalle, con permiso. La recomendación se presenta como texto y nunca se ejecuta.

[Configuración y reproducción](../../../../frontend/README.md) · [Pruebas de navegador](../../../../frontend/tests/dashboard.browser.ts) · [Adaptador](../../../../frontend/tests/api.test.ts) · [Fixtures](../../../../frontend/tests/dashboard.test.ts) · [Aislamiento](../../../../frontend/tests/isolation.test.ts)

## Trazabilidad de los 21 escenarios

| Escenario según especificación | Comprobación superada |
| --- | --- |
| Sesión privada existente | Demo con almacenamiento sembrado e instrumentado, aviso en vistas y modal, cero accesos o peticiones privadas |
| Selección manipulada | Query, hash y almacenamiento sin efecto en la fuente |
| Lectura y detalle | GET paginado, cursor opaco, selección por ID, POST de findingId y origen recibido |
| Auditoría explícita | Confirmación, doble clic en el mismo turno, un POST con cuerpo vacío, rechazo de 200 y recuperación de 503 |
| Cambio de sesión | Respuesta tardía, caducidad, cambio de identidad con modal y filtros |
| Contrato incompatible | Versión desconocida y control duplicado rechazados |
| Sin registros | Carga seguida de Page vacía sin métricas |
| Sin hallazgos con incertidumbre | Aviso de cobertura incompleta con controles sin evaluar |
| Errores HTTP | 400, 401, 403, 404, 429, 503, respuesta sin JSON y timeout simulado en adaptador |
| Puntuación recibida | 72.35/100 y 80% provisionales, invariantes tras filtros |
| Resultado no evaluable | FAILED con cobertura 0 y caso sin controles aplicables con cobertura nula |
| Cero legítimo | Score 0 visible |
| Estados mixtos | Cinco estados, seis controles y tres evaluados |
| Inventario sin conteo | Dos hallazgos en una referencia, evidencia por control y límite de inventario explícito |
| Distribución verificable | 1/2/1/0 con crítico primero y caso adicional con LOW |
| Intersección | Búsqueda parcial sin distinguir mayúsculas, gravedad y control, contador visible |
| Filtro vacío | Sin coincidencias y restablecimiento de la tabla |
| Detalle con teclado | Entrada, foco contenido, Escape, regreso al activador y filtros conservados |
| Análisis no disponible | Sin permiso y 503 localizado mantienen evidencia, texto no confiable tratado como texto |
| Dos tamaños | Ambas entradas en Chromium a 390×844 y 1440×900 |
| Accesibilidad | Teclado, árbol accesible, axe WCAG 2.0/2.1 A y AA, movimiento reducido, zoom CSS 200% y reflujo a 720×450 |

## Comparación visual

[Referencias aprobadas](mockups/README.md) · [Sistema de diseño](../../../../design-system/README.md). Abrir el resumen de muestra, navegar a Findings, abrir el primer crítico, cerrar con Escape y navegar a Controls. Para la entrada privada se interceptan las cuatro operaciones. Las capturas de diálogo corresponden al viewport y las demás a la página completa.

| Vista | Demo escritorio | Demo móvil | Privada escritorio | Privada móvil |
| --- | --- | --- | --- | --- |
| Resumen | [desktop](mockups/verify/security-overview-desktop.png) | [mobile](mockups/verify/security-overview-mobile.png) | [desktop](mockups/verify/private-security-overview-desktop.png) | [mobile](mockups/verify/private-security-overview-mobile.png) |
| Hallazgos | [desktop](mockups/verify/security-findings-desktop.png) | [mobile](mockups/verify/security-findings-mobile.png) | [desktop](mockups/verify/private-security-findings-desktop.png) | [mobile](mockups/verify/private-security-findings-mobile.png) |
| Detalle | [desktop](mockups/verify/finding-details-desktop.png) | [mobile](mockups/verify/finding-details-mobile.png) | [desktop](mockups/verify/private-finding-details-desktop.png) | [mobile](mockups/verify/private-finding-details-mobile.png) |
| Controles | [desktop](mockups/verify/security-controls-desktop.png) | [mobile](mockups/verify/security-controls-mobile.png) | [desktop](mockups/verify/private-security-controls-desktop.png) | [mobile](mockups/verify/private-security-controls-mobile.png) |

Sin diferencias bloqueantes o mayores en las cuatro vistas y los dos tamaños. Diferencias menores observadas en ambos tamaños:

- Cabecera común. Se conserva el monograma sin la leyenda provisional. Se aclara el texto secundario y se incluye el estado de auditoría. La cabecera permanece visible al desplazarse. Se omite el pie exclusivo de la maqueta local.
- Controles. Se explica el solapamiento de inventarios y se identifica el servicio cuando el título no lo incluye.
- Entrada privada. El selector muestra auditorías por fecha. La acción de creación aparece únicamente con permiso y ocupa otra línea en móvil. En el detalle se ve la fuente devuelta en lugar de la etiqueta simulada.

## Regresión y límites

Pasaron TypeScript estricto, builds demo y privado, 28 pruebas Vitest, 11 Playwright, 180 Pytest offline, 5 comprobaciones de estructura, scripts/check_files.py, uv lock --offline --check y OpenSpec estricto del cambio y del conjunto de 10 elementos. Git sin diferencias en backend, contracts ni openspec/specs. Las comprobaciones de navegador no detectaron infracciones de axe en las 16 vistas capturadas, errores inesperados de consola o tráfico externo en los recorridos principales.

La prueba usa Chromium y red interceptada. No se realizó una auditoría manual con lector de pantalla ni se probaron otros motores, autenticación real, servicios AWS o despliegue. No se modificaron contratos, backend, permisos IAM ni el algoritmo de puntuación.

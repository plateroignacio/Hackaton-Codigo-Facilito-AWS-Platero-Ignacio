# Tasks

Plan de C-05. Propuesta aprobada y continuidad visual autorizada por el usuario el 12/12/2026 para la [maqueta](mockups/security-history.html) con sus [capturas](mockups/README.md). Ver [verificación](verify.md). Mantener la comparación privada sin verificar mientras falte una fuente de destino aprobada.

## 1. Contratos y persistencia

- [x] 1.1 Revisar con el usuario el vínculo fiable de destino, la rotación y la ampliación de lectura. Fijar casos de contrato para registros anteriores, marcador ausente y rotación, sin acceder a AWS.
- [x] 1.2 Incorporar la operación de compatibilidad y respuesta cerrada en OpenAPI con fixtures positivos y negativos. Confirmar que Scan, Page, Analysis, Error y las cuatro operaciones actuales no cambian.
- [x] 1.3 Añadir el marcador interno opcional a memoria y DynamoDB simulado. Verificar paridad, colisiones, límite total, inmutabilidad y lectura de registros previos.
- [x] 1.4 Implementar la lectura de compatibilidad por propietario con scans:read tras aprobación de seguridad. Probar 400/401/403/404/429/503, privacidad de logs, dos lecturas como máximo y cero escrituras.

## 2. Historial y comparación

- [x] 2.1 Compartir la paginación bajo demanda con C-04. Probar cursor opaco, caducidad, solapamiento, desempate UTC, reintento y coste por página.
- [x] 2.2 Validar par, procedencia y versiones en ambas entradas. Probar exclusiones reordenadas, regiones dispares, cambios de destino y respuestas tardías.
- [x] 2.3 Clasificar claves en NEW, PERSISTENT, RESOLVED y UNVERIFIED. Probar coincidencias, duplicados, severidad cambiante y varios hechos del mismo recurso.
- [x] 2.4 Derivar series y deltas únicamente de valores recibidos. Probar cero, null, FAILED, pérdida de permisos, cambio de aplicabilidad y cobertura insuficiente sin recalcular weighted-v1.

## 3. Vista y navegación

- [x] 3.1 Integrar History y sus estados con los componentes de C-04 según la [referencia visual](mockups/README.md). Comprobar ventana parcial, carga, vacío, un único resultado y recuperación de error.
- [x] 3.2 Presentar gráfico, tabla por severidad y selectores de fechas accesibles. Probar advertencias y ausencia de líneas o tendencias engañosas.
- [x] 3.3 Mostrar desglose por estado, transición de severidad y evidencia del extremo correcto. Verificar regreso al par, filtros y foco.
- [x] 3.4 Preparar escenarios locales v1 y comprobar aislamiento de demo, autorización privada, limpieza de memoria al cambiar de sesión y rechazo de modo por URL.

## 4. Verify

- [x] 4.1 Recorrer los 26 escenarios de las cuatro especificaciones. Registrar criterio, prueba y resultado, incluyendo consulta por partición y presupuesto de lecturas.
- [x] 4.2 Ejecutar Playwright en ambas entradas a 390×844 y 1440×900. Comparar con las [capturas aprobables](mockups/previews/), verificar teclado, árbol accesible, contraste, zoom 200 %, movimiento reducido, consola y red interceptada.
- [x] 4.3 Ejecutar regresión C-01 a C-04 con comprobación de rutas, estructura, TypeScript, Vitest, builds, Playwright, Pytest offline y OpenSpec estricto. Documentar diferencias y esperar autorización para Archive.

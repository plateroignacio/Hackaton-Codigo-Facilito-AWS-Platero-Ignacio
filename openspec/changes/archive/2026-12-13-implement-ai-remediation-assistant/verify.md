# C-06 · Verificación local del 13 de diciembre de 2026

Base local `main` en `bd1fd80`. Apply y Verify completos. Se conserva el cambio activo hasta que el usuario apruebe Archive. Push pendiente porque no hay remoto configurado.

## Resultados reproducibles

| Directorio | Comando | Resultado |
|---|---|---|
| backend | `.venv\Scripts\python.exe -m pytest -q --tb=short` | 219 aprobadas con transporte de red bloqueado, incluidos OpenAPI, JSON Schema, autorización, persistencia y motor sintético |
| frontend | `npm run typecheck` | TypeScript strict sin errores |
| frontend | `npm run build` | Vite demo y private por separado |
| frontend | `npm test` | 47 aprobadas en siete archivos, incluido aislamiento del grafo y los bundles |
| frontend | `npm run e2e -- --reporter=list` | 26 aprobadas en Chromium, rutas interceptadas y axe WCAG 2.0/2.1 A y AA |
| raíz | `python scripts/check_files.py` y `git diff --check` | Rutas válidas y sin errores de espacios |
| raíz | `openspec validate --all --strict` | 13 specs consolidadas y C-06 válidos |

292 pruebas en total. Regresión C-01 a C-05 incluida en las suites completas. Las capturas y las comprobaciones de accesibilidad forman parte de Playwright.

## Cobertura de los 13 escenarios

Las rutas de pruebas son relativas a backend/tests o frontend/tests.

| Escenario | Evidencia y resultado |
|---|---|
| Hallazgo autorizado | test_assistant.py, test_http.py y test_contracts.py. Respuesta 200 validada, Scan intacto y /analysis siempre LOCAL. |
| Entrada no permitida | test_private. Identidad ausente 401, permiso insuficiente 403, otro propietario y hallazgo ausente 404, campo adicional 400. Cero llamadas al selector. |
| Límite de consumo | test_private y test_quota. Sexta petición 429 antes del proveedor. Ventanas fijas por propietario, ruta e instancia. |
| Inyección en evidencia | test_private. Marcador privado e instrucciones en el resumen no llegan al prompt ni a logs. Solo se proyectan regla, severidad y categoría con opciones constantes. |
| Respuesta válida | test_budget y test_converse. Seis reglas, pares cerrados, explicación compuesta desde el catálogo. La prioridad proviene del hallazgo. |
| Respuesta maliciosa | test_invalid y test_converse. JSON roto, claves duplicadas, campos extra, prosa, pares incompatibles, truncamiento o exceso de bytes descartan la selección. |
| Configuración ausente | test_converse. Sin modelo permitido o sin región us-east-2 no se crea cliente de inferencia. |
| Proveedor degradado | test_private y test_converse. Timeout simulado y errores de servicio y throttling con Stubber. Un intento y alternativa determinista. |
| Presupuesto de petición | test_budget. Sin capacidad o con menos de cinco segundos disponibles no se llama al selector. El límite HTTP general puede devolver 503 antes de leer. |
| Seis reglas | guides.test.ts y revisión de guides.ts. Consola, CLI de consulta, advertencias y verificación en seis controles. Terraform parcial en S3, ingreso, EBS y CloudTrail. MFA requiere participación y los permisos IAM dependen de cada carga. |
| Selección explícita | api.test.ts y assistant.browser.ts. La apertura solo consulta /analysis. Acción manual, carga, respuesta BEDROCK simulada, alternativa LOCAL, 429, cierre y respuesta tardía. |
| Demo y aislamiento | isolation.test.ts, dashboard.browser.ts e history.browser.ts. Demo sintética sin acceso a sesión ni API privada. Cambio de identidad limpia el detalle. |
| Accesibilidad | assistant.browser.ts y dashboard.browser.ts. Teclado, Escape, retorno al activador, zoom 200 %, movimiento reducido, axe y control de desbordamiento. |

## Revisión visual

Se compararon las [12 referencias](mockups/previews/) de la revisión 1 con las [12 capturas finales](mockups/verify/). Abrir Findings y elegir Unencrypted EBS volume. La prueba assistant.browser.ts reproduce los siguientes estados con datos sintéticos y sin servidor externo.

| Estado | 390 × 844 | 1440 × 900 |
|---|---|---|
| Demo | [Móvil](mockups/verify/0-mobile.png) | [Escritorio](mockups/verify/0-desktop.png) |
| Privado con ejemplos abiertos | [Móvil](mockups/verify/1-mobile.png) | [Escritorio](mockups/verify/1-desktop.png) |
| Carga | [Móvil](mockups/verify/2-mobile.png) | [Escritorio](mockups/verify/2-desktop.png) |
| Selección simulada | [Móvil](mockups/verify/3-mobile.png) | [Escritorio](mockups/verify/3-desktop.png) |
| Alternativa | [Móvil](mockups/verify/4-mobile.png) | [Escritorio](mockups/verify/4-desktop.png) |
| Error tras alternativa | [Móvil](mockups/verify/5-mobile.png) | [Escritorio](mockups/verify/5-desktop.png) |

Diferencias menores en ambos tamaños. El resumen compacto de la maqueta se muestra con las etiquetas de gravedad y estado, iconos y filas de control, servicio y referencia de C-04. Ocupa más altura y requiere desplazamiento vertical. Los estados privados conservan el texto previo con origen explícito. El botón queda atenuado durante la espera y después del éxito para mantener el foco y evitar solicitudes duplicadas. Sin diferencias mayores ni bloqueantes. Se corrigieron el bloqueo de Tab y la reapertura rápida tras Escape. No se evaluaron otros navegadores ni lectores de pantalla humanos.

## Límites de la evidencia

Converse se comprobó con dobles y Stubber. NUVARKIS_BEDROCK_MODEL admite amazon.nova-micro-v1:0 o amazon.nova-lite-v1:0 y requiere NUVARKIS_BEDROCK_REGION igual a us-east-2. Son candidatos sin disponibilidad comprobada. Entrada del prompt hasta 4096 bytes, salida hasta 128 tokens y 2048 bytes de texto, conexión de un segundo y lectura de tres. Una inferencia simultánea por proceso y cinco solicitudes por minuto fijo y propietario en cada instancia. La cancelación del navegador descarta respuestas tardías y no garantiza cancelar una inferencia ya iniciada en el servidor.

Sin auditorías reales, cambios de infraestructura o permisos, invocaciones de modelo, ejecución de ejemplos ni validación de costes o cuotas distribuidas. La aprobación de Archive sigue pendiente.

# Tasks

Solo planificación. Requiere aprobación de Apply, del diseño de autenticación y de la política de puntuación indicada en design.md. Si se difiere esta última, mantener bloqueada la emisión de Scan evaluables hasta acordarla. Todas las pruebas serán locales con transporte AWS bloqueado.

## 1. Transporte y acceso

- [x] 1.1 Construir pruebas de correspondencia con las cuatro operaciones y scopes de contracts/openapi.json. Verificar que no haya rutas, parámetros, estados ni propiedades adicionales.
- [x] 1.2 Adaptar eventos HTTP API 2.0 y validar entradas estrictas. Probar cuerpo simple y base64, claves JSON repetidas, cursores duplicados, campos de identidad y solicitudes inválidas con 400.
- [x] 1.3 Implementar frontera de identidad confiable y autorización por scope. Probar sub ausente, token de identidad, expiración, emisor o cliente incorrecto, prefijo falso y permisos insuficientes. Confirmar 401 o 403 sin llamadas privadas. Documentar responsabilidades del gateway y del handler.
- [x] 1.4 Validar respuestas y errores contra esquemas v1. Probar 429 y 503 con dobles, esquema Error, correlación y ausencia de marcadores sensibles en registros JSON de éxito y fallo.

## 2. Repositorio privado

- [x] 2.1 Definir el puerto y el repositorio en memoria con pruebas de inmutabilidad, colisión y dos propietarios con igual ID. Documentar las claves lógicas.
- [x] 2.2 Adaptar DynamoDB con Stubber y ejecutar la misma batería contractual. Comprobar PutItem condicional, GetItem y Query por propietario, rechazo de ítems excesivos y cero operaciones Scan.
- [x] 2.3 Probar cursor firmado, vencimiento, manipulación, cruce de propietarios y cortes por cantidad y bytes. Verificar dos páginas completas sin pérdidas y nextCursor nulo al finalizar.

## 3. Composición y ejecución

- [x] 3.1 Tras confirmar la política de score, integrar Result.for_scan() con un ensamblador puro versionado. Validar pesos, redondeo, seis reglas, fecha UTC, ID único, COMPLETE, PARTIAL, FAILED y fixture sin alcance contra Scan v1. Documentar ejemplos reproducibles.
- [x] 3.2 Inyectar tiempo restante del evento y de Lambda. Probar con reloj controlado ausencia de margen, agotamiento durante la lectura y escritura incierta. Verificar 503 sin reintentos con otro ID ni trabajo diferido.
- [x] 3.3 Conectar POST /v1/scans al motor C-02 simulado y al repositorio. Confirmar 201 solo tras almacenamiento y rechazo de FAIL parcial, perfil inválido o evidencia insuficiente de PASS sin alterar el contrato.
- [x] 3.4 Conectar listado, detalle y análisis LOCAL. Verificar 200 contra Page, Scan y Analysis, pertenencia de findingId, respuesta 404 indistinguible y ausencia de invocaciones de IA o remediación.

## 4. Verificación integral

- [x] 4.1 Recorrer con dos identidades sintéticas creación, consulta inmediata, paginación, detalle y análisis. Verificar que el segundo usuario no ve datos ajenos y que la demo sigue aislada. Publicar ejemplos sintéticos de integración para el dashboard en documentación local.
- [x] 4.2 Ejecutar regresiones Pytest, Vitest, tipos, ambas compilaciones y openspec validate --all --strict. Confirmar integridad de contratos y specs consolidadas, registrar resultados locales y límites pendientes de verificación en AWS.

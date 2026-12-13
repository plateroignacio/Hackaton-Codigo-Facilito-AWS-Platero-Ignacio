# API privada v1 · Integración local

Punto de entrada Python 3.14 `nuvarkis.handlers.lambda_api.lambda_handler`. Probar desde backend con `uv run --offline --frozen pytest -q` una vez sincronizadas las dependencias. Los eventos y clientes de tests/test_http.py son sintéticos. No se ha desplegado una API.

## Límites de confianza

El autorizador JWT de HTTP API debe verificar firma, emisor, cliente o audiencia y vigencia. Restringir antes del despliegue quién puede invocar la función. Un invocador directo capaz de fabricar requestContext podría falsificar identidad. El handler espera eventos 2.0 de ese origen, revisa claims de acceso, expiración, identidad y scope exacto. Nunca autentica a partir de cabeceras enviadas por un cliente. El scope físico usa el prefijo de recurso de Cognito seguido de una barra y del nombre lógico de OpenAPI.

El entorno privado debe proporcionar NUVARKIS_ISSUER, NUVARKIS_CLIENT, NUVARKIS_RESOURCE (prefijo sin barra final), NUVARKIS_AUDIENCE si corresponde y NUVARKIS_TABLE. NUVARKIS_REFERENCE_KEY y NUVARKIS_CURSOR_KEY representan dos claves distintas, de al menos 32 bytes cada una, codificadas en hexadecimal y suministradas por configuración privada de confianza. No incluirlas en archivos, ejemplos, logs ni clientes. Mantener el documento [OpenAPI](../contracts/openapi.json) en la raíz del paquete junto con backend/src para que el validador local pueda resolverlo. No usar la demo para probar acceso privado.

## Consumo desde el dashboard

| Operación | Scope lógico | Entrada sintética | Respuesta |
|---|---|---|---|
| POST /v1/scans | scans:write | `{}` | 201 con Scan confirmado |
| GET /v1/scans | scans:read | Sin query en primera llamada | 200 con `{"items":[],"nextCursor":null}` si está vacío |
| GET /v1/scans/{id} | scans:read | scanId de la creación | 200 con controles y findings |
| GET /v1/scans/{id}/compatibility | scans:read | id actual y una sola query `baselineId` de referencia | 200 con `baselineId`, `currentId` y `status` |
| POST /v1/scans/{id}/analysis | analysis:write | `{"findingId":"synthetic-finding"}` del propio resultado | 200 con explanation y source LOCAL |

Usar JSON. Leer controls[].findings[] sin enviar campos de identidad ni ARN. Para paginar, enviar una sola vez cursor con el nextCursor anterior hasta que sea null. Un 201 indica persistencia incluso si el estado es PARTIAL o FAILED. No reutilizar un cursor entre usuarios.

La aplicación devuelve Error con code, message y requestId. 400 indica entrada inválida, 401 identidad, 403 scope, 404 objeto inexistente o ajeno, 429 cuota y 503 servicio no disponible o resultado no publicable. Tras un error de confirmación o timeout, consultar historial antes de repetir POST. No hay deduplicación entre solicitudes. Errores anteriores a Lambda pueden tener otro formato. Los registros JSON solo contienen correlación, plantilla, método, estado, código y duración.

## Historial y continuidad

La consulta de compatibilidad exige dos IDs distintos y no vacíos. Se leen como máximo dos resultados inmutables con consistencia fuerte, siempre dentro de la partición del propietario autenticado. Un resultado inexistente o ajeno devuelve el mismo 404. Un ID idéntico, un parámetro adicional, repetido o vacío y cualquier cuerpo se rechazan con 400. La cuota local adicional de esta ruta es de treinta consultas por propietario y minuto en cada instancia caliente. Aún se requiere control distribuido para un despliegue.

El despliegue privado puede fijar `NUVARKIS_TARGET_BINDING`, un UUIDv4 canónico opaco asignado a una única cuenta y contexto de auditoría verificados por el operador. Mantenerlo estable mientras continúe la vinculación y sustituirlo antes de cambiar de destino. El servicio no descubre ni acredita la cuenta por sí solo. Si no se puede garantizar ese vínculo, dejar la variable ausente. Nunca obtener este dato del navegador, de etiquetas ni de los hallazgos.

Al crear una auditoría con vinculación válida, se añade al ítem un marcador HMAC separado del payload que depende del propietario, el destino, la clave de referencias y la revisión de codificación de hechos. Revisar esta última al cambiar la construcción de identificadores. El marcador cuenta para el límite de tamaño, no se devuelve al navegador ni se escribe en logs. La rotación no modifica registros existentes. Dos registros antiguos con marcadores válidos iguales conservan su continuidad entre sí.

- `COMPATIBLE` confirma orden temporal, perfiles admitidos, región, exclusiones, reglas y continuidad entre extremos. La evaluación de cobertura, aplicabilidad y evidencia sigue siendo obligatoria antes de clasificar cambios o atribuir mejoras.
- `INCOMPATIBLE` indica una diferencia de alcance, destino, clave, perfil o fechas no crecientes. Conservar las lecturas separadas.
- `UNVERIFIED` indica que falta prueba válida de continuidad. Esto incluye registros anteriores sin marcador y auditorías creadas con vinculación ausente o inválida. Los documentos v1 permanecen consultables sin migración retrospectiva.

## Criterios de composición

weighted-v1 asigna 20, 20, 15, 20, 10 y 15 puntos respectivamente a NUV-001 hasta NUV-006. Excluir del total solo reglas NOT_APPLICABLE justificadas. Multiplicar por 100 el peso de PASS para score y de PASS más FAIL para cobertura, dividir por el total aplicable y redondear a dos decimales con mitades hacia arriba. UNKNOWN y ERROR no suman. Sin controles evaluables, score nulo. Sin alcance, cobertura nula.

| Ejemplo sintético | Score | Cobertura | Estado |
|---|---:|---:|---|
| Solo NUV-001 falla, resto PASS | 80 | 100 | COMPLETE |
| Solo NUV-001 desconocido, resto PASS | 80 | 80 | PARTIAL |
| Los seis controles con error técnico | null | 0 | FAILED |

Una lectura incompleta con FAIL confirmado queda bloqueada por Result.for_scan() y devuelve 503 PARTIAL_INVENTORY sin escritura. El diagnóstico es efímero. El plazo objetivo es 25 s desde el evento, limitado por el tiempo restante de Lambda menos 1 s. El motor recibe hasta 14 s con reservas de 7 s para llamadas en curso y 4 s para guardar y responder. No cancela I/O en curso.

## Repositorios

PK es la huella SHA-256 de emisor y sub validados. SK es scanId UUIDv7. PutItem condicional impide reemplazos. GetItem y Query de tabla base leen con consistencia fuerte. El payload JSON se guarda sin tokens ni claims. El límite preventivo es de 350 KiB por ítem y 800 KiB por página, con hasta diez resultados descendentes. El cursor firmado caduca en 15 minutos, se vincula al propietario y a /v1/scans y no incluye PK. La firma evita alteraciones y no cifra el ID de posición. No se garantiza una instantánea durante escrituras concurrentes.

La cuota local de cinco POST por ruta, propietario y minuto solo opera dentro de una instancia caliente. Antes de publicar, verificar autorización real, límites distribuidos, aislamiento IAM de las funciones, custodia de claves, empaquetado, latencias, cuotas y controles de costos. La suite local no acredita condiciones de infraestructura.

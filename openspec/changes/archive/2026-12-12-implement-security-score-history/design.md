# Design

## Context

Explore · 2026-12-12. Se usa C-05 para Security Score & History por instrucción expresa. El README y docs/controls.md anteriores emplean C-05 para despliegue. No se renumera ni se habilita Terraform. La propuesta solo afecta al historial.

- [C-04](../../../../frontend/src/shared/Dashboard.tsx) recorre todas las páginas al iniciar, selecciona un Scan y consulta la explicación al abrir un hallazgo. Reutilizar Source, Badge, Tag, Detail, tokens y estados. Compartir las páginas en memoria dentro de una generación de sesión.
- [Motor](../../../../backend/src/nuvarkis/application/audit.py) deriva resourceRef con propietario, tipo, ámbito e identificador. Deriva findingId con propietario, regla, referencia y hecho mediante HMAC. El mismo recurso puede producir varios hechos. El identificador puede variar si cambia la representación del hecho o la clave.
- [weighted-v1](../../../../backend/src/nuvarkis/domain/scoring.py) excluye NOT_APPLICABLE del denominador. [OpenAPI](../../../../contracts/openapi.json) describe Scan y Page con resultados completos. La región y exclusiones no prueban por sí solas la identidad del destino. [Repositorio](../../../../backend/src/nuvarkis/adapters/storage.py) usa PK de propietario, SK de scanId y payload inmutable. La creación emplea UUIDv7 y fecha UTC independiente.
- [Contratos consolidados](../../../specs/audit-contracts/spec.md) obligan a devolver UNVERIFIED al perder evidencia. [Almacenamiento](../../../specs/audit-storage/spec.md) protege cursores y particiones. [C-04](../../../specs/dashboard-data-sources/spec.md) mantiene cuatro operaciones preexistentes y excluye cualquier acceso privado en demo.

## Goals / Non-Goals

Mostrar progreso verificable y trazabilidad de las observaciones. Mantener la fuente de puntuación en el backend. No inferir corrección efectiva, modificar políticas, crear infraestructura, consultar AWS real, iniciar sesión, ejecutar recomendaciones ni cambiar el motor. Los estados describen diferencias entre extremos seleccionados, sin afirmar qué pasó entre ellos.

## Decisions

### Flujo y límites de confianza

```mermaid
flowchart LR
  D[Fixtures demo y pares sintéticos] --> V[Validación de contratos]
  P[Cliente privado con sesión] --> L[GET Page y Scan v1]
  P --> C[GET compatibilidad del par]
  L --> R[Repositorio por propietario]
  C --> R
  L --> V
  C --> V
  V --> H[Historial de observaciones]
  H --> G{Par compatible}
  G -->|Sí| F[Comparación por claves y evidencia]
  G -->|No o desconocido| A[Lecturas independientes y aviso]
  F --> E[Detalle original de C-04]
```

### Continuidad verificable

Se propone una ampliación aditiva. Un diff puramente local de v1 podría convertir una rotación HMAC en cientos de supuestas resoluciones. Comparar por texto, ARN o referencia sola tampoco identifica varios hechos de una regla. Se descarta reescribir Scan o cambiar su versión para introducir un campo adicional incompatible con validadores estrictos.

Para nuevas auditorías guardar en el mismo ítem una huella interna versionada, separada del payload, derivada en servidor con separación de dominio a partir de la clave de referencia vigente, propietario, vínculo fiable al destino y revisión de identidad de hechos. Nunca aceptar destino ni marcador del navegador. Las claves no se persisten. Comparar marcadores en servidor, sin devolverlos. Un cambio de clave, destino o codificación rompe la continuidad. Conservar la escritura condicional y comprobar el tamaño total incluyendo el atributo. Sin backfill, nuevas tablas ni migración destructiva.

**Decisión aprobada para desarrollo local.** Usar NUVARKIS_TARGET_BINDING, UUIDv4 opaco administrado por servidor, único por destino y rotado al cambiar de cuenta. No configurar en AWS durante esta sesión. C-03 no entrega un identificador fiable del destino en Scan. Exigir una vinculación administrada del entorno a la cuenta auditada y su ciclo de rotación. Si no existe, omitir el marcador y devolver UNVERIFIED. Nunca aproximar la cuenta por región, propietario o una clave fija. El histórico anterior continúa disponible para lectura. Cualquier cambio de configuración, autorización o credenciales requiere revisión específica.

### Lectura privada y coste

Añadir GET /v1/scans/{id}/compatibility?baselineId=… con scans:read. Respuesta cerrada con baselineId, currentId y status en COMPATIBLE, INCOMPATIBLE o UNVERIFIED. Autorizar antes de consultar. Leer como máximo dos ítems consistentes en la misma partición derivada de identidad. Verificar claves y payload. Ausencia propia o ajena devuelve 404 uniforme. Mismos errores v1, límites y logs sin parámetros privados. Rechazar IDs repetidos, iguales, parámetros desconocidos y respuestas que no correspondan al par activo. Ante 401 limpiar sesión, ante 403/404/429/503 o timeout conservar solo lecturas todavía autorizadas y bloquear comparación. Ningún POST de auditoría o análisis para construir el historial.

Sustituir la descarga anticipada por un paginador compartido bajo demanda. Una Query descendente de C-03 por página, máximo actual de 10 ítems, 800 KiB de respuesta y 350 KiB por ítem. El coste depende de los bytes leídos por DynamoDB, incluso si el tope de respuesta obliga a releer elementos. Medir llamadas y bytes con dobles. Mantener el cursor opaco y avanzar hasta null mediante acciones de usuario, sin N+1 ni recorrer la tabla. Reutilizar datos cargados y comprobar compatibilidad solo al elegir un par, sin solicitudes por cada punto de la serie. Si los volúmenes lo justifican, evaluar un índice resumido en otro cambio.

Ordenar la ventana por createdAt UTC y luego scanId lexical, ambos descendentes en lista y ascendentes en gráfico. El orden de SK no garantiza cronología absoluta. Deduplicar por ID y rechazar duplicados discrepantes. Mostrar la ventana cargada y su posible incompletitud, sin totales globales. Reiniciar desde el principio tras creación o cursor caducado. Descartar respuestas por generación de sesión y selección. Sin almacenamiento persistente en cliente.

### Algoritmo de comparación propuesto

1. Validar ambos Scan con Ajv. Requerir IDs diferentes, fechas estrictamente crecientes y misma fuente, sesión, región, conjunto de exclusiones normalizado sin duplicados, reglas, schemaVersion, rulesVersion y scoreVersion admitidas. Exigir compatibilidad del servidor o par sintético declarado. Sin prueba, ocultar diferencias. Un conjunto de reglas distinto es incompatible.
2. Indexar cada extremo por tupla estructurada (ruleId, resourceRef, findingId). Rechazar identificadores ambiguos y claves duplicadas. Intersección exacta implica PERSISTENT con severidad antes y después. Si cambia el contenido que genera el ID, exigir estabilidad del esquema de hechos o invalidar el perfil. No realizar emparejamiento difuso.
3. Habilitar altas, resoluciones y delta solo con dos COMPLETE, cobertura 100, score numérico, provisional falso y el mismo conjunto aplicable. Para cada diferencia exigir PASS o FAIL con evidencia válida en la regla de ambos extremos. Solo actual implica NEW, solo anterior implica RESOLVED. Si falla la suficiencia de evidencia, marcar las diferencias UNVERIFIED, incluso ante fallo en otra regla. En FAILED no hay progreso ni clasificación concluyente de ausencias.
4. Calcular únicamente la resta de valores recibidos en centésimas de punto. Mantener cero y null distintos. Mostrar puntos provisionales separados, huecos para FAILED y datos ausentes. Unir únicamente observaciones contiguas con continuidad probada. Contar cada finding una sola vez en su gravedad original por fecha. Un cambio de severidad no crea una nueva identidad. Abrir evidencia anterior para resueltos, actual para nuevos y ambas para persistentes. En UNVERIFIED conservar la evidencia conocida.
5. Ordenar resultados por severidad crítica primero, regla y clave estable. Procesar ambos conjuntos con mapas lineales antes de ordenar. No guardar diffs ni recalcular la ponderación.

## Risks / Trade-offs

La continuidad de destino es el principal bloqueo para una comparación privada concluyente. Los registros antiguos sin marcador no pueden certificarse retroactivamente. Los cambios de aplicabilidad limitan la comparación aunque las dos coberturas sean 100 %. Una carga paginada no es una instantánea transaccional. Identificar la ventana, respetar la inmutabilidad por ID y ofrecer recarga. El cliente anterior puede seguir leyendo v1. Para revertir, retirar la vista y su consulta y conservar ítems legibles sin borrar datos.

## UI Mockups

- Design system revision: 1 ([approved foundation](../../../../design-system/README.md)).
- Decision: yes (2026-12-12), system-and-mockups.
- Mockups: [Security History](mockups/security-history.html), [estados y fuentes](mockups/README.md).
- Approval: approved (2026-12-12, by user, delegated visual continuity after review of 18 captures)
- Preview: rendered (2026-12-12, [18 capturas Playwright](mockups/previews/), 390×844 y 1440×900).
- Visual verify: passed (2026-12-12). [Comparación visual y pruebas](verify.md) y [capturas](mockups/verify/).

Interfaz en inglés para jurado y responsables de seguridad. Añadir History a la navegación existente. Mostrar gráfico, elección de extremos, cambio en puntos, hallazgos y serie tabular por severidad. Conservar monograma sin leyenda, contraste, foco, teclado, texto alternativo, avisos de cobertura y modal de C-04. En móvil apilar paneles y desglosar filas con etiquetas. El selector Preview state pertenece exclusivamente a la revisión visual.

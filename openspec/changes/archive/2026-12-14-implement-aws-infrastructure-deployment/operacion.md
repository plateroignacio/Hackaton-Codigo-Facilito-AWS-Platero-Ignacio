# Entrega manual y verificación real propuesta

Ninguna de estas operaciones cloud está autorizada durante Explore y Propose. Separar la aprobación del desarrollo local, la del presupuesto, la de cada plan y las de pruebas reales. Registrar evidencias saneadas con hora, versión, decisión y responsable en acceso restringido.

## Orden de ejecución y puntos de control

1. **Destino.** Contrastar por canal privado cuenta esperada, sesión temporal, región, permisos efectivos y plan FREE. Repetir inventario y comprobar cuotas. Detener por discrepancia, saldo insuficiente, servicio no elegible o falta de custodio.
2. **Presupuesto.** Decisión del titular del 14/12. Conservar USD 5 y cuatro reglas. Verificar suscripciones y consultar gasto antes y después de cada fase. Activación y entrega pendientes no bloqueantes, sin más reenvíos ni gasto inducido. El gasto puede aparecer con retraso. El presupuesto no limita cargos. Detener si no se puede medir o el margen es insuficiente.
3. **Validación.** Generar paquetes reproducibles, verificar manifiestos, pruebas, escaneo y Terraform sin backend. Aprobar aparte cualquier bootstrap de estado y comprobar recuperación y bloqueo en entorno autorizado.
4. **Plan.** Con identidad temporal de planificación revisar altas, cambios, reemplazos, ingresos, confianza IAM, regiones, costes y posibles secretos. Cifrar el plan fuera de Git. Asociar digest, commit, workspace, estado y fecha. Caduca en 24 h o ante cualquier cambio. Nunca adjuntar el plan crudo al PR.
5. **Aprovisionamiento autorizado.** Ejecutar manualmente solo el plan aprobado. Dependencias: presupuesto verificado → estado → tablas, parámetros y grupos → roles → versiones Lambda y pool → API con JWT → distribución → callback del cliente → publicación. Repetir revisión para cada fase que necesite otro plan. Sin rutas públicas de negocio durante preparación.
6. **Backend.** Publicar versiones con hashes comprobados y alias. Comprobar import, límites y binding sin ejecutar auditoría. Mantener Scan e inferencia deshabilitados hasta autorizar su uso.
7. **Cognito.** Verificar callback exacto, dominio de login gestionado, MFA, scopes, emisor y validación criptográfica. Probar 401/403 sin efectos en datos. Se necesitan dos usuarios de prueba invitados por el responsable.
8. **DynamoDB.** Confirmar cifrado, PITR, TTL, clave, consistencia, idempotencia de cuota y lectura de resultados sintéticos autorizados. Sin permiso para datos reales, permanecer con fixtures.
9. **Bedrock.** Verificar de nuevo disponibilidad, modelo directo, entrada permitida y precio. Solo con permiso independiente permitir una petición acotada sobre hallazgo sintético propio. Confirmar origen, contadores y vuelta a LOCAL al apagar. Si falla, no cambiar región ni perfil.
10. **Frontend.** Publicación manual de builds con manifiesto validado. URL temporal privada para el equipo, despliegue Amplify separado sin entregar el enlace aún. Comprobar headers, proxy y ausencia de archivos fuente, mapas privados y secretos.
11. **Pruebas integrales.** Ejecutar el plan acotado inferior con ventana aprobada. Un fallo de aislamiento impide abrir el acceso.
12. **Jurado.** Probar URL pública en navegador limpio y con sesión privada previa. Liberar al jurado solo tras pasar la revisión, con hora de retirada prevista.
13. **Seguimiento.** Comprobar uso y saldo de inicio y cierre diariamente, alertas, errores y proyección. Tras la competición revisar acceso, histórico, costes residuales y plan de retirada independiente. No destruir estado ni datos por defecto.

## Pruebas reales posteriores a la autorización

Limitar la primera ventana a dos personas, dos auditorías consecutivas sobre el destino aprobado, una inferencia y hasta 50 consultas. Acordar ventana de 30 minutos y parar ante efectos inesperados. Ningún cambio deliberado de exposición, permisos, cifrado, MFA o logging para inducir fallos. Casos negativos faltantes se cubren offline con Stubber.

| Control | Contraste manual de solo lectura | Resultado esperado |
|---|---|---|
| NUV-001 | Estado de política y ACL de buckets regionales disponibles | Coincidencia con las concesiones observables. No inferir acceso efectivo total |
| NUV-002 | Ingreso TCP 22/3389 y rangos amplios de grupos en IPv4 e IPv6 | Detectar exposición mundial si ya existe, sin abrir puertos |
| NUV-003 | Perfiles de consola y dispositivos MFA ya asignados | Aplicabilidad por usuario. No retirar MFA |
| NUV-004 | Políticas y versiones aplicables según el motor | Reflejar solo concesiones globales demostrables, sin otorgar permisos |
| NUV-005 | Atributo Encrypted de volúmenes en alcance | Coincidencia o ausencia aplicable, sin crear discos |
| NUV-006 | Cobertura regional y estado de registro del trail aplicable | Verificar IsLogging, sin alterar el trail |

Inventario vacío se interpreta según cada regla. Ante acceso denegado, error o parcial no admitir un PASS injustificado. Conservar UNKNOWN, ERROR o rechazo de publicación según contratos. Verificar score y cobertura contra las seis observaciones.

- **Acceso.** Validar JWT auténtico y pruebas negativas de firma alterada, emisor, audiencia, client_id, expiración, ID token y scope. Esperar rechazo sin ejecución de negocio. Para identidades válidas de otro emisor o cliente usar solo entornos autorizados disponibles, completar el resto con pruebas locales. Probar rechazo de eventos directos por simulación IAM.
- **Propiedad.** A crea dos Scan. B no ve los de A, obtiene 404 en detalle, comparación, /analysis y /assistant, y rechazo del cursor ajeno. Cambiar de usuario en el mismo navegador. No aparece evidencia anterior ni se permite que la caché comparta contenido.
- **Persistencia.** Leer tras cambiar instancia, comprobar orden, igualdad, no sobrescritura y continuidad con binding estable. Probar rotación, marcador ausente, timeout de confirmación y límites de tamaño con fixtures. Tras timeout consultar historial antes de cualquier repetición manual.
- **Proveedor.** Antes de habilitar, comprobar LOCAL. Tras un clic autorizado y selección válida, comprobar BEDROCK con texto revisado y score invariable. Si no hay una selección válida registrar integración real pendiente. No forzar throttling real. Probar fallos y carreras de último cupo con dobles y contador de llamadas.
- **Latencia y logs.** Medir tiempos de extremo a extremo y errores sin payload. Objetivos iniciales de muestra: lectura inferior a 3 s, Assist a 10 s y creación a 25 s. Dos auditorías no permiten afirmar percentiles. Verificar métricas y ausencia de marcadores en logs. Probar alarmas de manera aislada sin inducir gastos o fallas reales.
- **Demo.** Abrir en móvil y escritorio, recorrer historial, comparación, detalle y guía. Revisar trazas de red y storage sin guardar tokens. Cero peticiones privadas, origen LOCAL · Simulated, ninguna variación de contadores de negocio por la visita.

## Contención y rollback

| Señal | Contener | Recuperar y comprobar |
|---|---|---|
| Fuga, token aceptado indebidamente o dato ajeno | Cerrar rutas afectadas, detener publicación y preservar evidencia saneada | Volver a alias y artefactos anteriores, revisar secretos si procede y repetir matriz de dos propietarios antes de abrir |
| Error repetido de modelo o presupuesto al 80 % | Desactivar inferencia y contener Scan bajo autorización prevista | Confirmar LOCAL, contador sin nuevas llamadas y coste estabilizado |
| Tres errores consecutivos o plazo superado dos veces | Pausar nuevas creaciones y comprobar escrituras inciertas | Restaurar alias conocido, verificar lectura de histórico y creación solo con nuevo permiso |
| Fallo de proxy o build | Retirar enlace y bloquear ruta incorrecta | Reponer manifiesto y HTML de versión anterior, conservar assets anteriores, comprobar CSP, 401, query y POST |
| Deriva o daño en datos | Congelar escrituras y cambios de estado | Revisar versión S3 de estado sin sobreescribirla. Si procede, restaurar PITR en tabla nueva con aprobación específica, contrastar aislamiento e integridad antes del cambio de destino |
| Primera entrega sin versión anterior | Mantener rutas cerradas y demo retirada | Corregir en local, generar nuevo plan y solicitar aprobación |

El rollback de infraestructura requiere plan inverso revisado. No reutilizar planes obsoletos, deshacer datos con Git, restaurar estado como sustituto de recursos ni ejecutar destrucción general. La autorización de cada ventana debe definir quién puede contener y reabrir.

## CI/CD propuesto

Conservar el workflow de pruebas y separar trabajos por permisos mínimos. En push y pull request ejecutar con contents:read, sin secretos, credenciales AWS, id-token ni pull_request_target. Fijar acciones por SHA, evitar persistencia de credenciales y aislar cachés no confiables.

| Trabajo | Validación y bloqueo |
|---|---|
| Seguridad | scripts/check_files.py y escáner fijado con salida redactada sobre historial completo y diff. Rechazar tfstate, tfvars, planes con cualquier nombre, claves y material privado |
| Backend | Python 3.14, uv lock --check, sync congelado, Pytest offline, OpenAPI y JSON Schema. Probar import de ZIP y hashes repetibles |
| Frontend | Node 24, npm ci, tipos, Vitest, builds separados, análisis de bundles, Playwright interceptado y axe. No publicar capturas de producción |
| Terraform | fmt -check -recursive, init -backend=false -lockfile=readonly y validate por raíz, análisis estático y terraform test con providers simulados. Sin plan cloud en PR |
| Especificaciones | CLI fijado, openspec validate --all --strict y verificación de correspondencia entre rutas, scopes y pruebas |

No habilitar despliegue automático. Después de disponer de origin autorizado, evaluar [GitHub OIDC](https://docs.github.com/en/actions/how-tos/secure-your-work/security-harden-deployments/oidc-in-aws) solo para un trabajo manual separado de planificación. Confianza en token.actions.githubusercontent.com, aud sts.amazonaws.com, sub exacto del repositorio y entorno protegido, revisores y ramas acotadas, sesión breve y permiso id-token:write solo en ese trabajo. Sin privilegio de aplicar ni permitir forks.

## Retirada posterior al evento · propuesta sin ejecutar

1. Confirmar que terminó la evaluación, acordar fecha, custodio y retención. Comparar gasto, estado S3, inventario y región. Conservar manifiestos, hashes y una copia cifrada comprobada del estado. Mantener el presupuesto y las alertas.
2. Revisar un plan de cierre de acceso sin bajas. Mantener Scan y modelo apagados, cerrar rutas, desactivar distribución y bloquear nuevos inicios de sesión. Retirar la publicación de Amplify solo con permiso específico. Verificar desde un navegador nuevo y esperar el vencimiento de sesiones. Confirmar que no hay actividad ni trabajos pendientes.
3. Decidir conservación de auditorías, versiones de objetos, logs y parámetros. Revisar TTL, PITR y protecciones contra borrado. Para conservar datos, autorizar por separado respaldo cifrado y ensayo de lectura antes de modificar retención. No copiar datos reales al repositorio.
4. Presentar inventario y plan de bajas por dependencias, con coste residual y aprobación explícita por lote. Primero hosting y API, luego cómputo y permisos, después identidad, monitorización, parámetros y almacenamiento según retención. Revisar recursos externos a Terraform como SecureString y usuarios. Detener ante dependencia inesperada o discrepancia. No usar destroy automático.
5. Reconciliar recursos y facturación tras el retraso de medición. Migrar y verificar estado antes de considerar retirar su bucket. Conservar historial y presupuesto hasta autorización independiente del titular. Si falla el cierre, mantener el acceso restringido y revisar el estado antes de cualquier reintento.

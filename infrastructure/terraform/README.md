# NUVARKIS · Entrega local C-07

Los tres directorios raíz están separados. No ejecutar operaciones de cuenta con esta revisión. La [propuesta](../../openspec\changes\archive\2026-12-14-implement-aws-infrastructure-deployment/proposal.md) y el [procedimiento](../../openspec\changes\archive\2026-12-14-implement-aws-infrastructure-deployment/operacion.md) requieren autorizaciones independientes. El acceso privado se verificó con Cognito simulado. Ningún trabajo de CI publica recursos.

## Reproducción local

Usar checkout limpio, Python 3.14, uv 0.13.14, Node 24 y npm 11. Desde la raíz del proyecto, con curl y sin perfiles de nube, instalar solo en el proyecto. Se necesita conexión a registros públicos de software salvo que ya exista caché. No se necesita login AWS.

```sh
python scripts/terraform_tool.py
python scripts/check_files.py
python scripts/secrets.py
python backend/tests/test_structure.py
(cd backend && uv lock --check && uv sync --frozen && uv audit --locked && uv run --frozen pytest -q)
(cd frontend && npm ci && npm audit --audit-level=high && npm run typecheck && npm test)
python scripts/build_web.py
(cd frontend && npm run e2e)
python scripts/package_lambda.py
python scripts/verify_terraform.py
openspec validate --all --strict
```

Los comandos entre paréntesis son para una shell POSIX. En PowerShell cambiar al directorio correspondiente y regresar a la raíz al terminar. Playwright necesita Chromium. Si falta, descargarlo con el ejecutable del proyecto y PLAYWRIGHT_BROWSERS_PATH apuntando a una carpeta local ignorada. La ejecución de referencia usó el navegador ya disponible. Terraform 1.17.3 se comprueba contra hashes fijados de la [distribución oficial](https://releases.hashicorp.com/terraform/1.17.3/terraform_1.17.3_SHA256SUMS). El proveedor hashicorp/aws 6.75.0 tiene firmas oficiales verificadas por Terraform y lock para Linux y Windows amd64. El script de validación exige locks equivalentes, init sin backend, proveedores simulados y únicamente planes de prueba. Los módulos esperan la ubicación relativa de contracts/openapi.json.

El paquete Lambda requiere Linux amd64. En Windows se comprobó desde WSL Ubuntu con un uv y Python instalados dentro de .local, sin alterar el Python global. Para preparar esas herramientas desde la raíz en PowerShell:

```powershell
uv pip install --target .local/linux-tools --python-platform x86_64-manylinux_2_28 uv==0.13.14
wsl -d Ubuntu -- sh -c 'export UV_PYTHON_INSTALL_DIR=$PWD/.local/py UV_CACHE_DIR=$PWD/.local/uv-cache PATH=$PWD/.local/linux-tools/bin:/usr/bin:/bin; uv python install 3.14.10 --no-bin'
wsl -d Ubuntu -- sh -c 'export UV_PYTHON_INSTALL_DIR=$PWD/.local/py UV_CACHE_DIR=$PWD/.local/uv-cache PATH=$PWD/.local/linux-tools/bin:/usr/bin:/bin; .local/py/cpython-3.14.10-linux-x86_64-gnu/bin/python3.14 scripts/package_lambda.py'
```

El script usa ruedas Linux con hashes del lock, normaliza las rutas, horas y permisos y verifica dos paquetes idénticos en el mismo entorno. Importa entry.scan, entry.read y entry.assist con Python aislado, sin el checkout en sys.path. Se mantienen backend/src y contracts dentro del ZIP. No se verificó la imagen del runtime gestionado de AWS. Para repetir en otro sistema conservar intérprete, plataforma, versión de uv y zlib. No asignar automáticamente un digest nuevo a un plan ya revisado.

## Artefactos privados de trabajo

- .build/backend.zip y su SHA-256 base64 se generan localmente. El hash revisado se introduce como package_sha256. Terraform compara los bytes antes del plan.
- .build/demo.zip y .build/private.zip tienen manifiestos independientes, con rutas relativas y hashes por archivo. Publicar solo el ZIP de demo en Amplify. Los recursos privados se extraen a su bucket web dedicado. Mantener el manifiesto previo para restaurar el HTML y los assets. No subir el directorio dist completo.
- .local, .build, estados, planes, tfvars, directorios de proveedor y artefactos de sesión se excluyen de Git. Si el checkout se sincroniza con OneDrive, usar una ubicación cifrada fuera de esa sincronización para estados, planes, entradas sensibles y cualquier operación real. El bloqueo de Git no impide una sincronización externa.

## Entradas y protección

| Raíz | Entradas privadas y comprobaciones |
|---|---|
| bootstrap/budget | account_id, recipient. Proveedor de facturación us-east-1. Seguimiento mensual de cuenta en USD, bruto sin créditos ni reembolsos. Sin acciones de coste automáticas |
| bootstrap/state | account_id y bucket_name globalmente único. Versionado, bloqueo público, cifrado SSE-S3, TLS y prevent_destroy |
| environments/hackathon | account_id, web_bucket distinto, login_domain como prefijo, ops_email, binding UUIDv4 estable, key_versions con números positivos de reference y cursor, package_sha256. Ohio. Separar por cuenta y entorno |
| Backend S3 de hackathon | Configuración parcial externa para bucket, key, region, encrypt y allowed_account_ids, use_lockfile activo. Contrastar explícitamente la cuenta del backend y la del proveedor. No incluir credenciales en la configuración |

Mantener los dos bootstrap en estados separados, custodiados fuera del checkout sobre almacenamiento cifrado con acceso exclusivo y copias versionadas. Antes de una ejecución real, preparar directorio de trabajo aislado para cada bootstrap y acordar migración a claves remotas independientes en S3 tras crear el bucket, con revisión del cambio de backend, copia previa y verificación de lineage, serial y bloqueo. La raíz principal ya declara S3. El estado puede contener correos y configuración aunque la salida sea sensitive. No leer valores de claves con Terraform.

Un custodio autorizado debe preparar los SecureString estándar /nuvarkis-hackathon/reference y /nuvarkis-hackathon/cursor por canal independiente. Claves hexadecimales aleatorias, distintas y de al menos 32 bytes. Las funciones leen versiones fijas y las conservan en el entorno de ejecución. Al rotarlas cambiar la entrada de versión y publicar un alias nuevo. La vinculación y claves reales nunca van en el repositorio. La separación de permisos impide comparar los dos valores desde Lambda. El custodio debe verificar que son distintos.

Las variables NUVARKIS_ISSUER, NUVARKIS_CLIENT, NUVARKIS_RESOURCE, NUVARKIS_TABLE y NUVARKIS_QUOTA_TABLE proceden de Terraform. NUVARKIS_KEY_PARAMETER está acotada a Scan o Read. Solo Scan recibe NUVARKIS_TARGET_BINDING y NUVARKIS_SCAN_ENABLED. Solo Assist recibe NUVARKIS_BEDROCK_MODEL y NUVARKIS_BEDROCK_REGION. Sin secretos estáticos en el build. Modelo vacío, scan_enabled, routes_enabled y site_enabled falsos por defecto. La salida privada aporta origen, dominio y cliente por canal restringido. Publicar /auth-config.json solo en el sitio privado con origin, domain y clientId, sin secretos y sin caché.

## Orden futuro sujeto a permisos

1. Verificar identidad, región, créditos, restricciones del plan, cuotas y custodio de estado con autorización vigente.
2. Revisar plan financiero separado y autorizar expresamente el presupuesto. Confirmar notificaciones y destinatario antes de otros recursos.
3. Validar IaC y paquetes. Aprobar por separado bootstrap de estado, asegurar y comprobar bloqueo y recuperación.
4. Preparar parámetros con permiso explícito. Revisar el plan del entorno cerrado, políticas, hashes y coste. El plan contiene datos sensibles. Guardarlo cifrado y descartar si cambia código, identidad, estado, inputs o transcurren 24 h.
5. Solo el operador autorizado podrá ejecutar manualmente el plan exacto. Verificar funciones y tablas, JWT, usuarios invitados y suscripciones. Los roles reales requieren revisión de permisos y confianza. Las aplicaciones de hosting no publican los ZIP automáticamente.
6. Integrar y verificar login, callback, scope y separación de propietarios antes de habilitar tráfico. Aprobar por separado versiones públicas, rutas y operaciones costosas. No habilitar Scan ni modelo como efecto secundario de otra entrega.
7. Seguir [pruebas y rollback](../../openspec\changes\archive\2026-12-14-implement-aws-infrastructure-deployment/operacion.md). Ante error volver a paquetes y configuración previos por plan revisado. No modificar manualmente la línea de estado para revertir datos.

## Contención y eliminación segura

Con autorización operativa cerrar primero las rutas, desactivar Scan y modelo, retirar la demo de Amplify y deshabilitar la distribución privada. El origen directo de API Gateway también debe quedar sin rutas. Verificar que cesan llamadas, revisar costes, alertas y credenciales activas. Deshabilitar hosting no elimina almacenamiento, versiones, alarmas ni historial.

Antes de eliminar, identificar por estado y etiqueta los recursos propios. Documentar retenciones, aprobación de responsables, copia protegida y ensayo de restauración. Revisar un plan de retirada específico, sin borrado masivo. Retirar publicaciones, integraciones y permisos, funciones y versiones, roles exclusivos y recursos de hosting tras propagación. Retirar identidades y datos únicamente tras su plazo legal y autorización explícita para levantar las protecciones. Comprobar versiones, marcadores, PITR y claves SSM custodiadas externamente. Retirar logs según retención y verificar cargos residuales. Conservar presupuesto y estado hasta reconciliar las últimas facturas y el inventario vacío. Para retirar el bucket de estado se necesita antes migración verificada y aprobación separada. No se incluye automatización destructiva.

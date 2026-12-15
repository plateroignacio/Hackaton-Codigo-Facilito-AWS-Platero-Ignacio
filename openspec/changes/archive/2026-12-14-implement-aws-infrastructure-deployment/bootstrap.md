# C-07 · Bootstrap 4.3 verificado

Ejecutado el 14/12 con autorización independiente. Ver verify.md. No repetir el alta. Usar [raíz de estado](../../../../infrastructure/terraform/bootstrap/state/) con Terraform 1.17.3 y AWS 6.75.0. Mantener el estado del propio bootstrap cifrado y versionado fuera del checkout y del bucket administrado. Designar custodio y probar recuperación antes de migrar.

## Diseño y permisos

Un bucket S3 Standard en us-east-2 llamado `nuvarkis-tfstate-hackathon-<sufijo-aleatorio-12-hex>`. Comprobar disponibilidad global y titular. Etiquetas Project=nuvarkis y Environment=hackathon. SSE-S3 AES256 predeterminado, versiones activas, cuatro bloqueos públicos, política de denegación de transporte sin TLS, force_destroy=false y prevent_destroy. Una política y tres configuraciones del bucket además del propio bucket. Sin claves KMS dedicadas ni DynamoDB para bloqueo.

Para el entorno usar workspace default, clave `hackathon/terraform.tfstate`, cifrado del backend y use_lockfile=true. Terraform 1.17.3 admite [bloqueo nativo S3](https://developer.hashicorp.com/terraform/language/backend/s3). El archivo temporal termina en .tflock. No habilitar expiración de versiones sin política de retención aprobada.

- Operador temporal de bootstrap sobre ese bucket únicamente. CreateBucket, GetBucketLocation, ListBucket, lectura y escritura de etiquetado, política, bloqueo público, versionado y cifrado. Validar las lecturas auxiliares del proveedor antes del plan. No delegar administración IAM al runtime.
- Operador del entorno con s3:ListBucket acotado al prefijo, s3:GetObject y s3:PutObject en la clave de estado y también s3:DeleteObject exclusivamente en el archivo .tflock. Sin borrado de estado ni versiones.
- Recuperación separada con ListBucketVersions y GetObjectVersion más PutObject en la clave restaurada. Borrado de versiones y bucket reservado a retirada aprobada. Ningún permiso para las Lambda.

## Validación y continuidad

Tras permiso, cotejar cuenta y región, revisar plan aislado del bucket y solicitar aprobación de ejecución. Verificar protecciones, migrar solo el estado del entorno con copia previa y sin credenciales persistentes. Probar exclusión entre dos procesos sobre una clave de ensayo autorizada, liberación y creación de versiones. Si queda un bloqueo, confirmar propietario, ausencia de operación activa e ID antes de autorizar desbloqueo.

Para recuperar, detener escritores, preservar la última versión, seleccionar una versión íntegra y contrastar lineage, serial e inventario. Ensayar en entorno aislado. Con autorización copiar la versión elegida como nueva versión vigente, validar lectura y revisar diferencias antes de reanudar. No sobrescribir a ciegas ni eliminar el historial.

Para retirar, congelar operaciones, migrar a otro backend protegido, comprobar lectura y restauración y conservar copia del bootstrap. Solo con permiso destructivo independiente levantar protecciones, vaciar versiones y marcadores tras retención, retirar bucket al final y reconciliar costes.

## Coste incremental

Referencia [S3](https://aws.amazon.com/s3/pricing/) sin franquicias. Con 0,1 GB medios incluidas versiones, 100 PUT y 500 GET mensuales, 0,1 × 0,023 + 100 × 0,005/1000 + 500 × 0,0004/1000 = 0,003 USD/mes. Incluido en la partida compartida S3 si se cumplen los volúmenes. Revisar crecimiento de versiones, listados y transferencia externa.

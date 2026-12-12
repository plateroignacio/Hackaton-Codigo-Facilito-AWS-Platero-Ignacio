# Tasks

Pendiente de aprobación de C-02. Cada prueba usa datos sintéticos. No requiere cuenta AWS, conectividad, recursos ni cambios de permisos.

## 1. Contrato y ejecución aislada

- [x] 1.1 Tras aprobación, declarar Boto3 y Botocore compatibles en backend, actualizar uv.lock y comprobar uv lock --check, instalación congelada y soporte para BucketRegion y ContinuationToken.
- [x] 1.2 Preparar Pytest con credenciales de prueba, bloqueo del transporte, Stubber y comprobación de respuestas pendientes. Una operación inesperada o una llamada sin stub debe fallar sin red.
- [x] 1.3 Definir registro, contexto y observaciones puras. Probar IDs duplicados, extensión experimental, seis IDs v1 y orden estable. Documentar cómo añadir una regla.
- [x] 1.4 Implementar la frontera de lectura con sesión inyectada. Probar token temporal, sesión caducada, región fuera de alcance, cero solicitudes de escritura y cero creación de clientes en demo.
- [x] 1.5 Probar paginación S3, IAM y EC2 con segunda página, duplicados, cursor repetido, truncamiento y denegación tardía. Confirmar conservación de hallazgos e incompletitud.
- [x] 1.6 Probar con reloj simulado éxito al tercer intento, agotamiento, plazo vencido, denegación sin reintento y continuidad de reglas independientes. Documentar códigos y límites.

## 2. Controles por servicio

Cada tarea incluye recolector, evaluador puro, documentación de permisos, recomendación de texto y pruebas Stubber de todos los escenarios de su requisito en aws-security-rules. Verificar severidad, evidencia permitida y relectura sintética de la corrección.

- [x] 2.1 NUV-001. Verificar política pública, ACL colectiva, política ausente, bucket privado, inventario vacío y denegaciones independientes de listado, política y ACL.
- [x] 2.2 NUV-002. Verificar TCP 22 y 3389, extremos inclusivos, IPv4 e IPv6, todos los protocolos, UDP, salida, subred privada, lista vacía y acceso denegado.
- [x] 2.3 NUV-003. Verificar perfil con y sin MFA, ausencia de consola, desaparición del usuario y denegación de cada lectura.
- [x] 2.4 NUV-004. Verificar vínculos entre páginas, políticas en línea y adjuntas, versión vigente, comodines en listas, Deny, condiciones, versión incierta, inventario vacío y denegación. Documentar límites de permisos efectivos.
- [x] 2.5 NUV-005. Verificar cifrado verdadero, falso, ausente, sin volúmenes y permisos insuficientes.
- [x] 2.6 NUV-006. Verificar ausencia, inactividad, región incorrecta, trail activo regional y multirregional, réplicas y denegación de listado o estado.

## 3. Compatibilidad y seguridad

- [x] 3.1 Validar cada Control con el esquema de C-01 y el catálogo de recomendaciones. Probar PASS con evidencia, hallazgos exclusivos de FAIL y marcadores privados ausentes de salidas, excepciones y logs.
- [x] 3.2 Probar repetición estable, separación entre propietarios, seis errores técnicos y fallo parcial confirmado. Verificar que no se declara cobertura completa ante páginas perdidas ni se inventan puntuaciones.
- [x] 3.3 Contrastar las acciones observadas por los stubs con la matriz documentada. Ejecutar Pytest sin red, suites de contratos y aislamiento existentes y validación estricta de OpenSpec. Registrar evidencia y diferenciar pruebas simuladas de acceso real.

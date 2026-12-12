# aws-security-rules Specification

## Purpose

Clasificar configuraciones de AWS con reglas reproducibles y verificables mediante inventarios simulados.

## Requirements

### Requirement: NUV-001 — Publicidad de buckets
El control MUST evaluar buckets generales de la región mediante estado de política y ACL de bucket. Reportar configuración pública potencial HIGH, sin afirmar acceso anónimo efectivo a objetos.

#### Scenario: Política pública
- **WHEN** IsPublic es verdadero aun cuando haya restricciones adicionales
- **THEN** FAIL HIGH por política pública potencial, sin afirmar lectura efectiva.

#### Scenario: ACL colectiva
- **WHEN** la ACL efectiva concede permisos a AllUsers o AuthenticatedUsers
- **THEN** FAIL HIGH indicando el tipo de concesión.

#### Scenario: Sin concesiones
- **WHEN** la política falta con NoSuchBucketPolicy o no es pública y la ACL efectiva es privada
- **THEN** PASS aunque el bloqueo de acceso público esté desactivado.

#### Scenario: Lectura denegada
- **WHEN** GetBucketPolicyStatus o GetBucketAcl se deniega sin otra señal positiva
- **THEN** UNKNOWN.

#### Scenario: Sin buckets
- **WHEN** el listado completo está vacío
- **THEN** NOT_APPLICABLE.

### Requirement: NUV-002 — Ingreso mundial a administración
El control MUST detectar ingreso TCP 22 o 3389, incluido en rangos o todos los protocolos, desde 0.0.0.0/0 o ::/0. Severidad HIGH por exposición potencial.

#### Scenario: IPv4 SSH
- **WHEN** una regla TCP entrante desde todo IPv4 incluye 22 entre 20 y 25
- **THEN** FAIL HIGH indicando SSH e IPv4.

#### Scenario: IPv6 RDP
- **WHEN** una regla entrante desde todo IPv6 incluye TCP 3389
- **THEN** FAIL HIGH indicando RDP e IPv6.

#### Scenario: Todos los protocolos
- **WHEN** IpProtocol es -1 con origen mundial y sin puertos
- **THEN** FAIL HIGH por ambos puertos.

#### Scenario: Restringido
- **WHEN** solo hay salida mundial, UDP 22 o TCP administrativo limitado a una subred privada
- **THEN** PASS.

#### Scenario: Sin permiso
- **WHEN** DescribeSecurityGroups se deniega
- **THEN** UNKNOWN.

#### Scenario: Inventario vacío
- **WHEN** no hay grupos tras completar la lectura
- **THEN** NOT_APPLICABLE.

### Requirement: NUV-003 — MFA de consola
El control MUST evaluar usuarios IAM con perfil de consola. Severidad HIGH si no existe dispositivo MFA asignado.

#### Scenario: Sin MFA
- **WHEN** hay perfil y la lista completa de dispositivos está vacía
- **THEN** FAIL HIGH.

#### Scenario: Con MFA
- **WHEN** cada perfil tiene al menos un dispositivo
- **THEN** PASS sin afirmar que se usó MFA en cada sesión.

#### Scenario: Solo programáticos
- **WHEN** no hay usuarios o todos carecen de perfil confirmado
- **THEN** NOT_APPLICABLE.

#### Scenario: Permisos
- **WHEN** ListUsers, GetLoginProfile o ListMFADevices se deniega sin fallo probado
- **THEN** UNKNOWN.

#### Scenario: Carrera de inventario
- **WHEN** desaparece el usuario durante la verificación
- **THEN** UNKNOWN si no puede confirmarse ausencia estable de perfil.

### Requirement: NUV-004 — Concesión administrativa amplia
El control MUST buscar Allow incondicional con Action y Resource globales en políticas de identidad vigentes de usuarios, grupos y roles, incluidas las administradas adjuntas. Severidad CRITICAL por concesión, sin afirmar autorización efectiva.

#### Scenario: Política en grupo
- **WHEN** una política en línea del grupo incluye Allow con Action y Resource iguales a *
- **THEN** FAIL CRITICAL con referencia al grupo.

#### Scenario: Versión activa
- **WHEN** la versión predeterminada de una política administrada adjunta a un rol contiene ambos comodines en listas
- **THEN** FAIL CRITICAL aun cuando haya restricciones externas.

#### Scenario: Acotada
- **WHEN** solo hay permisos de servicio concretos, Deny o comodines en una versión inactiva
- **THEN** PASS para el patrón definido.

#### Scenario: Semántica no resuelta
- **WHEN** la única concesión amplia depende de Condition o requiere interpretar NotAction o NotResource
- **THEN** UNKNOWN por límite del análisis.

#### Scenario: Falta lectura
- **WHEN** se deniega el inventario de autorizaciones o una versión necesaria sin otro fallo probado
- **THEN** UNKNOWN.

#### Scenario: Sin identidades
- **WHEN** no hay usuarios, grupos ni roles en el inventario completo
- **THEN** NOT_APPLICABLE.

### Requirement: NUV-005 — Cifrado EBS
El control MUST comprobar el atributo Encrypted por volumen regional. Un valor falso confirmado tiene severidad MEDIUM.

#### Scenario: Sin cifrar
- **WHEN** al menos un volumen tiene Encrypted falso
- **THEN** FAIL MEDIUM por cada volumen sin cifrar.

#### Scenario: Cifrados
- **WHEN** todos los volúmenes de un inventario no vacío tienen Encrypted verdadero
- **THEN** PASS.

#### Scenario: Dato ausente
- **WHEN** no se informa Encrypted y no hay otro fallo
- **THEN** UNKNOWN.

#### Scenario: Permiso insuficiente
- **WHEN** se deniega DescribeVolumes
- **THEN** UNKNOWN.

#### Scenario: Región vacía
- **WHEN** la consulta completa no devuelve volúmenes
- **THEN** NOT_APPLICABLE.

### Requirement: NUV-006 — Registro CloudTrail
El control MUST exigir al menos un trail que cubra la región y tenga IsLogging verdadero. La ausencia comprobada tiene severidad HIGH y nunca es NOT_APPLICABLE.

#### Scenario: Sin registro
- **WHEN** no existen trails aplicables o todos están detenidos
- **THEN** FAIL HIGH sobre el alcance regional.

#### Scenario: Cobertura local
- **WHEN** un trail regional de la región auditada está registrando
- **THEN** PASS.

#### Scenario: Cobertura multirregional
- **WHEN** un trail multirregional visible desde la región auditada registra en su región de origen
- **THEN** PASS sin duplicar su réplica.

#### Scenario: Otra región
- **WHEN** solo se observa un trail de una región distinta sin cobertura multirregional
- **THEN** FAIL HIGH si la enumeración está completa.

#### Scenario: Estado inaccesible
- **WHEN** DescribeTrails o GetTrailStatus se deniega y no existe prueba de un trail activo aplicable
- **THEN** UNKNOWN.

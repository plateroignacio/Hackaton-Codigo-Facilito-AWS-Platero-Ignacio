# hosted-access Specification

## Purpose

Ofrecer al jurado una demostración autónoma y a operadores invitados acceso privado verificable.

## Requirements

### Requirement: Publicación sintética independiente
La URL del jurado MUST funcionar sin sesión, cuenta AWS ni conexión con servicios privados.

#### Scenario: Recorrido anónimo
- **WHEN** se abre la URL limpia o con una sesión privada previa
- **THEN** se puede consultar Overview, Findings, Controls, History, comparar dos muestras y abrir una guía LOCAL simulada sin peticiones de autenticación, auditoría ni inferencia.

#### Scenario: Ruta privada en demo
- **WHEN** se solicita /v1/scans en la demo
- **THEN** no se reenvía la petición a la API ni se sirve contenido privado.

### Requirement: Origen privado y sesión efímera
La interfaz privada MUST mantener /v1 en su origen HTTPS, usar autorización con PKCE y descartar la sesión al salir o caducar.

#### Scenario: Entrega por proxy
- **WHEN** se consulta una página con cursor o se envía un POST
- **THEN** se preservan método, token, parámetros, cuerpo, estado y no-store sin caché compartida ni repetición automática.

#### Scenario: Cognito aísla la ventana de acceso
- **WHEN** Cognito aplica COOP same-origin y se completa MFA con el state del intento vigente
- **THEN** el callback limpia la URL y entrega el código una sola vez por el canal del mismo origen ligado a ese intento, sin persistir tokens ni verificador.

#### Scenario: Retorno inválido
- **WHEN** se altera el estado OAuth, origen o verificador
- **THEN** no se inicia sesión ni se conservan resultados o tokens.

### Requirement: Prueba de identidad en el borde
La API MUST validar criptográficamente el JWT y exigir un token de acceso del cliente previsto, scope exacto y propietario derivado.

#### Scenario: Token no confiable
- **WHEN** falla firma, emisor, audiencia, cliente, vigencia o tipo de token
- **THEN** se deniega antes de acceder a datos o proveedores.

#### Scenario: Separación de permisos
- **WHEN** falta un scope o se usa el identificador válido de otra persona
- **THEN** la falta de scope devuelve 403 y con scope la referencia ajena devuelve 404 indistinguible de ausencia.

#### Scenario: Invocador alternativo
- **WHEN** un usuario intenta invocar directamente una función con claims fabricados
- **THEN** la invocación se deniega sin efectos.

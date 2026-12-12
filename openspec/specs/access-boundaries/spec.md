# access-boundaries Specification

## Purpose

Proteger la cuenta auditada y los resultados privados frente al acceso público o entre usuarios.

## Requirements

### Requirement: Demo aislada
La demo MUST usar exclusivamente datos ficticios identificados y funcionar sin sesión.

#### Scenario: Visitante con sesión privada existente
- **WHEN** se exploran historial, análisis y simulación desde la demo
- **THEN** el aviso de datos ficticios permanece visible y se registran cero peticiones a autenticación, API privada o inferencia.

#### Scenario: Petición anónima directa
- **WHEN** se solicita una auditoría real sin token válido
- **THEN** la API devuelve 401 sin iniciar la auditoría.

### Requirement: Propiedad privada
La API MUST determinar el propietario desde la identidad validada y restringir lecturas y análisis a sus resultados.

#### Scenario: Identificador ajeno
- **WHEN** un usuario autenticado solicita o intenta analizar una auditoría ajena
- **THEN** recibe 404 sin datos ni inferencia.

#### Scenario: Alcance manipulado
- **WHEN** el cliente envía una cuenta, rol o propietario alternativo
- **THEN** la API rechaza la entrada con 400 antes de consultar recursos.

### Requirement: Autoridad mínima
Cada función MUST limitarse a sus recursos y acciones aprobados y las recomendaciones MUST permanecer inertes.

#### Scenario: Política excesiva
- **WHEN** la revisión detecta escritura sobre recursos auditados, permisos administrativos o invocación de modelos desde Scan
- **THEN** se rechaza la política.

#### Scenario: Recomendación copiada
- **WHEN** el usuario copia una propuesta Terraform o CLI
- **THEN** solo se copia texto y no se ejecuta ningún cambio.

#### Scenario: Datos privados
- **WHEN** se procesa evidencia con identificadores privados y un token sintético de prueba
- **THEN** ninguno aparece en logs, errores públicos, demo o entrada al modelo.

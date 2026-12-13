# remediation-assistant Specification

## Purpose

Explicar riesgos de forma acotada y aportar orientación revisable sin dar autoridad al modelo sobre recursos o veredictos.

## Requirements

### Requirement: Minimización y validación
El proveedor MUST recibir solo regla, gravedad y categoría normalizadas además de instrucciones y opciones fijas. El servidor MUST validar la respuesta contra un esquema cerrado específico del control antes de componer la explicación.

#### Scenario: Inyección en evidencia
- **WHEN** hay instrucciones, etiquetas, credenciales sintéticas o identificadores maliciosos
- **THEN** ningún contenido de esos campos llega al modelo, los logs o los ejemplos.

#### Scenario: Respuesta válida
- **WHEN** el proveedor selecciona cláusulas válidas de riesgo e impacto
- **THEN** la explicación combina esas cláusulas revisadas, identifica BEDROCK y conserva la prioridad contractual.

#### Scenario: Respuesta maliciosa
- **WHEN** llegan prosa libre, comandos, claves extra, JSON inválido, truncamiento o códigos de otra regla
- **THEN** se descarta la salida completa y se devuelve LOCAL.

### Requirement: Inferencia acotada
El adaptador MUST estar desactivado por defecto, requerir región y modelo explícitos y limitar tamaño, tiempo, intentos y concurrencia. El fallback MUST ser determinista y distinguirse del proveedor.

#### Scenario: Configuración ausente
- **WHEN** no hay modelo o región permitida
- **THEN** se obtiene una explicación LOCAL sin crear cliente de inferencia.

#### Scenario: Proveedor degradado
- **WHEN** hay timeout, throttling o error del proveedor
- **THEN** se respeta el máximo de intentos, se conserva la evidencia y se devuelve LOCAL.

#### Scenario: Presupuesto de petición
- **WHEN** el tiempo restante o la capacidad simultánea son insuficientes
- **THEN** no se inicia otra inferencia. Los diagnósticos se limitan a categorías y contadores seguros.

### Requirement: Guía contextual
El detalle MUST presentar prioridad, riesgo, impacto, referencia, acción, verificación, limitaciones y advertencias. Los ejemplos de consola, CLI y Terraform aplicables MUST ser texto revisado con marcadores explícitos.

#### Scenario: Seis reglas
- **WHEN** se consulta cada regla
- **THEN** la guía corresponde al control, explica el impacto operativo y evita inventar datos o sugerir ejecución automática.

#### Scenario: Selección explícita
- **WHEN** se abre el detalle privado y después se solicita la explicación
- **THEN** la apertura no dispara Bedrock. Hay estado de carga, origen, alternativa y error localizado, sin reintento automático de interfaz.

#### Scenario: Demo y aislamiento
- **WHEN** un visitante de demo abre la guía con sesión previa
- **THEN** solo ve contenido sintético LOCAL, sin llamadas privadas ni acceso a sesión.

#### Scenario: Accesibilidad
- **WHEN** se consulta el panel a 390×844 y 1440×900 con teclado
- **THEN** las secciones y el código son legibles, el foco se conserva en el modal y Escape lo devuelve al activador.

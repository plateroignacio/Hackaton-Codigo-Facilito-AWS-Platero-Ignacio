# security-dashboard Specification

## Purpose

Permitir que usuarios y visitantes interpreten una auditoría v1 y localicen el riesgo prioritario sin ocultar incertidumbre.

## Requirements

### Requirement: Resumen fiel al resultado
La vista MUST identificar NUVARKIS, fuente, fecha, región, estado, score sobre 100 y cobertura de la auditoría seleccionada. Solo presenta los valores de la fuente.

#### Scenario: Puntuación recibida
- **WHEN** un fixture v1 declara score 72.35, coverage 80 y provisional verdadero
- **THEN** se muestran 72.35/100 y 80%, con texto Provisional. Cambiar filtros no altera ninguno.

#### Scenario: Resultado no evaluable
- **WHEN** score es null, coverage es 0 y el estado es FAILED
- **THEN** se ve No score, cobertura 0 % y fallo de auditoría. Si coverage es null se muestra Not available.

#### Scenario: Cero legítimo
- **WHEN** el contrato devuelve score 0
- **THEN** se muestra 0/100 sin convertirlo en dato ausente.

### Requirement: Controles e indicadores de recursos
La vista MUST mostrar NUV-001 a NUV-006 una vez, con servicio, estado textual, motivo y evidencia disponible. MUST diferenciar recursos evaluados, referencias afectadas y controles evaluados.

#### Scenario: Estados mixtos
- **WHEN** los seis controles incluyen dos PASS, un FAIL, un UNKNOWN, un ERROR y un NOT_APPLICABLE
- **THEN** se identifican los cinco estados, tres controles evaluados de seis y las causas de incertidumbre. Los no aplicables no se muestran como aprobados.

#### Scenario: Inventario sin conteo
- **WHEN** dos hallazgos tienen el mismo resourceRef y falta un total de inventario estructurado
- **THEN** se muestra una referencia afectada y total evaluado no disponible. La evidencia por control se conserva sin extraer cifras del texto.

### Requirement: Distribución y exploración
La interfaz MUST contar hallazgos por CRITICAL, HIGH, MEDIUM y LOW y ofrecer tabla semántica con búsqueda, filtros combinables por severidad y control y restablecimiento.

#### Scenario: Distribución verificable
- **WHEN** hay un crítico, dos altos y un medio
- **THEN** los recuentos son 1, 2, 1 y 0 con etiquetas legibles y total 4. La tabla empieza por críticos.

#### Scenario: Intersección
- **WHEN** se combina texto parcial sin distinción de mayúsculas con severidad y control
- **THEN** solo quedan coincidencias en ID de regla, servicio, referencia o resumen dentro de ambos filtros. Se anuncia el número visible sobre el total.

#### Scenario: Filtro vacío
- **WHEN** no hay coincidencias y se limpian filtros
- **THEN** primero se ofrece restablecer y después reaparece la lista completa sin modificar la auditoría.

### Requirement: Detalle accionable
Abrir un hallazgo MUST presentar gravedad, control, referencia opaca, resumen, evidencia y recomendación disponible con origen explícito y comprobación manual. No se ejecutan cambios.

#### Scenario: Detalle con teclado
- **WHEN** se activa una fila y se cierra con Escape
- **THEN** el foco entra al detalle, permanece dentro mientras está abierto y regresa al activador con filtros conservados.

#### Scenario: Análisis no disponible
- **WHEN** falla la explicación o falta el scope
- **THEN** la evidencia sigue visible y se indica la limitación sin inventar recomendaciones ni exponer texto técnico interno.

### Requirement: Identidad y accesibilidad
El dashboard MUST conservar jerarquía visual oscura con azul eléctrico, navegación por teclado y lectura sin depender de color o movimiento.

#### Scenario: Dos tamaños
- **WHEN** se revisan vistas a 390×844 y 1440×900
- **THEN** el resumen, seis controles, filtros y detalle son accesibles sin desplazamiento horizontal de página ni contenido cortado.

#### Scenario: Accesibilidad
- **WHEN** se navega solo con teclado y movimiento reducido
- **THEN** hay foco visible, nombres accesibles, alternativas textuales para gráficos, avisos de estado y ausencia de animaciones no esenciales. Contraste mínimo 4,5 a 1 para texto normal y 3 a 1 para texto grande y controles.

### Requirement: Reflujo de la leyenda de severidad
El resumen MUST permitir que la leyenda se distribuya en más de una fila cuando la suma de anchos supere el espacio disponible.

#### Scenario: Zoom con fuentes anchas
- **WHEN** el usuario aplica 200 % de zoom en una ventana de 1440 × 900
- **THEN** la leyenda conserva las cuatro etiquetas completas y sus recuentos sin desbordar la sección ni el contenido principal.

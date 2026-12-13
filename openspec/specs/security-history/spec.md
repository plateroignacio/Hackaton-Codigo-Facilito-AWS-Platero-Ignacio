# security-history Specification

## Purpose

Mostrar el progreso dentro de una ventana explícita de auditorías cargadas, sin atribuir mejoras a observaciones incompletas.

## Requirements

### Requirement: Historial paginado y trazable
La vista MUST usar Page v1, ordenar por instante UTC descendente con scanId como desempate y exponer fecha, región, estado, score, cobertura, severidades y acceso al Scan original.

#### Scenario: Primera página y continuación
- **WHEN** existe nextCursor
- **THEN** se indica que la serie es parcial, se solicita una página por acción con cursor opaco y se elimina el botón al recibir null.

#### Scenario: Desorden y repetición
- **WHEN** dos páginas se solapan o llegan fechas iguales
- **THEN** se incluye cada ID una vez, se desempata de forma estable y un cursor repetido detiene la carga.

#### Scenario: Ausencia de historial
- **WHEN** se recibe una lista vacía o solo un resultado
- **THEN** se muestra un estado vacío o un punto individual, sin comparación ni tendencia inventada.

#### Scenario: Fallo de continuación
- **WHEN** falla la página siguiente
- **THEN** se conservan los resultados previos marcados como incompletos y se permite reintento manual o reinicio si el cursor caducó.

### Requirement: Evolución fiel
El gráfico MUST usar score y coverage recibidos, ordenar los puntos por tiempo ascendente y acompañarse de una tabla accesible con recuentos por severidad.

#### Scenario: Cero, nulo y fallo
- **WHEN** se reciben 0, null y FAILED
- **THEN** cero es un punto válido, null deja un hueco y FAILED muestra su estado sin unir extremos ni representar ausencia de riesgo.

#### Scenario: Serie heterogénea
- **WHEN** hay cambios de perfil, cobertura parcial o continuidad desconocida
- **THEN** se distinguen las observaciones, las provisionales quedan señaladas y no se conectan grupos incompatibles ni se atribuye progreso.

#### Scenario: Diferencia verificable
- **WHEN** dos resultados compatibles y completos pasan de 72.35 a 80
- **THEN** se indican +7.65 puntos y los recuentos por severidad de cada fecha sin recalcular weighted-v1.

### Requirement: Navegación integrada y accesible
Security History MUST reutilizar C-04, ofrecer dos selectores, desglose por clasificación y retorno al contexto seleccionado con teclado.

#### Scenario: Consulta y regreso
- **WHEN** se abre un hallazgo resuelto y se vuelve
- **THEN** se consulta la evidencia de la auditoría inicial y se restauran par, filtro y foco.

#### Scenario: Dos tamaños
- **WHEN** se recorre la pantalla a 390×844 y 1440×900, con teclado, zoom 200 % y movimiento reducido
- **THEN** no hay desplazamiento horizontal de página, el foco es visible y los valores, estados y advertencias tienen equivalentes textuales sin depender de color.

#### Scenario: Sesión sustituida
- **WHEN** cambia la identidad durante una lectura
- **THEN** se purgan selección, páginas, cursores y comparaciones y se descartan respuestas tardías.

#### Scenario: Demo manipulada
- **WHEN** se prueban query, almacenamiento y hash con sesión previa
- **THEN** la demo mantiene el aviso y los ejemplos locales sin accesos a sesión ni solicitudes privadas.

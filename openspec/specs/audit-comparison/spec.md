# audit-comparison Specification

## Purpose

Distinguir cambios observados y falta de evidencia con criterios reproducibles entre dos resultados inmutables.

## Requirements

### Requirement: Compatibilidad previa
La comparación MUST exigir misma fuente y propietario, continuidad confirmada, versiones admitidas e iguales, región, conjunto de exclusiones y reglas equivalentes, y fechas estrictamente crecientes.

#### Scenario: Alcance distinto
- **WHEN** cambia la región, perfil, destino, versión o conjunto de exclusiones
- **THEN** se indica incompatibilidad sin delta ni clasificaciones. Reordenar exclusiones no modifica el conjunto.

#### Scenario: Par ambiguo
- **WHEN** se selecciona el mismo ID, el mismo instante o fechas invertidas
- **THEN** se impide comparar y se ofrece corregir la selección.

#### Scenario: Sin continuidad
- **WHEN** falta prueba de continuidad o cambia la clave de referencias
- **THEN** se preservan ambas lecturas por separado sin inferir cambios.

### Requirement: Identidad y severidad
La clasificación MUST emparejar por la tupla exacta de ruleId, resourceRef y findingId, independiente del orden, el texto mostrado y la severidad.

#### Scenario: Diferencia de conjuntos
- **WHEN** dos resultados completos comparables tienen las claves A y B frente a B y C, con evidencia suficiente
- **THEN** A es RESOLVED, B PERSISTENT y C NEW. Cada clave se cuenta una vez.

#### Scenario: Cambio de severidad
- **WHEN** una misma clave pasa de HIGH a CRITICAL
- **THEN** permanece PERSISTENT y se muestran ambas severidades, sin nueva alta ni resolución.

#### Scenario: Múltiples hechos
- **WHEN** dos hallazgos comparten recurso y regla con findingId diferente
- **THEN** se comparan por separado. Una clave duplicada o un ID contradictorio invalida el par.

### Requirement: Incertidumbre conservadora
El sistema MUST reservar NEW y RESOLVED para pares completos con evidencia aplicable y disponible en ambos extremos. Los faltantes sin prueba suficiente son UNVERIFIED.

#### Scenario: Pérdida de permisos
- **WHEN** un FAIL deja de verse con UNKNOWN, ERROR, permisos insuficientes o cobertura inferior a 100 incluso en otra regla
- **THEN** el faltante es UNVERIFIED, sin mejora numérica, incluso si baja el número observado.

#### Scenario: Parcial anterior
- **WHEN** aparece una clave tras una base parcial
- **THEN** se indica UNVERIFIED y las coincidencias exactas observadas en ambas fechas pueden figurar como PERSISTENT.

#### Scenario: Fallo o cambio de aplicabilidad
- **WHEN** un extremo es FAILED, no evaluable o cambia el conjunto aplicable
- **THEN** no se calcula delta, no se afirma resolución y se explica la incertidumbre de las ausencias.

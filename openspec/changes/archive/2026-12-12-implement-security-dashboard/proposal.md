# Proposal

## Why

El jurado y quienes auditan AWS necesitan entender en segundos qué se revisó, qué evidencia falta y qué conviene corregir primero. Hoy solo existen dos entradas de compilación aisladas y contratos v1, sin pantallas ni componentes visuales reutilizables.

## What Changes

- Presentar NUVARKIS en inglés con identidad oscura y azul eléctrico, diseño responsive, teclado y estados accesibles.
- Mostrar la puntuación y cobertura recibidas, alcance, seis controles y distribución de hallazgos. Diferenciar recursos afectados de recursos evaluados sin inferir totales ausentes.
- Permitir búsqueda, filtros y consulta de evidencia y recomendaciones manuales en contexto.
- Compartir presentación entre una demo sintética identificada y un cliente privado de C-03 en paquetes separados.

## Capabilities

### New Capabilities

- `security-dashboard`: resumen, lectura de controles y exploración accesible de hallazgos.
- `dashboard-data-sources`: selección segura de la fuente, API privada y recuperación ante errores.

### Modified Capabilities

## Impact

Trabajo futuro en frontend, pruebas, documentación y referencias visuales aprobadas. Reutilizar React, TypeScript, Vite, Tailwind, Ajv y contratos actuales. Sin cambios de backend, algoritmo, OpenAPI, IAM, despliegue, inicio de sesión interactivo, inferencia real, ejecución de correcciones ni comparaciones históricas. C-04 se limita ahora a Explore y Propose.

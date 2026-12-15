## Why

El job web de Ubuntu detectó desbordamiento al 200 % en Overview. La leyenda horizontal exige más espacio que el disponible cuando la fuente es ancha.

## What Changes

Permitir que las etiquetas de severidad pasen completas a la fila siguiente solo si falta espacio. Conservar el test de zoom, el orden de navegación y las vistas actuales.

## Capabilities

### Modified Capabilities

- security-dashboard: especificar el ajuste de la leyenda con zoom.

## Impact

CSS compartido por los dos builds. Sin cambios de datos, autenticación, infraestructura ni despliegue.

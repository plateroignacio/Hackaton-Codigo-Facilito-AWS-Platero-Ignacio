# Tasks

Pendientes de autorización de Apply. C-01 verifica los contratos y la base local. Las pruebas de comportamiento desplegado corresponden a los cambios indicados en design.md.

## 1. Base local reproducible

- [x] 1.1 Documentar en README alcance, exclusiones, convenciones y límites del monorepo. Contrastar cada ruta prevista con design.md y cada capacidad con su delta.
- [x] 1.2 Definir exclusiones de secretos, resultados privados, planes y estados. Verificar con git check-ignore sobre rutas ficticias y conservar .env.example sin valores reales.
- [x] 1.3 Tras autorización de dependencias, fijar versiones compatibles y preparar frontend sin pantallas y backend sin SDK activo. Verificar instalación reproducible con npm ci y uv sync --frozen en sus directorios.
- [x] 1.4 Documentar comandos locales y ejecutar compilación y pruebas mínimas de Vitest y Pytest sin credenciales, Terraform ni conexión a AWS.

## 2. Contratos y límites

- [x] 2.1 Describir las cuatro rutas v1 en OpenAPI con esquemas JSON, scopes y errores. Verificar referencias y rechazar campos de cuenta, rol o propietario en solicitudes.
- [x] 2.2 Añadir ejemplos sintéticos y pruebas compartidas de contratos en ambas suites. Aceptar seis reglas únicas, casos parciales, fallo total y ausencia de alcance. Rechazar duplicados, versiones incompatibles y PASS sin evidencia.
- [x] 2.3 Documentar estados de comparación y análisis local. Validar fixtures donde UNKNOWN impide RESOLVED y la caída de IA conserva score y cobertura.
- [x] 2.4 Documentar fronteras de demo, privacidad e IAM sin políticas ejecutables. Revisar que cada principal tenga límites, prueba negativa y cambio responsable en C-04 a C-09.

## 3. Controles de entrega

- [x] 3.1 Documentar la revisión previa al despliegue y ensayar en papel presupuesto vacío, plan sin aprobar y plan autorizado. Comprobar que solo el último con alerta verificada habilita aprovisionamiento manual.
- [x] 3.2 Preparar CI de solo validación con comprobaciones de tipos, compilación, suites y archivos prohibidos. Probar localmente que un estado ficticio y un contrato sin versión fallan sin imprimir datos.
- [x] 3.3 Repetir el flujo documentado en un entorno limpio sin credenciales AWS y comprobar que openspec validate establish-project-foundation --strict termina con código cero.

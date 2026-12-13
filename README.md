# NUVARKIS

Base local de un CSPM para la hackathon AWS desde Cero. C-01 contiene contratos y pruebas sintéticas. C-02 incorpora el [motor de seis controles](docs/audit-engine.md). C-03 integra la [API privada](docs/private-api.md) con eventos de autorización y servicios simulados. C-04 incorpora [el dashboard](frontend/README.md) y C-05 añade el historial paginado con comparación conservadora. No hay despliegue ni auditorías reales verificadas.

El MVP previsto cubre seis controles en una cuenta y una región principal, puntuación con cobertura, historial, recomendaciones manuales, explicación opcional con Bedrock y demo aislada. Se excluyen remediación automática, barrido multirregión, múltiples cuentas y ejecución programada.

## Organización

- frontend/src contiene entradas independientes para demo y cliente privado. No decide permisos ni calcula veredictos.
- backend/src/nuvarkis separa domain (puro), application (casos de uso), adapters (servicios externos) y handlers (transporte).
- contracts contiene OpenAPI, esquemas y ejemplos ficticios compartidos. Ante discrepancias manda OpenSpec.
- infrastructure/terraform reserva el entorno de C-07. Nunca guardar estado ni planes en Git.
- docs registra [límites y entrega](docs/controls.md). .github/workflows solo valida.
- openspec contiene las especificaciones y cambios. Ver [diseño y diagrama](openspec/changes/archive/2026-12-12-establish-project-foundation/design.md).

## Desarrollo local

Los controles independientes se ejecutan con `python scripts/check_files.py` y `python backend/tests/test_structure.py -v`. Conservar los dos archivos de bloqueo en Git.

Usar Git, Node 24 con npm 11, Python 3.14 y uv 0.13.14. Instalar desde los bloqueos requiere red o caché. Las pruebas no requieren AWS, Terraform ni variables de entorno.

Desde la raíz, ejecutar en orden en una terminal con esos prerrequisitos.

```sh
python scripts/check_files.py
cd frontend
npm ci
npm run typecheck
npm run build
npm test
npx playwright install chromium
npm run e2e
cd ../backend
uv lock --check
uv sync --frozen
uv run --frozen pytest -q
cd ..
openspec validate --specs --strict
```

El último comando requiere OpenSpec 2.2. La compilación produce dos bibliotecas sin pantallas. No publicar estos artefactos.

Para comprobar vulnerabilidades conocidas, ejecutar `npm audit` desde frontend y `uv audit` desde backend con acceso a los registros. La auditoría de uv es experimental. La prueba de aislamiento comprueba los módulos y artefactos de producción. Playwright verifica las solicitudes de red de ambas entradas con respuestas sintéticas.

## Convenciones

Documentar en español y usar inglés en el código. Python usa snake_case, TypeScript estricto y JSON usan camelCase, componentes en PascalCase. Ramas cortas, Conventional Commits y referencia C-XX. Cambios incompatibles requieren un delta y versión mayor. Actualizar bloqueos junto con dependencias y probar ambas suites con los mismos ejemplos.

## Trazabilidad de C-01

- [Flujo local](openspec/specs/development-workflow/spec.md) — compilación, suites y control de archivos.
- [Contratos](openspec/specs/audit-contracts/spec.md) — esquemas y casos sintéticos.
- [Acceso](openspec/specs/access-boundaries/spec.md) — matriz y pruebas posteriores.
- [Despliegue](openspec/specs/deployment-controls/spec.md) — revisión manual y límites.

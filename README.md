# NUVARKIS

[Abrir la demo pública de NUVARKIS](https://jury.d2odj53ivobp4n.amplifyapp.com) · Datos sintéticos, sin registro.

NUVARKIS ayuda a responder una pregunta al revisar la seguridad de AWS. ¿Mejoró la configuración o simplemente tenemos menos evidencia? La puntuación se muestra junto con la cobertura y la comparación se suspende cuando los datos son insuficientes.

**Recorrido del jurado.** Abrir **History**, elegir el 6 y el 12 de diciembre y consultar **Review changes**. Cambiar la fecha inicial al 9 para ver por qué se bloquea la comparación. En **Findings**, abrir un hallazgo y revisar la guía de corrección manual.

[Material de entrega](docs/entrega.md) · [Evidencias y limitaciones](openspec/changes/archive/2026-12-14-implement-aws-infrastructure-deployment/verify.md) · [Operación y retirada](openspec/changes/archive/2026-12-14-implement-aws-infrastructure-deployment/operacion.md)

NUVARKIS es un CSPM para la hackathon AWS desde Cero. C-01 contiene contratos y pruebas sintéticas. C-02 incorpora el [motor de seis controles](docs/audit-engine.md). C-03 integra la [API privada](docs/private-api.md) con eventos de autorización y servicios simulados. C-04 incorpora [el dashboard](frontend/README.md) y C-05 añade el historial paginado con comparación conservadora. C-07 se desplegó en AWS y se verificó con dos auditorías privadas.

El MVP cubre seis controles en una cuenta y una región principal, puntuación con cobertura, historial, recomendaciones manuales, explicación opcional con Bedrock y demo aislada. Se excluyen remediación automática, barrido multirregión, múltiples cuentas y ejecución programada.

## Probar la demo local

Con Node 24, desde `frontend`, ejecutar `npm ci`, `npm run build` y `python -m http.server 4173 --bind 127.0.0.1 --directory dist/demo`. Abrir [la demo](http://127.0.0.1:4173/). Solo contiene datos sintéticos. No requiere credenciales.

## Arquitectura desplegada de C-07

La demo se distribuye por separado. El entorno privado exige invitación y MFA. Tras las pruebas quedaron deshabilitadas las nuevas auditorías y la inferencia. La única llamada a Nova Lite devolvió una respuesta que el validador rechazó y el asistente usó la explicación local.

```mermaid
flowchart LR
  J[Jurado] --> A[Amplify Hosting] --> D[Demo con datos sintéticos]
  U[Usuario invitado] --> F[CloudFront]
  F --> W[S3 cliente privado]
  U -->|PKCE| C[Cognito]
  F -->|/v1| G[API Gateway]
  G -->|Validación JWT| C
  G --> L[Lambda]
  L --> T[DynamoDB]
  L -->|Lectura autorizada| R[Recursos AWS]
  L -. Inferencia opcional .-> B[Amazon Bedrock]
```

## Organización

- frontend/src contiene entradas independientes para demo y cliente privado. No decide permisos ni calcula veredictos.
- backend/src/nuvarkis separa domain (puro), application (casos de uso), adapters (servicios externos) y handlers (transporte).
- contracts contiene OpenAPI, esquemas y ejemplos ficticios compartidos. Ante discrepancias manda OpenSpec.
- [infrastructure/terraform](infrastructure/terraform/README.md) contiene la configuración de infraestructura de C-07. Nunca guardar estado ni planes en Git.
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

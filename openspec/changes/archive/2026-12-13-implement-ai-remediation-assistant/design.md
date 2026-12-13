# Design

## Context

Explore. C-03 limita los análisis a un findingId propio y devuelve Analysis cerrado (explanation, source). [La API consolidada](../../specs/private-audit-api/spec.md) exige LOCAL en /analysis. C-04 y C-05 comparten Detail y el cliente con token en memoria. El catálogo de [reglas](../../../backend/src/nuvarkis/domain/rules.py) define acciones y verificaciones. El backend actual comprueba claims de un autorizador de confianza y limita por instancia. Esas comprobaciones no sustituyen validación criptográfica ni cuotas distribuidas.

## Goals / Non-Goals

Explicar riesgos y opciones manuales para seis controles. Mantener el control del usuario, el modo demo desconectado y el coste acotado. Fuera de alcance: inferencia real, secretos, recursos o permisos AWS, recomendaciones ejecutables automáticamente y cambios de puntuación.

## Decisions

Agregar POST /v1/scans/{id}/assistant a OpenAPI reutilizando AnalysisInput, Analysis, Error y analysis:write. Se preserva /analysis para clientes previos y la guía inicial. La segunda petición solo sigue una acción explícita, nunca la apertura del panel. El servidor valida el contrato, la cuota, la pertenencia al Scan y la regla. Mantener errores 400/401/403/404/429/503 y mensajes neutros. El cliente acepta solamente texto plano, borra respuestas al cerrar o cambiar identidad y no sustituye la evidencia ante un error.

```mermaid
flowchart LR
  D[Demo sintética] --> G[Guía revisada]
  V[Detalle privado] --> G
  V -->|Petición explícita| A[Autorización y cuota]
  A --> O[Lectura propia por ID]
  O --> N[Campos normalizados]
  N --> B[Proveedor Converse opcional]
  B --> S[Validación cerrada]
  S -->|Válida| R[Explicación compuesta BEDROCK]
  S -->|Rechazo| L[Alternativa LOCAL]
  N -->|Sin proveedor| L
```

Proveedor inyectable con boto3 Converse sin streaming, herramientas ni acceso a inventario. NUVARKIS_BEDROCK_MODEL y NUVARKIS_BEDROCK_REGION son opcionales, solo us-east-2 regional y un identificador de modelo base autorizado por configuración, sin ARN o perfil multirregional. Sin suponer disponibilidad. Una petición como máximo por interacción, sin reintentos internos para evitar cobros inciertos, máximo 128 tokens de salida, 4 KiB de entrada, 2 KiB de texto de respuesta, conexión 1 s, lectura 3 s y reserva de tiempo antes de llamar. Una inferencia simultánea por proceso, hasta cinco solicitudes por minuto por propietario e instancia. Datos de observabilidad agregables sin prompts, IDs o respuestas. La habilitación real requiere verificar modelo, contrato Converse, precios, cuotas y rol separado en C-07.

Los códigos de riesgo e impacto se eligen entre opciones revisadas por control. Rechazar categorías desconocidas, combinaciones inválidas y campos extra. Los textos literales del modelo no se publican. El modelo selecciona el enfoque explicativo, sin autoridad para cambiar hallazgos, inventar comandos ni modificar prioridades. Si falla o no está disponible, presentar una explicación local estable. Mostrar siempre la procedencia de la explicación separada de los pasos estáticos.

El panel reutiliza el diálogo, foco, etiquetas, evidencia y colores de C-04. Las guías en inglés usan referencias opacas como texto. Incluir rutas de consola y ejemplos estáticos con placeholders para lectura CLI y fragmentos de Terraform cuando el tipo de recurso permite una recomendación responsable. No inferir reglas de acceso, ventanas de cambio ni IDs reales. La demo excluye el cliente y usa la guía local. No ejecutar órdenes, copiar automáticamente ni enviar datos externos.

## Risks / Trade-offs

Las cláusulas permitidas limitan variedad a cambio de verificabilidad. No se asume que el modelo entienda la cuenta. Los límites por instancia no constituyen una cuota global. En producción se deben separar permisos de Scan e inferencia, proteger claves y aplicar una cuota distribuida previa. Para revertir, desactivar la configuración de inferencia y conservar /analysis y las guías locales.

## UI Mockups

- Design system revision: 1
- Decision: yes (2026-12-12), system-and-mockups
- Mockups: [guía contextual](mockups/assistant.html), [estados](mockups/README.md)
- Approval: approved (2026-12-12, by user via delegated visual continuity)
- Preview: rendered (2026-12-12, [12 capturas](mockups/previews/), 390×844 y 1440×900)
- Visual verify: differences (2026-12-13). Diferencias menores documentadas en [Verify](verify.md), con [capturas finales](mockups/verify/).

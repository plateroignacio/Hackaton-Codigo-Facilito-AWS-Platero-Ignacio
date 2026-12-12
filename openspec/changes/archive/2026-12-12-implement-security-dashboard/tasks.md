# Tasks

Approved 2026-12-12 by user. [Mockups](mockups/README.md) and [captures](mockups/previews/) govern 2.1-2.4 and 3.2.

## 1. Entradas y datos

- [x] 1.1 Configurar dos entradas HTML React con Vite, TypeScript estricto y Tailwind. Documentar compilación y verificar que ambos paquetes abren por separado y rechazan modos desconocidos.
- [x] 1.2 Compartir validación v1 con Ajv y preparar fixtures sintéticos de Scan, Page y Analysis. Probar valores nulos, score cero, parcial, fallo, versión incompatible, regla duplicada e inventario sin resultados.
- [x] 1.3 Conectar la demo solo a fixtures y mantener el aviso en todas las vistas. Inspeccionar módulos y activos emitidos para impedir cliente privado, secretos y URLs privadas y excluir fixtures del paquete privado.
- [x] 1.4 Implementar el adaptador privado inyectable. Probar con transporte simulado los cuatro métodos, rutas, scopes, cuerpos, cursor y rechazo de doble envío. Documentar los requisitos de sesión.
- [x] 1.5 Verificar con respuestas simuladas carga, errores 400/401/403/404/429/503, timeout, sesión caducada y respuestas tardías. Comprobar que no se reintenta la creación ni se cambia a demo.

## 2. Presentación y navegación

- [x] 2.1 Construir la cabecera, contexto de auditoría y resumen responsive conforme a la política visual registrada. Verificar fecha, región, score y cobertura exactos, provisionalidad y distinción entre null y cero sin fórmula local.
- [x] 2.2 Presentar seis controles, cinco estados e indicadores de inventario. Probar referencias repetidas, conteo de controles evaluados, evidencia por regla y total global no disponible sin inferencias.
- [x] 2.3 Incorporar distribución accesible y tabla filtrable. Probar las cuatro severidades, prioridad crítica, búsqueda combinada, restablecimiento y ausencia de coincidencias sin alterar el resumen.
- [x] 2.4 Mostrar detalle con evidencia y recomendación de la fuente correcta. Probar falta de permisos, fallo localizado, texto no confiable, cierre con Escape, retorno del foco y conservación de filtros.

## 3. Verificación integral

- [x] 3.1 Recorrer ambas entradas a 390×844 y 1440×900 con red interceptada. Comprobar cero llamadas privadas desde demo incluso con sesión previa, sin acceso a almacenamiento privado ni cambio por URL.
- [x] 3.2 Verificar teclado, lector de pantalla o árbol accesible, zoom 200 %, contraste, movimiento reducido y ausencia de recortes. Registrar capturas, estados revisados y diferencias frente a las referencias aprobadas cuando corresponda.
- [x] 3.3 Ejecutar Vitest, tipos, ambos builds, Pytest sin AWS y OpenSpec estricto. Documentar resultados y verificar integridad de contratos, backend y especificaciones consolidadas.

[Informe de verificación y trazabilidad de los 21 escenarios](verify.md) · [Capturas](mockups/verify/)

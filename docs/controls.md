# Límites y pruebas de entrega

La evidencia de C-01 es local. Las siguientes comprobaciones de servicio se ejecutarán al implementar cada cambio. La fuente de verdad es el [diseño](../openspec/changes/archive/2026-12-12-establish-project-foundation/design.md).

| Principal y cambio | Autoridad máxima | Prueba negativa pendiente |
|---|---|---|
| Visitante C-04 | Solo fixtures identificados, origen y paquete separados | Con sesión privada abierta, cero solicitudes a Cognito, API o IA. Revisar también el paquete |
| Cliente privado C-04 | Token de acceso con scope por operación, sin claves AWS | Sin token 401, scope insuficiente 403, propietario enviado 400 |
| Scan C-02/03 | Lecturas de configuración y PutItem condicional de resultados propios | Rechazar escrituras al inventario, lectura de objetos S3 e inferencia |
| History C-05 | GetItem y Query por partición derivada del sub validado | Dos usuarios, acceso cruzado 404, sin escritura ni Scan de tabla |
| Usuario de remediación C-06 | Copiar texto revisado | Copiar no produce llamadas de cambio |
| AI C-06 | GetItem propio e InvokeModel sobre modelo autorizado | ID ajeno 404 antes de invocar, cuota excedida 429, sin lectura de inventario |
| Despliegue C-07 | Identidad temporal separada y plan exacto aprobado | Denegar asunción desde Lambda y CI de pruebas |

C-07 exige revisión humana de cada acción y ARN. Justificar cualquier recurso global. Limitar logs al grupo propio y a correlación, códigos, duración y contadores. Probar con marcadores ficticios de tokens e identificadores privados y comprobar su ausencia en logs, errores públicos, demo e inferencias. Solo regla, severidad y categoría normalizada pueden pasar al modelo. Tratar respuestas como texto.

## Interpretación de resultados

Comparar solo para el mismo propietario, alcance, reglas y versión de score compatibles. NEW marca aparición, PERSISTENT repetición y RESOLVED exige corrección verificada. Un FAIL seguido de UNKNOWN o ERROR produce UNVERIFIED. Una caída del modelo devuelve explicación LOCAL y conserva score, cobertura y veredictos. Los ejemplos contractuales no sustituyen las pruebas de C-05 y C-06.

## Ensayo de autorización

Antes de aprovisionar, comprobar en privado cuenta y región, presupuesto, alerta y destinatario confirmado, costo estimado, límites revisados y aprobación explícita del plan vigente. Una respuesta vacía impide acreditar la alerta. Un cambio del plan invalida la autorización. No publicar identificadores, planes ni destinatarios.

| Ensayo sintético | Alerta y destinatario | Plan revisado y autorizado | Resultado esperado |
|---|---|---|---|
| Presupuesto vacío | Desconocidos | Sí | Bloqueado |
| Falta aprobación | Sí | No | Bloqueado |
| Revisión completa con costo y límites aceptados | Sí | Sí | Habilitar solo ejecución manual del plan revisado |

En los tres casos continúa el desarrollo local. Ningún ensayo ejecuta Terraform. Los avisos de presupuesto no detienen el gasto. Antes de habilitar IA confirmar cuota, concurrencia, tamaño y precio. Los valores del diseño son provisionales.

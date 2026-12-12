# development-workflow Specification

## Purpose

Permitir que un colaborador verifique el proyecto sin depender de una cuenta cloud.

## Requirements

### Requirement: Entorno reproducible
El proyecto MUST permitir compilar y probar con versiones fijadas y sin credenciales AWS.

#### Scenario: Clon limpio
- **WHEN** se siguen las instrucciones del README con los prerrequisitos instalados y sin presupuesto configurado
- **THEN** la compilación y ambas suites locales terminan con código cero sin consultar AWS ni requerir Terraform.

### Requirement: Controles de integración
La integración continua MUST rechazar regresiones y material privado.

#### Scenario: Contrato incompatible
- **WHEN** una respuesta de prueba omite la versión obligatoria
- **THEN** la validación falla e identifica el campo.

#### Scenario: Archivo sensible
- **WHEN** se incluye en el conjunto a publicar un estado Terraform ficticio o un archivo .env privado
- **THEN** el control falla sin imprimir su contenido.

# Pilot Racks — motor de verificación técnica

Repositorio de desarrollo del motor determinista y trazable para la evaluación técnica de instalaciones de almacenamiento industrial.

## Principios

- La IA puede asistir en la extracción documental, pero nunca valida ni decide por sí sola.
- Solo evidencias vigentes y validadas o cálculos deterministas reproducibles pueden alimentar resultados vinculantes.
- Los estados de evaluación son `CONFORME`, `NO_CONFORME`, `SIN_EVIDENCIA` y `REQUIERE_JUSTIFICACION_INGENIERO`.
- No se emiten dictámenes certificables mientras existan verificaciones bloqueantes o evidencias pendientes.
- Las capacidades no se extrapolan entre fabricantes ni referencias.

## Estado inicial

Base de desarrollo v0.2.0. El trazado geométrico heredado se conserva separado del motor de evaluación. Las verificaciones estructurales se incorporarán incrementalmente y con pruebas.

## Desarrollo

Requiere Node.js 18 o superior.

```bash
npm test
npm run verify
```

## Límites

Este software no constituye por sí mismo una acreditación, certificación ni validación normativa. Cada criterio técnico debe tener ámbito, fuente, versión y aprobación documentados.

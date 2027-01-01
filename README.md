# Pilot Racks — motor de verificación técnica

Repositorio de desarrollo del motor determinista y trazable para la evaluación técnica de instalaciones de almacenamiento industrial.

## Principios

- La IA puede asistir en la extracción documental, pero nunca valida ni decide por sí sola.
- Solo evidencias vigentes y validadas o cálculos deterministas reproducibles pueden alimentar resultados vinculantes.
- Los estados de evaluación son `CONFORME`, `NO_CONFORME`, `SIN_EVIDENCIA` y `REQUIERE_JUSTIFICACION_INGENIERO`.
- No se emiten dictámenes certificables mientras existan verificaciones bloqueantes o evidencias pendientes.
- Las capacidades no se extrapolan entre fabricantes ni referencias.

## Estado actual — v0.3.0 experimental

Se ha incorporado el primer núcleo mecánico: viga biapoyada sometida a carga uniformemente distribuida, con cálculo de momento máximo, reacción de apoyo y utilización respecto a una resistencia aportada.

El resultado nunca se declara `CONFORME` ni permite emitir un dictamen. Incluso con utilización <= 1 permanece en `REQUIERE_JUSTIFICACION_INGENIERO`, porque todavía no se verifican flecha, estabilidad lateral, uniones, interacción de esfuerzos ni aplicabilidad de la resistencia.

## Desarrollo

Requiere Node.js 18 o superior.

```bash
npm test
npm run verify
```

## Límites

Este software no constituye por sí mismo una acreditación, certificación ni validación normativa. Cada criterio técnico debe tener ámbito, fuente, versión y aprobación documentados. El motor heredado de trazado y la capa completa de evidencias aún deben integrarse en este repositorio.

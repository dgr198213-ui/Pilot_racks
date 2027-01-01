# Arquitectura y límites de validación

## Capas

1. **Entrada de datos**: geometría, acciones y propiedades resistentes con unidades explícitas.
2. **Evidencias**: cada valor con fabricante, referencia, documento, revisión, vigencia, SHA-256 y validación humana.
3. **Núcleo determinista**: funciones puras, entradas validadas, resultados reproducibles.
4. **Reglas de evaluación**: estados cerrados y bloqueos explícitos.
5. **Informe**: trazabilidad de datos, reglas, versión del motor y huella de salida.

## Estados

- `CONFORME`: únicamente cuando todas las comprobaciones aplicables estén resueltas.
- `NO_CONFORME`: incumplimiento demostrado.
- `SIN_EVIDENCIA`: falta información válida o verificable.
- `REQUIERE_JUSTIFICACION_INGENIERO`: requiere evaluación/justificación técnica.

## Regla de evidencia

Una extracción automática no es una evidencia validada. Los valores propuestos por IA deben revisarse y aprobarse por una persona competente antes de poder ser utilizados.

## Núcleo mecánico actual

El primer cálculo implementado es una viga biapoyada con carga uniformemente distribuida:
- Momento máximo: M = q·L²/8.
- Reacción por apoyo: R = q·L/2.
- Utilización: M_Ed/M_Rd.

Un resultado con utilización <= 1 no se eleva a CONFORME: quedan fuera del modelo la flecha, estabilidad lateral, uniones, interacción de esfuerzos, condiciones de apoyo, factores parciales, combinaciones y aplicabilidad de la resistencia declarada. Por ello el resultado se mantiene como `REQUIERE_JUSTIFICACION_INGENIERO` y `vinculante=false`.

## Próximas verificaciones

- Identificación y validación de evidencias/versiones.
- Largueros: flexión, cortante, flecha, interacción y uniones.
- Bastidores: montantes, diagonales, imperfecciones y estabilidad.
- Placas base, anclajes y transmisión de acciones al suelo.
- Acciones y combinaciones según el marco aplicable y evidencia de fabricante.
- Interfaces multimarca explícitas; nunca inferir compatibilidad.

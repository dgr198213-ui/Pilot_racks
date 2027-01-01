'use strict';

// Mechanics kernel for a simply-supported beam under uniformly distributed load.
// Units are explicit: N, mm, MPa (= N/mm²). This is not a rack design-code check.
// Applicability, resistance values and boundary conditions must be validated by an engineer.
const { ESTADOS } = require('./estados');

function numeroFinito(v, nombre, minimo = 0) {
  if (typeof v !== 'number' || !Number.isFinite(v) || v < minimo) {
    throw new TypeError(`${nombre} debe ser un número finito >= ${minimo}`);
  }
}
function comprobarVigaBiapoyadaUDL(input) {
  const { luz_mm, carga_lineal_N_mm, resistencia_momento_Nmm, evidencia_id, evidencia_validada } = input || {};
  numeroFinito(luz_mm, 'luz_mm', Number.MIN_VALUE);
  numeroFinito(carga_lineal_N_mm, 'carga_lineal_N_mm');
  numeroFinito(resistencia_momento_Nmm, 'resistencia_momento_Nmm', Number.MIN_VALUE);
  if (!evidencia_id || evidencia_validada !== true) {
    return {
      estado: ESTADOS.SIN_EVIDENCIA,
      vinculante: false,
      motivo: 'La resistencia debe proceder de una evidencia identificada, vigente y validada.',
      resultados: null
    };
  }
  // Mmax = q L² / 8; Rmax = q L / 2. Linear elastic beam mechanics.
  const momento_maximo_Nmm = carga_lineal_N_mm * luz_mm ** 2 / 8;
  const reaccion_apoyo_N = carga_lineal_N_mm * luz_mm / 2;
  const utilizacion = momento_maximo_Nmm / resistencia_momento_Nmm;
  return {
    estado: utilizacion <= 1 ? ESTADOS.REQUIERE_JUSTIFICACION_INGENIERO : ESTADOS.NO_CONFORME,
    vinculante: false,
    motivo: utilizacion <= 1
      ? 'La solicitación no supera la resistencia declarada; faltan verificaciones de flecha, pandeo lateral, uniones, interacción y aplicabilidad normativa.'
      : 'La solicitación supera la resistencia declarada para el modelo introducido.',
    resultados: {
      momento_maximo_Nmm,
      reaccion_apoyo_N,
      resistencia_momento_Nmm,
      utilizacion,
      luz_mm,
      carga_lineal_N_mm
    },
    trazabilidad: { evidencia_id, modelo: 'viga_biapoyada_carga_uniforme', version: '0.1.0' }
  };
}
module.exports = { comprobarVigaBiapoyadaUDL };

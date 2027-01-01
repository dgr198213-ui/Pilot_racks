'use strict';

// Núcleo mecánico experimental. No constituye una comprobación integral de estanterías.
const { ESTADOS } = require('./estados');
const { evaluarUsoEvidencia } = require('./evidencias');

function numeroFinito(v, nombre, minimo = 0) {
  if (typeof v !== 'number' || !Number.isFinite(v) || v < minimo) {
    throw new TypeError(`${nombre} debe ser un número finito >= ${minimo}`);
  }
}
function comprobarVigaBiapoyadaUDL(input) {
  const { luz_mm, carga_lineal_N_mm, resistencia_momento_Nmm, evidencia, fabricante, referencia, fecha_evaluacion, contenido_documento } = input || {};
  numeroFinito(luz_mm, 'luz_mm', Number.MIN_VALUE);
  numeroFinito(carga_lineal_N_mm, 'carga_lineal_N_mm');
  numeroFinito(resistencia_momento_Nmm, 'resistencia_momento_Nmm', Number.MIN_VALUE);
  if (!evidencia) {
    return { estado: ESTADOS.SIN_EVIDENCIA, vinculante: false, motivo: 'No se ha aportado un registro de evidencia validado.', resultados: null };
  }
  const control = evaluarUsoEvidencia(evidencia, { fabricante, referencia }, fecha_evaluacion, contenido_documento);
  if (!control.utilizable) {
    return { estado: ESTADOS.SIN_EVIDENCIA, vinculante: false, motivo: 'La evidencia no puede utilizarse.', bloqueos_evidencia: control.bloqueos, resultados: null };
  }
  // Mmax = q L² / 8; Rmax = q L / 2. Modelo de viga biapoyada con UDL.
  const momento_maximo_Nmm = carga_lineal_N_mm * luz_mm ** 2 / 8;
  const reaccion_apoyo_N = carga_lineal_N_mm * luz_mm / 2;
  const utilizacion = momento_maximo_Nmm / resistencia_momento_Nmm;
  return {
    estado: utilizacion <= 1 ? ESTADOS.REQUIERE_JUSTIFICACION_INGENIERO : ESTADOS.NO_CONFORME,
    vinculante: false,
    motivo: utilizacion <= 1
      ? 'La solicitación no supera la resistencia declarada; faltan verificaciones de flecha, pandeo lateral, uniones, interacción y aplicabilidad normativa.'
      : 'La solicitación supera la resistencia declarada para el modelo introducido.',
    resultados: { momento_maximo_Nmm, reaccion_apoyo_N, resistencia_momento_Nmm, utilizacion, luz_mm, carga_lineal_N_mm },
    trazabilidad: { evidencia_id: evidencia.id, evidencia_sha256: evidencia.documento.sha256, fabricante, referencia, fecha_evaluacion, modelo: 'viga_biapoyada_carga_uniforme', version: '0.2.0' }
  };
}
module.exports = { comprobarVigaBiapoyadaUDL };
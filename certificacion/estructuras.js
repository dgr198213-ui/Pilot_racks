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
  const {
    luz_mm, carga_lineal_N_mm, resistencia_momento_Nmm,
    evidencia, fabricante, referencia, fecha_evaluacion, contenido_documento,
    fuenteResistencia, justificacionProfesional
  } = input || {};
  numeroFinito(luz_mm, 'luz_mm', Number.MIN_VALUE);
  numeroFinito(carga_lineal_N_mm, 'carga_lineal_N_mm');
  numeroFinito(resistencia_momento_Nmm, 'resistencia_momento_Nmm', Number.MIN_VALUE);

  const advertencias = [
    'Modelo limitado a viga biapoyada con carga uniformemente distribuida.',
    'No se comprueban flecha, estabilidad lateral, pandeo, uniones, interacción, imperfecciones, combinaciones ni aplicabilidad normativa completa.'
  ];
  if (!evidencia) {
    advertencias.push('No se ha asociado una evidencia documental estructurada. El cálculo se realiza con la resistencia introducida por el profesional.');
  } else {
    const control = evaluarUsoEvidencia(evidencia, { fabricante, referencia }, fecha_evaluacion, contenido_documento);
    if (!control.utilizable) advertencias.push(...control.bloqueos.map(item => 'Advertencia documental: ' + item));
  }
  if (!fuenteResistencia) advertencias.push('No se ha descrito la procedencia de la resistencia introducida.');
  if (!justificacionProfesional) advertencias.push('No se ha registrado una justificación profesional de la selección de resistencia.');
  if (fabricante && evidencia?.fabricante && fabricante !== evidencia.fabricante) {
    advertencias.push('La identificación de fabricante difiere de la evidencia aportada; requiere criterio y justificación del ingeniero.');
  }
  if (referencia && evidencia?.referencia && referencia !== evidencia.referencia) {
    advertencias.push('La referencia difiere de la evidencia aportada; requiere criterio y justificación del ingeniero.');
  }

  // Mmax = q L² / 8; Rmax = q L / 2. Modelo de viga biapoyada con UDL.
  const momento_maximo_Nmm = carga_lineal_N_mm * luz_mm ** 2 / 8;
  const reaccion_apoyo_N = carga_lineal_N_mm * luz_mm / 2;
  const utilizacion = momento_maximo_Nmm / resistencia_momento_Nmm;
  return {
    estado: utilizacion <= 1 ? ESTADOS.REQUIERE_JUSTIFICACION_INGENIERO : ESTADOS.NO_CONFORME,
    vinculante: false,
    motivo: utilizacion <= 1
      ? 'La solicitación no supera la resistencia introducida; el resultado es parcial y requiere completar las verificaciones y la justificación profesional.'
      : 'La solicitación supera la resistencia introducida para el modelo considerado.',
    advertencias,
    resultados: { momento_maximo_Nmm, reaccion_apoyo_N, resistencia_momento_Nmm, utilizacion, luz_mm, carga_lineal_N_mm },
    trazabilidad: {
      evidencia_id: evidencia?.id || null,
      evidencia_sha256: evidencia?.documento?.sha256 || null,
      fuente_resistencia: fuenteResistencia || null,
      justificacion_profesional: justificacionProfesional || null,
      fabricante: fabricante || null,
      referencia: referencia || null,
      fecha_evaluacion: fecha_evaluacion || null,
      modelo: 'viga_biapoyada_carga_uniforme',
      version: '0.3.0'
    }
  };
}
module.exports = { comprobarVigaBiapoyadaUDL };

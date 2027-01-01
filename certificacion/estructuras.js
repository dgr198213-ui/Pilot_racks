'use strict';

// Núcleo mecánico experimental. No constituye una comprobación integral de estanterías.
const { ESTADOS } = require('./estados');
const { evaluarUsoEvidencia } = require('./evidencias');

const FACTORES_MOMENTO_A_NMM = Object.freeze({
  'N·mm': 1, 'Nmm': 1, 'N mm': 1,
  'N·m': 1000, 'Nm': 1000, 'N m': 1000,
  'kN·m': 1e6, 'kNm': 1e6, 'kN m': 1e6
});

function numeroFinito(v, nombre, minimo = 0) {
  if (typeof v !== 'number' || !Number.isFinite(v) || v < minimo) {
    throw new TypeError(`${nombre} debe ser un número finito >= ${minimo}`);
  }
}

function resolverResistencia(input, advertencias) {
  if (input.resistencia_momento_Nmm !== undefined) {
    return { valor: input.resistencia_momento_Nmm, datoTecnico: input.datoTecnico || null };
  }
  const dato = input.datoTecnico;
  if (!dato || typeof dato !== 'object') {
    throw new TypeError('Aporta resistencia_momento_Nmm o un datoTecnico con valor y unidad.');
  }
  if (dato.decisionProfesional?.decision === 'NO_UTILIZAR') {
    return { noUtilizar: true, datoTecnico: dato };
  }
  const valor = typeof dato.valor === 'number' ? dato.valor : Number(dato.valor);
  if (!Number.isFinite(valor)) throw new TypeError('datoTecnico.valor debe ser numérico para una resistencia.');
  const factor = FACTORES_MOMENTO_A_NMM[dato.unidad];
  if (!factor) throw new TypeError('Unidad de momento no reconocida para convertir a N·mm: ' + (dato.unidad || 'sin unidad'));
  if (!dato.decisionProfesional) advertencias.push('El dato técnico no tiene una decisión profesional registrada.');
  if (dato.decisionProfesional?.decision === 'UTILIZAR_CON_RESERVAS') {
    advertencias.push('El profesional ha seleccionado el dato con reservas: ' + (dato.decisionProfesional.justificacion || 'sin detalle adicional'));
  }
  if (dato.estadoFuente && dato.estadoFuente !== 'VIGENTE') {
    advertencias.push('Estado declarado de la fuente: ' + dato.estadoFuente + '. La aplicabilidad queda bajo criterio del ingeniero.');
  }
  if (!dato.fabricante) advertencias.push('El dato de resistencia no identifica fabricante; puede tratarse de material o diseño independiente.');
  if (!dato.documentoId) advertencias.push('El dato de resistencia no tiene documento local asociado.');
  if (!dato.condiciones) advertencias.push('El dato de resistencia no describe condiciones de aplicación.');
  return { valor: valor * factor, datoTecnico: dato };
}

function comprobarVigaBiapoyadaUDL(input) {
  const {
    luz_mm, carga_lineal_N_mm, evidencia, fabricante, referencia,
    fecha_evaluacion, contenido_documento, fuenteResistencia, justificacionProfesional
  } = input || {};
  numeroFinito(luz_mm, 'luz_mm', Number.MIN_VALUE);
  numeroFinito(carga_lineal_N_mm, 'carga_lineal_N_mm');

  const advertencias = [
    'Modelo limitado a viga biapoyada con carga uniformemente distribuida.',
    'No se comprueban flecha, estabilidad lateral, pandeo, uniones, interacción, imperfecciones, combinaciones ni aplicabilidad normativa completa.'
  ];
  const resistencia = resolverResistencia(input || {}, advertencias);
  if (resistencia.noUtilizar) {
    return {
      estado: ESTADOS.SIN_EVIDENCIA,
      vinculante: false,
      motivo: 'El profesional ha decidido NO_UTILIZAR el dato de resistencia seleccionado.',
      bloqueos_profesionales: ['NO_UTILIZAR'],
      advertencias,
      resultados: null,
      trazabilidad: { dato_tecnico_id: resistencia.datoTecnico.id || null, decision_profesional: 'NO_UTILIZAR' }
    };
  }
  numeroFinito(resistencia.valor, 'resistencia_momento_Nmm', Number.MIN_VALUE);

  if (!evidencia) {
    advertencias.push('No se ha asociado una evidencia documental estructurada. El cálculo se realiza con la resistencia introducida por el profesional.');
  } else {
    const control = evaluarUsoEvidencia(evidencia, { fabricante, referencia }, fecha_evaluacion, contenido_documento);
    if (!control.utilizable) advertencias.push(...control.bloqueos.map(item => 'Advertencia documental: ' + item));
  }
  if (!fuenteResistencia && !resistencia.datoTecnico?.origen) advertencias.push('No se ha descrito la procedencia de la resistencia introducida.');
  if (!justificacionProfesional && !resistencia.datoTecnico?.decisionProfesional?.justificacion) {
    advertencias.push('No se ha registrado una justificación profesional de la selección de resistencia.');
  }
  if (fabricante && evidencia?.fabricante && fabricante !== evidencia.fabricante) {
    advertencias.push('La identificación de fabricante difiere de la evidencia aportada; requiere criterio y justificación del ingeniero.');
  }
  if (referencia && evidencia?.referencia && referencia !== evidencia.referencia) {
    advertencias.push('La referencia difiere de la evidencia aportada; requiere criterio y justificación del ingeniero.');
  }

  // Mmax = q L² / 8; Rmax = q L / 2. Modelo de viga biapoyada con UDL.
  const momento_maximo_Nmm = carga_lineal_N_mm * luz_mm ** 2 / 8;
  const reaccion_apoyo_N = carga_lineal_N_mm * luz_mm / 2;
  const utilizacion = momento_maximo_Nmm / resistencia.valor;
  return {
    estado: utilizacion <= 1 ? ESTADOS.REQUIERE_JUSTIFICACION_INGENIERO : ESTADOS.NO_CONFORME,
    vinculante: false,
    motivo: utilizacion <= 1
      ? 'La solicitación no supera la resistencia introducida; el resultado es parcial y requiere completar las verificaciones y la justificación profesional.'
      : 'La solicitación supera la resistencia introducida para el modelo considerado.',
    advertencias,
    resultados: { momento_maximo_Nmm, reaccion_apoyo_N, resistencia_momento_Nmm: resistencia.valor, utilizacion, luz_mm, carga_lineal_N_mm },
    trazabilidad: {
      evidencia_id: evidencia?.id || null,
      evidencia_sha256: evidencia?.documento?.sha256 || null,
      dato_tecnico_id: resistencia.datoTecnico?.id || null,
      origen_dato_tecnico: resistencia.datoTecnico?.origen || null,
      decision_profesional: resistencia.datoTecnico?.decisionProfesional || null,
      fuente_resistencia: fuenteResistencia || null,
      justificacion_profesional: justificacionProfesional || resistencia.datoTecnico?.decisionProfesional?.justificacion || null,
      fabricante: fabricante || resistencia.datoTecnico?.fabricante || null,
      referencia: referencia || resistencia.datoTecnico?.referencia || null,
      fecha_evaluacion: fecha_evaluacion || null,
      modelo: 'viga_biapoyada_carga_uniforme',
      version: '0.4.0'
    }
  };
}
module.exports = { comprobarVigaBiapoyadaUDL };

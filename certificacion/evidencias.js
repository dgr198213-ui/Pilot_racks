'use strict';

const crypto = require('node:crypto');
const ESTADOS_EVIDENCIA = Object.freeze({
  BORRADOR: 'BORRADOR',
  PENDIENTE_VALIDACION: 'PENDIENTE_VALIDACION',
  VIGENTE_VALIDADA: 'VIGENTE_VALIDADA',
  OBSOLETA: 'OBSOLETA',
  RECHAZADA: 'RECHAZADA'
});
const ESTADOS_VALIDACION = Object.freeze({ PENDIENTE: 'PENDIENTE', APROBADA: 'APROBADA', RECHAZADA: 'RECHAZADA' });
const FECHA_RE = /^\d{4}-\d{2}-\d{2}$/;
const SHA256_RE = /^[a-f0-9]{64}$/i;

function fechaValida(value, nombre, nullable = false) {
  if (nullable && value === null) return;
  if (typeof value !== 'string' || !FECHA_RE.test(value)) throw new TypeError(`${nombre} debe tener formato YYYY-MM-DD`);
  const d = new Date(`${value}T00:00:00.000Z`);
  if (!Number.isFinite(d.getTime()) || d.toISOString().slice(0, 10) !== value) throw new TypeError(`${nombre} no es una fecha válida`);
}
function texto(value, nombre) {
  if (typeof value !== 'string' || value.trim() === '') throw new TypeError(`${nombre} es obligatorio`);
  return value.trim();
}
function validarEstructuraEvidencia(e) {
  if (!e || typeof e !== 'object' || Array.isArray(e)) throw new TypeError('La evidencia debe ser un objeto');
  texto(e.id, 'id'); texto(e.fabricante, 'fabricante'); texto(e.referencia, 'referencia');
  if (!e.documento || typeof e.documento !== 'object') throw new TypeError('documento es obligatorio');
  texto(e.documento.nombre, 'documento.nombre'); texto(e.documento.revision, 'documento.revision');
  if (typeof e.documento.sha256 !== 'string' || !SHA256_RE.test(e.documento.sha256)) throw new TypeError('documento.sha256 debe ser SHA-256 hexadecimal');
  if (!Object.values(ESTADOS_EVIDENCIA).includes(e.estado)) throw new TypeError('estado de evidencia no reconocido');
  if (!e.validacion || typeof e.validacion !== 'object') throw new TypeError('validacion es obligatoria');
  if (!Object.values(ESTADOS_VALIDACION).includes(e.validacion.estado)) throw new TypeError('estado de validación no reconocido');
  if (!e.vigencia || typeof e.vigencia !== 'object') throw new TypeError('vigencia es obligatoria');
  fechaValida(e.vigencia.desde, 'vigencia.desde');
  fechaValida(e.vigencia.hasta, 'vigencia.hasta', true);
  if (e.vigencia.hasta !== null && e.vigencia.hasta < e.vigencia.desde) throw new TypeError('vigencia.hasta no puede ser anterior a vigencia.desde');
  if (e.validacion.estado === ESTADOS_VALIDACION.APROBADA) {
    texto(e.validacion.responsable, 'validacion.responsable');
    fechaValida(e.validacion.fecha, 'validacion.fecha');
  }
  return true;
}
function validarRegistroEvidencias(registro) {
  if (!registro || typeof registro !== 'object' || Array.isArray(registro)) throw new TypeError('El registro debe ser un objeto');
  texto(registro.schema_version, 'schema_version');
  if (!Array.isArray(registro.evidencias)) throw new TypeError('evidencias debe ser un array');
  const ids = new Set();
  for (const evidencia of registro.evidencias) {
    validarEstructuraEvidencia(evidencia);
    if (ids.has(evidencia.id)) throw new TypeError(`Identificador de evidencia duplicado: ${evidencia.id}`);
    ids.add(evidencia.id);
  }
  return true;
}
function calcularSha256(contenido) {
  if (!Buffer.isBuffer(contenido) && typeof contenido !== 'string') throw new TypeError('contenido debe ser Buffer o string');
  return crypto.createHash('sha256').update(contenido).digest('hex');
}
function evaluarUsoEvidencia(e, contexto, fechaEvaluacion, contenidoDocumento) {
  const bloqueos = [];
  try { validarEstructuraEvidencia(e); } catch (error) { return { utilizable: false, bloqueos: [error.message] }; }
  if (!contexto || typeof contexto !== 'object') return { utilizable: false, bloqueos: ['Falta contexto de fabricante y referencia'] };
  if (contenidoDocumento === undefined || contenidoDocumento === null) bloqueos.push('No se ha comprobado el contenido documental contra SHA-256');
  else {
    try {
      const integridad = verificarIntegridad(contenidoDocumento, e.documento.sha256);
      if (!integridad.integro) bloqueos.push('La huella SHA-256 no coincide con el contenido documental');
    } catch (error) { bloqueos.push(`No se pudo verificar SHA-256: ${error.message}`); }
  }
  if (e.estado !== ESTADOS_EVIDENCIA.VIGENTE_VALIDADA) bloqueos.push('La evidencia no está en estado VIGENTE_VALIDADA');
  if (e.validacion.estado !== ESTADOS_VALIDACION.APROBADA) bloqueos.push('La validación humana no está aprobada');
  if (e.fabricante !== contexto.fabricante) bloqueos.push('El fabricante de la evidencia no coincide exactamente');
  if (e.referencia !== contexto.referencia) bloqueos.push('La referencia de la evidencia no coincide exactamente');
  try { fechaValida(fechaEvaluacion, 'fechaEvaluacion'); } catch (error) { bloqueos.push(error.message); }
  if (FECHA_RE.test(fechaEvaluacion || '')) {
    if (e.validacion.estado === ESTADOS_VALIDACION.APROBADA && e.validacion.fecha > fechaEvaluacion) bloqueos.push('La aprobación humana es posterior a la fecha de evaluación');
    if (fechaEvaluacion < e.vigencia.desde) bloqueos.push('La evidencia todavía no está vigente en la fecha de evaluación');
    if (e.vigencia.hasta !== null && fechaEvaluacion > e.vigencia.hasta) bloqueos.push('La evidencia está fuera de vigencia en la fecha de evaluación');
  }
  return { utilizable: bloqueos.length === 0, bloqueos };
}
function verificarIntegridad(contenido, sha256Esperado) {
  if (typeof sha256Esperado !== 'string' || !SHA256_RE.test(sha256Esperado)) throw new TypeError('sha256Esperado no es válido');
  const calculado = calcularSha256(contenido);
  return { integro: calculado === sha256Esperado.toLowerCase(), calculado, esperado: sha256Esperado.toLowerCase() };
}
module.exports = { ESTADOS_EVIDENCIA, ESTADOS_VALIDACION, validarEstructuraEvidencia, validarRegistroEvidencias, calcularSha256, verificarIntegridad, evaluarUsoEvidencia };
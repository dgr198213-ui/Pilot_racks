export const ESTADOS_VALIDACION = Object.freeze([
  'CONFORME',
  'NO_CONFORME',
  'PENDIENTE',
  'NO_APLICABLE',
  'SIN_EVIDENCIA'
]);

export const TIPOS_VALIDACION = Object.freeze([
  'DOCUMENTAL',
  'ESTATICA',
  'MONTAJE',
  'COMPONENTES',
  'CARGAS',
  'USO'
]);

const FECHA_ISO = /^\d{4}-\d{2}-\d{2}$/;

function fechaValida(value, etiqueta) {
  if (typeof value !== 'string' || !FECHA_ISO.test(value)) {
    throw new Error(`${etiqueta} debe tener formato YYYY-MM-DD.`);
  }
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    throw new Error(`${etiqueta} no es una fecha válida.`);
  }
  return date;
}

function superarAniversario(fechaInstalacion, fechaEvaluacion) {
  const instalacion = fechaValida(fechaInstalacion, 'La fecha de instalación');
  const evaluacion = fechaValida(fechaEvaluacion, 'La fecha de evaluación');
  const aniversario = new Date(instalacion);
  aniversario.setUTCFullYear(aniversario.getUTCFullYear() + 1);
  // Una instalación con exactamente un año de antigüedad todavía no supera un año.
  return evaluacion.getTime() > aniversario.getTime();
}

/**
 * UNE 58014:2025 §8.4: la IT por experto es un documento externo exigible
 * para equipos usados o equipos nuevos con más de un año de antigüedad.
 * Esta función solo determina la exigencia documental; no planifica ni ejecuta IT.
 */
export function determinarExigenciaIT({ fechaInstalacion, fechaEvaluacion, condicion } = {}) {
  if (!['NUEVA', 'USADA'].includes(condicion)) {
    throw new Error('La condición de la instalación debe ser NUEVA o USADA.');
  }
  fechaValida(fechaInstalacion, 'La fecha de instalación');
  fechaValida(fechaEvaluacion, 'La fecha de evaluación');
  const exigible = condicion === 'USADA' || superarAniversario(fechaInstalacion, fechaEvaluacion);
  return Object.freeze({
    exigible,
    estado: exigible ? 'DOCUMENTO_EXIGIBLE' : 'NO_EXIGIBLE_POR_ANTIGUEDAD',
    referencia: 'UNE 58014:2025 §8.4 y Anexo A.3',
    motivo: exigible
      ? condicion === 'USADA' ? 'Equipo usado: se requiere el informe de IT por experto como documento de entrada.' : 'Equipo nuevo con más de un año de antigüedad.'
      : 'Equipo nuevo con antigüedad de hasta un año: no se exige IT por antigüedad.'
  });
}

/**
 * Examina la identificación documental de un informe IT ya realizado por un tercero.
 * No evalúa daños, riesgos, periodicidad, inspección ni acciones correctoras.
 */
export function evaluarDocumentoIT({ exigencia, documento } = {}) {
  if (!exigencia || typeof exigencia.exigible !== 'boolean') {
    throw new Error('Debe indicarse si el documento IT es exigible.');
  }
  if (!exigencia.exigible) {
    return Object.freeze({
      estado: 'NO_APLICABLE',
      motivo: exigencia.motivo || 'No exigible por antigüedad/condición.',
      documentoId: null
    });
  }
  if (!documento) {
    return Object.freeze({
      estado: 'SIN_EVIDENCIA',
      motivo: 'No se ha aportado el informe de IT exigible.',
      documentoId: null
    });
  }
  const completo = ['id', 'fecha', 'alcance', 'identificacion']
    .every(campo => typeof documento[campo] === 'string' && documento[campo].trim());
  if (!completo) {
    return Object.freeze({
      estado: 'PENDIENTE',
      motivo: 'El documento está aportado, pero faltan datos de identificación, fecha o alcance.',
      documentoId: documento.id || null
    });
  }
  fechaValida(documento.fecha, 'La fecha del informe IT');
  return Object.freeze({
    estado: 'PENDIENTE_REVISION_PROFESIONAL',
    motivo: 'Documento identificado. La persona competente debe revisar su correspondencia, alcance y suficiencia; la aplicación no valida la inspección realizada.',
    documentoId: documento.id
  });
}

function validarRegistro(registro) {
  if (!registro || typeof registro !== 'object' || Array.isArray(registro)) {
    throw new Error('Cada validación debe ser un objeto.');
  }
  if (!TIPOS_VALIDACION.includes(registro.tipo)) {
    throw new Error(`Tipo de validación no reconocido: ${registro.tipo || 'vacío'}.`);
  }
  if (!ESTADOS_VALIDACION.includes(registro.estado)) {
    throw new Error(`Estado de validación no reconocido: ${registro.estado || 'vacío'}.`);
  }
  if (registro.estado === 'NO_APLICABLE' && !String(registro.justificacion || '').trim()) {
    throw new Error(`La validación ${registro.tipo} marcada NO_APLICABLE requiere justificación.`);
  }
  return registro;
}

/**
 * Consolida los seis bloques del expediente. "PREPARADO_PARA_APROBACION"
 * nunca significa certificado emitido: requiere aprobación y firma humanas.
 */
export function consolidarValidaciones(validaciones = []) {
  if (!Array.isArray(validaciones)) throw new Error('Las validaciones deben ser una lista.');
  const registros = validaciones.map(validarRegistro);
  const porTipo = new Map();
  for (const registro of registros) {
    if (porTipo.has(registro.tipo)) throw new Error(`Validación duplicada: ${registro.tipo}.`);
    porTipo.set(registro.tipo, registro);
  }
  const faltantes = TIPOS_VALIDACION.filter(tipo => !porTipo.has(tipo));
  const bloqueos = registros
    .filter(({ estado }) => !['CONFORME', 'NO_APLICABLE'].includes(estado))
    .map(({ tipo, estado }) => ({ tipo, estado }));
  const listo = faltantes.length === 0 && bloqueos.length === 0;
  return Object.freeze({
    estado: listo ? 'PREPARADO_PARA_APROBACION' : 'BLOQUEADO',
    puedeEmitirCertificado: false,
    requiereAprobacionYFirmaProfesional: true,
    validaciones: registros,
    faltantes,
    bloqueos,
    motivo: listo
      ? 'Todas las validaciones aplicables constan como conformes o justificadas como no aplicables. Falta la revisión, aprobación y firma del profesional competente.'
      : 'No puede proponerse un certificado favorable: existen validaciones ausentes, pendientes, sin evidencia o no conformes.'
  });
}

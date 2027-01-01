export const ESTADOS_FUENTE_DATO = Object.freeze({
  VIGENTE: 'VIGENTE',
  ANTIGUO: 'ANTIGUO',
  PENDIENTE: 'PENDIENTE',
  NO_VERIFICADO: 'NO_VERIFICADO',
  NO_ESPECIFICADO: 'NO_ESPECIFICADO'
});

export const DECISIONES_PROFESIONALES = Object.freeze({
  UTILIZAR: 'UTILIZAR',
  UTILIZAR_CON_RESERVAS: 'UTILIZAR_CON_RESERVAS',
  NO_UTILIZAR: 'NO_UTILIZAR'
});

const SHA256_RE = /^[a-f0-9]{64}$/i;
const textoOpcional = value => typeof value === 'string' ? value.trim() : '';

function validarFecha(value) {
  if (value === undefined || value === null || value === '') return true;
  if (typeof value !== 'string' || !/^\\d{4}-\\d{2}-\\d{2}$/.test(value)) return false;
  const date = new Date(value + 'T00:00:00.000Z');
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function validarDatoTecnico(dato, contexto = {}) {
  if (!dato || typeof dato !== 'object' || Array.isArray(dato)) throw new TypeError('El dato técnico debe ser un objeto');
  for (const field of ['id', 'espacioId', 'proyectoId', 'nombreDato']) {
    if (typeof dato[field] !== 'string' || !dato[field].trim()) throw new TypeError(field + ' es obligatorio');
  }
  if (contexto.espacioId && dato.espacioId !== contexto.espacioId) throw new TypeError('El dato técnico no pertenece al espacio activo');
  if (contexto.proyectoIds && !contexto.proyectoIds.has(dato.proyectoId)) throw new TypeError('El proyecto del dato técnico no pertenece al espacio');
  if (!(typeof dato.valor === 'number' && Number.isFinite(dato.valor)) && !(typeof dato.valor === 'string' && dato.valor.trim())) {
    throw new TypeError('valor debe ser un número finito o texto no vacío');
  }
  if (dato.unidad !== undefined && typeof dato.unidad !== 'string') throw new TypeError('unidad debe ser texto');
  if (dato.documentoId !== undefined && dato.documentoId !== null && typeof dato.documentoId !== 'string') throw new TypeError('documentoId debe ser texto o null');
  if (dato.hashDocumento && !SHA256_RE.test(dato.hashDocumento)) throw new TypeError('hashDocumento debe ser SHA-256 hexadecimal cuando se aporta');
  if (dato.localizador !== undefined && (!dato.localizador || typeof dato.localizador !== 'object' || Array.isArray(dato.localizador))) {
    throw new TypeError('localizador debe ser un objeto');
  }
  if (dato.revision !== undefined && (!Number.isSafeInteger(dato.revision) || dato.revision < 1)) throw new TypeError('revision debe ser un entero positivo');
  if (dato.estadoFuente !== undefined && !Object.values(ESTADOS_FUENTE_DATO).includes(dato.estadoFuente)) throw new TypeError('estadoFuente no reconocido');
  if (dato.decisionProfesional !== undefined && dato.decisionProfesional !== null) {
    const decision = dato.decisionProfesional;
    if (!decision || !Object.values(DECISIONES_PROFESIONALES).includes(decision.decision)) throw new TypeError('decisionProfesional no reconocida');
    if (decision.fecha && !validarFecha(decision.fecha)) throw new TypeError('decisionProfesional.fecha debe ser YYYY-MM-DD');
    if (decision.decision === DECISIONES_PROFESIONALES.UTILIZAR_CON_RESERVAS && !textoOpcional(decision.justificacion)) {
      throw new TypeError('La decisión de utilizar con reservas requiere justificación');
    }
  }
  if (dato.ejecutable !== false) throw new TypeError('Los datos técnicos se almacenan como datos, nunca como código ejecutable');
  return true;
}

/**
 * Los metadatos de fuente generan advertencias, no vetos automáticos.
 * Solo una decisión profesional explícita de NO_UTILIZAR impide seleccionar el dato.
 */
export function evaluarUsoDatoTecnico(dato, contexto = {}) {
  validarDatoTecnico(dato, contexto);
  const advertencias = [];
  if (!dato.documentoId) advertencias.push('No se ha asociado un documento local; documenta el origen declarado del dato.');
  if (!dato.fabricante) advertencias.push('Fabricante no identificado o no aplicable.');
  if (!dato.referencia) advertencias.push('Referencia no identificada o no aplicable.');
  if (!dato.revisionDocumento) advertencias.push('No se ha indicado revisión de la fuente.');
  if (!dato.unidad) advertencias.push('No se ha indicado unidad; no utilizar como entrada dimensional sin resolverla.');
  if (!dato.condiciones) advertencias.push('No se han descrito las condiciones de aplicación.');
  const localizador = dato.localizador || {};
  if (!['pagina', 'seccion', 'tabla', 'celda'].some(key => textoOpcional(localizador[key]))) {
    advertencias.push('No se ha indicado localizador de la fuente.');
  }
  if (dato.estadoFuente && dato.estadoFuente !== ESTADOS_FUENTE_DATO.VIGENTE) {
    advertencias.push('Estado declarado de la fuente: ' + dato.estadoFuente + '. La aplicabilidad debe justificarse profesionalmente.');
  }
  if (contexto.documento?.fabricante && dato.fabricante && contexto.documento.fabricante !== dato.fabricante) {\n    advertencias.push('El fabricante declarado difiere de los metadatos del documento asociado.');\n  }\n  if (contexto.documento?.referencia && dato.referencia && contexto.documento.referencia !== dato.referencia) {\n    advertencias.push('La referencia declarada difiere de los metadatos del documento asociado.');\n  }\n  if (contexto.documentoId && dato.documentoId && contexto.documentoId !== dato.documentoId) {
    advertencias.push('El documento seleccionado en el contexto no coincide con el documento asociado al dato.');
  }
  if (contexto.documento && dato.hashDocumento && contexto.documento.sha256 && dato.hashDocumento !== contexto.documento.sha256) {
    advertencias.push('La huella del documento ha cambiado; se conserva el dato y debe revisarse la fuente utilizada.');
  }
  if (contexto.fabricante !== undefined && dato.fabricante && contexto.fabricante !== dato.fabricante) {
    advertencias.push('El fabricante no coincide con el contexto de cálculo. El ingeniero debe justificar la aplicabilidad.');
  }
  if (contexto.referencia !== undefined && dato.referencia && contexto.referencia !== dato.referencia) {
    advertencias.push('La referencia no coincide con el contexto de cálculo. El ingeniero debe justificar la aplicabilidad.');
  }
  if (!dato.decisionProfesional) advertencias.push('No consta una decisión profesional registrada sobre el uso de este dato.');
  else if (dato.decisionProfesional.decision === DECISIONES_PROFESIONALES.UTILIZAR_CON_RESERVAS) {
    advertencias.push('Dato seleccionado por el profesional con reservas: ' + textoOpcional(dato.decisionProfesional.justificacion));
  }
  const noUtilizar = dato.decisionProfesional?.decision === DECISIONES_PROFESIONALES.NO_UTILIZAR;
  return {
    utilizable: !noUtilizar,
    decision: dato.decisionProfesional?.decision || 'SIN_DECISION_REGISTRADA',
    advertencias,
    bloqueos: noUtilizar ? ['El profesional ha decidido NO_UTILIZAR este dato.'] : []
  };
}

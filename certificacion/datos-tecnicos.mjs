export const ESTADOS_DATO_TECNICO = Object.freeze({
  BORRADOR: 'BORRADOR',
  PENDIENTE_VALIDACION: 'PENDIENTE_VALIDACION',
  APROBADO: 'APROBADO',
  RECHAZADO: 'RECHAZADO',
  OBSOLETO: 'OBSOLETO'
});

const SHA256_RE = /^[a-f0-9]{64}$/i;

function texto(value, field) {
  if (typeof value !== 'string' || !value.trim()) throw new TypeError(`${field} es obligatorio`);
  return value.trim();
}

export function validarDatoTecnico(dato, contexto = {}) {
  if (!dato || typeof dato !== 'object' || Array.isArray(dato)) throw new TypeError('El dato técnico debe ser un objeto');
  for (const field of ['id', 'espacioId', 'proyectoId', 'documentoId', 'fabricante', 'referencia', 'revisionDocumento', 'nombreDato', 'unidad', 'condiciones', 'origen']) texto(dato[field], field);
  if (contexto.espacioId && dato.espacioId !== contexto.espacioId) throw new TypeError('El dato técnico no pertenece al espacio activo');
  if (contexto.proyectoIds && !contexto.proyectoIds.has(dato.proyectoId)) throw new TypeError('El proyecto del dato técnico no pertenece al espacio');
  if (contexto.documento && (contexto.documento.id !== dato.documentoId || contexto.documento.espacioId !== dato.espacioId)) throw new TypeError('El documento de origen no coincide o pertenece a otro espacio');
  if (contexto.documento?.fabricante && contexto.documento.fabricante !== dato.fabricante) throw new TypeError('El fabricante no coincide con los metadatos del documento');
  if (contexto.documento?.referencia && contexto.documento.referencia !== dato.referencia) throw new TypeError('La referencia no coincide con los metadatos del documento');
  if (!(typeof dato.valor === 'number' && Number.isFinite(dato.valor)) && !(typeof dato.valor === 'string' && dato.valor.trim())) throw new TypeError('valor debe ser un número finito o texto no vacío');
  if (!dato.localizador || !['pagina', 'seccion', 'tabla', 'celda'].some(key => dato.localizador[key] !== undefined && dato.localizador[key] !== null && String(dato.localizador[key]).trim() !== '')) throw new TypeError('Indica página, sección, tabla o celda de origen');
  if (!SHA256_RE.test(dato.hashDocumento || '')) throw new TypeError('hashDocumento debe ser SHA-256 hexadecimal');
  if (!Object.values(ESTADOS_DATO_TECNICO).includes(dato.estado)) throw new TypeError('Estado del dato técnico no reconocido');
  if (!Number.isSafeInteger(dato.revision) || dato.revision < 1) throw new TypeError('revision debe ser un entero positivo');
  if (dato.ejecutable !== false) throw new TypeError('Los datos técnicos no se ejecutan directamente');
  if (dato.estado === ESTADOS_DATO_TECNICO.APROBADO) {
    if (!dato.validacion || dato.validacion.estado !== 'APROBADA') throw new TypeError('Un dato aprobado requiere validación registrada');
    texto(dato.validacion.responsable, 'validacion.responsable');
    texto(dato.validacion.fecha, 'validacion.fecha');
    const fecha = new Date(dato.validacion.fecha + 'T00:00:00.000Z');
    if (!/^\\d{4}-\\d{2}-\\d{2}$/.test(dato.validacion.fecha) || !Number.isFinite(fecha.getTime()) || fecha.toISOString().slice(0, 10) !== dato.validacion.fecha) throw new TypeError('validacion.fecha debe ser una fecha válida YYYY-MM-DD');
    if (dato.validacion.hashComprobado !== dato.hashDocumento) throw new TypeError('La aprobación debe registrar la huella SHA-256 comprobada');
  }
  return true;
}

export function evaluarUsoDatoTecnico(dato, contexto = {}) {
  const bloqueos = [];
  try { validarDatoTecnico(dato, contexto); } catch (error) { return { utilizable: false, bloqueos: [error.message] }; }
  if (dato.estado !== ESTADOS_DATO_TECNICO.APROBADO) bloqueos.push('El dato técnico no está aprobado por una persona');
  if (!contexto.documento) bloqueos.push('No se ha resuelto el documento original local');
  else {
    if (contexto.documento.sha256 !== dato.hashDocumento) bloqueos.push('La huella del documento ha cambiado');
    if (contexto.documento.estadoValidacion === 'RECHAZADO') bloqueos.push('El documento de origen está rechazado');
  }
  if (contexto.fabricante !== undefined && contexto.fabricante !== dato.fabricante) bloqueos.push('El fabricante no coincide exactamente');
  if (contexto.referencia !== undefined && contexto.referencia !== dato.referencia) bloqueos.push('La referencia no coincide exactamente');
  return { utilizable: bloqueos.length === 0, bloqueos };
}

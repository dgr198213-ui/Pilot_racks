'use strict';

function textoObligatorio(valor, campo) {
  if (typeof valor !== 'string' || !valor.trim()) throw new TypeError(`${campo} debe ser un texto no vacío`);
}
function validarEspacioLocal(espacio) {
  if (!espacio || typeof espacio !== 'object' || Array.isArray(espacio)) throw new TypeError('espacio debe ser un objeto');
  textoObligatorio(espacio.id, 'espacio.id');
  textoObligatorio(espacio.nombre, 'espacio.nombre');
  if (espacio.schemaVersion !== 1) throw new TypeError('schemaVersion de espacio no soportada');
  return true;
}
function validarProyectoLocal(proyecto, espacioId) {
  if (!proyecto || typeof proyecto !== 'object' || Array.isArray(proyecto)) throw new TypeError('proyecto debe ser un objeto');
  textoObligatorio(proyecto.id, 'proyecto.id');
  textoObligatorio(proyecto.espacioId, 'proyecto.espacioId');
  textoObligatorio(proyecto.nombre, 'proyecto.nombre');
  if (proyecto.espacioId !== espacioId) throw new TypeError('el proyecto no pertenece al espacio indicado');
  return true;
}
function validarDocumentoLocal(documento, espacioId) {
  if (!documento || typeof documento !== 'object' || Array.isArray(documento)) throw new TypeError('documento debe ser un objeto');
  textoObligatorio(documento.id, 'documento.id');
  textoObligatorio(documento.espacioId, 'documento.espacioId');
  textoObligatorio(documento.nombre, 'documento.nombre');
  if (documento.espacioId !== espacioId) throw new TypeError('el documento no pertenece al espacio indicado');
  if (!Number.isSafeInteger(documento.tamanoBytes) || documento.tamanoBytes < 0) throw new TypeError('tamanoBytes debe ser un entero no negativo');
  if (typeof documento.sha256 !== 'string' || !/^[a-f0-9]{64}$/i.test(documento.sha256)) throw new TypeError('sha256 debe ser hexadecimal de 64 caracteres');
  if (documento.estadoValidacion !== 'PENDIENTE_VALIDACION' && documento.estadoValidacion !== 'VALIDADO' && documento.estadoValidacion !== 'RECHAZADO') throw new TypeError('estadoValidacion no reconocido');
  return true;
}
function validarCopiaLocal(copia) {
  if (!copia || copia.producto !== 'Pilot_racks' || copia.formato !== 'copia-local' || copia.versionFormato !== 1) throw new TypeError('formato de copia local no reconocido');
  validarEspacioLocal(copia.espacio);
  for (const proyecto of copia.proyectos || []) validarProyectoLocal(proyecto, copia.espacio.id);
  for (const documento of copia.documentos || []) validarDocumentoLocal(documento, copia.espacio.id);
  if (!Array.isArray(copia.proyectos) || !Array.isArray(copia.documentos) || !Array.isArray(copia.auditoria)) throw new TypeError('la copia debe contener proyectos, documentos y auditoria');
  return true;
}
module.exports = { validarEspacioLocal, validarProyectoLocal, validarDocumentoLocal, validarCopiaLocal };

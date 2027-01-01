'use strict';

const ESTADOS_METODO = Object.freeze({
  PENDIENTE_VALIDACION: 'PENDIENTE_VALIDACION',
  VALIDADO: 'VALIDADO',
  OBSOLETO: 'OBSOLETO',
  RECHAZADO: 'RECHAZADO'
});

function validarMetodo(metodo) {
  if (!metodo || typeof metodo !== 'object' || Array.isArray(metodo)) throw new TypeError('método debe ser un objeto');
  for (const campo of ['id', 'espacioId', 'proyectoId', 'nombre', 'version']) {
    if (typeof metodo[campo] !== 'string' || !metodo[campo].trim()) throw new TypeError(`método.${campo} es obligatorio`);
  }
  if (!Object.values(ESTADOS_METODO).includes(metodo.estado)) throw new TypeError('estado de método no reconocido');
  if (metodo.ejecutable !== false) throw new TypeError('los métodos registrados no pueden ejecutar código arbitrario');
  if (metodo.documentoId !== null && metodo.documentoId !== undefined && typeof metodo.documentoId !== 'string') throw new TypeError('documentoId debe ser texto o null');
  return true;
}

module.exports = { ESTADOS_METODO, validarMetodo };

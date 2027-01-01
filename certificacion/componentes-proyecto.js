'use strict';

const { TIPOS_COMPONENTES } = require('./tipos-componentes');

function validarComponenteProyecto(componente) {
  if (!componente || typeof componente !== 'object' || Array.isArray(componente)) throw new TypeError('componente debe ser un objeto');
  for (const campo of ['id', 'espacioId', 'proyectoId', 'tipo', 'nombre', 'estadoIdentificacion']) {
    if (typeof componente[campo] !== 'string' || !componente[campo].trim()) throw new TypeError(`componente.${campo} es obligatorio`);
  }
  if (!TIPOS_COMPONENTES.some(tipo => tipo.id === componente.tipo)) throw new TypeError('tipo de componente no reconocido');
  if (componente.estadoIdentificacion !== 'PENDIENTE_REVISION' && componente.estadoIdentificacion !== 'IDENTIFICADO') throw new TypeError('estado de identificación no reconocido');
  for (const campo of ['fabricante', 'referencia', 'ubicacion', 'notas']) if (componente[campo] !== undefined && typeof componente[campo] !== 'string') throw new TypeError(`${campo} debe ser texto`);
  return true;
}

module.exports = { validarComponenteProyecto };

'use strict';
const { ESTADOS } = require('./estados');

function comprobarComponentesObligatorios({ requeridos, componentes } = {}) {
  if (!Array.isArray(requeridos) || !Array.isArray(componentes)) throw new TypeError('requeridos y componentes deben ser arrays');
  if (requeridos.length === 0) return { estado: ESTADOS.SIN_EVIDENCIA, vinculante: false, faltantes: [], motivo: 'No se ha definido el conjunto de componentes obligatorios; no puede evaluarse una instalación vacía.' };
  const requeridosNormalizados = requeridos.map(id => {
    if (typeof id !== 'string' || id.trim() === '') throw new TypeError('Cada id requerido debe ser un texto no vacío');
    return id.trim();
  });
  if (new Set(requeridosNormalizados).size !== requeridosNormalizados.length) throw new TypeError('Hay identificadores requeridos duplicados');
  const ids = new Set();
  for (const c of componentes) {
    if (!c || typeof c.id !== 'string' || c.id.trim() === '') throw new TypeError('Cada componente debe tener un id no vacío');
    const id = c.id.trim();
    if (ids.has(id)) throw new TypeError(`Componente duplicado: ${id}`);
    ids.add(id);
  }
  const faltantes = requeridosNormalizados.filter(id => !ids.has(id));
  return {
    estado: faltantes.length ? ESTADOS.SIN_EVIDENCIA : ESTADOS.REQUIERE_JUSTIFICACION_INGENIERO,
    vinculante: false,
    faltantes,
    motivo: faltantes.length ? 'Faltan componentes obligatorios.' : 'Inventario presente; todavía requiere las comprobaciones técnicas aplicables.'
  };
}
module.exports = { comprobarComponentesObligatorios };
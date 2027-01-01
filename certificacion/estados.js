'use strict';
const ESTADOS = Object.freeze({
  CONFORME: 'CONFORME',
  NO_CONFORME: 'NO_CONFORME',
  SIN_EVIDENCIA: 'SIN_EVIDENCIA',
  REQUIERE_JUSTIFICACION_INGENIERO: 'REQUIERE_JUSTIFICACION_INGENIERO'
});
function agregarEstado(actuales) {
  if (!Array.isArray(actuales)) throw new TypeError('actuales debe ser un array');
  if (actuales.length === 0) return ESTADOS.SIN_EVIDENCIA;
  for (const estado of actuales) {
    if (!Object.values(ESTADOS).includes(estado)) throw new TypeError(`Estado no reconocido: ${estado}`);
  }
  const s = new Set(actuales);
  if (s.has(ESTADOS.NO_CONFORME)) return ESTADOS.NO_CONFORME;
  if (s.has(ESTADOS.SIN_EVIDENCIA)) return ESTADOS.SIN_EVIDENCIA;
  if (s.has(ESTADOS.REQUIERE_JUSTIFICACION_INGENIERO)) return ESTADOS.REQUIERE_JUSTIFICACION_INGENIERO;
  return ESTADOS.CONFORME;
}
module.exports = { ESTADOS, agregarEstado };
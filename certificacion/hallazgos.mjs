export const CLASIFICACIONES_HALLAZGO = Object.freeze([
  'PENDIENTE_EVALUACION', 'OBSERVACION', 'VERDE', 'AMBAR', 'ROJO', 'DESVIACION'
]);
export const ESTADOS_HALLAZGO = Object.freeze([
  'ABIERTO', 'EN_SEGUIMIENTO', 'CORREGIDO', 'CERRADO'
]);

export function validarHallazgo(hallazgo, { espacioId, proyectoIds, componenteIds, croquisIds } = {}) {
  if (!hallazgo || typeof hallazgo !== 'object' || Array.isArray(hallazgo)) throw new Error('El hallazgo debe ser un objeto.');
  if (!hallazgo.id || hallazgo.espacioId !== espacioId) throw new Error('El hallazgo no pertenece al espacio activo.');
  if (!hallazgo.proyectoId || !proyectoIds?.has(hallazgo.proyectoId)) throw new Error('El hallazgo debe pertenecer a un proyecto existente.');
  if (!String(hallazgo.titulo || '').trim() || !String(hallazgo.descripcion || '').trim()) throw new Error('El título y la descripción del hallazgo son obligatorios.');
  if (!CLASIFICACIONES_HALLAZGO.includes(hallazgo.clasificacion)) throw new Error('La clasificación declarada del hallazgo no está reconocida.');
  if (!ESTADOS_HALLAZGO.includes(hallazgo.estado)) throw new Error('El estado del hallazgo no está reconocido.');
  if (hallazgo.componenteId && !componenteIds?.has(hallazgo.componenteId)) throw new Error('El componente asociado al hallazgo no está en el proyecto.');
  if (!Array.isArray(hallazgo.croquisIds || [])) throw new Error('Las referencias a croquis deben ser una lista.');
  for (const id of hallazgo.croquisIds || []) if (!croquisIds?.has(id)) throw new Error('Un croquis asociado al hallazgo no está en el proyecto.');
  if (hallazgo.estado === 'CERRADO' && !String(hallazgo.cierre || '').trim()) throw new Error('Un hallazgo cerrado necesita una descripción de cierre.');
  return true;
}

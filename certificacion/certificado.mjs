import { TIPOS_VALIDACION } from './validaciones-consolidadas.mjs';

/**
 * Condiciones para que el documento salga como certificado del ingeniero.
 * La aplicación no juzga el contenido técnico: comprueba que esté completo y vigente.
 * La validez del certificado la da la firma del profesional.
 */
export function evaluarCertificado({ proyecto = {}, validaciones = [], modelos = [], documentos = [], contextoIT = null } = {}) {
  const motivos = [];
  const latest = new Map();
  for (const item of [...validaciones].sort((a, b) => a.creado.localeCompare(b.creado))) latest.set(item.tipo, item);
  const ingeniero = proyecto.ingeniero || {};
  if (!String(ingeniero.nombre || '').trim() || !String(ingeniero.titulacion || '').trim()) {
    motivos.push('Faltan el nombre y la titulación del ingeniero que firma.');
  }
  const cambios = [...modelos.map(item => item.actualizado || item.creado), proyecto.elementosActualizados].filter(Boolean).sort();
  const ultimoCambio = cambios[cambios.length - 1] || '';
  for (const tipo of TIPOS_VALIDACION) {
    const item = latest.get(tipo);
    if (!item) { motivos.push(`${tipo}: sin validación.`); continue; }
    if (!['CONFORME', 'NO_APLICABLE'].includes(item.estado)) { motivos.push(`${tipo}: ${item.estado.replaceAll('_', ' ')}.`); continue; }
    const faltan = [['responsable', 'responsable'], ['norma', 'norma aplicada'], ['justificacion', 'justificación']]
      .filter(([campo]) => !String(item[campo] || '').trim()).map(([, nombre]) => nombre);
    if (faltan.length) motivos.push(`${tipo}: falta ${faltan.join(', ')}.`);
    if (item.creado < ultimoCambio) motivos.push(`${tipo}: la geometría cambió después de validar; revísala y guárdala de nuevo.`);
  }
  if (latest.get('USO') && latest.get('USO').estado !== 'CONFORME') motivos.push('La validación global para uso debe ser conforme.');
  if (!modelos.length) motivos.push('No hay estanterías en el expediente.');
  if (!contextoIT) {
    motivos.push('Falta la antigüedad y condición de la instalación.');
  } else if (contextoIT.exigible) {
    const datos = contextoIT.informeIT || {};
    const aportado = documentos.some(doc => doc.id === datos.documentoId && doc.categoria === 'INFORME_IT_EXTERNO');
    if (!aportado || !datos.identificacion || !datos.fecha || !datos.alcance) motivos.push('Falta el informe de IT externo exigible, identificado y completo.');
  }
  const normas = [...new Set([...latest.values()].map(item => String(item.norma || '').trim()).filter(Boolean))];
  return { emitible: motivos.length === 0, motivos, normas, ingeniero };
}

import { generarPlanosEstanteria, generarPlanoGeneralInstalacion } from './planos-estanteria.mjs';
import { consolidarValidaciones, TIPOS_VALIDACION } from './validaciones-consolidadas.mjs';

const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({
  '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
})[char]);

const ETIQUETAS = {
  DOCUMENTAL:'Validación documental',
  ESTATICA:'Validación estática / estructural',
  MONTAJE:'Validación de montaje',
  COMPONENTES:'Validación de componentes',
  CARGAS:'Validación de cargas',
  USO:'Validación global para uso'
};

function ultimaPorTipo(validaciones) {
  const latest = new Map();
  for (const item of [...validaciones].sort((a,b) => a.creado.localeCompare(b.creado))) latest.set(item.tipo, item);
  return [...latest.values()];
}

function filasValidaciones(validaciones) {
  const latest = ultimaPorTipo(validaciones);
  const resumen = consolidarValidaciones(latest.map(item => ({
    tipo:item.tipo, estado:item.estado, justificacion:item.justificacion
  })));
  const filas = TIPOS_VALIDACION.map(tipo => {
    const item = latest.find(value => value.tipo === tipo);
    return `<tr><th>${esc(ETIQUETAS[tipo])}</th><td>${esc(item?.estado || 'SIN_EVIDENCIA')}</td><td>${esc(item?.alcance || 'No definido')}</td><td>${esc(item?.criterios || 'No indicados')}</td><td>${esc(item?.resultado || 'No se ha documentado resultado')}</td><td>${esc(item?.limitaciones || 'No indicadas')}</td></tr>`;
  }).join('');
  return { filas, resumen, latest };
}

function planoSvg(rack, plano) {
  return `<article class="plano"><h3>${esc(rack.identificador)} · ${esc(rack.nombre)} · ${esc(plano.vista)}</h3>
    <div class="svg">${plano.svg}</div>
    <p>Anchura total: ${esc(plano.dimensiones.anchuraTotalMm)} mm · Profundidad: ${esc(plano.dimensiones.profundidadMm)} mm · Altura: ${esc(plano.dimensiones.alturaMm)} mm · Vanos: ${esc(plano.dimensiones.numeroVanos)} · Niveles: ${esc(plano.dimensiones.numeroNiveles)}</p></article>`;
}

export function renderizarInformeConsolidadoHtml({
  espacio, proyecto, modelos = [], validaciones = [], documentos = [], componentes = [],
  contextoIT = null, fechaGeneracion = new Date().toISOString()
}) {
  if (!espacio || !proyecto) throw new Error('El informe consolidado necesita espacio y proyecto.');
  const { filas, resumen: resumenBase, latest } = filasValidaciones(validaciones);
  let resumen = resumenBase;
  const docs = documentos.filter(item => !item.proyectoId || item.proyectoId === proyecto.id);
  const docsHtml = docs.map(item => `<tr><td>${esc(item.nombre)}</td><td>${esc(item.categoria)}</td><td>${esc(item.estadoValidacion || 'PENDIENTE_VALIDACION')}</td><td><code>${esc(item.sha256 || '')}</code></td></tr>`).join('');
  const componentesHtml = componentes.filter(item => item.proyectoId === proyecto.id).map(item =>
    `<tr><td>${esc(item.nombre)}</td><td>${esc(item.tipo)}</td><td>${esc(item.fabricante || 'No indicado')}</td><td>${esc(item.referencia || 'No indicada')}</td><td>${esc(item.ubicacion || 'No indicada')}</td><td>${esc(item.estadoIdentificacion || 'Pendiente')}</td></tr>`
  ).join('');
  const planosHtml = modelos.filter(item => item.proyectoId === proyecto.id).map(rack => {
    // La geometría se presenta como vistas generadas en la propia aplicación.
        return generarPlanosEstanteria({
      id:rack.identificador, nombre:rack.nombre, profundidadMm:rack.profundidadMm,
      alturaMm:rack.alturaMm, vanos:rack.vanos
    }).map(plano => planoSvg(rack,plano)).join('');
  }).join('');
  const datosIT = contextoIT?.informeIT || {};
  const documentoIT = docs.find(doc => doc.id === datosIT.documentoId && doc.categoria === 'INFORME_IT_EXTERNO');
  const metadatosITCompletos = Boolean(documentoIT && datosIT.identificacion && datosIT.fecha &&
    !Number.isNaN(Date.parse(datosIT.fecha)) && datosIT.alcance);
  const validacionDocumental = latest.find(item => item.tipo === 'DOCUMENTAL');
  const ITRevisadaPorProfesional = Boolean(validacionDocumental?.estado === 'CONFORME' &&
    String(validacionDocumental.resultado || '').trim());
  const itBloquea = !contextoIT || (contextoIT.exigible && (!metadatosITCompletos || !ITRevisadaPorProfesional));
  if (itBloquea) {
    resumen = {
      ...resumen, estado: 'BLOQUEADO',
      motivo: !contextoIT
        ? 'No se ha registrado la antigüedad y condición de la instalación; no puede determinarse la exigencia documental de IT.'
        : 'El informe IT externo es exigible y falta evidencia identificada y completa o la validación documental profesional de su correspondencia y suficiencia.'
    };
  }
  let planoGeneralHtml = '<p>No hay geometrías de estanterías guardadas.</p>';
  if (modelos.length) {
    try {
      const planoGeneral = generarPlanoGeneralInstalacion(modelos.filter(item => item.proyectoId === proyecto.id));
      planoGeneralHtml = `<article class="plano"><h3>Plano general de planta de la instalación</h3><div class="svg">${planoGeneral.svg}</div></article>`;
    } catch (error) {
      planoGeneralHtml = '<p>Plano general pendiente: ' + esc(error.message) + '</p>';
    }
  }
  const it = contextoIT
    ? (contextoIT.exigible
      ? 'Informe de IT externo exigible. La aplicación no realiza la inspección. ' +
        (metadatosITCompletos
          ? 'Documento aportado: ' + documentoIT.nombre + '. Identificación: ' + datosIT.identificacion + '. Fecha: ' + datosIT.fecha + '. Alcance declarado: ' + datosIT.alcance + '. ' +
            (ITRevisadaPorProfesional ? 'La validación documental registra revisión conforme declarada por el profesional.' : 'La correspondencia y suficiencia del informe aún no constan revisadas favorablemente por el profesional.')
          : 'No hay evidencia documental completa: aporta el informe y registra su identificación, fecha y alcance.')
      : 'Informe de IT no exigible por antigüedad para instalación nueva de hasta un año.')
    : 'Condición/antigüedad no registrada en el expediente; requisito documental de IT pendiente de determinar.';
  const certificado = resumen.estado === 'PREPARADO_PARA_APROBACION'
    ? 'EXPEDIENTE PREPARADO PARA REVISIÓN, APROBACIÓN Y FIRMA DEL PROFESIONAL COMPETENTE. Este documento no es un certificado emitido.'
    : 'CERTIFICADO FAVORABLE NO PROCEDENTE: existen validaciones ausentes, pendientes, sin evidencia o no conformes.';
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
  <title>Informe técnico consolidado · ${esc(proyecto.nombre)}</title>
  <style>
  *{box-sizing:border-box}body{font:10pt/1.45 Arial,sans-serif;color:#17212b;margin:18mm}
  h1{font-size:20pt;margin:0}h2{font-size:14pt;border-bottom:1px solid #667085;padding-bottom:2mm;margin-top:10mm}
  h3{font-size:11pt;margin:5mm 0 2mm}.meta{color:#475467;font-size:8pt}
  table{width:100%;border-collapse:collapse;margin:3mm 0}th,td{border:1px solid #d0d5dd;padding:2mm;text-align:left;vertical-align:top;overflow-wrap:anywhere}
  th{background:#f2f4f7}.estado{padding:4mm;border:2px solid #475467;margin:5mm 0;font-weight:bold}
  .plano{break-inside:avoid;border:1px solid #d0d5dd;padding:3mm;margin:4mm 0}.svg svg{width:100%;height:auto;max-height:180mm}
  .firma{margin-top:20mm;display:grid;grid-template-columns:1fr 1fr;gap:20mm}.firma div{border-top:1px solid #333;padding-top:2mm;min-height:20mm}
  code{font-size:7pt;overflow-wrap:anywhere}.aviso{border:1px solid #667085;padding:4mm;margin-top:10mm}
  @media print{body{margin:12mm}h2{break-after:avoid}.plano{break-inside:avoid}}
  </style></head><body>
  <h1>Informe técnico consolidado de validación</h1>
  <p class="meta">Pilot_racks · Generado localmente el ${esc(fechaGeneracion)} · Expediente único ${esc(proyecto.id)}</p>
  <div class="estado">${esc(certificado)}<br>Estado agregado: ${esc(resumen.estado)}</div>
  <h2>1. Identificación y alcance</h2><table>
    <tr><th>Espacio / profesional</th><td>${esc(espacio.nombre)} · ${esc(espacio.profesional || 'No indicado')}</td></tr>
    <tr><th>Proyecto / instalación</th><td>${esc(proyecto.nombre)} · ${esc(proyecto.cliente || 'Cliente no indicado')}</td></tr>
    <tr><th>Sistema</th><td>${esc(proyecto.sistema || 'No indicado')}</td></tr>
    <tr><th>Alcance</th><td>${esc(latest.find(item => item.tipo === 'USO')?.alcance || 'Pendiente de definir')}</td></tr>
  </table>
  <h2>2. Documentación examinada</h2><table><thead><tr><th>Documento</th><th>Categoría</th><th>Estado declarado</th><th>Huella SHA-256</th></tr></thead><tbody>${docsHtml || '<tr><td colspan="4">No hay documentos asociados.</td></tr>'}</tbody></table>
  <h2>3. Validaciones integradas</h2><table><thead><tr><th>Bloque</th><th>Estado</th><th>Alcance</th><th>Criterios</th><th>Resultado</th><th>Limitaciones</th></tr></thead><tbody>${filas}</tbody></table>
  <p><strong>Resultado conjunto:</strong> ${esc(resumen.motivo)}</p>
  <h2>4. Componentes y cargas</h2><table><thead><tr><th>Componente</th><th>Tipo</th><th>Fabricante</th><th>Referencia</th><th>Ubicación</th><th>Identificación</th></tr></thead><tbody>${componentesHtml || '<tr><td colspan="6">No hay componentes registrados.</td></tr>'}</tbody></table>
  <h2>5. Planos de instalación y estanterías</h2>
  <p>Los planos siguientes se generan a partir de la geometría guardada en el expediente. Las dimensiones no introducidas no se infieren. Los planos deben revisarse y completarse con todos los componentes y detalles que correspondan antes de su aprobación.</p>
  ${planoGeneralHtml}\n  ${planosHtml || '<p>No hay geometrías individuales de estanterías guardadas.</p>'}
  <h2>6. Requisito documental de IT</h2><p>${esc(it)}</p>
  <h2>7. Conclusión, reservas y asuntos pendientes</h2><p>${esc(resumen.motivo)}</p>
  <p>Las reservas, exclusiones y verificaciones no realizadas deben completarse en los resultados individuales de validación antes de la firma.</p>
  <h2>8. Certificado conjunto — propuesta para aprobación profesional</h2>
  <p>La propuesta de certificado comprende la totalidad de las validaciones anteriores, la documentación relacionada y los planos que forman parte de este expediente. No constituye certificación hasta que la persona competente confirme el alcance, revise los resultados, incorpore su cualificación y firme la versión definitiva.</p>
  <div class="firma"><div>Persona competente / ingeniero responsable<br>Nombre, titulación y cualificación</div><div>Fecha y firma</div></div>
  <div class="aviso"><strong>Limitación esencial:</strong> la presencia de un archivo no acredita su suficiencia, vigencia, autenticidad ni conformidad. Los resultados dependen de los datos, hipótesis, métodos y evidencias identificados. Pilot_racks no ejecuta inspecciones ni certifica automáticamente; la decisión final corresponde al profesional competente.</div>
  <p class="meta">Salida HTML imprimible. Utiliza Imprimir → Guardar como PDF y comprueba paginación, escalas y legibilidad antes de distribuir.</p>
  </body></html>`;
}

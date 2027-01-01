import { PLANTILLAS_EXPEDIENTE } from './expediente.mjs';

export function escaparInforme(value) {
  return String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);
}

function filasDatos(datos = {}) {
  return Object.entries(datos).map(([key, value]) => {
    const texto = String(value ?? '').trim();
    if (!texto) return '';
    return `<tr><th>${escaparInforme(key.replaceAll('_', ' '))}</th><td>${escaparInforme(texto).replace(/\n/g, '<br>')}</td></tr>`;
  }).filter(Boolean).join('');
}

function seccionLista(titulo, items, render) {
  if (!items.length) return '';
  return `<section><h2>${escaparInforme(titulo)}</h2>${items.map(render).join('')}</section>`;
}

export function renderizarInformeHtml({ espacio, proyecto, registro, documentos = [], componentes = [], croquis = [], hallazgos = [], imagenes = {} }) {
  if (!espacio || !proyecto || !registro) throw new Error('Faltan datos de espacio, proyecto o registro para generar el informe.');
  const plantilla = PLANTILLAS_EXPEDIENTE.find(item => item.id === registro.tipo);
  if (!plantilla) throw new Error('La plantilla del registro ya no está disponible.');
  const adjuntos = documentos.filter(doc => (registro.documentoIds || []).includes(doc.id));
  const componentesProyecto = componentes.filter(item => item.proyectoId === proyecto.id);
  const htmlCroquis = croquis.map(item => {
    const imagen = imagenes[item.id];
    const vista = imagen ? `<img src="${escaparInforme(imagen)}" alt="${escaparInforme(item.titulo)}">` : '';
    return `<article class="evidencia">${vista}<h3>${escaparInforme(item.titulo || item.nombre)}</h3>
      <p>Original: ${escaparInforme(item.nombre)} · Tipo: ${escaparInforme(item.tipoAdjunto || item.tipoMime)}
      · Revisión: ${escaparInforme(item.revision || 'No indicada')}</p>
      <p>Identificador: ${escaparInforme(item.identificadorCroquis || 'No indicado')} · Componente:
      ${escaparInforme(componentesProyecto.find(c => c.id === item.componenteId)?.nombre || 'General del proyecto')}</p>
      <p>Referencias, cotas y mediciones: ${escaparInforme(item.referencias || 'No indicadas')}</p>
      <p>Observaciones: ${escaparInforme(item.observaciones || 'Sin observaciones')}</p>
      <p>SHA-256 del original: <code>${escaparInforme(item.sha256)}</code></p></article>`;
  }).join('');
  const htmlComponentes = seccionLista('Componentes registrados', componentesProyecto, item =>
    `<article><h3>${escaparInforme(item.nombre)}</h3><p>Tipo: ${escaparInforme(item.tipo)} · Ubicación: ${escaparInforme(item.ubicacion || 'No indicada')}</p>
    <p>Fabricante/referencia: ${escaparInforme(item.fabricante || 'No indicado')} / ${escaparInforme(item.referencia || 'No indicada')}</p>
    <p>Estado de identificación: ${escaparInforme(item.estadoIdentificacion || 'No indicado')}</p></article>`);
  const hallazgosProyecto = hallazgos.filter(item => item.proyectoId === proyecto.id);
  const htmlHallazgos = seccionLista('Hallazgos y acciones', hallazgosProyecto, item => {
    const componente = componentesProyecto.find(c => c.id === item.componenteId);
    const nombresCroquis = (item.croquisIds || []).map(id => croquis.find(doc => doc.id === id)?.titulo || croquis.find(doc => doc.id === id)?.nombre || id).join(', ');
    return `<article><h3>${escaparInforme(item.codigo ? item.codigo + ' · ' : '')}${escaparInforme(item.titulo)}</h3>
      <p>Clasificación declarada: ${escaparInforme(item.clasificacion)} · Estado: ${escaparInforme(item.estado)} · Fecha: ${escaparInforme(item.fechaDeteccion)}</p>
      <p>Ubicación: ${escaparInforme(item.ubicacion || 'No indicada')} · Componente: ${escaparInforme(componente?.nombre || 'General del proyecto')}</p>
      <p>Descripción: ${escaparInforme(item.descripcion)}</p>
      <p>Croquis relacionados: ${escaparInforme(nombresCroquis || 'Ninguno')}</p>
      <p>Medidas inmediatas: ${escaparInforme(item.medidasInmediatas || 'No indicadas')}</p>
      <p>Acción correctora: ${escaparInforme(item.accionCorrectora || 'No indicada')}</p>
      <p>Responsable: ${escaparInforme(item.responsable || 'No indicado')} · Fecha límite: ${escaparInforme(item.fechaLimite || 'No indicada')}</p>
      <p>Decisión/justificación profesional: ${escaparInforme(item.decisionProfesional || 'No indicada')} · ${escaparInforme(item.justificacion || 'Sin justificación')}</p>
      <p>Cierre declarado: ${escaparInforme(item.cierre || 'No cerrado')}</p></article>`;
  });
  const htmlAdjuntos = seccionLista('Documentación relacionada', adjuntos, item =>
    `<article><h3>${escaparInforme(item.nombre)}</h3><p>Categoría: ${escaparInforme(item.categoria)} · Tipo: ${escaparInforme(item.tipoMime)} · Tamaño: ${Number(item.tamanoBytes || 0)} bytes</p>
    <p>Estado declarado: ${escaparInforme(item.estadoValidacion || 'No indicado')} · Fabricante/referencia: ${escaparInforme(item.fabricante || 'No indicado')} / ${escaparInforme(item.referencia || 'No indicada')}</p>
    <p>SHA-256: <code>${escaparInforme(item.sha256)}</code></p></article>`);
  const fecha = new Date().toISOString();
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
  <title>${escaparInforme(plantilla.nombre)} - ${escaparInforme(proyecto.nombre)}</title>
  <style>
  *{box-sizing:border-box}body{font:11pt/1.45 Arial,sans-serif;color:#17212b;margin:22mm 18mm}
  h1{font-size:20pt;margin:0 0 5mm}h2{font-size:14pt;border-bottom:1px solid #667085;padding-bottom:2mm;margin-top:10mm}
  h3{font-size:11pt;margin:4mm 0 1mm}p{margin:1.5mm 0;overflow-wrap:anywhere}
  .meta{color:#475467;font-size:9pt}.estado{border:1px solid #98a2b3;padding:3mm;margin:5mm 0}
  table{width:100%;border-collapse:collapse}th,td{text-align:left;vertical-align:top;border-bottom:1px solid #d0d5dd;padding:2.5mm}
  th{width:32%;text-transform:capitalize}article{break-inside:avoid;border-bottom:1px solid #eaecf0;padding:2mm 0}
  img{display:block;max-width:100%;max-height:180mm;object-fit:contain;margin:3mm auto}
  code{font-size:8pt;overflow-wrap:anywhere}.aviso{margin-top:12mm;padding:4mm;border:1px solid #98a2b3;font-size:9pt}
  @media print{body{margin:15mm}button{display:none}h2{break-after:avoid}}
  </style></head><body>
  <h1>${escaparInforme(plantilla.nombre)}</h1>
  <p class="meta">Pilot_racks · Documento generado desde datos locales · ${escaparInforme(fecha)}</p>
  <div class="estado"><strong>Estado del registro: ${escaparInforme(registro.estado)}</strong><br>
  Registro ${escaparInforme(registro.id)} · Revisión ${escaparInforme(registro.revision || 1)} · Responsable declarado: ${escaparInforme(registro.responsable || 'No indicado')}
  <br><strong>Este documento reproduce un registro del usuario; no constituye una certificación ni una aprobación automática.</strong></div>
  <section><h2>Identificación y alcance</h2><table>
  <tr><th>Espacio de trabajo</th><td>${escaparInforme(espacio.nombre)}</td></tr>
  <tr><th>Profesional declarado</th><td>${escaparInforme(espacio.profesional || 'No indicado')}</td></tr>
  <tr><th>Proyecto</th><td>${escaparInforme(proyecto.nombre)}</td></tr>
  <tr><th>Cliente</th><td>${escaparInforme(proyecto.cliente || 'No indicado')}</td></tr>
  <tr><th>Sistema</th><td>${escaparInforme(proyecto.sistema || 'No indicado')}</td></tr>
  <tr><th>Creado</th><td>${escaparInforme(registro.creado)}</td></tr>
  <tr><th>Referencia de plantilla</th><td>${escaparInforme(plantilla.referencia)}</td></tr></table></section>
  <section><h2>Contenido del registro</h2><table>${filasDatos(registro.datos)}</table></section>
  ${htmlComponentes}
  ${htmlAdjuntos}
  ${htmlHallazgos}
  ${croquis.length ? '<section><h2>Croquis y evidencias gráficas</h2>' + htmlCroquis + '</section>' : ''}
  <div class="aviso"><strong>Alcance y responsabilidad:</strong> los datos, estados, hipótesis, conclusiones y declaraciones incluidos proceden del registro local y son responsabilidad de quien los introduce y firma. La presencia de documentos o croquis no acredita su suficiencia, autenticidad ni conformidad. Deben revisarse las fuentes originales, el alcance real, las verificaciones aplicables, las exclusiones y la cualificación de las personas intervinientes. No se ha aplicado firma electrónica ni autenticación de identidad.</div>
  <p class="meta">Para obtener PDF: utiliza la función Imprimir del navegador y selecciona «Guardar como PDF». Comprueba la maquetación y el contenido antes de distribuir.</p>
  </body></html>`;
}


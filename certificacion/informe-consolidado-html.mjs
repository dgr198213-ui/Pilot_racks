import { generarPlanosEstanteria, generarPlanoGeneralInstalacion } from './planos-estanteria.mjs';
import { consolidarValidaciones, TIPOS_VALIDACION } from './validaciones-consolidadas.mjs';
import { evaluarCertificado } from './certificado.mjs';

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
    return `<tr><th>${esc(ETIQUETAS[tipo])}</th><td>${esc((item?.estado || 'SIN_EVIDENCIA').replaceAll('_', ' '))}</td><td>${esc(item?.alcance || 'No definido')}</td><td>${esc(item?.criterios || 'No indicados')}</td><td>${esc(item?.resultado || 'No se ha documentado resultado')}</td><td>${esc(item?.limitaciones || 'No indicadas')}</td></tr>`;
  }).join('');
  return { filas, resumen, latest };
}

function tablaVanos(rack) {
  const filas = rack.vanos.map(vano => `<tr><td>${esc(vano.id)}</td><td>${esc(vano.anchuraMm)}</td><td>${esc(vano.niveles.map(nivel => nivel.cotaMm).join(', '))}</td></tr>`).join('');
  return `<h3>${esc(rack.identificador)} · Detalle por vano · ${Number(rack.fondos) === 2 ? `Doble fondo (separación ${esc(rack.separacionFondosMm)} mm)` : 'Fondo simple'}</h3><table class="vanos"><thead><tr><th>Vano</th><th>Anchura (mm)</th><th>Cotas de niveles (mm)</th></tr></thead><tbody>${filas}</tbody></table>`;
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
        return tablaVanos(rack) + generarPlanosEstanteria({ ...rack, id: rack.identificador }).map(plano => planoSvg(rack,plano)).join('');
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
      const elementos = proyecto.elementosNave || [];
      const planoGeneral = generarPlanoGeneralInstalacion(modelos.filter(item => item.proyectoId === proyecto.id), elementos);
      planoGeneralHtml = `<article class="plano"><h3>Plano general de planta de la instalación</h3><div class="svg">${planoGeneral.svg}</div></article>`;
      if (elementos.length) {
        planoGeneralHtml += `<h3>Elementos de la nave declarados</h3><table class="elementos"><thead><tr><th>N.º</th><th>Tipo</th><th>X (mm)</th><th>Y (mm)</th><th>Ancho (mm)</th><th>Fondo (mm)</th></tr></thead><tbody>${elementos.map((e, i) => `<tr><td>${i + 1}</td><td>${esc(e.tipo)}</td><td>${esc(e.x)}</td><td>${esc(e.y)}</td><td>${esc(e.ancho)}</td><td>${esc(e.fondo)}</td></tr>`).join('')}</tbody></table>`;
      }
      if (planoGeneral.conflictos.length) {
        planoGeneralHtml += `<p><strong>Interferencias detectadas:</strong> ${esc(planoGeneral.conflictos.join('; '))}.</p>`;
        resumen = { ...resumen, estado: 'BLOQUEADO', motivo: resumen.motivo + ' Hay interferencias entre estanterías y elementos de la nave.' };
      }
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
  const evaluacion = evaluarCertificado({
    proyecto, validaciones, documentos: docs, contextoIT,
    modelos: modelos.filter(item => item.proyectoId === proyecto.id)
  });
  // El plano puede aportar bloqueos propios (interferencias o geometría no representable).
  const emitir = evaluacion.emitible && resumen.estado !== 'BLOQUEADO' && planoGeneralHtml.startsWith('<article');
  const pendientes = [...evaluacion.motivos, ...(resumen.estado === 'BLOQUEADO' ? [resumen.motivo] : [])];
  const firmante = evaluacion.ingeniero;
  const datosFirmante = [firmante.nombre, firmante.titulacion, firmante.colegiado && 'Colegiado n.º ' + firmante.colegiado, firmante.entidad].filter(Boolean).map(esc).join('<br>');
  const titulo = emitir ? 'Certificado de validación técnica' : 'Informe técnico consolidado de validación';
  const conclusion = emitir
    ? 'Las validaciones del expediente constan como conformes o no aplicables, con su norma y justificación, bajo la responsabilidad del ingeniero firmante.'
    : resumen.motivo;
  const detalle = latest.map(item => `<tr><th>${esc(ETIQUETAS[item.tipo])}</th><td>${esc(item.norma || 'No indicada')}</td><td>${esc(item.justificacion || 'No indicada')}</td><td>${esc(item.responsable || 'No indicado')}</td></tr>`).join('');
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
  <title>${titulo} · ${esc(proyecto.nombre)}</title>
  <link rel="stylesheet" href="./app/informe.css"></head><body>
  <h1>${titulo}</h1>
  <p class="meta">Pilot_racks · Generado localmente el ${esc(fechaGeneracion)} · Expediente único ${esc(proyecto.id)}</p>
  <div class="estado">${emitir
    ? 'CONFORME. Carece de validez sin la firma del ingeniero responsable.'
    : 'NO CERTIFICABLE. Pendiente: ' + esc(pendientes.join(' '))}</div>
  <h2>1. Identificación y alcance</h2><table>
    <tr><th>Espacio / profesional</th><td>${esc(espacio.nombre)} · ${esc(espacio.profesional || 'No indicado')}</td></tr>
    <tr><th>Proyecto / instalación</th><td>${esc(proyecto.nombre)} · ${esc(proyecto.cliente || 'Cliente no indicado')}</td></tr>
    <tr><th>Sistema</th><td>${esc(proyecto.sistema || 'No indicado')}</td></tr>
    <tr><th>Alcance</th><td>${esc(latest.find(item => item.tipo === 'USO')?.alcance || 'Pendiente de definir')}</td></tr>
  </table>
  <h2>2. Documentación examinada</h2><table><thead><tr><th>Documento</th><th>Categoría</th><th>Estado declarado</th><th>Huella SHA-256</th></tr></thead><tbody>${docsHtml || '<tr><td colspan="4">No hay documentos asociados.</td></tr>'}</tbody></table>
  <h2>3. Validaciones integradas</h2><table class="validaciones"><thead><tr><th>Bloque</th><th>Estado</th><th>Alcance</th><th>Criterios</th><th>Resultado</th><th>Limitaciones</th></tr></thead><tbody>${filas}</tbody></table>
  <p><strong>Resultado conjunto:</strong> ${esc(resumen.motivo)}</p>
  <h3>Norma, justificación y responsable de cada validación</h3><table class="respaldo"><thead><tr><th>Bloque</th><th>Norma aplicada</th><th>Justificación</th><th>Responsable</th></tr></thead><tbody>${detalle || '<tr><td colspan="4">Sin validaciones.</td></tr>'}</tbody></table>
  <h2>4. Componentes y cargas</h2><table><thead><tr><th>Componente</th><th>Tipo</th><th>Fabricante</th><th>Referencia</th><th>Ubicación</th><th>Identificación</th></tr></thead><tbody>${componentesHtml || '<tr><td colspan="6">No hay componentes registrados.</td></tr>'}</tbody></table>
  <h2>5. Planos de instalación y estanterías</h2>
  <p>Los planos siguientes se generan a partir de la geometría guardada en el expediente. Las dimensiones no introducidas no se infieren. Los planos deben revisarse y completarse con todos los componentes y detalles que correspondan antes de su aprobación.</p>
  ${planoGeneralHtml}\n  ${planosHtml || '<p>No hay geometrías individuales de estanterías guardadas.</p>'}
  <h2>6. Requisito documental de IT</h2><p>${esc(it)}</p>
  <h2>7. Conclusión, reservas y asuntos pendientes</h2><p>${esc(conclusion)}</p>
  <p>Las reservas, exclusiones y verificaciones no realizadas deben completarse en los resultados individuales de validación antes de la firma.</p>
  <section class="cierre">
  <h2>8. ${emitir ? 'Certificación y firma' : 'Firma'}</h2>
  <p>${emitir
    ? `${esc(firmante.nombre)}, ${esc(firmante.titulacion)}, certifica bajo su responsabilidad que la instalación «${esc(proyecto.nombre)}», en el alcance descrito en este expediente, es conforme según: ${esc(evaluacion.normas.join('; '))}.`
    : 'Este informe no certifica la instalación mientras queden asuntos pendientes.'}</p>
  <div class="firma"><div>${datosFirmante || 'Ingeniero responsable<br>Nombre, titulación y n.º de colegiado'}</div><div>Lugar, fecha y firma</div></div>
  <div class="aviso">Los datos, las normas aplicadas, las justificaciones y las evidencias los aporta el ingeniero firmante, que responde de su contenido. Pilot_racks los ordena y comprueba que estén completos; no los verifica técnicamente.</div>
  </section>
  </body></html>`;
}

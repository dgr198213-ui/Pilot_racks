import { iniciarAlmacenLocal } from './local/almacen-local.js';
import { validarDatoTecnico } from '../certificacion/datos-tecnicos.mjs';
import { validarCroquis } from '../certificacion/croquis.mjs';
import { PLANTILLAS_EXPEDIENTE, evaluarDocumentacionExpediente, validarRegistroExpediente } from '../certificacion/expediente.mjs';
import { validarHallazgo } from '../certificacion/hallazgos.mjs';

const $ = selector => document.querySelector(selector);
const estado = $('#estado');
const espaciosSelect = $('#espacioActivo');
const listaProyectos = $('#proyectos');
const listaDocumentos = $('#documentos');
const listaComponentes = $('#componentes');
const listaMetodos = $('#metodos');
const listaDatos = $('#datosTecnicos');
const listaCroquis = $('#croquis');
const listaRegistrosExpediente = $('#registrosExpediente');
const listaChecklistExpediente = $('#checklistExpediente');
let croquisUrls = [];
let almacen;
let espacioActivo = null;

function mensaje(texto, tipo = 'info') {
  estado.textContent = texto;
  estado.dataset.tipo = tipo;
}

function escapar(valor) {
  return String(valor ?? '').replace(/[&<>"']/g, caracter => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[caracter]);
}

function bytes(valor) {
  if (valor < 1024) return valor + ' B';
  if (valor < 1024 * 1024) return (valor / 1024).toFixed(1) + ' KB';
  return (valor / (1024 * 1024)).toFixed(1) + ' MB';
}

async function refrescar() {
  const espacios = await almacen.listarEspacios();
  espaciosSelect.replaceChildren();
  for (const espacio of espacios) {
    const option = document.createElement('option');
    option.value = espacio.id;
    option.textContent = espacio.nombre;
    espaciosSelect.append(option);
  }
  if (!espacios.length) {
    espacioActivo = null;
    $('#panelTrabajo').hidden = true;
    $('#sinEspacios').hidden = false;
    return;
  }
  const seleccionado = espacios.find(item => item.id === espacioActivo) || espacios[0];
  espacioActivo = seleccionado.id;
  espaciosSelect.value = espacioActivo;
  $('#panelTrabajo').hidden = false;
  $('#sinEspacios').hidden = true;
  await refrescarContenido();
}

async function refrescarContenido() {
  if (!espacioActivo) return;
  const [proyectos, documentos, componentes, metodos, datosTecnicos, registrosExpediente] = await Promise.all([almacen.listarProyectos(espacioActivo), almacen.listarDocumentos(espacioActivo), almacen.listarComponentes(espacioActivo), almacen.listarMetodos(espacioActivo), almacen.listarDatosTecnicos(espacioActivo), almacen.listarRegistrosExpediente(espacioActivo)]);
  const documentosTecnicos = documentos.filter(doc => doc.categoria !== 'CROQUIS');
  const croquis = documentos.filter(doc => doc.categoria === 'CROQUIS');
  for (const selector of ['#proyectoComponente', '#proyectoMetodo', '#proyectoDato', '#proyectoCroquis', '#proyectoExpediente', '#proyectoDocumento']) {
    const select = $(selector); const anterior = select.value; select.replaceChildren();
    for (const proyecto of proyectos) { const option = document.createElement('option'); option.value = proyecto.id; option.textContent = proyecto.nombre; select.append(option); }
    if (proyectos.some(p => p.id === anterior)) select.value = anterior;
  }
  for (const selector of ['#documentoComponente', '#documentoMetodo', '#documentoDato']) {
    const select = $(selector); const anterior = select.value; select.replaceChildren();
    const vacio = document.createElement('option'); vacio.value = ''; vacio.textContent = 'Sin documento asociado'; select.append(vacio);
    for (const doc of documentosTecnicos) { const option = document.createElement('option'); option.value = doc.id; option.textContent = doc.nombre + ' · ' + doc.estadoValidacion; select.append(option); }
    if (documentosTecnicos.some(d => d.id === anterior)) select.value = anterior;
  }
  const selectorDocumentosExpediente = $('#documentosExpediente');
  if (selectorDocumentosExpediente) {
    const seleccionados = new Set([...selectorDocumentosExpediente.selectedOptions].map(option => option.value));
    selectorDocumentosExpediente.replaceChildren();
    for (const doc of documentosTecnicos.filter(item => !item.proyectoId || item.proyectoId === $('#proyectoExpediente').value)) {
      const option = document.createElement('option');
      option.value = doc.id; option.textContent = doc.nombre + ' · ' + doc.categoria;
      option.selected = seleccionados.has(doc.id);
      selectorDocumentosExpediente.append(option);
    }
  }
  const selectorComponenteCroquis = $('#componenteCroquis');
  const componenteAnterior = selectorComponenteCroquis.value;
  selectorComponenteCroquis.replaceChildren();
  const sinComponente = document.createElement('option'); sinComponente.value = ''; sinComponente.textContent = 'Croquis general del proyecto'; selectorComponenteCroquis.append(sinComponente);
  for (const componente of componentes.filter(item => item.proyectoId === $('#proyectoCroquis').value)) {
    const option = document.createElement('option'); option.value = componente.id; option.textContent = componente.nombre; selectorComponenteCroquis.append(option);
  }
  if (componentes.some(item => item.id === componenteAnterior && item.proyectoId === $('#proyectoCroquis').value)) selectorComponenteCroquis.value = componenteAnterior;
  listaComponentes.innerHTML = componentes.length ? componentes.map(c => `<article class="item"><strong>${escapar(c.nombre)}</strong><span>${escapar(c.tipo)} · ${escapar(c.estadoIdentificacion)}</span><small>${escapar(c.fabricante || 'Fabricante no indicado')} / ${escapar(c.referencia || 'Referencia no indicada')}</small><small>Proyecto: ${escapar(proyectos.find(p => p.id === c.proyectoId)?.nombre || 'No encontrado')} · Ubicación: ${escapar(c.ubicacion || 'No indicada')}</small><small>Documento: ${escapar(documentos.find(d => d.id === c.documentoId)?.nombre || 'No asociado')}</small></article>`).join('') : '<p class="vacio">Todavía no hay componentes registrados.</p>';
  listaMetodos.innerHTML = metodos.length ? metodos.map(m => `<article class="item"><strong>${escapar(m.nombre)}</strong><span>${escapar(m.disciplina)} · v${escapar(m.version)} · ${escapar(m.estado)}</span><small>Proyecto: ${escapar(proyectos.find(p => p.id === m.proyectoId)?.nombre || 'No encontrado')}</small><small>Documento: ${escapar(documentos.find(d => d.id === m.documentoId)?.nombre || 'No asociado')}</small><small>${escapar(m.objetivo || 'Sin objetivo descrito')}</small><small>Este método es descriptivo y no ejecutable.</small></article>`).join('') : '<p class="vacio">Todavía no hay métodos registrados.</p>';
  listaDatos.innerHTML = datosTecnicos.length ? datosTecnicos.slice().sort((a,b) => a.creado.localeCompare(b.creado)).map(d => {
    const doc = documentos.find(item => item.id === d.documentoId);
    const ubicacion = [d.localizador?.pagina && 'pág. ' + d.localizador.pagina, d.localizador?.seccion && 'sección ' + d.localizador.seccion, d.localizador?.tabla && 'tabla ' + d.localizador.tabla, d.localizador?.celda && 'celda ' + d.localizador.celda].filter(Boolean).join(' · ');
    const decision = d.decisionProfesional?.decision || 'SIN_DECISION_REGISTRADA';
    const justificacion = d.decisionProfesional?.justificacion || '';
    const hashAviso = d.hashDocumento && doc?.sha256 && d.hashDocumento !== doc.sha256 ? '<small class="aviso-dato">La huella documental ha cambiado; revisa la fuente antes de utilizarla.</small>' : '';
    return '<article class="item"><strong>' + escapar(d.nombreDato) + ' · ' + escapar(d.valor) + ' ' + escapar(d.unidad) + '</strong><span>Rev. dato ' + escapar(d.revision || 1) + ' · Fuente: ' + escapar(d.estadoFuente || 'NO_VERIFICADO') + ' · Decisión: ' + escapar(decision) + '</span><small>' + escapar(d.fabricante || 'Sin fabricante') + ' / ' + escapar(d.referencia || 'Sin referencia') + ' · Documento: ' + escapar(doc?.nombre || (d.documentoId ? 'No encontrado' : 'No asociado')) + (d.revisionDocumento ? ' (' + escapar(d.revisionDocumento) + ')' : '') + '</small><small>Origen: ' + escapar(ubicacion || 'Sin localizador') + ' · ' + escapar(d.origen || 'No indicado') + '</small><small>Condiciones: ' + escapar(d.condiciones || 'No indicadas') + '</small>' + (justificacion ? '<small>Justificación profesional: ' + escapar(justificacion) + '</small>' : '') + (d.hashDocumento ? '<small>SHA-256 de la fuente: <code>' + escapar(d.hashDocumento) + '</code></small>' : '') + hashAviso + '</article>';
  }).join('') : '<p class="vacio">Todavía no hay datos técnicos registrados.</p>';
  const checklist = evaluarDocumentacionExpediente(documentosTecnicos, $('#proyectoExpediente').value || null);
  listaChecklistExpediente.innerHTML = checklist.map(item => {
    const localizado = item.cantidad > 0;
    const estadoTexto = localizado ? 'Vinculado al proyecto: ' + item.cantidad : item.compartidos ? 'Solo en biblioteca compartida: ' + item.compartidos : 'No localizado en la biblioteca local';
    return `<article class="item"><strong>${escapar(item.nombre)}</strong><span>${estadoTexto}</span><small>Referencia orientativa: ${escapar(item.referencia)}. Un documento compartido debe vincularse/seleccionarse expresamente para el expediente; la presencia no acredita suficiencia ni validez.</small></article>`;
  }).join('');
  listaRegistrosExpediente.innerHTML = registrosExpediente.length ? registrosExpediente.slice().sort((x,y) => y.creado.localeCompare(x.creado)).map(registro => {
    const plantilla = PLANTILLAS_EXPEDIENTE.find(item => item.id === registro.tipo);
    const adjuntos = (registro.documentoIds || []).map(docId => documentos.find(doc => doc.id === docId)?.nombre || 'Documento no encontrado').join(', ');
    const resumen = Object.entries(registro.datos || {}).filter(([, value]) => String(value || '').trim()).slice(0, 5).map(([key,value]) => escapar(key.replaceAll('_',' ')) + ': ' + escapar(value)).join(' · ');
    return `<article class="item"><strong>${escapar(plantilla?.nombre || registro.tipo)}</strong><span>${escapar(registro.estado)} · Rev. ${escapar(registro.revision || 1)}</span><small>Proyecto: ${escapar(proyectos.find(p => p.id === registro.proyectoId)?.nombre || 'No encontrado')} · Responsable: ${escapar(registro.responsable || 'No indicado')}</small><small>Adjuntos: ${escapar(adjuntos || 'Ninguno asociado')}</small><small>${resumen || 'Sin campos descriptivos completados'}</small><small>Fecha de registro local: ${escapar(registro.creado)}</small></article>`;
  }).join('') : '<p class="vacio">Todavía no hay registros de validación o inspección.</p>';
  listaProyectos.innerHTML = proyectos.length ? proyectos.map(p => `<article class="item"><strong>${escapar(p.nombre)}</strong><span>${escapar(p.sistema)} · ${escapar(p.estado)}</span><small>Cliente: ${escapar(p.cliente || 'No indicado')}</small></article>`).join('') : '<p class="vacio">Todavía no hay proyectos.</p>';
  listaDocumentos.innerHTML = documentosTecnicos.length ? documentosTecnicos.map(d => `<article class="item"><strong>${escapar(d.nombre)}</strong><span>${escapar(d.categoria)} · ${bytes(d.tamanoBytes)} · ${escapar(d.estadoValidacion)}</span><small>Ámbito: ${escapar(d.proyectoId ? proyectos.find(p => p.id === d.proyectoId)?.nombre || 'Proyecto no encontrado' : 'Biblioteca compartida')}</small><small>${escapar(d.fabricante || 'Fabricante no indicado')} / ${escapar(d.referencia || 'Referencia no indicada')}</small><small>SHA-256: <code>${escapar(d.sha256)}</code></small><button class="secundario" data-descargar="${escapar(d.id)}">Descargar original</button></article>`).join('') : '<p class="vacio">Todavía no hay documentos técnicos incorporados.</p>';
  croquisUrls.forEach(url => URL.revokeObjectURL(url));
  croquisUrls = [];
  const tarjetasCroquis = await Promise.all(croquis.map(async item => {
    let miniatura = '';
    if (['JPG', 'JPEG', 'PNG', 'WEBP'].includes(item.tipoAdjunto)) {
      const original = await almacen.descargarDocumento(item.id);
      const url = URL.createObjectURL(original.blob);
      croquisUrls.push(url);
      miniatura = `<img class="miniatura-croquis" src="${url}" alt="Vista previa de ${escapar(item.titulo)}" loading="lazy">`;
    }
    const proyecto = proyectos.find(p => p.id === item.proyectoId);
    const componente = componentes.find(c => c.id === item.componenteId);
    const etiquetas = Array.isArray(item.etiquetas) ? item.etiquetas.join(', ') : '';
    return `<article class="item">${miniatura}<strong>${escapar(item.titulo)}</strong><span>${escapar(item.tipoAdjunto)} · ${bytes(item.tamanoBytes)} · ${escapar(item.estadoValidacion)}</span><small>Proyecto: ${escapar(proyecto?.nombre || 'No encontrado')} · Elemento: ${escapar(componente?.nombre || 'General')}</small><small>Archivo original: ${escapar(item.nombre)} · Identificador: ${escapar(item.identificadorCroquis || 'No indicado')} · Revisión: ${escapar(item.revision || 'No indicada')}</small><small>Autor/procedencia: ${escapar(item.autor || 'No indicado')} · ${escapar(item.procedencia || 'No indicada')}</small><small>Referencias: ${escapar(item.referencias || 'No indicadas')}</small><small>Observaciones: ${escapar(item.observaciones || 'Sin observaciones')}</small><small>Etiquetas: ${escapar(etiquetas || 'Sin etiquetas')}</small><small>SHA-256: <code>${escapar(item.sha256)}</code></small><button class="secundario" data-descargar="${escapar(item.id)}">Descargar original sin modificar</button></article>`;
  }));
  listaCroquis.innerHTML = tarjetasCroquis.length ? tarjetasCroquis.join('') : '<p class="vacio">Todavía no hay croquis ni evidencias gráficas.</p>';
}

function renderizarCamposPlantillaExpediente() {
  const plantilla = PLANTILLAS_EXPEDIENTE.find(item => item.id === $('#tipoRegistroExpediente').value);
  const destino = $('#camposPlantillaExpediente');
  if (!plantilla) { destino.replaceChildren(); return; }
  destino.innerHTML = '<p class="nota">' + escapar(plantilla.referencia) + ' · ' + escapar(plantilla.nota) + '</p>' + plantilla.campos.map(campo => {
    const idCampo = 'campo-exp-' + campo.id;
    if (campo.tipo === 'date') return '<label>' + escapar(campo.etiqueta) + '<input id="' + idCampo + '" type="date"></label>';
    return '<label>' + escapar(campo.etiqueta) + '<textarea id="' + idCampo + '" rows="2" maxlength="4000"></textarea></label>';
  }).join('');
}
$('#tipoRegistroExpediente').addEventListener('change', renderizarCamposPlantillaExpediente);
renderizarCamposPlantillaExpediente();

$('#formRegistroExpediente').addEventListener('submit', async event => {
  event.preventDefault();
  try {
    const plantilla = PLANTILLAS_EXPEDIENTE.find(item => item.id === $('#tipoRegistroExpediente').value);
    if (!plantilla) throw new Error('Selecciona una plantilla de expediente.');
    const campos = Object.fromEntries(plantilla.campos.map(campo => [campo.id, $('#campo-exp-' + campo.id)?.value || '']));
    const documentoIds = [...$('#documentosExpediente').selectedOptions].map(option => option.value);
    await almacen.guardarRegistroExpediente(espacioActivo, $('#proyectoExpediente').value, {
      tipo: plantilla.id, estado: $('#estadoRegistroExpediente').value,
      responsable: $('#responsableRegistroExpediente').value, campos, documentoIds
    });
    $('#formRegistroExpediente').reset();
    renderizarCamposPlantillaExpediente();
    await refrescarContenido();
    mensaje('Registro de expediente guardado localmente. Su estado es una declaración del usuario, no una certificación automática.', 'ok');
  } catch (error) { mensaje(error.message, 'error'); }
});

$('#formEspacio').addEventListener('submit', async event => {
  event.preventDefault();
  try {
    const espacio = await almacen.crearEspacio({ nombre: $('#nombreEspacio').value, profesional: $('#profesional').value });
    espacioActivo = espacio.id;
    $('#formEspacio').reset();
    await refrescar();
    mensaje('Espacio creado y guardado localmente en este dispositivo.', 'ok');
  } catch (error) { mensaje(error.message, 'error'); }
});

espaciosSelect.addEventListener('change', async () => {
  espacioActivo = espaciosSelect.value;
  await refrescarContenido();
});

$('#formProyecto').addEventListener('submit', async event => {
  event.preventDefault();
  try {
    await almacen.crearProyecto(espacioActivo, { nombre: $('#nombreProyecto').value, cliente: $('#clienteProyecto').value, sistema: $('#sistemaProyecto').value });
    $('#formProyecto').reset();
    await refrescarContenido();
    mensaje('Proyecto guardado localmente.', 'ok');
  } catch (error) { mensaje(error.message, 'error'); }
});

$('#formComponente').addEventListener('submit', async event => {
  event.preventDefault();
  try {
    await almacen.guardarComponente(espacioActivo, $('#proyectoComponente').value, { tipo: $('#tipoComponente').value, nombre: $('#nombreComponente').value, fabricante: $('#fabricanteComponente').value, referencia: $('#referenciaComponente').value, ubicacion: $('#ubicacionComponente').value, documentoId: $('#documentoComponente').value, notas: $('#notasComponente').value });
    $('#formComponente').reset(); await refrescarContenido();
    mensaje('Componente registrado localmente, pendiente de revisión de identificación y evidencia.', 'ok');
  } catch (error) { mensaje(error.message, 'error'); }
});

$('#formMetodo').addEventListener('submit', async event => {
  event.preventDefault();
  try {
    await almacen.guardarMetodo(espacioActivo, $('#proyectoMetodo').value, { nombre: $('#nombreMetodo').value, disciplina: $('#disciplinaMetodo').value, version: $('#versionMetodo').value, objetivo: $('#objetivoMetodo').value, alcance: $('#alcanceMetodo').value, entradas: $('#entradasMetodo').value, procedimiento: $('#procedimientoMetodo').value, limitaciones: $('#limitacionesMetodo').value, documentoId: $('#documentoMetodo').value });
    $('#formMetodo').reset(); $('#versionMetodo').value = '1.0'; await refrescarContenido();
    mensaje('Método registrado localmente como pendiente de validación. No se ejecutará.', 'ok');
  } catch (error) { mensaje(error.message, 'error'); }
});

$('#formDatoTecnico').addEventListener('submit', async event => {
  event.preventDefault();
  try {
    await almacen.guardarDatoTecnico(espacioActivo, $('#proyectoDato').value, {
      documentoId: $('#documentoDato').value, fabricante: $('#fabricanteDato').value, referencia: $('#referenciaDato').value,
      revisionDocumento: $('#revisionDocumentoDato').value, pagina: $('#paginaDato').value, seccion: $('#seccionDato').value,
      tabla: $('#tablaDato').value, celda: $('#celdaDato').value, nombreDato: $('#nombreDato').value,
      valor: $('#valorDato').value, unidad: $('#unidadDato').value, condiciones: $('#condicionesDato').value,
      origen: $('#origenDato').value, estadoFuente: $('#estadoFuenteDato').value,
      decisionProfesional: $('#decisionDato').value, justificacionDecision: $('#justificacionDecisionDato').value,
      responsableDecision: $('#responsableDecisionDato').value
    });
    $('#formDatoTecnico').reset(); await refrescarContenido();
    mensaje('Dato técnico guardado localmente. Las advertencias documentales no bloquean por sí solas su evaluación; la decisión corresponde al ingeniero.', 'ok');
  } catch (error) { mensaje(error.message, 'error'); }
});

$('#proyectoCroquis').addEventListener('change', () => refrescarContenido());
$('#proyectoExpediente').addEventListener('change', () => refrescarContenido());

$('#formCroquis').addEventListener('submit', async event => {
  event.preventDefault();
  const file = $('#archivoCroquis').files[0];
  if (!file) return mensaje('Selecciona una fotografía, imagen o PDF del croquis.', 'error');
  try {
    await almacen.guardarCroquis(espacioActivo, $('#proyectoCroquis').value, file, {
      titulo: $('#tituloCroquis').value, componenteId: $('#componenteCroquis').value,
      identificador: $('#identificadorCroquis').value, revision: $('#revisionCroquis').value,
      autor: $('#autorCroquis').value, procedencia: $('#procedenciaCroquis').value,
      referencias: $('#referenciasCroquis').value, observaciones: $('#observacionesCroquis').value,
      etiquetas: $('#etiquetasCroquis').value
    });
    $('#formCroquis').reset(); await refrescarContenido();
    mensaje('Croquis incorporado localmente. El original se conserva sin modificaciones.', 'ok');
  } catch (error) { mensaje(error.message, 'error'); }
});

$('#formDocumento').addEventListener('submit', async event => {
  event.preventDefault();
  const file = $('#archivo').files[0];
  if (!file) return mensaje('Selecciona primero un documento.', 'error');
  try {
    await almacen.guardarDocumento(espacioActivo, file, { proyectoId: $('#proyectoDocumento').value, fabricante: $('#fabricante').value, referencia: $('#referencia').value, categoria: $('#categoria').value });
    $('#formDocumento').reset();
    await refrescarContenido();
    mensaje('Documento guardado en el almacenamiento local. Está pendiente de validación técnica.', 'ok');
  } catch (error) { mensaje(error.message, 'error'); }
});

async function gestionarDescarga(event) {
  const button = event.target.closest('[data-descargar]');
  if (!button) return;
  try {
    const doc = await almacen.descargarDocumento(button.dataset.descargar);
    const url = URL.createObjectURL(doc.blob);
    const link = document.createElement('a');
    link.href = url; link.download = doc.nombre; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  } catch (error) { mensaje(error.message, 'error'); }
}
listaDocumentos.addEventListener('click', gestionarDescarga);
listaCroquis.addEventListener('click', gestionarDescarga);

$('#exportar').addEventListener('click', async () => {
  try {
    const copia = await almacen.exportarCopia(espacioActivo);
    const blob = new Blob([JSON.stringify(copia)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url; link.download = 'pilot-racks-copia-' + espacioActivo + '.json'; link.click();
    URL.revokeObjectURL(url);
    mensaje('Copia local exportada. Guárdala también en otro soporte seguro.', 'ok');
  } catch (error) { mensaje('No se pudo exportar la copia: ' + error.message, 'error'); }
});

$('#importar').addEventListener('change', async event => {
  const file = event.target.files[0];
  if (!file) return;
  try {
    const copia = JSON.parse(await file.text());
    if (copia.producto !== 'Pilot_racks' || copia.formato !== 'copia-local' || ![1, 2, 3, 4, 5, 6, 7, 8, 9].includes(copia.versionFormato) || !copia.espacio?.id || !Array.isArray(copia.proyectos) || !Array.isArray(copia.documentos) || !Array.isArray(copia.auditoria)) throw new Error('El archivo no tiene un formato de copia Pilot_racks válido.');
    copia.metodos ||= []; copia.componentes ||= []; copia.datosTecnicos ||= []; copia.registrosExpediente ||= []; copia.hallazgos ||= []; copia.modelosGeometricos ||= []; copia.validacionesTecnicas ||= []; copia.contextosInstalacion ||= [];
    if (![copia.proyectos, copia.documentos, copia.auditoria, copia.metodos, copia.componentes, copia.datosTecnicos, copia.registrosExpediente, copia.hallazgos, copia.modelosGeometricos, copia.validacionesTecnicas, copia.contextosInstalacion].every(lista => Array.isArray(lista) && lista.every(item => item.espacioId === copia.espacio.id))) throw new Error('La copia contiene registros asociados a otro espacio.');
    for (const modelo of copia.modelosGeometricos) {
      if (!modelo.id || !copia.proyectos.some(proyecto => proyecto.id === modelo.proyectoId) ||
          !Number.isFinite(modelo.profundidadMm) || modelo.profundidadMm <= 0 ||
          !Number.isFinite(modelo.alturaMm) || modelo.alturaMm <= 0 ||
          !Number.isFinite(modelo.posicionXMm) || modelo.posicionXMm < 0 ||
          !Number.isFinite(modelo.posicionYMm) || modelo.posicionYMm < 0 ||
          ![0,90,180,270].includes(modelo.orientacionGrados) ||
          !Number.isFinite(modelo.naveAnchoMm) || modelo.naveAnchoMm <= 0 ||
          !Number.isFinite(modelo.naveLongitudMm) || modelo.naveLongitudMm <= 0 ||
          !Array.isArray(modelo.vanos) || !modelo.vanos.length) {
        throw new Error('La copia contiene una geometría de estantería incompleta o inválida.');
      }
      for (const vano of modelo.vanos) if (!vano.id || !Number.isFinite(vano.anchuraMm) || vano.anchuraMm <= 0 ||
        !Array.isArray(vano.niveles) || vano.niveles.some(nivel => !nivel.id || !Number.isFinite(nivel.cotaMm) || nivel.cotaMm <= 0 || nivel.cotaMm >= modelo.alturaMm)) {
        throw new Error('La copia contiene vanos o niveles geométricos inválidos.');
      }
    }
    const tiposValidacion = ['DOCUMENTAL','ESTATICA','MONTAJE','COMPONENTES','CARGAS','USO'];
    const estadosValidacion = ['CONFORME','NO_CONFORME','PENDIENTE','NO_APLICABLE','SIN_EVIDENCIA'];
    for (const validacion of copia.validacionesTecnicas) {
      if (!validacion.id || !copia.proyectos.some(proyecto => proyecto.id === validacion.proyectoId) ||
          !tiposValidacion.includes(validacion.tipo) || !estadosValidacion.includes(validacion.estado) ||
          (validacion.estado === 'NO_APLICABLE' && !String(validacion.justificacion || '').trim()) ||
          (validacion.estado === 'CONFORME' && (!String(validacion.alcance || '').trim() || !String(validacion.criterios || '').trim() || !String(validacion.resultado || '').trim())) ||
          (validacion.estado === 'NO_CONFORME' && !String(validacion.resultado || '').trim())) {
        throw new Error('La copia contiene una validación técnica incompleta o inválida.');
      }
      if ((validacion.documentoIds || []).some(id => !copia.documentos.some(doc => doc.id === id))) throw new Error('Una validación referencia documentos que no están en la copia.');
    }
    for (const contexto of copia.contextosInstalacion) {
      if (!copia.proyectos.some(proyecto => proyecto.id === contexto.proyectoId) ||
          !contexto.fechaInstalacion || Number.isNaN(Date.parse(contexto.fechaInstalacion)) ||
          !contexto.fechaEvaluacion || Number.isNaN(Date.parse(contexto.fechaEvaluacion)) ||
          !['NUEVA','USADA'].includes(contexto.condicion) ||
          (contexto.informeIT?.documentoId && !copia.documentos.some(doc => doc.id === contexto.informeIT.documentoId && doc.categoria === 'INFORME_IT_EXTERNO'))) {
        throw new Error('La copia contiene un contexto de instalación inválido.');
      }
    }
    const idsProyectos = new Set(copia.proyectos.map(item => item.id));
    const idsDocumentos = new Set(copia.documentos.map(item => item.id));
    const idsComponentesCopia = new Set(copia.componentes.map(item => item.id));
    const croquisDelProyecto = copia.documentos.filter(item => item.categoria === 'CROQUIS');
    const idsCroquis = new Set(croquisDelProyecto.map(item => item.id));
    for (const hallazgo of copia.hallazgos) {
      validarHallazgo(hallazgo, {
        espacioId: copia.espacio.id,
        proyectoIds: idsProyectos,
        componenteIds: new Set(copia.componentes.filter(item => item.proyectoId === hallazgo.proyectoId).map(item => item.id)),
        croquisIds: new Set(croquisDelProyecto.filter(item => item.proyectoId === hallazgo.proyectoId).map(item => item.id))
      });
      if (hallazgo.componenteId && !idsComponentesCopia.has(hallazgo.componenteId)) throw new Error('Un hallazgo referencia un componente que no está en la copia.');
      if ((hallazgo.croquisIds || []).some(id => !idsCroquis.has(id))) throw new Error('Un hallazgo referencia un croquis que no está en la copia.');
    }
    for (const registro of copia.registrosExpediente) {
      validarRegistroExpediente(registro, { espacioId: copia.espacio.id, proyectoIds: idsProyectos, documentoIds: idsDocumentos });
      for (const documentoId of registro.documentoIds || []) {
        const documento = copia.documentos.find(item => item.id === documentoId);
        if (documento?.proyectoId && documento.proyectoId !== registro.proyectoId) throw new Error('Un registro del expediente referencia un documento de otro proyecto.');
      }
    }
    for (const documento of copia.documentos) if (documento.proyectoId && !idsProyectos.has(documento.proyectoId)) throw new Error('Un documento está vinculado a un proyecto que no existe en la copia.');
    for (const dato of copia.datosTecnicos) {
      const doc = dato.documentoId ? copia.documentos.find(item => item.id === dato.documentoId) : null;
      if (dato.documentoId && !doc) throw new Error('La copia contiene un dato técnico asociado a un documento que no está incluido.');
      validarDatoTecnico(dato, { espacioId: copia.espacio.id, proyectoIds: idsProyectos });
      // Una diferencia de hash se conserva como advertencia de trazabilidad; no invalida automáticamente el dato.
    }
    for (const metodo of copia.metodos) if (!metodo.id || !idsProyectos.has(metodo.proyectoId) || !metodo.nombre || metodo.ejecutable !== false || (metodo.documentoId && !idsDocumentos.has(metodo.documentoId))) throw new Error('La copia contiene un método incompleto o referencias inválidas.');
    for (const componente of copia.componentes) if (!componente.id || !idsProyectos.has(componente.proyectoId) || !componente.tipo || !componente.nombre || (componente.documentoId && !idsDocumentos.has(componente.documentoId))) throw new Error('La copia contiene un componente incompleto o referencias inválidas.');
    const idsComponentes = new Set(copia.componentes.map(item => item.id));
    for (const croquis of copia.documentos.filter(item => item.categoria === 'CROQUIS')) {
      validarCroquis(croquis, { espacioId: copia.espacio.id, proyectoIds: idsProyectos, componenteIds: idsComponentes });
      const componente = croquis.componenteId ? copia.componentes.find(item => item.id === croquis.componenteId) : null;
      if (componente && componente.proyectoId !== croquis.proyectoId) throw new Error('El croquis y su componente asociado pertenecen a proyectos distintos.');
    }
    if (copia.proyectos.some(item => item.espacioId !== copia.espacio.id) || copia.documentos.some(item => item.espacioId !== copia.espacio.id) || copia.auditoria.some(item => item.espacioId !== copia.espacio.id) || copia.hallazgos.some(item => item.espacioId !== copia.espacio.id)) throw new Error('La copia contiene registros asociados a otro espacio.');
    const documentos = await Promise.all(copia.documentos.map(async doc => {
      const binario = atob(doc.contenidoBase64 || '');
      const datos = new Uint8Array(binario.length);
      for (let i = 0; i < binario.length; i++) datos[i] = binario.charCodeAt(i);
      const digest = await crypto.subtle.digest('SHA-256', datos);
      const hash = [...new Uint8Array(digest)].map(value => value.toString(16).padStart(2, '0')).join('');
      if (hash !== String(doc.sha256 || '').toLowerCase()) throw new Error('SHA-256 incorrecto en el documento ' + (doc.nombre || doc.id));
      const { contenidoBase64, ...metadata } = doc;
      return { ...metadata, blob: new Blob([datos], { type: doc.tipoMime || 'application/octet-stream' }) };
    }));
    const db = indexedDB.open('pilot-racks-local', 7);
    db.onsuccess = () => {
      const tx = db.result.transaction(['espacios', 'proyectos', 'documentos', 'auditoria', 'metodos', 'componentes', 'datosTecnicos', 'registrosExpediente', 'hallazgos', 'modelosGeometricos', 'validacionesTecnicas', 'contextosInstalacion'], 'readwrite');
      tx.objectStore('espacios').put(copia.espacio);
      copia.proyectos.forEach(item => tx.objectStore('proyectos').put(item));
      documentos.forEach(item => tx.objectStore('documentos').put(item));
      copia.auditoria.forEach(item => tx.objectStore('auditoria').put(item));
      copia.metodos.forEach(item => tx.objectStore('metodos').put(item));
      copia.componentes.forEach(item => tx.objectStore('componentes').put(item));
      copia.datosTecnicos.forEach(item => tx.objectStore('datosTecnicos').put(item));
      copia.registrosExpediente.forEach(item => tx.objectStore('registrosExpediente').put(item));
      copia.hallazgos.forEach(item => tx.objectStore('hallazgos').put(item));
      copia.modelosGeometricos.forEach(item => tx.objectStore('modelosGeometricos').put(item));
      copia.validacionesTecnicas.forEach(item => tx.objectStore('validacionesTecnicas').put(item));
      copia.contextosInstalacion.forEach(item => tx.objectStore('contextosInstalacion').put(item));
      tx.oncomplete = async () => { db.result.close(); espacioActivo = copia.espacio.id; await refrescar(); mensaje('Copia importada localmente. Comprueba los documentos y sus huellas antes de utilizarlos.', 'ok'); };
      tx.onerror = () => mensaje('No se pudo importar la copia: ' + tx.error, 'error');
    };
    db.onerror = () => mensaje('No se pudo abrir el almacenamiento local para importar.', 'error');
  } catch (error) { mensaje('Copia no importada: ' + error.message, 'error'); }
  event.target.value = '';
});

(async () => {
  try {
    almacen = await iniciarAlmacenLocal();
    $('#estadoAlmacen').textContent = almacen.persistente ? 'Almacenamiento local persistente concedido por el navegador.' : 'Almacenamiento local del navegador activo. Exporta copias de seguridad periódicas.';
    await refrescar();
    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('./sw.js').catch(() => {});
  } catch (error) {
    mensaje('No se pudo iniciar Pilot_racks: ' + error.message, 'error');
  }
})();

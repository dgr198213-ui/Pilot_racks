import { iniciarAlmacenLocal } from './local/almacen-local.js';

const $ = selector => document.querySelector(selector);
const estado = $('#estado');
const espaciosSelect = $('#espacioActivo');
const listaProyectos = $('#proyectos');
const listaDocumentos = $('#documentos');
const listaComponentes = $('#componentes');
const listaMetodos = $('#metodos');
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
  const [proyectos, documentos, componentes, metodos] = await Promise.all([almacen.listarProyectos(espacioActivo), almacen.listarDocumentos(espacioActivo), almacen.listarComponentes(espacioActivo), almacen.listarMetodos(espacioActivo)]);
  for (const selector of ['#proyectoComponente', '#proyectoMetodo']) {
    const select = $(selector); const anterior = select.value; select.replaceChildren();
    for (const proyecto of proyectos) { const option = document.createElement('option'); option.value = proyecto.id; option.textContent = proyecto.nombre; select.append(option); }
    if (proyectos.some(p => p.id === anterior)) select.value = anterior;
  }
  for (const selector of ['#documentoComponente', '#documentoMetodo']) {
    const select = $(selector); const anterior = select.value; select.replaceChildren();
    const vacio = document.createElement('option'); vacio.value = ''; vacio.textContent = 'Sin documento asociado'; select.append(vacio);
    for (const doc of documentos) { const option = document.createElement('option'); option.value = doc.id; option.textContent = doc.nombre + ' · ' + doc.estadoValidacion; select.append(option); }
    if (documentos.some(d => d.id === anterior)) select.value = anterior;
  }
  listaComponentes.innerHTML = componentes.length ? componentes.map(c => `<article class="item"><strong>${escapar(c.nombre)}</strong><span>${escapar(c.tipo)} · ${escapar(c.estadoIdentificacion)}</span><small>${escapar(c.fabricante || 'Fabricante no indicado')} / ${escapar(c.referencia || 'Referencia no indicada')}</small><small>Proyecto: ${escapar(proyectos.find(p => p.id === c.proyectoId)?.nombre || 'No encontrado')} · Ubicación: ${escapar(c.ubicacion || 'No indicada')}</small><small>Documento: ${escapar(documentos.find(d => d.id === c.documentoId)?.nombre || 'No asociado')}</small></article>`).join('') : '<p class="vacio">Todavía no hay componentes registrados.</p>';
  listaMetodos.innerHTML = metodos.length ? metodos.map(m => `<article class="item"><strong>${escapar(m.nombre)}</strong><span>${escapar(m.disciplina)} · v${escapar(m.version)} · ${escapar(m.estado)}</span><small>Proyecto: ${escapar(proyectos.find(p => p.id === m.proyectoId)?.nombre || 'No encontrado')}</small><small>Documento: ${escapar(documentos.find(d => d.id === m.documentoId)?.nombre || 'No asociado')}</small><small>${escapar(m.objetivo || 'Sin objetivo descrito')}</small><small>Este método es descriptivo y no ejecutable.</small></article>`).join('') : '<p class="vacio">Todavía no hay métodos registrados.</p>';
  listaProyectos.innerHTML = proyectos.length ? proyectos.map(p => `<article class="item"><strong>${escapar(p.nombre)}</strong><span>${escapar(p.sistema)} · ${escapar(p.estado)}</span><small>Cliente: ${escapar(p.cliente || 'No indicado')}</small></article>`).join('') : '<p class="vacio">Todavía no hay proyectos.</p>';
  listaDocumentos.innerHTML = documentos.length ? documentos.map(d => `<article class="item"><strong>${escapar(d.nombre)}</strong><span>${escapar(d.categoria)} · ${bytes(d.tamanoBytes)} · ${escapar(d.estadoValidacion)}</span><small>${escapar(d.fabricante || 'Fabricante no indicado')} / ${escapar(d.referencia || 'Referencia no indicada')}</small><small>SHA-256: <code>${escapar(d.sha256)}</code></small><button class="secundario" data-descargar="${escapar(d.id)}">Descargar original</button></article>`).join('') : '<p class="vacio">Todavía no hay documentos.</p>';
}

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

$('#formDocumento').addEventListener('submit', async event => {
  event.preventDefault();
  const file = $('#archivo').files[0];
  if (!file) return mensaje('Selecciona primero un documento.', 'error');
  try {
    await almacen.guardarDocumento(espacioActivo, file, { fabricante: $('#fabricante').value, referencia: $('#referencia').value, categoria: $('#categoria').value });
    $('#formDocumento').reset();
    await refrescarContenido();
    mensaje('Documento guardado en el almacenamiento local. Está pendiente de validación técnica.', 'ok');
  } catch (error) { mensaje(error.message, 'error'); }
});

listaDocumentos.addEventListener('click', async event => {
  const button = event.target.closest('[data-descargar]');
  if (!button) return;
  try {
    const doc = await almacen.descargarDocumento(button.dataset.descargar);
    const url = URL.createObjectURL(doc.blob);
    const link = document.createElement('a');
    link.href = url; link.download = doc.nombre; link.click();
    URL.revokeObjectURL(url);
  } catch (error) { mensaje(error.message, 'error'); }
});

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
    if (copia.producto !== 'Pilot_racks' || copia.formato !== 'copia-local' || ![1, 2].includes(copia.versionFormato) || !copia.espacio?.id || !Array.isArray(copia.proyectos) || !Array.isArray(copia.documentos) || !Array.isArray(copia.auditoria)) throw new Error('El archivo no tiene un formato de copia Pilot_racks válido.');
    copia.metodos ||= []; copia.componentes ||= [];
    if (![copia.proyectos, copia.documentos, copia.auditoria, copia.metodos, copia.componentes].every(lista => Array.isArray(lista) && lista.every(item => item.espacioId === copia.espacio.id))) throw new Error('La copia contiene registros asociados a otro espacio.');
    const idsProyectos = new Set(copia.proyectos.map(item => item.id));
    const idsDocumentos = new Set(copia.documentos.map(item => item.id));
    for (const metodo of copia.metodos) if (!metodo.id || !idsProyectos.has(metodo.proyectoId) || !metodo.nombre || metodo.ejecutable !== false || (metodo.documentoId && !idsDocumentos.has(metodo.documentoId))) throw new Error('La copia contiene un método incompleto o referencias inválidas.');
    for (const componente of copia.componentes) if (!componente.id || !idsProyectos.has(componente.proyectoId) || !componente.tipo || !componente.nombre || (componente.documentoId && !idsDocumentos.has(componente.documentoId))) throw new Error('La copia contiene un componente incompleto o referencias inválidas.');
    if (copia.proyectos.some(item => item.espacioId !== copia.espacio.id) || copia.documentos.some(item => item.espacioId !== copia.espacio.id) || copia.auditoria.some(item => item.espacioId !== copia.espacio.id)) throw new Error('La copia contiene registros asociados a otro espacio.');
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
    const db = indexedDB.open('pilot-racks-local', 2);
    db.onsuccess = () => {
      const tx = db.result.transaction(['espacios', 'proyectos', 'documentos', 'auditoria', 'metodos', 'componentes'], 'readwrite');
      tx.objectStore('espacios').put(copia.espacio);
      copia.proyectos.forEach(item => tx.objectStore('proyectos').put(item));
      documentos.forEach(item => tx.objectStore('documentos').put(item));
      copia.auditoria.forEach(item => tx.objectStore('auditoria').put(item));
      copia.metodos.forEach(item => tx.objectStore('metodos').put(item));
      copia.componentes.forEach(item => tx.objectStore('componentes').put(item));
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

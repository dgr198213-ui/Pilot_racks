import { iniciarAlmacenLocal } from './local/almacen-local.js';

const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({
  '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
})[char]);

async function esperarEspacioActivo() {
  const selector = document.querySelector('#espacioActivo');
  if (selector?.value) return selector.value;
  return new Promise(resolve => {
    const observer = new MutationObserver(() => {
      if (selector?.value) { observer.disconnect(); resolve(selector.value); }
    });
    if (selector) observer.observe(selector, { childList: true, attributes: true });
  });
}

async function iniciarPanelHallazgos() {
  const croquisList = document.querySelector('#croquis');
  if (!croquisList || document.querySelector('#panelHallazgos')) return;
  const panel = document.createElement('section');
  panel.id = 'panelHallazgos';
  panel.className = 'panel';
  panel.innerHTML = `
    <h2>Hallazgos y acciones de inspección</h2>
    <p>Registra observaciones, daños y desviaciones. La clasificación es una declaración del profesional; la aplicación no clasifica daños automáticamente ni sustituye los criterios y mediciones aplicables.</p>
    <form id="formHallazgo" class="formulario">
      <label>Proyecto<select id="proyectoHallazgo" required></select></label>
      <label>Componente asociado (opcional)<select id="componenteHallazgo"><option value="">General del proyecto</option></select></label>
      <label>Croquis/fotografías relacionadas (selección múltiple)<select id="croquisHallazgo" multiple size="4"></select></label>
      <div class="rejilla">
        <label>Código / referencia<input id="codigoHallazgo" maxlength="80"></label>
        <label>Fecha de detección<input id="fechaHallazgo" type="date"></label>
      </div>
      <label>Título del hallazgo<input id="tituloHallazgo" required maxlength="180"></label>
      <label>Descripción y evidencia observada<textarea id="descripcionHallazgo" required rows="3" maxlength="4000"></textarea></label>
      <label>Ubicación precisa<input id="ubicacionHallazgo" maxlength="240" placeholder="Pasillo, alineación, módulo, nivel, eje..."></label>
      <div class="rejilla">
        <label>Clasificación declarada<select id="clasificacionHallazgo">
          <option value="PENDIENTE_EVALUACION">Pendiente de evaluación</option><option value="OBSERVACION">Observación</option>
          <option value="VERDE">Verde</option><option value="AMBAR">Ámbar</option><option value="ROJO">Rojo</option><option value="DESVIACION">Desviación</option>
        </select></label>
        <label>Estado<select id="estadoHallazgo"><option value="ABIERTO">Abierto</option><option value="EN_SEGUIMIENTO">En seguimiento</option><option value="CORREGIDO">Corregido</option><option value="CERRADO">Cerrado</option></select></label>
      </div>
      <label>Medidas inmediatas / aislamiento<textarea id="medidasHallazgo" rows="2" maxlength="2000"></textarea></label>
      <label>Acción correctora / recomendación<textarea id="accionHallazgo" rows="2" maxlength="2000"></textarea></label>
      <div class="rejilla">
        <label>Responsable de seguimiento<input id="responsableHallazgo" maxlength="160"></label>
        <label>Fecha límite / seguimiento<input id="fechaLimiteHallazgo" type="date"></label>
      </div>
      <label>Referencia técnica/normativa (opcional)<input id="referenciaHallazgo" maxlength="240"></label>
      <label>Decisión / criterio profesional<textarea id="decisionHallazgo" rows="2" maxlength="2000"></textarea></label>
      <label>Justificación / reservas<textarea id="justificacionHallazgo" rows="2" maxlength="2000"></textarea></label>
      <label>Descripción de cierre (obligatoria si se marca cerrado)<textarea id="cierreHallazgo" rows="2" maxlength="2000"></textarea></label>
      <button type="submit">Guardar hallazgo en el expediente local</button>
    </form>
    <h3>Hallazgos registrados</h3><div id="listaHallazgos" class="lista"></div>
  `;
  croquisList.closest('.panel').insertAdjacentElement('afterend', panel);
  const almacen = await iniciarAlmacenLocal();
  const $ = id => panel.querySelector('#' + id);
  const espacioInicial = await esperarEspacioActivo();
  const proyectos = await almacen.listarProyectos(espacioInicial);
  for (const proyecto of proyectos) $('proyectoHallazgo').add(new Option(proyecto.nombre, proyecto.id));
  $('fechaHallazgo').value = new Date().toISOString().slice(0,10);
  const cargarOpciones = async () => {
    const espacioId = document.querySelector('#espacioActivo')?.value;
    const proyectoId = $('proyectoHallazgo').value;
    if (!espacioId || !proyectoId) return;
    const [componentes, documentos] = await Promise.all([
      almacen.listarComponentes(espacioId), almacen.listarDocumentos(espacioId)
    ]);
    const componentePrevio = $('componenteHallazgo').value;
    $('componenteHallazgo').replaceChildren(new Option('General del proyecto', ''));
    componentes.filter(item => item.proyectoId === proyectoId).forEach(item => $('componenteHallazgo').add(new Option(item.nombre, item.id)));
    if (componentes.some(item => item.id === componentePrevio && item.proyectoId === proyectoId)) $('componenteHallazgo').value = componentePrevio;
    const seleccionados = new Set([...$('croquisHallazgo').selectedOptions].map(item => item.value));
    $('croquisHallazgo').replaceChildren();
    documentos.filter(item => item.categoria === 'CROQUIS' && item.proyectoId === proyectoId)
      .forEach(item => { const option = new Option(item.titulo || item.nombre, item.id); option.selected = seleccionados.has(item.id); $('croquisHallazgo').add(option); });
    const hallazgos = (await almacen.listarHallazgos(espacioId)).filter(item => item.proyectoId === proyectoId);
    $('listaHallazgos').innerHTML = hallazgos.length ? hallazgos.sort((a,b) => b.creado.localeCompare(a.creado)).map(item => {
      const componente = componentes.find(c => c.id === item.componenteId);
      const nombresCroquis = item.croquisIds.map(id => documentos.find(doc => doc.id === id)?.titulo || documentos.find(doc => doc.id === id)?.nombre || id).join(', ');
      return `<article class="item"><strong>${escape(item.codigo ? item.codigo + ' · ' : '')}${escape(item.titulo)}</strong>
        <span>${escape(item.clasificacion)} · ${escape(item.estado)} · ${escape(item.fechaDeteccion)}</span>
        <small>Ubicación: ${escape(item.ubicacion || 'No indicada')} · Componente: ${escape(componente?.nombre || 'General')}</small>
        <small>${escape(item.descripcion)}</small><small>Croquis relacionados: ${escape(nombresCroquis || 'Ninguno')}</small>
        <small>Medidas inmediatas: ${escape(item.medidasInmediatas || 'No indicadas')}</small>
        <small>Acción correctora: ${escape(item.accionCorrectora || 'No indicada')}</small>
        <small>Responsable: ${escape(item.responsable || 'No indicado')} · Fecha límite: ${escape(item.fechaLimite || 'No indicada')}</small>
        <small>Justificación profesional: ${escape(item.justificacion || 'No indicada')}</small></article>`;
    }).join('') : '<p class="vacio">No hay hallazgos registrados para este proyecto.</p>';
  };
  $('proyectoHallazgo').addEventListener('change', cargarOpciones);
  document.querySelector('#espacioActivo')?.addEventListener('change', async () => {
    const nuevos = await almacen.listarProyectos(document.querySelector('#espacioActivo').value);
    $('proyectoHallazgo').replaceChildren();
    nuevos.forEach(item => $('proyectoHallazgo').add(new Option(item.nombre, item.id)));
    await cargarOpciones();
  });
  await cargarOpciones();
  const listaProyectos = document.querySelector('#proyectos');
  if (listaProyectos) {
    const observer = new MutationObserver(async () => {
      const espacioId = document.querySelector('#espacioActivo')?.value;
      if (!espacioId) return;
      const seleccionado = $('proyectoHallazgo').value;
      const nuevos = await almacen.listarProyectos(espacioId);
      $('proyectoHallazgo').replaceChildren();
      nuevos.forEach(item => $('proyectoHallazgo').add(new Option(item.nombre, item.id)));
      if (nuevos.some(item => item.id === seleccionado)) $('proyectoHallazgo').value = seleccionado;
      await cargarOpciones();
    });
    observer.observe(listaProyectos, { childList: true, subtree: true });
  }
  $('formHallazgo').addEventListener('submit', async event => {
    event.preventDefault();
    try {
      const proyectoId = $('proyectoHallazgo').value;
      const croquisIds = [...$('croquisHallazgo').selectedOptions].map(item => item.value);
      await almacen.guardarHallazgo(document.querySelector('#espacioActivo').value, proyectoId, {
        componenteId: $('componenteHallazgo').value, croquisIds, codigo: $('codigoHallazgo').value,
        fechaDeteccion: $('fechaHallazgo').value, titulo: $('tituloHallazgo').value,
        descripcion: $('descripcionHallazgo').value, ubicacion: $('ubicacionHallazgo').value,
        clasificacion: $('clasificacionHallazgo').value, estado: $('estadoHallazgo').value,
        medidasInmediatas: $('medidasHallazgo').value, accionCorrectora: $('accionHallazgo').value,
        responsable: $('responsableHallazgo').value, fechaLimite: $('fechaLimiteHallazgo').value,
        referencia: $('referenciaHallazgo').value, decisionProfesional: $('decisionHallazgo').value,
        justificacion: $('justificacionHallazgo').value, cierre: $('cierreHallazgo').value,
        fechaCierre: $('estadoHallazgo').value === 'CERRADO' ? new Date().toISOString().slice(0,10) : ''
      });
      $('formHallazgo').reset();
      $('fechaHallazgo').value = new Date().toISOString().slice(0,10);
      await cargarOpciones();
      const estado = document.querySelector('#estado');
      if (estado) { estado.textContent = 'Hallazgo guardado localmente y vinculado al proyecto/evidencias seleccionados.'; estado.dataset.tipo = 'ok'; }
    } catch (error) {
      const estado = document.querySelector('#estado');
      if (estado) { estado.textContent = error.message; estado.dataset.tipo = 'error'; }
      else alert(error.message);
    }
  });
}
if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciarPanelHallazgos);
  else iniciarPanelHallazgos();
}

import { iniciarAlmacenLocal } from './local/almacen-local.js';
import { renderizarInformeHtml } from '../certificacion/informe-html.mjs';
import { PLANTILLAS_EXPEDIENTE } from '../certificacion/expediente.mjs';

async function blobDataUrl(blob) {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return `data:${blob.type || 'application/octet-stream'};base64,${btoa(binary)}`;
}

async function esperarEspacioInforme() {
  const selector = document.querySelector('#espacioActivo');
  if (selector?.value) return selector.value;
  return new Promise(resolve => {
    const observer = new MutationObserver(() => {
      if (selector?.value) { observer.disconnect(); resolve(selector.value); }
    });
    if (selector) observer.observe(selector, { childList: true, attributes: true });
  });
}

async function iniciarPanelInformes() {
  const lista = document.querySelector('#registrosExpediente');
  if (!lista || document.querySelector('#panelGenerarInforme')) return;
  const panel = document.createElement('div');
  panel.id = 'panelGenerarInforme';
  panel.className = 'item';
  panel.innerHTML = '<strong>Generar informe imprimible</strong><p>Selecciona un registro guardado. Se abrirá una vista preparada para imprimir o guardar como PDF; los originales no se modifican.</p><label>Registro<select id="registroParaInforme"><option value="">Selecciona un registro</option></select></label><button id="generarInforme" type="button">Preparar informe / PDF</button><p class="nota">La salida refleja los datos registrados y no incorpora firma electrónica ni declara conformidad.</p>';
  lista.parentElement.append(panel);
  const almacen = await iniciarAlmacenLocal();
  const select = panel.querySelector('#registroParaInforme');
  await esperarEspacioInforme();
  const cargar = async () => {
    const espacioId = document.querySelector('#espacioActivo')?.value;
    if (!espacioId) return;
    const registros = await almacen.listarRegistrosExpediente(espacioId);
    select.replaceChildren(new Option('Selecciona un registro', ''));
    for (const registro of registros.sort((a,b) => b.creado.localeCompare(a.creado))) {
      const plantilla = PLANTILLAS_EXPEDIENTE.find(item => item.id === registro.tipo);
      select.add(new Option(`${plantilla?.nombre || registro.tipo} · ${registro.estado} · ${registro.creado.slice(0,10)}`, registro.id));
    }
  };
  document.querySelector('#espacioActivo')?.addEventListener('change', cargar);
  lista.addEventListener('click', cargar);
  const observer = new MutationObserver(cargar);
  observer.observe(lista, { childList: true, subtree: true });
  await cargar();
  panel.querySelector('#generarInforme').addEventListener('click', async () => {
    const popup = window.open('', '_blank');
    if (!popup) { alert('El navegador ha bloqueado la ventana. Permite ventanas emergentes para generar el informe.'); return; }
    try {
      const espacioId = document.querySelector('#espacioActivo')?.value;
      const registroId = select.value;
      if (!registroId) throw new Error('Selecciona un registro de expediente.');
      const [espacios, proyectos, registros, documentos, componentes, hallazgos] = await Promise.all([
        almacen.listarEspacios(), almacen.listarProyectos(espacioId), almacen.listarRegistrosExpediente(espacioId),
        almacen.listarDocumentos(espacioId), almacen.listarComponentes(espacioId), almacen.listarHallazgos(espacioId)
      ]);
      const registro = registros.find(item => item.id === registroId);
      const proyecto = proyectos.find(item => item.id === registro?.proyectoId);
      if (!registro || !proyecto) throw new Error('No se encuentra el registro o su proyecto.');
      const croquis = documentos.filter(item => item.categoria === 'CROQUIS' && item.proyectoId === proyecto.id);
      const imagenes = {};
      for (const item of croquis.filter(item => ['JPG','JPEG','PNG','WEBP'].includes(item.tipoAdjunto))) {
        const original = await almacen.descargarDocumento(item.id);
        imagenes[item.id] = await blobDataUrl(original.blob);
      }
      const html = renderizarInformeHtml({
        espacio: espacios.find(item => item.id === espacioId), proyecto, registro, documentos, componentes,
        croquis, hallazgos, imagenes
      });
      popup.document.open(); popup.document.write(html); popup.document.close();
    } catch (error) { popup.close(); alert('No se pudo generar el informe: ' + error.message); }
  });
  document.querySelector('#exportar')?.addEventListener('click', cargar);
}
if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciarPanelInformes);
  else iniciarPanelInformes();
}

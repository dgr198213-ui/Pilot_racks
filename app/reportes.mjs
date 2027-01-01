import { iniciarAlmacenLocal } from './local/almacen-local.js';
import { renderizarInformeConsolidadoHtml } from '../certificacion/informe-consolidado-html.mjs';
import { determinarExigenciaIT } from '../certificacion/validaciones-consolidadas.mjs';

async function iniciarPanelInformeConsolidado() {
  const host = document.querySelector('#panelTrabajo');
  if (!host || document.querySelector('#panelInformeConsolidado')) return;
  const panel = document.createElement('section');
  panel.id = 'panelInformeConsolidado';
  panel.className = 'panel';
  panel.innerHTML = `
    <h3>Informe técnico y certificado conjunto</h3>
    <p>Genera un único documento con las seis validaciones, documentación, componentes, planos de cada estantería y propuesta de certificado para revisión y firma profesional.</p>
    <button id="generarInformeConsolidado" type="button">Generar informe consolidado / PDF</button>
    <p class="nota">El documento se genera en el navegador. Si faltan validaciones o existen bloqueos, se indicará expresamente que no procede un certificado favorable.</p>
  `;
  host.append(panel);
  const almacen = await iniciarAlmacenLocal();
  panel.querySelector('#generarInformeConsolidado').addEventListener('click', async () => {
    const popup = window.open('', '_blank');
    if (!popup) { alert('El navegador ha bloqueado la ventana. Permite ventanas emergentes para generar el informe.'); return; }
    try {
      const espacioId = document.querySelector('#espacioActivo')?.value;
      const proyectoId = document.querySelector('#proyectoExpediente')?.value;
      if (!espacioId || !proyectoId) throw new Error('Selecciona un proyecto del expediente.');
      const [espacios, proyectos, modelos, validaciones, documentos, componentes, contextos] = await Promise.all([
        almacen.listarEspacios(), almacen.listarProyectos(espacioId),
        almacen.listarModelosGeometricos(espacioId), almacen.listarValidacionesTecnicas(espacioId),
        almacen.listarDocumentos(espacioId), almacen.listarComponentes(espacioId),
        almacen.listarContextosInstalacion(espacioId)
      ]);
      const espacio = espacios.find(item => item.id === espacioId);
      const proyecto = proyectos.find(item => item.id === proyectoId);
      if (!espacio || !proyecto) throw new Error('No se encuentra el espacio o proyecto seleccionado.');
      const contexto = contextos.find(item => item.proyectoId === proyectoId);
      const contextoIT = contexto ? { ...determinarExigenciaIT(contexto), informeIT: contexto.informeIT } : null;
      const html = renderizarInformeConsolidadoHtml({
        espacio, proyecto, modelos: modelos.filter(item => item.proyectoId === proyectoId),
        validaciones: validaciones.filter(item => item.proyectoId === proyectoId),
        documentos: documentos.filter(item => !item.proyectoId || item.proyectoId === proyectoId),
        componentes: componentes.filter(item => item.proyectoId === proyectoId), contextoIT
      });
      popup.document.open(); popup.document.write(html); popup.document.close();
    } catch (error) {
      popup.close();
      alert('No se pudo generar el informe consolidado: ' + error.message);
    }
  });
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciarPanelInformeConsolidado);
  else iniciarPanelInformeConsolidado();
}

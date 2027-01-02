import { evaluarCertificado } from '../certificacion/certificado.mjs';
import { iniciarAlmacenLocal } from './local/almacen-local.js';
import { parsearDetalleVanos, parsearElementosNave, generarPlanosEstanteria, generarPlanoGeneralInstalacion } from '../certificacion/planos-estanteria.mjs';
import { consolidarValidaciones, determinarExigenciaIT, TIPOS_VALIDACION } from '../certificacion/validaciones-consolidadas.mjs';

const $ = selector => document.querySelector(selector);
let almacen;
let espacioId;
let proyectoId;

const escapar = value => String(value ?? '').replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[char]);

function parsearListaNumerica(value, etiqueta) {
  const values = String(value || '').split(',').map(item => Number(item.trim()));
  if (!values.length || values.some(value => !Number.isFinite(value) || value <= 0)) {
    throw new Error(`Introduce ${etiqueta} como números positivos separados por comas (mm).`);
  }
  return values;
}

function descargarSvg(nombre, svg) {
  const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = nombre; a.click();
  URL.revokeObjectURL(url);
}

function estadoConsolidado(validaciones) {
  const latest = new Map();
  for (const item of validaciones.sort((a,b) => a.creado.localeCompare(b.creado))) latest.set(item.tipo, item);
  const resumen = consolidarValidaciones([...latest.values()].map(item => ({
    tipo: item.tipo, estado: item.estado, justificacion: item.justificacion
  })));
  return resumen;
}

function crearInterfaz() {
  const host = $('#panelTrabajo');
  if (!host || $('#panelValidacionIntegral')) return;
  const section = document.createElement('section');
  section.id = 'panelValidacionIntegral';
  section.className = 'panel';
  section.innerHTML = `
    <h2>Expediente único · Geometría, planos y validaciones</h2>
    <p>Define la geometría de cada estantería para generar sus tres vistas. Registra las seis validaciones dentro del mismo proyecto. Todos los datos permanecen en IndexedDB local.</p>
    <h3>Ingeniero que firma</h3>
    <form id="formIngeniero" class="formulario">
      <label>Nombre y apellidos<input id="ingNombre" maxlength="160" required></label>
      <label>Titulación<input id="ingTitulacion" maxlength="160" required></label>
      <label>N.º de colegiado<input id="ingColegiado" maxlength="60"></label>
      <label>Entidad o empresa<input id="ingEntidad" maxlength="160"></label>
      <button type="submit">Guardar datos del ingeniero</button>
    </form>
    <h3>Datos de antigüedad y condición de la instalación</h3>
    <form id="formAntiguedad" class="formulario">
      <div class="rejilla">
        <label>Fecha de instalación <input id="fechaInstalacion" type="date" required></label>
        <label>Fecha de evaluación <input id="fechaEvaluacion" type="date" required></label>
      </div>
      <label>Condición de la instalación
        <select id="condicionInstalacion"><option value="NUEVA">Nueva</option><option value="USADA">Usada</option></select>
      </label>
      <button type="submit">Comprobar requisito documental de IT</button>
    </form>
    <label>Informe IT externo aportado<select id="informeITDocumento"><option value="">No aportado / no seleccionado</option></select></label>
    <label>Identificación del informe IT<input id="informeITIdentificacion" maxlength="180"></label>
    <label>Fecha del informe IT<input id="informeITFecha" type="date"></label>
    <label>Alcance del informe IT<textarea id="informeITAlcance" rows="2" maxlength="1200"></textarea></label>
    <div id="resultadoIT" class="nota">La IT no se realiza ni se gestiona desde Pilot_racks. Solo se comprueba su exigencia documental.</div>
    <h3>Geometría de cada estantería</h3>
    <form id="formGeometria" class="formulario">
      <div class="rejilla">
        <label>Identificador de estantería/alineación<input id="rackIdentificador" required maxlength="60" placeholder="R-01"></label>
        <label>Nombre descriptivo<input id="rackNombre" required maxlength="120" placeholder="Alineación A"></label>
      </div>
      <div class="rejilla">
        <label>Profundidad total (mm)<input id="rackProfundidad" type="number" min="1" step="1" required value="1100"></label>
        <label>Altura total (mm)<input id="rackAltura" type="number" min="1" step="1" required value="6000"></label>
      </div>
      <div class="rejilla">
        <label>Posición X desde origen (mm)<input id="rackX" type="number" min="0" step="1" required value="0"></label>
        <label>Posición Y desde origen (mm)<input id="rackY" type="number" min="0" step="1" required value="0"></label>
      </div>
      <div class="rejilla">
        <label>Orientación en planta<select id="rackOrientacion"><option value="0">0°</option><option value="90">90°</option><option value="180">180°</option><option value="270">270°</option></select></label>
        <label>Anchura interior de nave (mm)<input id="naveAncho" type="number" min="1" step="1" required value="30000"></label>
      </div>
      <label>Longitud interior de nave (mm)<input id="naveLongitud" type="number" min="1" step="1" required value="50000"></label>
      <div class="rejilla">
        <label>Fondo<select id="rackFondos"><option value="1">Simple</option><option value="2">Doble</option></select></label>
        <label>Separación entre fondos (mm, solo doble; incluida en la profundidad total)<input id="rackSeparacion" type="number" min="0" step="1" value="0"></label>
      </div>
      <label>Anchura de cada vano (mm), separada por comas<input id="rackVanos" required value="2700,2700" placeholder="2700,2700,2700"></label>
      <label>Cotas de niveles (mm), separadas por comas<input id="rackNiveles" required value="500,3000,5500" placeholder="500,3000,5500"></label>
      <label>Vanos distintos (opcional): una línea por vano, «anchura: cotas». Si lo rellenas, sustituye a los dos campos anteriores.<textarea id="rackDetalleVanos" rows="4" placeholder="2700: 1500, 3000, 4500&#10;1800: 1750, 3500"></textarea></label>
      <button type="submit">Guardar geometría y generar planta, alzado y perfil</button>
    </form>
    <form id="formElementos" class="formulario">
      <label>Elementos de la nave: una línea por elemento, «tipo: x, y, ancho, fondo» en mm. Tipos: pilar, puerta, pasillo, libre.<textarea id="elementosNave" rows="4" placeholder="pilar: 10000, 5000, 400, 400&#10;pasillo: 0, 2500, 20000, 3000"></textarea></label>
      <button type="submit">Guardar elementos de la nave</button>
    </form>
    <h4>Plano general de planta</h4><div id="planoGeneral" class="vista-plano"></div><button id="descargarPlanoGeneral" class="secundario" type="button">Descargar planta general SVG</button><div id="listaPlanos" class="lista"></div>
    <h3>Validaciones del expediente</h3>
    <form id="formValidacionTecnica" class="formulario">
      <label>Bloque de validación
        <select id="tipoValidacion">
          <option value="DOCUMENTAL">Validación documental</option>
          <option value="ESTATICA">Validación estática / estructural</option>
          <option value="MONTAJE">Validación de montaje</option>
          <option value="COMPONENTES">Validación de componentes</option>
          <option value="CARGAS">Validación de cargas</option>
          <option value="USO">Validación global para uso</option>
        </select>
      </label>
      <label>Estado
        <select id="estadoValidacion">
          <option value="PENDIENTE">Pendiente</option>
          <option value="CONFORME">Conforme</option>
          <option value="NO_CONFORME">No conforme</option>
          <option value="SIN_EVIDENCIA">Sin evidencia</option>
          <option value="NO_APLICABLE">No aplicable (requiere justificación)</option>
        </select>
      </label>
      <label>Alcance de la comprobación<textarea id="alcanceValidacion" rows="2" maxlength="2000"></textarea></label>
      <label>Criterios / referencia normativa exacta<textarea id="criteriosValidacion" rows="2" maxlength="2000" placeholder="Norma, edición, cláusula, figura o tabla"></textarea></label>
      <label>Norma aplicada (código, edición y apartado)<input id="normaValidacion" maxlength="300"></label>
      <label>Resultado de la comprobación<textarea id="resultadoValidacion" rows="3" maxlength="4000"></textarea></label>
      <label>Justificación (por qué cumple o no aplica)<textarea id="justificacionValidacion" rows="3" maxlength="4000"></textarea></label>
      <label>Limitaciones, reservas y exclusiones<textarea id="limitacionesValidacion" rows="2" maxlength="2000"></textarea></label>
      <label>Responsable declarado<input id="responsableValidacion" maxlength="160"></label>
      <label>Evidencias documentales asociadas<select id="documentosValidacion" multiple size="4"></select></label>
      <button type="submit">Guardar revisión de esta validación</button>
    </form>
    <div id="resumenValidaciones" class="lista"></div>
    <p class="nota">Con todo completo, el informe sale como certificado para firmar. Guárdalo como PDF y fírmalo a mano o con tu certificado digital (por ejemplo, con AutoFirma). El contenido técnico es responsabilidad de quien firma.</p>
  `;
  host.prepend(section);

  $('#formGeometria').addEventListener('submit', async event => {
    event.preventDefault();
    try {
      if (!proyectoId) throw new Error('Crea o selecciona primero un proyecto.');
      const anchuras = parsearListaNumerica($('#rackVanos').value, 'las anchuras de vanos');
      const cotas = parsearListaNumerica($('#rackNiveles').value, 'las cotas de niveles');
      const detalle = parsearDetalleVanos($('#rackDetalleVanos').value);
      const vanos = detalle.length ? detalle : anchuras.map((anchuraMm, index) => ({
        id: 'V' + String(index + 1).padStart(2, '0'), anchuraMm,
        niveles: cotas.map((cotaMm, nivelIndex) => ({ id: 'N' + String(nivelIndex + 1).padStart(2, '0'), cotaMm }))
      }));
      const rack = await almacen.guardarModeloGeometrico(espacioId, proyectoId, {
        identificador: $('#rackIdentificador').value, nombre: $('#rackNombre').value,
        fondos: $('#rackFondos').value, separacionFondosMm: $('#rackSeparacion').value,
        profundidadMm: $('#rackProfundidad').value, alturaMm: $('#rackAltura').value, vanos,
        posicionXMm: $('#rackX').value, posicionYMm: $('#rackY').value,
        orientacionGrados: $('#rackOrientacion').value,
        naveAnchoMm: $('#naveAncho').value, naveLongitudMm: $('#naveLongitud').value
      });
      const planos = generarPlanosEstanteria({ ...rack, id: rack.identificador });
      mostrarPlanos(rack, planos);
      await cargarDatos();
      $('#formGeometria').reset();
      $('#rackProfundidad').value = '1100'; $('#rackAltura').value = '6000';
      $('#rackVanos').value = '2700,2700'; $('#rackNiveles').value = '500,3000,5500';
      document.querySelector('#estado').textContent = 'Geometría guardada localmente. Revisa las tres vistas y sus cotas.';
    } catch (error) { document.querySelector('#estado').textContent = error.message; }
  });

  $('#formIngeniero').addEventListener('submit', async event => {
    event.preventDefault();
    try {
      if (!proyectoId) throw new Error('Crea o selecciona primero un proyecto.');
      await almacen.guardarIngeniero(espacioId, proyectoId, {
        nombre: $('#ingNombre').value, titulacion: $('#ingTitulacion').value,
        colegiado: $('#ingColegiado').value, entidad: $('#ingEntidad').value
      });
      await cargarDatos();
      document.querySelector('#estado').textContent = 'Datos del ingeniero guardados.';
    } catch (error) { document.querySelector('#estado').textContent = error.message; }
  });

  $('#formElementos').addEventListener('submit', async event => {
    event.preventDefault();
    try {
      if (!proyectoId) throw new Error('Crea o selecciona primero un proyecto.');
      await almacen.guardarElementosNave(espacioId, proyectoId, parsearElementosNave($('#elementosNave').value));
      await cargarDatos();
      document.querySelector('#estado').textContent = 'Elementos de la nave guardados localmente.';
    } catch (error) { document.querySelector('#estado').textContent = error.message; }
  });

  $('#formValidacionTecnica').addEventListener('submit', async event => {
    event.preventDefault();
    try {
      if (!proyectoId) throw new Error('Crea o selecciona primero un proyecto.');
      await almacen.guardarValidacionTecnica(espacioId, proyectoId, {
        tipo: $('#tipoValidacion').value, estado: $('#estadoValidacion').value,
        alcance: $('#alcanceValidacion').value, criterios: $('#criteriosValidacion').value,
        resultado: $('#resultadoValidacion').value, limitaciones: $('#limitacionesValidacion').value,
        responsable: $('#responsableValidacion').value,
        documentoIds: [...$('#documentosValidacion').selectedOptions].map(option => option.value),
        norma: $('#normaValidacion').value,
        justificacion: $('#justificacionValidacion').value
      });
      await cargarDatos();
      document.querySelector('#estado').textContent = 'Validación guardada en el expediente local. La revisión profesional sigue siendo necesaria.';
    } catch (error) { document.querySelector('#estado').textContent = error.message; }
  });

  $('#formAntiguedad').addEventListener('submit', async event => {
    event.preventDefault();
    try {
      const contexto = { fechaInstalacion: $('#fechaInstalacion').value, fechaEvaluacion: $('#fechaEvaluacion').value, condicion: $('#condicionInstalacion').value, informeIT: { documentoId: $('#informeITDocumento').value, identificacion: $('#informeITIdentificacion').value, fecha: $('#informeITFecha').value, alcance: $('#informeITAlcance').value } };
      const exigencia = determinarExigenciaIT(contexto);
      if (!proyectoId) throw new Error('Selecciona un proyecto.');
      await almacen.guardarContextoInstalacion(espacioId, proyectoId, contexto);
      $('#resultadoIT').textContent = exigencia.exigible
        ? 'IT DOCUMENTAL EXIGIBLE. Aporta el informe externo ya realizado; Pilot_racks solo examinará su identificación, fecha, alcance y correspondencia. ' + exigencia.motivo
        : 'IT NO EXIGIBLE POR ANTIGÜEDAD para una instalación nueva de hasta un año. ' + exigencia.motivo;
      $('#resultadoIT').dataset.exigible = String(exigencia.exigible);
    } catch (error) { $('#resultadoIT').textContent = error.message; }
  });
}

function mostrarPlanos(rack, planos) {
  const target = $('#listaPlanos');
  const html = planos.map(plano => `
    <article class="item">
      <strong>${escapar(rack.identificador)} · Vista ${escapar(plano.vista)}</strong>
      <small>Dimensiones de referencia: ${escapar(JSON.stringify(plano.dimensiones))}</small>
      <div class="vista-plano">${plano.svg}</div>
      <button class="secundario" type="button" data-plano="${escapar(plano.vista)}">Descargar SVG ${escapar(plano.vista)}</button>
    </article>`).join('');
  const container = document.createElement('div');
  container.innerHTML = html;
  container.querySelectorAll('[data-plano]').forEach(button => {
    button.addEventListener('click', () => {
      const plano = planos.find(item => item.vista === button.dataset.plano);
      if (plano) descargarSvg(`${rack.identificador}-${plano.vista.toLowerCase()}.svg`, plano.svg);
    });
  });
  if (target.dataset.append === 'true') target.append(...container.childNodes);
  else target.replaceChildren(...container.childNodes);
}

function mostrarPlanoGeneral(modelos, elementos = []) {
  const target = $('#planoGeneral');
  const button = $('#descargarPlanoGeneral');
  if (!target || !button) return;
  if (!modelos.length) {
    target.textContent = 'Añade estanterías con coordenadas y dimensiones de nave para generar la planta general.';
    button.disabled = true;
    return;
  }
  try {
    const plano = generarPlanoGeneralInstalacion(modelos, elementos);
    target.innerHTML = plano.svg;
    button.disabled = false;
    for (const conflicto of plano.conflictos) {
      const aviso = document.createElement('p');
      aviso.textContent = 'Interferencia: ' + conflicto;
      target.append(aviso);
    }
    button.onclick = () => descargarSvg('planta-general-instalacion.svg', plano.svg);
  } catch (error) {
    target.textContent = 'No se puede generar la planta general: ' + error.message;
    button.disabled = true;
  }
}

async function cargarDatos() {
  if (!almacen || !espacioId || !proyectoId) return;
  const [modelos, validaciones, documentos, contextos] = await Promise.all([
    almacen.listarModelosGeometricos(espacioId), almacen.listarValidacionesTecnicas(espacioId),
    almacen.listarDocumentos(espacioId), almacen.listarContextosInstalacion(espacioId)
  ]);
  const contexto = contextos.find(item => item.proyectoId === proyectoId);
  if (contexto) {
    $('#fechaInstalacion').value = contexto.fechaInstalacion;
    $('#fechaEvaluacion').value = contexto.fechaEvaluacion;
    $('#condicionInstalacion').value = contexto.condicion;
    const it = determinarExigenciaIT(contexto);
    $('#resultadoIT').textContent = it.exigible
      ? 'IT DOCUMENTAL EXIGIBLE. Aporta el informe externo ya realizado; Pilot_racks solo examinará su identificación, fecha, alcance y correspondencia. ' + it.motivo
      : 'IT NO EXIGIBLE POR ANTIGÜEDAD para una instalación nueva de hasta un año. ' + it.motivo;
  }
  const itSelect = $('#informeITDocumento');
  const previousIT = itSelect.value;
  itSelect.replaceChildren(new Option('No aportado / no seleccionado', ''));
  for (const doc of documentos.filter(item => item.categoria === 'INFORME_IT_EXTERNO' && (!item.proyectoId || item.proyectoId === proyectoId))) {
    itSelect.add(new Option(doc.nombre, doc.id));
  }
  if ([...itSelect.options].some(option => option.value === previousIT)) itSelect.value = previousIT;
  if (contexto?.informeIT) {
    itSelect.value = contexto.informeIT.documentoId || '';
    $('#informeITIdentificacion').value = contexto.informeIT.identificacion || '';
    $('#informeITFecha').value = contexto.informeIT.fecha || '';
    $('#informeITAlcance').value = contexto.informeIT.alcance || '';
  }
  const selectorDocs = $('#documentosValidacion');
  if (selectorDocs) {
    const selectedDocs = new Set([...selectorDocs.selectedOptions].map(option => option.value));
    selectorDocs.replaceChildren();
    for (const doc of documentos.filter(item => !item.proyectoId || item.proyectoId === proyectoId)) {
      const option = new Option(`${doc.nombre} · ${doc.categoria}`, doc.id);
      option.selected = selectedDocs.has(doc.id);
      selectorDocs.add(option);
    }
  }
  const delProyecto = modelos.filter(item => item.proyectoId === proyectoId);
  const proyecto = await almacen.obtenerProyecto(proyectoId);
  const elementos = proyecto?.elementosNave || [];
  $('#elementosNave').value = elementos.map(e => `${e.tipo}: ${e.x}, ${e.y}, ${e.ancho}, ${e.fondo}`).join('\n');
  mostrarPlanoGeneral(delProyecto, elementos);
  const target = $('#listaPlanos');
  if (target) {
    target.replaceChildren();
    for (const rack of delProyecto) {
      const planos = generarPlanosEstanteria({ ...rack, id: rack.identificador });
      target.dataset.append = target.children.length ? 'true' : 'false';
      mostrarPlanos(rack, planos);
    }
    delete target.dataset.append;
  }
  const registros = validaciones.filter(item => item.proyectoId === proyectoId);
  const latest = new Map();
  for (const item of registros.sort((a,b) => a.creado.localeCompare(b.creado))) latest.set(item.tipo, item);
  const certificacion = evaluarCertificado({
    proyecto: proyecto || {}, validaciones: registros, modelos: delProyecto, documentos,
    contextoIT: contexto ? { ...determinarExigenciaIT(contexto), informeIT: contexto.informeIT } : null
  });
  for (const [campo, selector] of [['nombre','#ingNombre'],['titulacion','#ingTitulacion'],['colegiado','#ingColegiado'],['entidad','#ingEntidad']]) {
    $(selector).value = proyecto?.ingeniero?.[campo] || '';
  }
  const resumen = estadoConsolidado(registros);
  const labels = {
    DOCUMENTAL:'Documental', ESTATICA:'Estática / estructural', MONTAJE:'Montaje',
    COMPONENTES:'Componentes', CARGAS:'Cargas', USO:'Validación global para uso'
  };
  $('#resumenValidaciones').innerHTML = `
    <article class="item"><strong>Resultado conjunto: ${escapar(resumen.estado)}</strong>
      <span>Validaciones registradas: ${latest.size}/${TIPOS_VALIDACION.length}</span>
      <small>${escapar(resumen.motivo)}</small>
      <small>Pendientes de crear: ${escapar(resumen.faltantes.join(', ') || 'Ninguna')}</small>
      <small>Para certificar: ${escapar(certificacion.emitible ? 'Completo. Genera el informe y fírmalo.' : certificacion.motivos.join(' '))}</small>
    </article>
    ${[...latest.values()].map(item => `<article class="item"><strong>${escapar(labels[item.tipo] || item.tipo)}</strong><span>${escapar(item.estado)} · Rev. ${escapar(item.revision)}</span><small>${escapar(item.resultado || 'Sin resultado detallado')}</small><small>Alcance: ${escapar(item.alcance || 'No indicado')} · Criterios: ${escapar(item.criterios || 'No indicados')}</small></article>`).join('')}
  `;
}

async function iniciar() {
  if (!$('#panelTrabajo')) return;
  almacen = await iniciarAlmacenLocal();
  crearInterfaz();
  const proyectoSelect = $('#proyectoExpediente');
  const espacioSelect = $('#espacioActivo');
  const actualizar = async () => {
    espacioId = espacioSelect?.value || null;
    proyectoId = proyectoSelect?.value || null;
    await cargarDatos();
  };
  proyectoSelect?.addEventListener('change', actualizar);
  espacioSelect?.addEventListener('change', actualizar);
  const observer = new MutationObserver(actualizar);
  observer.observe(proyectoSelect, { childList: true });
  observer.observe(espacioSelect, { childList: true });
  await new Promise(resolve => {
    if (proyectoSelect?.options.length) resolve();
    else observer.observe(proyectoSelect, { childList: true });
  });
  await actualizar();
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
  else iniciar();
}

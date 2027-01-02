import assert from 'node:assert/strict';
import { renderizarInformeConsolidadoHtml } from '../certificacion/informe-consolidado-html.mjs';
import { TIPOS_VALIDACION } from '../certificacion/validaciones-consolidadas.mjs';

const espacio = { id:'ESP-1', nombre:'Oficina Técnica', profesional:'Ingeniero responsable' };
const proyecto = { id:'PRO-1', nombre:'Almacén A', cliente:'Cliente', sistema:'Convencional' };
const validaciones = TIPOS_VALIDACION.map(tipo => ({
  id:'V-' + tipo, tipo, estado:'CONFORME', justificacion:'Comprobación documentada',
  alcance:'Alineación A', criterios:'UNE aplicable, edición verificada',
  resultado:'Resultado revisado', limitaciones:'Sin reservas declaradas',
  creado:'2027-01-01T10:00:00.000Z'
}));
const modelos = [{ id:'M-1', proyectoId:'PRO-1', identificador:'R-01', nombre:'Alineación A',
  profundidadMm:1100, alturaMm:6000, posicionXMm:1000, posicionYMm:1000, orientacionGrados:0, naveAnchoMm:30000, naveLongitudMm:50000, vanos:[{id:'V-01',anchuraMm:2700,niveles:[{id:'N-01',cotaMm:500},{id:'N-02',cotaMm:3000}]}] }];
const documentos = [{id:'D-1',nombre:'Plano base.pdf',categoria:'PLANO',sha256:'a'.repeat(64),estadoValidacion:'PENDIENTE_VALIDACION'}];
const componentes = [{id:'C-1',proyectoId:'PRO-1',nombre:'Bastidor A',tipo:'bastidor',fabricante:'Fabricante',referencia:'REF-01',ubicacion:'R-01'}];

const html = renderizarInformeConsolidadoHtml({
  espacio, proyecto, modelos, validaciones, documentos, componentes,
  contextoIT:{exigible:false}
});
assert.match(html,/Informe técnico consolidado de validación/);
assert.match(html,/Validación documental/);
assert.match(html,/Validación estática/);
assert.match(html,/Validación de montaje/);
assert.match(html,/Validación de componentes/);
assert.match(html,/Validación de cargas/);
assert.match(html,/Validación global para uso/);
assert.match(html,/R-01/);
assert.match(html,/VISTA PLANTA/);
assert.match(html,/VISTA ALZADO/);
assert.match(html,/VISTA PERFIL/);
assert.match(html,/PLANTA GENERAL DE INSTALACIÓN/);
assert.match(html,/Bastidor A/);
// Conforme sin norma, responsable ni ingeniero: no certifica.
assert.match(html,/NO CERTIFICABLE/);
assert.match(html,/falta responsable, norma aplicada/);

const completo = renderizarInformeConsolidadoHtml({
  espacio, proyecto:{ ...proyecto, ingeniero:{ nombre:'Ana Prueba', titulacion:'Ingeniera industrial' } }, modelos, documentos,
  validaciones: validaciones.map(item => ({ ...item, norma:'Norma de prueba', responsable:'Ana Prueba' })),
  contextoIT:{exigible:false}
});
assert.match(completo,/<h1>Certificado de validación técnica<\/h1>/);
assert.match(completo,/certifica bajo su responsabilidad/);
assert.doesNotMatch(completo,/NO CERTIFICABLE/);

const bloqueado = renderizarInformeConsolidadoHtml({espacio,proyecto,validaciones:[],modelos:[],contextoIT:{exigible:false}});
assert.match(bloqueado,/NO CERTIFICABLE/);
assert.doesNotMatch(bloqueado,/<h1>Certificado/);
const sinContexto = renderizarInformeConsolidadoHtml({espacio,proyecto,validaciones,modelos});
assert.match(sinContexto,/NO CERTIFICABLE/);
const itPendiente = renderizarInformeConsolidadoHtml({espacio,proyecto,validaciones,modelos,contextoIT:{exigible:true,informeIT:{}}});
assert.match(itPendiente,/NO CERTIFICABLE/);
assert.match(itPendiente,/informe IT externo es exigible/);
assert.throws(() => renderizarInformeConsolidadoHtml({}),/necesita espacio y proyecto/);
console.log('Informe consolidado y certificado conjunto: pruebas correctas.');

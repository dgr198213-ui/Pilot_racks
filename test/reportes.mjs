import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { escaparInforme, renderizarInformeHtml } from '../certificacion/informe-html.mjs';

const testDir = path.dirname(fileURLToPath(import.meta.url));
const moduloReportes = fs.readFileSync(path.join(testDir, '..', 'app', 'reportes.mjs'), 'utf8');
assert.match(moduloReportes, /import\s+\{\s*PLANTILLAS_EXPEDIENTE\s*\}\s+from\s+'[^']*certificacion\/expediente\.mjs'/);

assert.equal(escaparInforme('<script>alert("x")</script>'), '&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;');
const base = {
  espacio: { id: 'ESP-1', nombre: 'Oficina <Técnica>', profesional: 'Ingeniero' },
  proyecto: { id: 'PRO-1', nombre: 'Almacén A', cliente: 'Cliente', sistema: 'Convencional' },
  registro: {
    id: 'REG-1', espacioId: 'ESP-1', proyectoId: 'PRO-1',
    tipo: 'INFORME_INSPECCION_EXPERTO', estado: 'BORRADOR', revision: 2,
    responsable: 'Responsable', creado: '2027-01-01T10:00:00.000Z',
    documentoIds: ['DOC-1'],
    datos: { conclusion: 'Revisión <pendiente>', hallazgos: 'Zona A\nZona B', vacio: '' }
  },
  documentos: [{ id: 'DOC-1', nombre: 'Plano.pdf', categoria: 'PLANO', tipoMime: 'application/pdf', tamanoBytes: 120, sha256: 'a'.repeat(64), estadoValidacion: 'PENDIENTE_VALIDACION' }],
  componentes: [{ id: 'CMP-1', nombre: 'Bastidor A', tipo: 'bastidor', proyectoId: 'PRO-1', estadoIdentificacion: 'PENDIENTE_REVISION' }],
  croquis: [
    { id: 'CRO-1', proyectoId: 'PRO-1', componenteId: 'CMP-1', nombre: 'croquis-1.jpg', titulo: 'Croquis 1', tipoAdjunto: 'JPG', sha256: 'b'.repeat(64), referencias: 'Eje A-B' },
    { id: 'CRO-2', proyectoId: 'PRO-1', nombre: 'croquis-2.pdf', titulo: 'Croquis 2', tipoAdjunto: 'PDF', sha256: 'c'.repeat(64) }
  ],
  hallazgos: [{ id: 'HAL-1', proyectoId: 'PRO-1', componenteId: 'CMP-1', croquisIds: ['CRO-1'], codigo: 'H-01', titulo: 'Daño en larguero', descripcion: 'Deformación observada', clasificacion: 'AMBAR', estado: 'ABIERTO', fechaDeteccion: '2027-01-01', medidasInmediatas: 'Aislar el nivel', accionCorrectora: 'Sustituir el elemento', justificacion: 'Evaluación del inspector' }],
  imagenes: { 'CRO-1': 'data:image/jpeg;base64,AAAA' }
};
const html = renderizarInformeHtml(base);
assert.match(html, /Oficina &lt;Técnica&gt;/);
assert.match(html, /Revisión &lt;pendiente&gt;/);
assert.match(html, /Zona A<br>Zona B/);
assert.match(html, /Plano\.pdf/);
assert.match(html, /Bastidor A/);
assert.match(html, /Croquis 1/);
assert.match(html, /Croquis 2/);
assert.match(html, /Hallazgos y acciones/);
assert.match(html, /Daño en larguero/);
assert.match(html, /Aislar el nivel/);
assert.match(html, /data:image\/jpeg;base64,AAAA/);
assert.match(html, /no constituye una certificación/);
assert.throws(() => renderizarInformeHtml({}), /Faltan datos/);
assert.throws(() => renderizarInformeHtml({ ...base, registro: { ...base.registro, tipo: 'TIPO_DESCONOCIDO' } }), /plantilla/);
console.log('OK: informe imprimible, escape HTML, datos de expediente, documentos, componentes y múltiples croquis (13 comprobaciones).');

import assert from 'node:assert/strict';
import {
  VERSION_ESQUEMA_EXPEDIENTE, PLANTILLAS_EXPEDIENTE, DOCUMENTOS_BASE_EXPEDIENTE,
  validarRegistroExpediente, evaluarDocumentacionExpediente
} from '../certificacion/expediente.mjs';

assert.equal(VERSION_ESQUEMA_EXPEDIENTE, 2);
assert.ok(PLANTILLAS_EXPEDIENTE.some(item => item.id === 'CERTIFICADO_VALIDACION_USO'));
assert.ok(PLANTILLAS_EXPEDIENTE.some(item => item.id === 'ANEXO_CUALIFICACION_EXPERTO'));
assert.equal(PLANTILLAS_EXPEDIENTE.some(item => item.id.includes('INSPECCION')), false);
assert.equal(DOCUMENTOS_BASE_EXPEDIENTE.some(item => item.id === 'INFORME_IT_EXTERNO'), true);
assert.equal(DOCUMENTOS_BASE_EXPEDIENTE.some(item => item.id === 'INSPECCION_EXPERTO'), false);

const base = {
  id: 'REG-001', espacioId: 'ESP-001', proyectoId: 'PRO-001',
  tipo: 'CERTIFICADO_VALIDACION_USO', estado: 'BORRADOR', datos: {},
  documentoIds: []
};
assert.equal(validarRegistroExpediente(base, { espacioId: 'ESP-001', proyectoIds: new Set(['PRO-001']), documentoIds: new Set() }), true);
assert.throws(() => validarRegistroExpediente({ ...base, proyectoId: 'OTRO' }, { espacioId: 'ESP-001', proyectoIds: new Set(['PRO-001']), documentoIds: new Set() }), /proyecto existente/);
assert.throws(() => validarRegistroExpediente({ ...base, tipo: 'INFORME_INSPECCION_EXPERTO' }, { espacioId: 'ESP-001', proyectoIds: new Set(['PRO-001']), documentoIds: new Set() }), /no reconocido/);
assert.throws(() => validarRegistroExpediente({ ...base, documentoIds: ['DOC-X'] }, { espacioId: 'ESP-001', proyectoIds: new Set(['PRO-001']), documentoIds: new Set() }), /no está en el espacio/);

const checklistVacio = evaluarDocumentacionExpediente([]);
assert.equal(checklistVacio.length, DOCUMENTOS_BASE_EXPEDIENTE.length);
assert.ok(checklistVacio.every(item => item.estado === 'NO_LOCALIZADO_EN_BIBLIOTECA'));
const checklist = evaluarDocumentacionExpediente([
  { id: 'DOC-1', categoria: 'PLANOS_INSTALACION', proyectoId: 'PRO-001' },
  { id: 'DOC-2', categoria: 'PLANOS_INSTALACION', proyectoId: 'PRO-001' }
], 'PRO-001');
assert.equal(checklist.find(item => item.id === 'PLANOS_INSTALACION').cantidad, 2);
assert.equal(checklist.find(item => item.id === 'PLANOS_INSTALACION').estado, 'ARCHIVO_VINCULADO_AL_PROYECTO');
const compartido = evaluarDocumentacionExpediente([{ id: 'DOC-SHARED', categoria: 'INFORME_IT_EXTERNO' }], 'PRO-001');
assert.equal(compartido.find(item => item.id === 'INFORME_IT_EXTERNO').estado, 'ARCHIVO_COMPARTIDO_SIN_VINCULAR');

console.log('Expediente único: pruebas correctas; IT solo como documento externo.');

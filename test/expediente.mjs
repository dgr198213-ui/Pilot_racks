import assert from 'node:assert/strict';
import {
  VERSION_ESQUEMA_EXPEDIENTE, PLANTILLAS_EXPEDIENTE, DOCUMENTOS_BASE_EXPEDIENTE,
  CRITERIOS_INSPECCION, validarRegistroExpediente, evaluarDocumentacionExpediente
} from '../certificacion/expediente.mjs';

assert.equal(VERSION_ESQUEMA_EXPEDIENTE, 1);
assert.equal(PLANTILLAS_EXPEDIENTE.length, 7);
assert.ok(PLANTILLAS_EXPEDIENTE.some(item => item.id === 'CERTIFICADO_VALIDACION_USO'));
assert.ok(PLANTILLAS_EXPEDIENTE.some(item => item.id === 'ANEXO_CUALIFICACION_EXPERTO'));
assert.ok(PLANTILLAS_EXPEDIENTE.some(item => item.id === 'INFORME_VALIDACION'));
assert.ok(PLANTILLAS_EXPEDIENTE.some(item => item.id === 'ACTA_VALIDACION_ESTATICA'));
assert.ok(PLANTILLAS_EXPEDIENTE.some(item => item.id === 'ACTA_VALIDACION_MONTAJE'));
assert.ok(PLANTILLAS_EXPEDIENTE.some(item => item.id === 'ACTA_VALIDACION_DOCUMENTAL'));
assert.ok(PLANTILLAS_EXPEDIENTE.some(item => item.id === 'INFORME_INSPECCION_EXPERTO'));
assert.equal(CRITERIOS_INSPECCION.periodicidadMaximaMeses, 12);
assert.equal(CRITERIOS_INSPECCION.manual.coberturaMinimaPorcentaje, 100);
assert.equal(CRITERIOS_INSPECCION.automatizado.coberturaMinimaAnualPorcentaje, 20);
assert.equal(CRITERIOS_INSPECCION.automatizado.cicloCompletoMeses, 60);
assert.equal(CRITERIOS_INSPECCION.riesgoAmbar.plazoActuacionSemanas, 4);
assert.equal(CRITERIOS_INSPECCION.riesgoRojo.descargarYAislarInmediatamente, true);

const base = {
  id: 'REG-001', espacioId: 'ESP-001', proyectoId: 'PRO-001',
  tipo: 'ACTA_VALIDACION_DOCUMENTAL', estado: 'BORRADOR', datos: {},
  documentoIds: []
};
assert.equal(validarRegistroExpediente(base, { espacioId: 'ESP-001', proyectoIds: new Set(['PRO-001']), documentoIds: new Set() }), true);
assert.throws(() => validarRegistroExpediente({ ...base, proyectoId: 'OTRO' }, { espacioId: 'ESP-001', proyectoIds: new Set(['PRO-001']), documentoIds: new Set() }), /proyecto existente/);
assert.throws(() => validarRegistroExpediente({ ...base, tipo: 'CERTIFICADO_AUTOMATICO' }, { espacioId: 'ESP-001', proyectoIds: new Set(['PRO-001']), documentoIds: new Set() }), /no reconocido/);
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
assert.equal(checklist.find(item => item.id === 'MANUAL_PROVEEDOR').estado, 'NO_LOCALIZADO_EN_BIBLIOTECA');
const compartido = evaluarDocumentacionExpediente([{ id: 'DOC-SHARED', categoria: 'MANUAL_PROVEEDOR' }], 'PRO-001');
assert.equal(compartido.find(item => item.id === 'MANUAL_PROVEEDOR').estado, 'ARCHIVO_COMPARTIDO_SIN_VINCULAR');

console.log('OK: plantillas de expediente, reglas de inspección, referencias documentales y validación de registros (24 comprobaciones).');

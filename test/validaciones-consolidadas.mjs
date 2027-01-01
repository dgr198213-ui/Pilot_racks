import assert from 'node:assert/strict';
import {
  ESTADOS_VALIDACION,
  TIPOS_VALIDACION,
  determinarExigenciaIT,
  evaluarDocumentoIT,
  consolidarValidaciones
} from '../certificacion/validaciones-consolidadas.mjs';

const fecha = '2027-01-01';

assert.deepEqual(ESTADOS_VALIDACION, ['CONFORME', 'NO_CONFORME', 'PENDIENTE', 'NO_APLICABLE', 'SIN_EVIDENCIA']);
assert.deepEqual(TIPOS_VALIDACION, ['DOCUMENTAL', 'ESTATICA', 'MONTAJE', 'COMPONENTES', 'CARGAS', 'USO']);

assert.equal(determinarExigenciaIT({ fechaInstalacion: '2026-01-02', fechaEvaluacion: fecha, condicion: 'NUEVA' }).exigible, false);
assert.equal(determinarExigenciaIT({ fechaInstalacion: '2026-01-01', fechaEvaluacion: fecha, condicion: 'NUEVA' }).exigible, false);
assert.equal(determinarExigenciaIT({ fechaInstalacion: '2025-12-31', fechaEvaluacion: fecha, condicion: 'NUEVA' }).exigible, true);
assert.equal(determinarExigenciaIT({ fechaInstalacion: '2026-12-20', fechaEvaluacion: fecha, condicion: 'USADA' }).exigible, true);
assert.throws(() => determinarExigenciaIT({ fechaInstalacion: 'fecha', fechaEvaluacion: fecha, condicion: 'NUEVA' }), /fecha/i);

assert.equal(evaluarDocumentoIT({ exigencia: { exigible: false } }).estado, 'NO_APLICABLE');
assert.equal(evaluarDocumentoIT({ exigencia: { exigible: true }, documento: null }).estado, 'SIN_EVIDENCIA');
assert.equal(evaluarDocumentoIT({ exigencia: { exigible: true }, documento: { id: 'IT-1' } }).estado, 'PENDIENTE');
assert.equal(evaluarDocumentoIT({
  exigencia: { exigible: true },
  documento: { id: 'IT-1', fecha: '2026-10-10', alcance: 'Nave 1 / racks A-B', identificacion: 'Informe IT-2026-01' }
}).estado, 'PENDIENTE_REVISION_PROFESIONAL');

const validas = TIPOS_VALIDACION.map(tipo => ({ tipo, estado: 'CONFORME', justificacion: 'Comprobación documentada' }));
assert.equal(consolidarValidaciones(validas).estado, 'PREPARADO_PARA_APROBACION');
assert.equal(consolidarValidaciones(validas).puedeEmitirCertificado, false);
assert.equal(consolidarValidaciones([]).estado, 'BLOQUEADO');
assert.equal(consolidarValidaciones(validas.map(v => v.tipo === 'ESTATICA' ? { ...v, estado: 'NO_CONFORME' } : v)).estado, 'BLOQUEADO');
assert.equal(consolidarValidaciones(validas.map(v => v.tipo === 'DOCUMENTAL' ? { ...v, estado: 'SIN_EVIDENCIA' } : v)).estado, 'BLOQUEADO');
assert.throws(() => consolidarValidaciones(validas.map(v => v.tipo === 'MONTAJE' ? { ...v, estado: 'NO_APLICABLE', justificacion: '' } : v)), /justificación/);
assert.equal(consolidarValidaciones(validas.map(v => v.tipo === 'MONTAJE' ? { ...v, estado: 'NO_APLICABLE', justificacion: 'No aplica al alcance' } : v)).estado, 'PREPARADO_PARA_APROBACION');
assert.throws(() => consolidarValidaciones([{ tipo: 'INSPECCION', estado: 'CONFORME' }]), /tipo/i);

console.log('Validaciones consolidadas: pruebas correctas');

import assert from 'node:assert/strict';
import { validarHallazgo, CLASIFICACIONES_HALLAZGO, ESTADOS_HALLAZGO } from '../certificacion/hallazgos.mjs';

const base = {
  id: 'HAL-1', espacioId: 'ESP-1', proyectoId: 'PRO-1', componenteId: 'CMP-1',
  croquisIds: ['CRO-1'], titulo: 'Daño en larguero', descripcion: 'Deformación observada',
  clasificacion: 'AMBAR', estado: 'ABIERTO', cierre: ''
};
const contexto = { espacioId: 'ESP-1', proyectoIds: new Set(['PRO-1']), componenteIds: new Set(['CMP-1']), croquisIds: new Set(['CRO-1']) };
assert.equal(validarHallazgo(base, contexto), true);
assert.equal(CLASIFICACIONES_HALLAZGO.includes('ROJO'), true);
assert.equal(ESTADOS_HALLAZGO.includes('EN_SEGUIMIENTO'), true);
assert.throws(() => validarHallazgo({ ...base, proyectoId: 'OTRO' }, contexto), /proyecto existente/);
assert.throws(() => validarHallazgo({ ...base, componenteId: 'CMP-X' }, contexto), /componente asociado/);
assert.throws(() => validarHallazgo({ ...base, croquisIds: ['CRO-X'] }, contexto), /croquis asociado/);
assert.throws(() => validarHallazgo({ ...base, clasificacion: 'AUTO_CONFORME' }, contexto), /clasificación/);
assert.throws(() => validarHallazgo({ ...base, estado: 'CERRADO' }, contexto), /descripción de cierre/);
assert.equal(validarHallazgo({ ...base, estado: 'CERRADO', cierre: 'Reparado y revisado' }, contexto), true);
assert.throws(() => validarHallazgo({ ...base, descripcion: '' }, contexto), /descripción/);
console.log('OK: contrato de hallazgos, estados y asociaciones a proyecto, componente y croquis (10 comprobaciones).');

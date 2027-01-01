import assert from 'node:assert/strict';
import { detectarTipoCroquis, validarCroquis } from '../certificacion/croquis.mjs';

assert.equal(detectarTipoCroquis({ name: 'planta.pdf', type: 'application/pdf' }), 'PDF');
assert.equal(detectarTipoCroquis({ name: 'croquis.JPG', type: 'image/jpeg' }), 'JPG');
assert.equal(detectarTipoCroquis({ name: 'foto.png', type: '' }), 'PNG');
assert.equal(detectarTipoCroquis({ name: 'scan.heic', type: 'image/heic' }), 'HEIC');
assert.throws(() => detectarTipoCroquis({ name: 'archivo.dwg', type: 'application/acad' }), /Formato no admitido/);
assert.throws(() => detectarTipoCroquis({ name: 'foto.jpg', type: 'application/pdf' }), /no coincide/);

const croquis = {
  id: 'CRO-001', espacioId: 'ESP-001', proyectoId: 'PRO-001', componenteId: 'CMP-001',
  nombre: 'croquis-planta.pdf', titulo: 'Croquis de planta', categoria: 'CROQUIS',
  tipoAdjunto: 'PDF', tamanoBytes: 1200, sha256: 'a'.repeat(64)
};
assert.equal(validarCroquis(croquis, {
  espacioId: 'ESP-001',
  proyectoIds: new Set(['PRO-001']),
  componenteIds: new Set(['CMP-001'])
}), true);
assert.equal(validarCroquis({ ...croquis, componenteId: null }, {
  espacioId: 'ESP-001', proyectoIds: new Set(['PRO-001'])
}), true);
assert.throws(() => validarCroquis({ ...croquis, espacioId: 'ESP-OTRO' }, { espacioId: 'ESP-001' }), /no pertenece/);
assert.throws(() => validarCroquis(croquis, { proyectoIds: new Set() }), /proyecto/);
assert.throws(() => validarCroquis(croquis, { componenteIds: new Set() }), /componente/);
assert.throws(() => validarCroquis({ ...croquis, sha256: 'incorrecto' }), /SHA-256/);
assert.throws(() => validarCroquis({ ...croquis, categoria: 'PLANO' }), /clasificado/);

console.log('OK: formatos, metadatos y asociaciones de croquis (13 comprobaciones).');

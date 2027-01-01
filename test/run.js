'use strict';
const assert = require('node:assert/strict');
const { ESTADOS } = require('../certificacion/estados');
const { comprobarVigaBiapoyadaUDL } = require('../certificacion/estructuras');

assert.equal(ESTADOS.CONFORME, 'CONFORME');
const missing = comprobarVigaBiapoyadaUDL({
  luz_mm: 2700, carga_lineal_N_mm: 12, resistencia_momento_Nmm: 12000000,
  evidencia_id: 'EV-1', evidencia_validada: false
});
assert.equal(missing.estado, ESTADOS.SIN_EVIDENCIA);
assert.equal(missing.vinculante, false);
const ok = comprobarVigaBiapoyadaUDL({
  luz_mm: 2700, carga_lineal_N_mm: 12, resistencia_momento_Nmm: 12000000,
  evidencia_id: 'EV-1', evidencia_validada: true
});
assert.equal(ok.estado, ESTADOS.REQUIERE_JUSTIFICACION_INGENIERO);
assert.equal(ok.resultados.momento_maximo_Nmm, 10935000);
const fail = comprobarVigaBiapoyadaUDL({
  luz_mm: 3000, carga_lineal_N_mm: 20, resistencia_momento_Nmm: 10000000,
  evidencia_id: 'EV-2', evidencia_validada: true
});
assert.equal(fail.estado, ESTADOS.NO_CONFORME);
assert.throws(() => comprobarVigaBiapoyadaUDL({ luz_mm: -1 }), /luz_mm/);
console.log('OK: estados y núcleo mecánico UDL (5 comprobaciones).');

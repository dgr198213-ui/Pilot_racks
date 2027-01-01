import assert from 'node:assert/strict';
import { ESTADOS_DATO_TECNICO, validarDatoTecnico, evaluarUsoDatoTecnico } from '../certificacion/datos-tecnicos.mjs';

const documento = { id: 'DOC-01', espacioId: 'ESP-01', sha256: 'a'.repeat(64), fabricante: 'Fabricante de prueba', referencia: 'REF-01', estadoValidacion: 'PENDIENTE_VALIDACION' };
const base = {
  id: 'DATO-01', datoRaizId: 'DATO-01', revision: 1, espacioId: 'ESP-01', proyectoId: 'PRO-01',
  documentoId: 'DOC-01', fabricante: 'Fabricante de prueba', referencia: 'REF-01', revisionDocumento: 'B',
  localizador: { pagina: '18', seccion: '4.2', tabla: '7', celda: 'fila 3' },
  nombreDato: 'Momento resistente declarado', valor: 12.5, unidad: 'kN·m',
  condiciones: 'Configuración y perfil indicados en la ficha', origen: 'TRANSCRIPCION_MANUAL',
  estado: ESTADOS_DATO_TECNICO.PENDIENTE_VALIDACION, validacion: null, hashDocumento: documento.sha256,
  ejecutable: false
};
const contexto = { espacioId: 'ESP-01', proyectoIds: new Set(['PRO-01']), documento };
assert.equal(validarDatoTecnico(base, contexto), true);
assert.equal(evaluarUsoDatoTecnico(base, { ...contexto, fabricante: base.fabricante, referencia: base.referencia }).utilizable, false);
assert.throws(() => validarDatoTecnico({ ...base, unidad: '' }, contexto), /unidad/);
assert.throws(() => validarDatoTecnico({ ...base, localizador: {} }, contexto), /página, sección, tabla o celda/);
assert.throws(() => validarDatoTecnico({ ...base, espacioId: 'ESP-02' }, contexto), /no pertenece/);
assert.throws(() => validarDatoTecnico({ ...base, proyectoId: 'PRO-02' }, contexto), /proyecto/);
assert.throws(() => validarDatoTecnico({ ...base, documentoId: 'DOC-02' }, contexto), /documento de origen/);
assert.throws(() => validarDatoTecnico({ ...base, ejecutable: true }, contexto), /no se ejecutan/);
assert.throws(() => validarDatoTecnico({ ...base, fabricante: 'Fabricante distinto' }, contexto), /fabricante no coincide/);
assert.throws(() => validarDatoTecnico({ ...base, referencia: 'REF-OTRA' }, contexto), /referencia no coincide/);
assert.throws(() => validarDatoTecnico({ ...base, valor: Infinity }, contexto), /valor/);

const aprobado = { ...base, estado: ESTADOS_DATO_TECNICO.APROBADO, validacion: { estado: 'APROBADA', responsable: 'Revisor de prueba', fecha: '2027-01-01', hashComprobado: documento.sha256 } };
assert.equal(validarDatoTecnico(aprobado, contexto), true);
assert.equal(evaluarUsoDatoTecnico(aprobado, { ...contexto, fabricante: base.fabricante, referencia: base.referencia }).utilizable, true);
assert.equal(evaluarUsoDatoTecnico(aprobado, { ...contexto, fabricante: 'Otro', referencia: base.referencia }).utilizable, false);
assert.equal(evaluarUsoDatoTecnico(aprobado, { ...contexto, fabricante: base.fabricante, referencia: 'OTRA' }).utilizable, false);
assert.equal(evaluarUsoDatoTecnico(aprobado, { ...contexto, fabricante: base.fabricante, referencia: base.referencia, documento: { ...documento, sha256: 'b'.repeat(64) } }).utilizable, false);
assert.throws(() => validarDatoTecnico({ ...aprobado, validacion: null }, contexto), /validación registrada/);
assert.throws(() => validarDatoTecnico({ ...aprobado, validacion: { ...aprobado.validacion, hashComprobado: 'b'.repeat(64) } }, contexto), /huella SHA-256/);
console.log('OK: datos técnicos, trazabilidad, estados, unidades, ámbito y bloqueos (15 comprobaciones).');

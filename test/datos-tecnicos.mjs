import assert from 'node:assert/strict';
import { ESTADOS_FUENTE_DATO, DECISIONES_PROFESIONALES, validarDatoTecnico, evaluarUsoDatoTecnico } from '../certificacion/datos-tecnicos.mjs';

const base = {
  id: 'DATO-01', datoRaizId: 'DATO-01', revision: 1, espacioId: 'ESP-01', proyectoId: 'PRO-01',
  documentoId: null, fabricante: '', referencia: '', revisionDocumento: '',
  localizador: {}, nombreDato: 'Límite elástico adoptado', valor: 200, unidad: 'N/mm²',
  condiciones: 'Valor adoptado conforme a la justificación incorporada al expediente',
  origen: 'CALCULO_PROPIO', estadoFuente: ESTADOS_FUENTE_DATO.NO_VERIFICADO,
  decisionProfesional: { decision: DECISIONES_PROFESIONALES.UTILIZAR, responsable: 'Ingeniero de prueba', fecha: '2027-01-01', justificacion: 'Hipótesis documentada en el expediente.' },
  hashDocumento: null, ejecutable: false
};
const contexto = { espacioId: 'ESP-01', proyectoIds: new Set(['PRO-01']) };
assert.equal(validarDatoTecnico(base, contexto), true);
const usoSinFabricante = evaluarUsoDatoTecnico(base, contexto);
assert.equal(usoSinFabricante.utilizable, true);
assert.ok(usoSinFabricante.advertencias.some(item => item.includes('Fabricante no identificado')));
assert.ok(usoSinFabricante.advertencias.some(item => item.includes('localizador')));
assert.ok(usoSinFabricante.advertencias.some(item => item.includes('NO_VERIFICADO')));

const antiguo = { ...base, estadoFuente: ESTADOS_FUENTE_DATO.ANTIGUO };
assert.equal(evaluarUsoDatoTecnico(antiguo, contexto).utilizable, true);
const otraReferencia = { ...base, fabricante: 'Taller A', referencia: 'Perfil soldado X' };
assert.equal(evaluarUsoDatoTecnico(otraReferencia, { ...contexto, fabricante: 'Fabricante B', referencia: 'REF-B' }).utilizable, true);
assert.ok(evaluarUsoDatoTecnico(otraReferencia, { ...contexto, fabricante: 'Fabricante B' }).advertencias.some(item => item.includes('no coincide')));

const sinDecision = { ...base, decisionProfesional: null };
assert.equal(evaluarUsoDatoTecnico(sinDecision, contexto).utilizable, true);
assert.ok(evaluarUsoDatoTecnico(sinDecision, contexto).advertencias.some(item => item.includes('No consta una decisión')));

const conReservas = { ...base, decisionProfesional: { decision: DECISIONES_PROFESIONALES.UTILIZAR_CON_RESERVAS, justificacion: 'Material identificado mediante ensayo representativo.' } };
assert.equal(evaluarUsoDatoTecnico(conReservas, contexto).utilizable, true);
assert.ok(evaluarUsoDatoTecnico(conReservas, contexto).advertencias.some(item => item.includes('con reservas')));
assert.throws(() => validarDatoTecnico({ ...base, decisionProfesional: { decision: DECISIONES_PROFESIONALES.UTILIZAR_CON_RESERVAS } }, contexto), /requiere justificación/);

const noUtilizar = { ...base, decisionProfesional: { decision: DECISIONES_PROFESIONALES.NO_UTILIZAR, justificacion: 'No se considera representativo.' } };
assert.equal(evaluarUsoDatoTecnico(noUtilizar, contexto).utilizable, false);
assert.equal(evaluarUsoDatoTecnico(noUtilizar, contexto).bloqueos.length, 1);
assert.throws(() => validarDatoTecnico({ ...base, valor: Infinity }, contexto), /valor/);
assert.throws(() => validarDatoTecnico({ ...base, espacioId: 'ESP-02' }, contexto), /no pertenece/);
assert.throws(() => validarDatoTecnico({ ...base, proyectoId: 'PRO-02' }, contexto), /proyecto/);
assert.throws(() => validarDatoTecnico({ ...base, ejecutable: true }, contexto), /nunca como código/);
assert.throws(() => validarDatoTecnico({ ...base, hashDocumento: 'no-hash' }, contexto), /SHA-256/);

const documento = { id: 'DOC-01', espacioId: 'ESP-01', sha256: 'a'.repeat(64), fabricante: 'Fabricante A', referencia: 'REF-A' };
const vinculado = { ...base, documentoId: 'DOC-01', hashDocumento: documento.sha256, fabricante: 'Taller artesanal', referencia: 'Pieza propia' };
const advertenciasDocumento = evaluarUsoDatoTecnico(vinculado, { ...contexto, documento: { ...documento, sha256: 'b'.repeat(64) }, fabricante: 'Fabricante B', referencia: 'REF-B' });
assert.equal(advertenciasDocumento.utilizable, true);
assert.ok(advertenciasDocumento.advertencias.some(item => item.includes('huella')));
assert.ok(advertenciasDocumento.advertencias.some(item => item.includes('fabricante')));
console.log('OK: datos técnicos flexibles, fuentes no comerciales, decisiones profesionales y advertencias (18 comprobaciones).');

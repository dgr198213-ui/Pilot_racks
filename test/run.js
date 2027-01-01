'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { ESTADOS, agregarEstado } = require('../certificacion/estados');
const { comprobarVigaBiapoyadaUDL } = require('../certificacion/estructuras');
const { comprobarComponentesObligatorios } = require('../certificacion/componentes');
const { ESTADOS_EVIDENCIA, ESTADOS_VALIDACION, validarEstructuraEvidencia, validarRegistroEvidencias, calcularSha256, verificarIntegridad, evaluarUsoEvidencia } = require('../certificacion/evidencias');
const { validarEspacioLocal, validarProyectoLocal, validarDocumentoLocal, validarCopiaLocal } = require('../certificacion/contratos-locales');
const { TIPOS_COMPONENTES, listarTiposComponentes, validarComponenteInstalacion } = require('../certificacion/tipos-componentes');
const { ESTADOS_METODO, validarMetodo } = require('../certificacion/metodos');
const { validarComponenteProyecto } = require('../certificacion/componentes-proyecto');

assert.equal(ESTADOS.CONFORME, 'CONFORME');
assert.equal(agregarEstado([]), ESTADOS.SIN_EVIDENCIA);
assert.equal(agregarEstado([ESTADOS.CONFORME, ESTADOS.REQUIERE_JUSTIFICACION_INGENIERO]), ESTADOS.REQUIERE_JUSTIFICACION_INGENIERO);
assert.equal(agregarEstado([ESTADOS.CONFORME, ESTADOS.NO_CONFORME]), ESTADOS.NO_CONFORME);
assert.throws(() => agregarEstado(['OK']), /no reconocido/);

const contenidoMecanico = 'ficha tecnica de prueba';
const evidenciaMecanica = {
  id: 'EV-MEC-001', fabricante: 'Fabricante ejemplo', referencia: 'REF-MEC-001',
  documento: { nombre: 'Ficha técnica de prueba', revision: 'A', sha256: calcularSha256(contenidoMecanico) },
  estado: ESTADOS_EVIDENCIA.VIGENTE_VALIDADA,
  validacion: { estado: ESTADOS_VALIDACION.APROBADA, responsable: 'Revisor de prueba', fecha: '2026-12-15' },
  vigencia: { desde: '2026-01-01', hasta: null }
};
const datosMecanicos = { fabricante: 'Fabricante ejemplo', referencia: 'REF-MEC-001', fecha_evaluacion: '2026-12-20', evidencia: evidenciaMecanica, contenido_documento: contenidoMecanico };
const missing = comprobarVigaBiapoyadaUDL({ luz_mm: 2700, carga_lineal_N_mm: 12, resistencia_momento_Nmm: 12000000, fuenteResistencia: 'Ensayo de caracterización del material', justificacionProfesional: 'Se documenta la hipótesis en el expediente.' });
assert.equal(missing.estado, ESTADOS.REQUIERE_JUSTIFICACION_INGENIERO);
assert.equal(missing.vinculante, false);
assert.ok(missing.advertencias.some(item => item.includes('No se ha asociado una evidencia documental')));
const resistenciaArtesanal = {
  id: 'DATO-RES-ART-001', valor: 12.5, unidad: 'kN·m', origen: 'ENSAYO',
  estadoFuente: 'NO_VERIFICADO', fabricante: '', documentoId: null,
  condiciones: 'Ensayo de caracterización del material del taller',
  decisionProfesional: { decision: 'UTILIZAR', justificacion: 'Ensayo revisado y considerado representativo por el ingeniero.' }
};
const calculoArtesanal = comprobarVigaBiapoyadaUDL({
  luz_mm: 2700, carga_lineal_N_mm: 12, datoTecnico: resistenciaArtesanal
});
assert.equal(calculoArtesanal.resultados.resistencia_momento_Nmm, 12500000);
assert.equal(calculoArtesanal.trazabilidad.dato_tecnico_id, 'DATO-RES-ART-001');
assert.ok(calculoArtesanal.advertencias.some(item => item.includes('no tiene documento local')));
const datoDescartado = comprobarVigaBiapoyadaUDL({
  luz_mm: 2700, carga_lineal_N_mm: 12,
  datoTecnico: { ...resistenciaArtesanal, decisionProfesional: { decision: 'NO_UTILIZAR' } }
});
assert.equal(datoDescartado.resultados, null);
assert.throws(() => comprobarVigaBiapoyadaUDL({
  luz_mm: 2700, carga_lineal_N_mm: 12,
  datoTecnico: { ...resistenciaArtesanal, unidad: 'kg' }
}), /Unidad de momento no reconocida/);

const ok = comprobarVigaBiapoyadaUDL({ ...datosMecanicos, luz_mm: 2700, carga_lineal_N_mm: 12, resistencia_momento_Nmm: 12000000 });
assert.equal(ok.estado, ESTADOS.REQUIERE_JUSTIFICACION_INGENIERO);
assert.equal(ok.resultados.momento_maximo_Nmm, 10935000);
const hashAlterado = comprobarVigaBiapoyadaUDL({ ...datosMecanicos, contenido_documento: 'contenido alterado', luz_mm: 2700, carga_lineal_N_mm: 12, resistencia_momento_Nmm: 12000000 });
assert.equal(hashAlterado.estado, ESTADOS.REQUIERE_JUSTIFICACION_INGENIERO);
assert.ok(hashAlterado.advertencias.some(item => item.includes('SHA-256')));
const fail = comprobarVigaBiapoyadaUDL({ ...datosMecanicos, luz_mm: 3000, carga_lineal_N_mm: 20, resistencia_momento_Nmm: 10000000 });
assert.equal(fail.estado, ESTADOS.NO_CONFORME);
assert.throws(() => comprobarVigaBiapoyadaUDL({ luz_mm: -1 }), /luz_mm/);

const empty = comprobarComponentesObligatorios({ requeridos: ['montante', 'larguero'], componentes: [] });
assert.equal(empty.estado, ESTADOS.SIN_EVIDENCIA);
assert.deepEqual(empty.faltantes, ['montante', 'larguero']);
const complete = comprobarComponentesObligatorios({ requeridos: ['montante', 'larguero'], componentes: [{ id: 'montante' }, { id: 'larguero' }] });
assert.equal(complete.estado, ESTADOS.REQUIERE_JUSTIFICACION_INGENIERO);
assert.equal(comprobarComponentesObligatorios({ requeridos: [], componentes: [] }).estado, ESTADOS.SIN_EVIDENCIA);

const contenidoDocumento = 'documento de prueba';
const hash = calcularSha256(contenidoDocumento);
const evidencia = {
  id: 'EV-TEST-001', fabricante: 'Fabricante ejemplo', referencia: 'REF-001',
  documento: { nombre: 'Ficha de ensayo de prueba', revision: 'A', sha256: hash },
  estado: ESTADOS_EVIDENCIA.VIGENTE_VALIDADA,
  validacion: { estado: ESTADOS_VALIDACION.APROBADA, responsable: 'Revisor de prueba', fecha: '2026-12-15' },
  vigencia: { desde: '2026-01-01', hasta: null }
};
assert.equal(validarEstructuraEvidencia(evidencia), true);
const registro = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'evidencias', 'registro.json'), 'utf8'));
assert.equal(validarRegistroEvidencias(registro), true);
assert.throws(() => validarRegistroEvidencias({ schema_version: '1.0.0', evidencias: [evidencia, evidencia] }), /duplicado/);
assert.equal(evaluarUsoEvidencia(evidencia, { fabricante: 'Fabricante ejemplo', referencia: 'REF-001' }, '2026-12-20', contenidoDocumento).utilizable, true);
assert.equal(evaluarUsoEvidencia(evidencia, { fabricante: 'Otro fabricante', referencia: 'REF-001' }, '2026-12-20', contenidoDocumento).utilizable, false);
assert.equal(evaluarUsoEvidencia({ ...evidencia, estado: ESTADOS_EVIDENCIA.OBSOLETA }, { fabricante: 'Fabricante ejemplo', referencia: 'REF-001' }, '2026-12-20', contenidoDocumento).utilizable, false);
assert.equal(evaluarUsoEvidencia(evidencia, { fabricante: 'Fabricante ejemplo', referencia: 'REF-001' }, '2025-12-31', contenidoDocumento).utilizable, false);
assert.throws(() => validarEstructuraEvidencia({ ...evidencia, documento: { ...evidencia.documento, sha256: 'no-hash' } }), /SHA-256/);
assert.equal(verificarIntegridad(contenidoDocumento, hash).integro, true);
assert.equal(verificarIntegridad('contenido alterado', hash).integro, false);
assert.equal(evaluarUsoEvidencia(evidencia, { fabricante: 'Fabricante ejemplo', referencia: 'REF-001' }, '2026-12-20', 'contenido alterado').utilizable, false);
assert.equal(evaluarUsoEvidencia(evidencia, { fabricante: 'Fabricante ejemplo', referencia: 'REF-001' }, '2026-12-20').utilizable, false);
assert.throws(() => comprobarComponentesObligatorios({ requeridos: ['x'], componentes: [{ id: 'x' }, { id: 'x' }] }), /duplicado/);
assert.throws(() => comprobarComponentesObligatorios({ requeridos: ['x', ' x '], componentes: [] }), /requeridos duplicados/);

const espacioLocal = { id: 'ESP-001', schemaVersion: 1, nombre: 'Oficina técnica' };
const proyectoLocal = { id: 'PRO-001', espacioId: 'ESP-001', nombre: 'Instalación de prueba' };
const documentoLocal = { id: 'DOC-001', espacioId: 'ESP-001', nombre: 'ficha.pdf', tamanoBytes: 12, sha256: 'a'.repeat(64), estadoValidacion: 'PENDIENTE_VALIDACION' };
assert.equal(validarEspacioLocal(espacioLocal), true);
assert.equal(validarProyectoLocal(proyectoLocal, espacioLocal.id), true);
assert.equal(validarDocumentoLocal(documentoLocal, espacioLocal.id), true);
assert.throws(() => validarProyectoLocal({ ...proyectoLocal, espacioId: 'OTRO' }, espacioLocal.id), /no pertenece/);
assert.throws(() => validarDocumentoLocal({ ...documentoLocal, sha256: 'invalido' }, espacioLocal.id), /sha256/);
const copiaLocal = { producto: 'Pilot_racks', formato: 'copia-local', versionFormato: 1, espacio: espacioLocal, proyectos: [proyectoLocal], documentos: [documentoLocal], auditoria: [] };
assert.equal(validarCopiaLocal(copiaLocal), true);
assert.throws(() => validarCopiaLocal({ ...copiaLocal, documentos: [{ ...documentoLocal, espacioId: 'OTRO' }] }), /no pertenece/);

assert.ok(TIPOS_COMPONENTES.length >= 20);
assert.equal(listarTiposComponentes().some(tipo => tipo.id === 'larguero'), true);
assert.equal(validarComponenteInstalacion({ id: 'CMP-001', tipo: 'larguero', fabricante: 'Fabricante aportado por usuario', referencia: 'REF-001' }), true);
assert.throws(() => validarComponenteInstalacion({ id: 'CMP-002', tipo: 'larguero_inventado' }), /no reconocido/);
assert.equal(TIPOS_COMPONENTES.some(tipo => tipo.id === 'mensula'), true);
assert.equal(TIPOS_COMPONENTES.some(tipo => tipo.id === 'fijacion'), true);

const metodoLocal = { id: 'MET-001', espacioId: 'ESP-001', proyectoId: 'PRO-001', nombre: 'Método de prueba', version: '1.0', estado: ESTADOS_METODO.PENDIENTE_VALIDACION, ejecutable: false, documentoId: null };
assert.equal(validarMetodo(metodoLocal), true);
assert.throws(() => validarMetodo({ ...metodoLocal, ejecutable: true }), /no pueden ejecutar/);
assert.throws(() => validarMetodo({ ...metodoLocal, estado: 'APROBADO_AUTOMATICAMENTE' }), /estado de método/);
const componenteProyecto = { id: 'CMP-PR-001', espacioId: 'ESP-001', proyectoId: 'PRO-001', tipo: 'larguero', nombre: 'Elemento de prueba', estadoIdentificacion: 'PENDIENTE_REVISION' };
assert.equal(validarComponenteProyecto(componenteProyecto), true);
assert.throws(() => validarComponenteProyecto({ ...componenteProyecto, tipo: 'tipo_comercial_no_permitido' }), /tipo de componente no reconocido/);
assert.throws(() => validarComponenteProyecto({ ...componenteProyecto, estadoIdentificacion: 'CONFORME' }), /estado de identificación/);

console.log('OK: estados, núcleo mecánico, inventario, evidencias, contratos locales, taxonomía, métodos y componentes (49 comprobaciones).');
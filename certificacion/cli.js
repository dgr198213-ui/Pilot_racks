'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { comprobarVigaBiapoyadaUDL } = require('./estructuras');
const { validarRegistroEvidencias } = require('./evidencias');
const archivo = process.argv[2] || path.join(__dirname, '..', 'escenarios', 'demo.json');
const escenario = JSON.parse(fs.readFileSync(archivo, 'utf8'));
const registroPath = path.join(__dirname, '..', 'evidencias', 'registro.json');
const registro = JSON.parse(fs.readFileSync(registroPath, 'utf8'));
validarRegistroEvidencias(registro);
let resultado = null;
if (escenario.viga) {
  const evidencia = escenario.viga.evidencia_id
    ? registro.evidencias.find(item => item.id === escenario.viga.evidencia_id) || null
    : null;
  resultado = comprobarVigaBiapoyadaUDL({
    ...escenario.viga,
    evidencia,
    // La carga documental no está integrada; el motor conserva esta limitación como advertencia, no como veto matemático.
    contenido_documento: null
  });
}
process.stdout.write(JSON.stringify({
  escenario: escenario.nombre || path.basename(archivo),
  registro_evidencias_valido: true,
  resultado,
  emision_permitida: false,
  advertencia: 'Núcleo mecánico experimental y parcial. La ausencia de documentación estructurada genera advertencias; no convierte el resultado en certificación ni autoriza su uso vinculante.'
}, null, 2) + '\n');
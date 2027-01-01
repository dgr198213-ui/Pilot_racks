'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { comprobarVigaBiapoyadaUDL } = require('./estructuras');
const archivo = process.argv[2] || path.join(__dirname, '..', 'escenarios', 'demo.json');
const escenario = JSON.parse(fs.readFileSync(archivo, 'utf8'));
const resultado = escenario.viga ? comprobarVigaBiapoyadaUDL(escenario.viga) : null;
process.stdout.write(JSON.stringify({
  escenario: escenario.nombre || path.basename(archivo),
  resultado,
  emision_permitida: false,
  advertencia: 'Núcleo mecánico experimental. No constituye verificación integral ni dictamen certificable.'
}, null, 2) + '\n');

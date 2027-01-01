import assert from 'node:assert/strict';
import { generarPlanosEstanteria, generarPlanoGeneralInstalacion } from '../certificacion/planos-estanteria.mjs';

const rack = {
  id: 'R-01',
  nombre: 'Alineación A',
  profundidadMm: 1100,
  alturaMm: 6000,
  vanos: [
    { id: 'V-01', anchuraMm: 2700, niveles: [{ id: 'N-01', cotaMm: 500 }, { id: 'N-02', cotaMm: 3000 }, { id: 'N-03', cotaMm: 5500 }] },
    { id: 'V-02', anchuraMm: 2700, niveles: [{ id: 'N-01', cotaMm: 500 }, { id: 'N-02', cotaMm: 3000 }, { id: 'N-03', cotaMm: 5500 }] }
  ]
};

const planos = generarPlanosEstanteria(rack);
assert.deepEqual(planos.map(plano => plano.vista), ['PLANTA', 'ALZADO', 'PERFIL']);
assert.equal(planos.length, 3);
assert.equal(planos.every(plano => plano.formato === 'SVG' && plano.svg.includes('<svg')), true);
assert.equal(planos[0].dimensiones.anchuraTotalMm, 5400);
assert.equal(planos[0].dimensiones.profundidadMm, 1100);
assert.equal(planos[1].dimensiones.alturaMm, 6000);
assert.equal(planos[2].dimensiones.profundidadMm, 1100);
assert.equal(planos[2].dimensiones.alturaMm, 6000);
assert.equal(planos.every(plano => plano.svg.includes('R-01')), true);
assert.throws(() => generarPlanosEstanteria({ ...rack, profundidadMm: 0 }), /profundidad/i);
assert.throws(() => generarPlanosEstanteria({ ...rack, vanos: [] }), /vano/i);
assert.throws(() => generarPlanosEstanteria({ ...rack, vanos: [{ id: 'V-1', anchuraMm: -10, niveles: [] }] }), /anchura/i);
assert.throws(() => generarPlanosEstanteria({ ...rack, vanos: [{ id: 'V-1', anchuraMm: 1000, niveles: [{ id: 'N-1', cotaMm: 7000 }] }] }), /altura/i);

const escapado = generarPlanosEstanteria({ ...rack, nombre: '<script>alert(1)</script>' });
assert.equal(escapado[0].svg.includes('<script>'), false);


const implantacion = [
  { id:'M-1', identificador:'R-01', nombre:'Alineación A', profundidadMm:1100, alturaMm:6000,
    posicionXMm:1000, posicionYMm:2000, orientacionGrados:0, naveAnchoMm:30000, naveLongitudMm:50000,
    vanos:[{id:'V-01',anchuraMm:5400,niveles:[]}] },
  { id:'M-2', identificador:'R-02', nombre:'Alineación B', profundidadMm:1100, alturaMm:6000,
    posicionXMm:8000, posicionYMm:2000, orientacionGrados:90, naveAnchoMm:30000, naveLongitudMm:50000,
    vanos:[{id:'V-01',anchuraMm:5400,niveles:[]}] }
];
const plantaGeneral = generarPlanoGeneralInstalacion(implantacion);
assert.equal(plantaGeneral.vista,'PLANTA_GENERAL');
assert.equal(plantaGeneral.dimensiones.numeroEstanterias,2);
assert.match(plantaGeneral.svg,/R-01/);
assert.match(plantaGeneral.svg,/R-02/);
assert.throws(() => generarPlanoGeneralInstalacion([]),/al menos una estantería/);
assert.throws(() => generarPlanoGeneralInstalacion([{...implantacion[0],posicionXMm:40000}]),/fuera de los límites/);
assert.throws(() => generarPlanoGeneralInstalacion([{...implantacion[0],orientacionGrados:45}]),/orientación/);
assert.throws(() => generarPlanoGeneralInstalacion([implantacion[0],{...implantacion[1],posicionXMm:2000,posicionYMm:2000,orientacionGrados:0}]),/solapan/);
assert.throws(() => generarPlanoGeneralInstalacion([implantacion[0],{...implantacion[1],naveAnchoMm:25000}]),/mismas dimensiones/);

console.log('Planos de estantería y planta general: pruebas correctas');

'use strict';

// Taxonomía neutral: identifica clases de elementos, nunca aporta capacidades ni compatibilidades.
const TIPOS_COMPONENTES = Object.freeze([
  { id: 'bastidor', nombre: 'Bastidor', familia: 'estructura' },
  { id: 'montante', nombre: 'Montante', familia: 'estructura' },
  { id: 'larguero', nombre: 'Larguero', familia: 'estructura' },
  { id: 'diagonal', nombre: 'Diagonal', familia: 'estructura' },
  { id: 'travesano', nombre: 'Travesaño', familia: 'estructura' },
  { id: 'marco', nombre: 'Marco', familia: 'estructura' },
  { id: 'arriostramiento', nombre: 'Arriostramiento', familia: 'estructura' },
  { id: 'union', nombre: 'Unión', familia: 'conexiones' },
  { id: 'conector', nombre: 'Conector', familia: 'conexiones' },
  { id: 'bulon', nombre: 'Bulón / tornillo', familia: 'conexiones' },
  { id: 'pasador', nombre: 'Pasador', familia: 'conexiones' },
  { id: 'placa_base', nombre: 'Placa base', familia: 'apoyos' },
  { id: 'calzo', nombre: 'Calzo', familia: 'apoyos' },
  { id: 'anclaje', nombre: 'Anclaje', familia: 'apoyos' },
  { id: 'protector_montante', nombre: 'Protector de montante', familia: 'protecciones' },
  { id: 'protector_bastidor', nombre: 'Protector de bastidor', familia: 'protecciones' },
  { id: 'barrera', nombre: 'Barrera de protección', familia: 'protecciones' },
  { id: 'malla', nombre: 'Malla / panel', familia: 'accesorios' },
  { id: 'tope', nombre: 'Tope', familia: 'accesorios' },
  { id: 'separador', nombre: 'Separador', familia: 'accesorios' },
  { id: 'guia', nombre: 'Guía', familia: 'accesorios' },
  { id: 'rodillo', nombre: 'Rodillo', familia: 'dinamica' },
  { id: 'carril', nombre: 'Carril', familia: 'dinamica' },
  { id: 'viga', nombre: 'Viga', familia: 'entreplanta' },
  { id: 'pilar', nombre: 'Pilar', familia: 'entreplanta' },
  { id: 'piso', nombre: 'Piso / panel de suelo', familia: 'entreplanta' },
  { id: 'escalera', nombre: 'Escalera', familia: 'entreplanta' },
  { id: 'barandilla', nombre: 'Barandilla', familia: 'seguridad' },
  { id: 'rodapie', nombre: 'Rodapié', familia: 'seguridad' },
  { id: 'retenedor', nombre: 'Retenedor / seguro', familia: 'seguridad' },
  { id: 'mensula', nombre: 'Ménsula / brazo de carga', familia: 'soportes' },
  { id: 'fijacion', nombre: 'Fijación / tornillería', familia: 'conexiones' },
  { id: 'proteccion', nombre: 'Protección / defensa', familia: 'protecciones' },
  { id: 'bandeja', nombre: 'Bandeja / estante', familia: 'superficies' },
  { id: 'panel', nombre: 'Panel / cerramiento', familia: 'cerramientos' },
  { id: 'carro', nombre: 'Carro / elemento móvil', familia: 'movimiento' },
  { id: 'freno', nombre: 'Freno / amortiguador', familia: 'movimiento' },
  { id: 'fijacion', nombre: 'Fijación / tornillería', familia: 'conexiones' },
  { id: 'soporte', nombre: 'Soporte / accesorio', familia: 'accesorios' },
  { id: 'sensor', nombre: 'Sensor / detección', familia: 'control' },
  { id: 'accionamiento', nombre: 'Accionamiento / mando', familia: 'control' },
  { id: 'puerta', nombre: 'Puerta / cierre', familia: 'cerramientos' },
  { id: 'escalera', nombre: 'Escalera / acceso', familia: 'accesos' },
  { id: 'barandilla', nombre: 'Barandilla / protección de borde', familia: 'seguridad' },
  { id: 'rodamiento', nombre: 'Rodamiento / eje', familia: 'movimiento' },
  { id: 'tensor', nombre: 'Tensor / varillaje', familia: 'estructura' },
  { id: 'cubierta', nombre: 'Cubierta / remate', familia: 'cerramientos' },
  { id: 'ventilacion', nombre: 'Ventilación', familia: 'control' },
  { id: 'drenaje', nombre: 'Retención / drenaje', familia: 'seguridad' },
  { id: 'ventilacion', nombre: 'Ventilación', familia: 'control' },
  { id: 'otro', nombre: 'Otro elemento', familia: 'otros' }
]);

function listarTiposComponentes() {
  return TIPOS_COMPONENTES.map(tipo => ({ ...tipo }));
}

function validarComponenteInstalacion(componente) {
  if (!componente || typeof componente !== 'object' || Array.isArray(componente)) throw new TypeError('componente debe ser un objeto');
  if (typeof componente.id !== 'string' || !componente.id.trim()) throw new TypeError('componente.id es obligatorio');
  if (!TIPOS_COMPONENTES.some(tipo => tipo.id === componente.tipo)) throw new TypeError('tipo de componente no reconocido');
  if (componente.fabricante !== undefined && typeof componente.fabricante !== 'string') throw new TypeError('fabricante debe ser texto');
  if (componente.referencia !== undefined && typeof componente.referencia !== 'string') throw new TypeError('referencia debe ser texto');
  if (componente.ubicacion !== undefined && typeof componente.ubicacion !== 'string') throw new TypeError('ubicacion debe ser texto');
  return true;
}

module.exports = { TIPOS_COMPONENTES, listarTiposComponentes, validarComponenteInstalacion };

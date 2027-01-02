const escapar = value => String(value ?? '').replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[char]);

function positivo(value, nombre) {
  if (!Number.isFinite(value) || value <= 0) throw new Error(`${nombre} debe ser un número mayor que cero en mm.`);
  return value;
}

function validarFondos(rack, profundidadMm) {
  const fondos = Number(rack.fondos || 1);
  const separacionFondosMm = fondos === 2 ? Number(rack.separacionFondosMm || 0) : 0;
  if (![1, 2].includes(fondos)) throw new Error('El número de fondos debe ser 1 o 2.');
  if (!(separacionFondosMm >= 0) || separacionFondosMm >= profundidadMm) throw new Error('La separación entre fondos debe ser menor que la profundidad total.');
  return { fondos, separacionFondosMm };
}

/** Rectángulos de cada fondo a lo largo del eje de profundidad, en píxeles. */
function tramosFondo(rack, inicio, escala) {
  const fondo = (rack.profundidadMm - rack.separacionFondosMm) / rack.fondos;
  return Array.from({ length: rack.fondos }, (_, i) => ({ desde: inicio + i * (fondo + rack.separacionFondosMm) * escala, tamano: fondo * escala }));
}

function validarModelo(rack) {
  if (!rack || typeof rack !== 'object') throw new Error('Debe aportarse el modelo geométrico de la estantería.');
  if (!String(rack.id || '').trim()) throw new Error('La estantería debe tener identificador.');
  const profundidadMm = positivo(rack.profundidadMm, 'La profundidad');
  const alturaMm = positivo(rack.alturaMm, 'La altura');
  if (!Array.isArray(rack.vanos) || rack.vanos.length === 0) throw new Error('Debe existir al menos un vano.');
  let anchuraTotalMm = 0;
  const vanos = rack.vanos.map((vano, index) => {
    const anchuraMm = positivo(vano.anchuraMm, `La anchura del vano ${index + 1}`);
    if (!Array.isArray(vano.niveles)) throw new Error(`Los niveles del vano ${index + 1} deben ser una lista.`);
    const niveles = vano.niveles.map((nivel, nivelIndex) => {
      if (!String(nivel.id || '').trim()) throw new Error(`El nivel ${nivelIndex + 1} del vano ${index + 1} debe tener identificador.`);
      const cotaMm = Number(nivel.cotaMm);
      if (!Number.isFinite(cotaMm) || cotaMm <= 0 || cotaMm >= alturaMm) {
        throw new Error(`La cota del nivel ${nivel.id} debe ser mayor que cero y menor que la altura total.`);
      }
      return { id: String(nivel.id), cotaMm };
    }).sort((a, b) => a.cotaMm - b.cotaMm);
    anchuraTotalMm += anchuraMm;
    return { id: String(vano.id || `V${index + 1}`), anchuraMm, niveles };
  });
  return {
    id: String(rack.id),
    nombre: String(rack.nombre || rack.id),
    profundidadMm,
    ...validarFondos(rack, profundidadMm),
    alturaMm,
    anchuraTotalMm,
    vanos
  };
}

/** Convierte líneas "anchura: cota, cota" en vanos. Una línea por vano, en mm. */
export function parsearDetalleVanos(texto) {
  return String(texto || '').split('\n').map(linea => linea.trim()).filter(Boolean).map((linea, index) => {
    const partes = linea.split(':');
    const anchuraMm = Number(partes[0]);
    const cotas = String(partes[1] || '').split(',').map(valor => Number(valor.trim()));
    if (partes.length !== 2 || !(anchuraMm > 0) || cotas.some(cota => !(cota > 0))) {
      throw new Error(`Detalle de vanos, línea ${index + 1}: usa el formato "2700: 1500, 3000" (mm).`);
    }
    return {
      id: 'V' + String(index + 1).padStart(2, '0'), anchuraMm,
      niveles: cotas.sort((a, b) => a - b).map((cotaMm, n) => ({ id: 'N' + String(n + 1).padStart(2, '0'), cotaMm }))
    };
  });
}

export const TIPOS_ELEMENTO = ['pilar', 'puerta', 'pasillo', 'libre'];

/** Convierte líneas "tipo: x, y, ancho, fondo" (mm, desde la esquina inferior izquierda) en elementos de nave. */
export function parsearElementosNave(texto) {
  return String(texto || '').split('\n').map(linea => linea.trim()).filter(Boolean).map((linea, index) => {
    const partes = linea.split(':');
    const tipo = partes[0].trim().toLowerCase();
    const valores = String(partes[1] || '').split(',').map(valor => valor.trim());
    const [x, y, ancho, fondo] = valores.map(Number);
    if (partes.length !== 2 || !TIPOS_ELEMENTO.includes(tipo) || valores.length !== 4 || valores.includes('') ||
        !(x >= 0) || !(y >= 0) || !(ancho > 0) || !(fondo > 0)) {
      throw new Error(`Elementos de nave, línea ${index + 1}: usa "pilar|puerta|pasillo|libre: x, y, ancho, fondo" (mm).`);
    }
    return { tipo, x, y, ancho, fondo };
  });
}

function svgBase({ id, nombre, vista, ancho, alto, contenido, cotaPrincipal, cotaSecundaria }) {
  const margin = 90;
  const maxW = 1100;
  const maxH = 680;
  const scale = Math.min((maxW - margin * 2) / ancho, (maxH - margin * 2) / alto);
  const drawW = ancho * scale;
  const drawH = alto * scale;
  const x = (maxW - drawW) / 2;
  const y = 80 + (maxH - 120 - drawH) / 2;
  const body = contenido({ x, y, scale, drawW, drawH });
  const title = escapar(`${id} · ${nombre} · VISTA ${vista}`);
  const dim1 = escapar(cotaPrincipal);
  const dim2 = escapar(cotaSecundaria);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${maxW} ${maxH}" role="img" aria-label="${title}">
  <title>${title}</title>
  <rect x="1" y="1" width="${maxW - 2}" height="${maxH - 2}" fill="white" stroke="#222"/>
  <text x="40" y="42" font-size="24" font-family="Arial" font-weight="bold">${title}</text>
  ${body}
  <text x="${maxW / 2}" y="${maxH - 35}" text-anchor="middle" font-size="18" font-family="Arial">${dim1} · ${dim2}</text>
</svg>`;
}

function dimensionHorizontal(x1, x2, y, label) {
  return `<line x1="${x1}" y1="${y}" x2="${x2}" y2="${y}" stroke="#333"/>
    <line x1="${x1}" y1="${y - 8}" x2="${x1}" y2="${y + 8}" stroke="#333"/>
    <line x1="${x2}" y1="${y - 8}" x2="${x2}" y2="${y + 8}" stroke="#333"/>
    <text x="${(x1 + x2) / 2}" y="${y - 10}" text-anchor="middle" font-size="16" font-family="Arial">${escapar(label)}</text>`;
}

function dimensionVertical(x, y1, y2, label) {
  return `<line x1="${x}" y1="${y1}" x2="${x}" y2="${y2}" stroke="#333"/>
    <line x1="${x - 8}" y1="${y1}" x2="${x + 8}" y2="${y1}" stroke="#333"/>
    <line x1="${x - 8}" y1="${y2}" x2="${x + 8}" y2="${y2}" stroke="#333"/>
    <text transform="translate(${x - 12} ${(y1 + y2) / 2}) rotate(-90)" text-anchor="middle" font-size="16" font-family="Arial">${escapar(label)}</text>`;
}

/**
 * Genera las tres vistas ortogonales de una estantería a partir de geometría explícita.
 * Es una primera representación dimensional: no inventa secciones, uniones, arriostramientos
 * ni capacidades. Esos detalles se incorporarán cuando existan datos geométricos de componente.
 */
export function generarPlanosEstanteria(entrada) {
  const rack = validarModelo(entrada);
  const vanosAcumulados = [];
  let acumulado = 0;
  for (const vano of rack.vanos) {
    vanosAcumulados.push({ ...vano, xInicio: acumulado, xFin: acumulado + vano.anchuraMm });
    acumulado += vano.anchuraMm;
  }
  // Por cota y no por identificador: cada vano puede tener sus propias alturas.
  const niveles = [...new Map(rack.vanos.flatMap(vano => vano.niveles).map(nivel => [nivel.cotaMm, nivel])).values()]
    .sort((a, b) => a.cotaMm - b.cotaMm);
  const firma = vano => `${vano.anchuraMm}:${vano.niveles.map(nivel => nivel.cotaMm).join(',')}`;
  const vanosDistintos = new Set(rack.vanos.map(firma)).size > 1;

  const planta = svgBase({
    ...rack, vista: 'PLANTA', ancho: rack.anchuraTotalMm, alto: rack.profundidadMm,
    cotaPrincipal: `Anchura total: ${rack.anchuraTotalMm} mm`,
    cotaSecundaria: `Profundidad: ${rack.profundidadMm} mm`,
    contenido: ({ x, y, scale, drawW, drawH }) => {
      const separaciones = vanosAcumulados.map(vano => {
        const px = x + vano.xFin * scale;
        return `<line x1="${px}" y1="${y}" x2="${px}" y2="${y + drawH}" stroke="#555" stroke-dasharray="5 4"/>`;
      }).join('');
      const labels = vanosAcumulados.map(vano =>
        `<text x="${x + (vano.xInicio + vano.xFin) * scale / 2}" y="${y + tramosFondo(rack, 0, scale)[0].tamano / 2}" text-anchor="middle" font-size="16" font-family="Arial">${escapar(vano.id)}</text>`
      ).join('');
      const marcos = tramosFondo(rack, y, scale).map(tramo =>
        `<rect data-fondo="1" x="${x}" y="${tramo.desde}" width="${drawW}" height="${tramo.tamano}" fill="none" stroke="#111" stroke-width="4"/>`).join('');
      return `${marcos}${separaciones}${labels}${dimensionHorizontal(x, x + drawW, y - 25, `${rack.anchuraTotalMm} mm`)}${dimensionVertical(x - 30, y, y + drawH, `${rack.profundidadMm} mm`) }`;
    }
  });

  const alzado = svgBase({
    ...rack, vista: 'ALZADO', ancho: rack.anchuraTotalMm, alto: rack.alturaMm,
    cotaPrincipal: `Anchura total: ${rack.anchuraTotalMm} mm`,
    cotaSecundaria: `Altura: ${rack.alturaMm} mm`,
    contenido: ({ x, y, scale, drawW, drawH }) => {
      const postes = vanosAcumulados.map(vano => {
        const px = x + vano.xInicio * scale;
        return `<line x1="${px}" y1="${y}" x2="${px}" y2="${y + drawH}" stroke="#111" stroke-width="5"/>`;
      }).join('') + `<line x1="${x + drawW}" y1="${y}" x2="${x + drawW}" y2="${y + drawH}" stroke="#111" stroke-width="5"/>`;
      const vigas = vanosAcumulados.map(vano => vano.niveles.map(nivel => {
        const py = y + drawH - nivel.cotaMm * scale;
        return `<line x1="${x + vano.xInicio * scale}" y1="${py}" x2="${x + vano.xFin * scale}" y2="${py}" stroke="#245b86" stroke-width="5"/>`;
      }).join('')).join('');
      const etiqueta = (px, py, texto, ancla = 'start') =>
        `<text x="${px}" y="${py}" text-anchor="${ancla}" font-size="14" font-family="Arial">${escapar(texto)}</text>`;
      const cotas = !vanosDistintos
        ? niveles.map(nivel => etiqueta(x + drawW - 8, y + drawH - nivel.cotaMm * scale - 7, `${nivel.id} · ${nivel.cotaMm} mm`, 'end')).join('')
        : vanosAcumulados.map(vano => {
          const centro = x + (vano.xInicio + vano.xFin) * scale / 2;
          return vano.niveles.map(nivel => etiqueta(centro, y + drawH - nivel.cotaMm * scale - 7, `${nivel.id} · ${nivel.cotaMm} mm`, 'middle')).join('') +
            etiqueta(centro, y + drawH - 8, `${vano.id} · ${vano.anchuraMm} mm`, 'middle');
        }).join('');
      return `<rect x="${x}" y="${y}" width="${drawW}" height="${drawH}" fill="none" stroke="#111" stroke-width="2"/>${postes}${vigas}${cotas}${dimensionHorizontal(x, x + drawW, y - 25, `${rack.anchuraTotalMm} mm`)}${dimensionVertical(x - 30, y, y + drawH, `${rack.alturaMm} mm`)}`;
    }
  });

  const perfil = svgBase({
    ...rack, vista: 'PERFIL', ancho: rack.profundidadMm, alto: rack.alturaMm,
    cotaPrincipal: `Profundidad: ${rack.profundidadMm} mm`,
    cotaSecundaria: `Altura: ${rack.alturaMm} mm`,
    contenido: ({ x, y, scale, drawW, drawH }) => {
      const lineas = niveles.map(nivel => {
        const py = y + drawH - nivel.cotaMm * scale;
        return tramosFondo(rack, x, scale).map(tramo => `<line x1="${tramo.desde}" y1="${py}" x2="${tramo.desde + tramo.tamano}" y2="${py}" stroke="#245b86" stroke-width="4"/>`).join('');
      }).join('');
      const marcos = tramosFondo(rack, x, scale).map(tramo =>
        `<rect data-fondo="1" x="${tramo.desde}" y="${y}" width="${tramo.tamano}" height="${drawH}" fill="none" stroke="#111" stroke-width="5"/>`).join('');
      return `${marcos}${lineas}${dimensionHorizontal(x, x + drawW, y - 25, `${rack.profundidadMm} mm`)}${dimensionVertical(x - 30, y, y + drawH, `${rack.alturaMm} mm`)}`;
    }
  });

  const dimensiones = {
    anchuraTotalMm: rack.anchuraTotalMm,
    profundidadMm: rack.profundidadMm,
    alturaMm: rack.alturaMm,
    numeroVanos: rack.vanos.length,
    numeroNiveles: Math.max(...rack.vanos.map(vano => vano.niveles.length))
  };
  return Object.freeze([
    Object.freeze({ vista: 'PLANTA', formato: 'SVG', identificador: rack.id, dimensiones, svg: planta }),
    Object.freeze({ vista: 'ALZADO', formato: 'SVG', identificador: rack.id, dimensiones, svg: alzado }),
    Object.freeze({ vista: 'PERFIL', formato: 'SVG', identificador: rack.id, dimensiones, svg: perfil })
  ]);
}

/**
 * Plano general de implantación. Las coordenadas X/Y se miden desde el origen
 * inferior izquierdo de la nave, en mm. La orientación de 90/270 intercambia
 * la envolvente en planta; los elementos de nave son rectángulos declarados por el usuario.
 */
export function generarPlanoGeneralInstalacion(modelos = [], elementos = []) {
  if (!Array.isArray(modelos) || modelos.length === 0) throw new Error('Añade al menos una estantería para generar la planta general.');
  const naveAnchoMm = Number(modelos[0].naveAnchoMm);
  const naveLongitudMm = Number(modelos[0].naveLongitudMm);
  positivo(naveAnchoMm, 'La anchura de nave');
  positivo(naveLongitudMm, 'La longitud de nave');
  if (modelos.some(modelo => Number(modelo.naveAnchoMm) !== naveAnchoMm || Number(modelo.naveLongitudMm) !== naveLongitudMm)) {
    throw new Error('Todas las estanterías deben compartir las mismas dimensiones interiores de nave.');
  }
  const racks = modelos.map(modelo => {
    const x = Number(modelo.posicionXMm);
    const y = Number(modelo.posicionYMm);
    const orientacion = Number(modelo.orientacionGrados || 0);
    if (!Number.isFinite(x) || x < 0 || !Number.isFinite(y) || y < 0) throw new Error('Las coordenadas de cada estantería deben ser números no negativos en mm.');
    if (![0,90,180,270].includes(orientacion)) throw new Error('La orientación solo puede ser 0, 90, 180 o 270 grados.');
    const anchura = modelo.vanos.reduce((sum,vano) => sum + Number(vano.anchuraMm),0);
    const profundidad = positivo(Number(modelo.profundidadMm),'La profundidad de estantería');
    const footprintWidth = orientacion % 180 === 0 ? anchura : profundidad;
    const footprintDepth = orientacion % 180 === 0 ? profundidad : anchura;
    if (x + footprintWidth > naveAnchoMm || y + footprintDepth > naveLongitudMm) {
      throw new Error(`La estantería ${modelo.identificador} queda fuera de los límites de la nave.`);
    }
    return { id:String(modelo.identificador), nombre:String(modelo.nombre || modelo.identificador), x, y,
      width:footprintWidth, depth:footprintDepth, orientacion, fondos: Number(modelo.fondos || 1) };
  });
  for (let i = 0; i < racks.length; i++) {
    for (let j = i + 1; j < racks.length; j++) {
      const a = racks[i], b = racks[j];
      const overlap = a.x < b.x + b.width && a.x + a.width > b.x &&
        a.y < b.y + b.depth && a.y + a.depth > b.y;
      if (overlap) throw new Error(`Las estanterías ${a.id} y ${b.id} se solapan en la planta.`);
    }
  }
  const conflictos = [];
  const conflictivas = new Set();
  elementos.forEach((elemento, index) => {
    if (elemento.x + elemento.ancho > naveAnchoMm || elemento.y + elemento.fondo > naveLongitudMm) {
      throw new Error(`El elemento ${index + 1} (${elemento.tipo}) queda fuera de los límites de la nave.`);
    }
    for (const rack of racks) {
      if (rack.x < elemento.x + elemento.ancho && rack.x + rack.width > elemento.x &&
          rack.y < elemento.y + elemento.fondo && rack.y + rack.depth > elemento.y) {
        conflictos.push(`${rack.id} interfiere con ${elemento.tipo} ${index + 1}`);
        conflictivas.add(rack.id);
      }
    }
  });
  const canvasWidth = 1100, canvasHeight = 760, margin = 90;
  const scale = Math.min((canvasWidth - margin*2)/naveAnchoMm,(canvasHeight-margin*2)/naveLongitudMm);
  const drawW = naveAnchoMm*scale, drawH = naveLongitudMm*scale;
  // Si las estanterías ocupan poco dentro de la nave, se añade un detalle ampliado a la derecha.
  const minX = Math.min(...racks.map(r => r.x)), maxX = Math.max(...racks.map(r => r.x + r.width));
  const minY = Math.min(...racks.map(r => r.y)), maxY = Math.max(...racks.map(r => r.y + r.depth));
  const conDetalle = drawW <= 400 && (maxX - minX) * scale < drawW * 0.5;
  const ox = conDetalle ? 60 : (canvasWidth-drawW)/2, oy = (canvasHeight-drawH)/2;
  const rects = racks.map(rack => {
    const x = ox + rack.x*scale;
    const y = oy + drawH - (rack.y+rack.depth)*scale;
    return `<rect x="${x}" y="${y}" width="${rack.width*scale}" height="${rack.depth*scale}" fill="#e8eef6" stroke="${conflictivas.has(rack.id) ? '#b42318' : '#172b4d'}" stroke-width="${conflictivas.has(rack.id) ? 5 : 2}"/>${conDetalle ? '' : `<text x="${x+rack.width*scale/2}" y="${y+rack.depth*scale/2}" text-anchor="middle" dominant-baseline="middle" font-size="14" font-family="Arial">${escapar(rack.id)} · ${rack.orientacion}°</text>`}`;
  }).join('');
  const estilos = { pilar: 'fill="#475467"', puerta: 'fill="#b54708"', pasillo: 'fill="#f2f4f7" stroke="#667085" stroke-dasharray="8 5"', libre: 'fill="#ecfdf3" stroke="#067647" stroke-dasharray="4 4"' };
  const dibujoElementos = elementos.map((elemento, index) => {
    const x = ox + elemento.x * scale, y = oy + drawH - (elemento.y + elemento.fondo) * scale;
    const w = elemento.ancho * scale, h = elemento.fondo * scale;
    const nombre = elemento.tipo === 'pasillo' ? `pasillo ${index + 1} · ${Math.min(elemento.ancho, elemento.fondo)} mm` : `${elemento.tipo} ${index + 1}`;
    const cabe = w > nombre.length * 7 && h > 16;
    const texto = cabe ? `<text x="${x + w / 2}" y="${y + h / 2}" text-anchor="middle" dominant-baseline="middle" font-size="13" font-family="Arial">${escapar(nombre)}</text>` : '';
    return `<rect data-elemento="${elemento.tipo}" x="${x}" y="${y}" width="${w}" height="${h}" ${estilos[elemento.tipo]}/>${cabe && elemento.tipo !== 'pilar' && elemento.tipo !== 'puerta' ? texto : ''}`;
  }).join('');
  const leyenda = elementos.length ? `<text x="35" y="66" font-size="14" font-family="Arial">Gris oscuro: pilar · Naranja: puerta · Discontinuo: pasillo o zona libre · Rojo: interferencia</text>` : '';
  let detalle = '';
  if (conDetalle) {
    const caja = { x: 500, y: 130, ancho: 560, alto: 520 };
    const k = Math.min(caja.ancho / (maxX - minX), caja.alto / (maxY - minY));
    const dx = caja.x + (caja.ancho - (maxX - minX) * k) / 2;
    const dy = caja.y + (caja.alto - (maxY - minY) * k) / 2;
    detalle = `<text x="${caja.x}" y="100" font-size="18" font-family="Arial" font-weight="bold">DETALLE DE ESTANTERÍAS (ampliado)</text>` +
      racks.map(rack => {
        const x = dx + (rack.x - minX) * k, y = dy + (maxY - rack.y - rack.depth) * k;
        return `<rect x="${x}" y="${y}" width="${rack.width * k}" height="${rack.depth * k}" fill="#e8eef6" stroke="#172b4d" stroke-width="2"/>
      <text x="${x + rack.width * k / 2}" y="${y + rack.depth * k / 2}" text-anchor="middle" dominant-baseline="middle" font-size="18" font-family="Arial">${escapar(rack.id)} · ${rack.orientacion}°</text>`;
      }).join('');
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${canvasWidth} ${canvasHeight}" role="img" aria-label="Plano general de planta de instalación">
    <title>Plano general de planta · ${naveAnchoMm} × ${naveLongitudMm} mm</title>
    <rect x="1" y="1" width="${canvasWidth-2}" height="${canvasHeight-2}" fill="white" stroke="#222"/>
    <text x="35" y="42" font-size="24" font-family="Arial" font-weight="bold">PLANTA GENERAL DE INSTALACIÓN</text>
    <rect x="${ox}" y="${oy}" width="${drawW}" height="${drawH}" fill="none" stroke="#111" stroke-width="4"/>
    ${dibujoElementos}
    ${rects}
    ${leyenda}
    ${detalle}
    <text x="${canvasWidth/2}" y="${canvasHeight-25}" text-anchor="middle" font-size="17" font-family="Arial">Nave: ${naveAnchoMm} × ${naveLongitudMm} mm · Origen X/Y: esquina inferior izquierda</text>
  </svg>`;
  return Object.freeze({ vista:'PLANTA_GENERAL', formato:'SVG', dimensiones:{naveAnchoMm,naveLongitudMm,numeroEstanterias:racks.length}, conflictos, svg });
}

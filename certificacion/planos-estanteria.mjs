const escapar = value => String(value ?? '').replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[char]);

function positivo(value, nombre) {
  if (!Number.isFinite(value) || value <= 0) throw new Error(`${nombre} debe ser un número mayor que cero en mm.`);
  return value;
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
    alturaMm,
    anchuraTotalMm,
    vanos
  };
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
    <text x="${x - 12}" y="${(y1 + y2) / 2}" text-anchor="end" font-size="16" font-family="Arial">${escapar(label)}</text>`;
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
  const niveles = [...new Map(rack.vanos.flatMap(vano => vano.niveles).map(nivel => [nivel.id, nivel])).values()]
    .sort((a, b) => a.cotaMm - b.cotaMm);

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
        `<text x="${x + (vano.xInicio + vano.xFin) * scale / 2}" y="${y + drawH / 2}" text-anchor="middle" font-size="16" font-family="Arial">${escapar(vano.id)}</text>`
      ).join('');
      return `<rect x="${x}" y="${y}" width="${drawW}" height="${drawH}" fill="none" stroke="#111" stroke-width="4"/>${separaciones}${labels}${dimensionHorizontal(x, x + drawW, y - 25, `${rack.anchuraTotalMm} mm`)}${dimensionVertical(x - 30, y, y + drawH, `${rack.profundidadMm} mm`) }`;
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
      const cotas = niveles.map(nivel => {
        const py = y + drawH - nivel.cotaMm * scale;
        return `<text x="${x + drawW + 12}" y="${py + 5}" font-size="14" font-family="Arial">${escapar(nivel.id)} · ${nivel.cotaMm} mm</text>`;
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
        return `<line x1="${x}" y1="${py}" x2="${x + drawW}" y2="${py}" stroke="#245b86" stroke-width="4"/>`;
      }).join('');
      return `<rect x="${x}" y="${y}" width="${drawW}" height="${drawH}" fill="none" stroke="#111" stroke-width="5"/>${lineas}${dimensionHorizontal(x, x + drawW, y - 25, `${rack.profundidadMm} mm`)}${dimensionVertical(x - 30, y, y + drawH, `${rack.alturaMm} mm`)}`;
    }
  });

  const dimensiones = {
    anchuraTotalMm: rack.anchuraTotalMm,
    profundidadMm: rack.profundidadMm,
    alturaMm: rack.alturaMm,
    numeroVanos: rack.vanos.length,
    numeroNiveles: niveles.length
  };
  return Object.freeze([
    Object.freeze({ vista: 'PLANTA', formato: 'SVG', identificador: rack.id, dimensiones, svg: planta }),
    Object.freeze({ vista: 'ALZADO', formato: 'SVG', identificador: rack.id, dimensiones, svg: alzado }),
    Object.freeze({ vista: 'PERFIL', formato: 'SVG', identificador: rack.id, dimensiones, svg: perfil })
  ]);
}

// Pruebas de navegador: informe con estilos, descarga de planos y arranque sin conexión.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const raiz = fileURLToPath(new URL('..', import.meta.url));
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const servidor = createServer(async (req, res) => {
  const ruta = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname));
  try {
    const cuerpo = await readFile(join(raiz, ruta.endsWith('/') ? ruta + 'index.html' : ruta));
    res.writeHead(200, { 'content-type': TIPOS[extname(ruta) || '.html'] || 'application/octet-stream', 'cache-control': 'no-store' });
    res.end(cuerpo);
  } catch { res.writeHead(404).end(); }
});
await new Promise(ok => servidor.listen(0, ok));
const url = `http://localhost:${servidor.address().port}/`;
const navegador = await chromium.launch();
const fallos = [];
const comprobar = async (nombre, fn) => {
  try { await fn(); console.log('OK:', nombre); }
  catch (error) { fallos.push(nombre); console.log('FALLO:', nombre, '-', error.message.split('\n')[0]); }
};

async function prepararProyecto() {
  const contexto = await navegador.newContext({ acceptDownloads: true });
  const pagina = await contexto.newPage();
  pagina.setDefaultTimeout(8000);
  await pagina.goto(url);
  await pagina.fill('#nombreEspacio', 'Prueba');
  await pagina.click('#formEspacio button');
  await pagina.fill('#nombreProyecto', 'P1');
  await pagina.locator('form:has(#nombreProyecto) button[type=submit]').click();
  await pagina.waitForFunction(() => document.querySelector('#proyectoExpediente')?.value);
  return { contexto, pagina };
}

await comprobar('arranca sin conexión tras la primera visita', async () => {
  const contexto = await navegador.newContext();
  const pagina = await contexto.newPage();
  await pagina.goto(url);
  await pagina.evaluate(() => navigator.serviceWorker.ready);
  await contexto.setOffline(true);
  await pagina.reload();
  // #estadoAlmacen solo se rellena cuando app.js ha cargado todos sus módulos y abierto IndexedDB.
  await pagina.waitForFunction(() => document.querySelector('#estadoAlmacen').textContent.trim(), null, { timeout: 5000 });
  await contexto.close();
});

await comprobar('se descargan las vistas SVG de cada estantería', async () => {
  const { contexto, pagina } = await prepararProyecto();
  await pagina.fill('#rackIdentificador', 'R-01');
  await pagina.fill('#rackNombre', 'A');
  await pagina.click('#formGeometria button[type=submit]');
  const botones = pagina.locator('#listaPlanos [data-plano]');
  await botones.first().waitFor();
  assert.equal(await botones.count(), 3);
  for (let i = 0; i < 3; i++) {
    const [descarga] = await Promise.all([pagina.waitForEvent('download', { timeout: 3000 }), botones.nth(i).click()]);
    assert.match(descarga.suggestedFilename(), /^R-01-.+\.svg$/);
  }
  await contexto.close();
});

await comprobar('el informe consolidado aplica sus estilos', async () => {
  const { contexto, pagina } = await prepararProyecto();
  const [informe] = await Promise.all([pagina.waitForEvent('popup'), pagina.click('button:has-text("informe consolidado")')]);
  await informe.waitForFunction(() => getComputedStyle(document.querySelector('.estado') || document.body).borderTopStyle === 'solid', null, { timeout: 5000 });
  await contexto.close();
});

await comprobar('la maquetación del informe no corta textos ni separa la firma', async () => {
  const { contexto, pagina } = await prepararProyecto();
  await pagina.fill('#rackIdentificador', 'R-01');
  await pagina.fill('#rackNombre', 'A');
  await pagina.click('#formGeometria button[type=submit]');
  await pagina.locator('#listaPlanos [data-plano]').first().waitFor();
  const [informe] = await Promise.all([pagina.waitForEvent('popup'), pagina.click('button:has-text("informe consolidado")')]);
  await informe.waitForSelector('.firma');
  await informe.setViewportSize({ width: 794, height: 1123 });
  await informe.waitForFunction(() => getComputedStyle(document.querySelector('.estado')).borderTopStyle === 'solid');
  const r = await informe.evaluate(() => {
    const fuera = [...document.querySelectorAll('.svg svg')].flatMap(svg => {
      const m = svg.getBoundingClientRect();
      return [...svg.querySelectorAll('text')].filter(t => {
        const b = t.getBoundingClientRect();
        return b.left < m.left || b.right > m.right || b.top < m.top || b.bottom > m.bottom;
      }).map(t => t.textContent);
    });
    const tabla = [...document.querySelectorAll('table')].find(t => t.textContent.includes('Limitaciones'));
    const partidas = [];
    for (const celda of tabla.querySelectorAll('th,td')) {
      const nodo = celda.firstChild;
      if (!nodo || nodo.nodeType !== 3) continue;
      for (const m of nodo.textContent.matchAll(/\S+/g)) {
        const rango = document.createRange();
        rango.setStart(nodo, m.index); rango.setEnd(nodo, m.index + m[0].length);
        if (rango.getClientRects().length > 1) partidas.push(m[0]);
      }
    }
    return { fuera, partidas, firma: getComputedStyle(document.querySelector('.cierre') || document.body).breakInside,
      detalle: document.body.textContent.includes('DETALLE DE ESTANTERÍAS') };
  });
  assert.deepEqual(r.fuera, [], 'textos fuera del plano');
  assert.deepEqual([...new Set(r.partidas)], [], 'palabras partidas');
  assert.equal(r.firma, 'avoid');
  assert.ok(r.detalle, 'falta el detalle ampliado');
  await contexto.close();
});

await comprobar('admite vanos con anchuras y niveles distintos', async () => {
  const { contexto, pagina } = await prepararProyecto();
  await pagina.fill('#rackIdentificador', 'R-02');
  await pagina.fill('#rackNombre', 'Mixta');
  await pagina.fill('#rackDetalleVanos', '2700: 1500, 3000, 4500\n1800: 1750, 3500');
  await pagina.click('#formGeometria button[type=submit]');
  await pagina.locator('#listaPlanos [data-plano]').first().waitFor();
  const svg = await pagina.locator('#listaPlanos .vista-plano svg').allInnerTexts().catch(() => []);
  const textos = await pagina.locator('#listaPlanos .vista-plano svg text').allTextContents();
  for (const esperado of ['N01 · 1500 mm', 'N01 · 1750 mm', 'N03 · 4500 mm', 'N02 · 3500 mm', 'V01 · 2700 mm', 'V02 · 1800 mm']) {
    assert.ok(textos.includes(esperado), 'falta ' + esperado + ' ' + svg.length);
  }
  const solapes = await pagina.locator('#listaPlanos .vista-plano svg').evaluateAll(lista => lista.flatMap(svg => {
    const cajas = [...svg.querySelectorAll('text')].map(t => [t.textContent, t.getBoundingClientRect()]);
    return cajas.flatMap(([a, r], i) => cajas.slice(i + 1)
      .filter(([, q]) => r.left < q.right && r.right > q.left && r.top < q.bottom && r.bottom > q.top)
      .map(([b]) => a + ' / ' + b));
  }));
  assert.deepEqual(solapes, [], 'textos solapados');
  const [informe] = await Promise.all([pagina.waitForEvent('popup'), pagina.click('button:has-text("informe consolidado")')]);
  await informe.waitForSelector('.firma');
  const filas = await informe.locator('table.vanos tbody tr').allInnerTexts();
  assert.deepEqual(filas.map(f => f.replace(/\s+/g, ' ').trim()), ['V01 2700 1500, 3000, 4500', 'V02 1800 1750, 3500']);
  await contexto.close();
});

await comprobar('rechaza un detalle de vanos mal escrito', async () => {
  const { contexto, pagina } = await prepararProyecto();
  await pagina.fill('#rackIdentificador', 'R-03');
  await pagina.fill('#rackNombre', 'Error');
  await pagina.fill('#rackDetalleVanos', '2700 1500, 3000');
  await pagina.click('#formGeometria button[type=submit]');
  await pagina.waitForFunction(() => document.querySelector('#estado').textContent.includes('línea 1'));
  assert.equal(await pagina.locator('#listaPlanos [data-plano]').count(), 0);
  await contexto.close();
});

await comprobar('dibuja doble fondo, elementos de nave y avisa de interferencias', async () => {
  const { contexto, pagina } = await prepararProyecto();
  await pagina.fill('#naveAncho', '20000');
  await pagina.fill('#naveLongitud', '12000');
  await pagina.fill('#rackIdentificador', 'R-DF');
  await pagina.fill('#rackNombre', 'Doble');
  await pagina.fill('#rackProfundidad', '2400');
  await pagina.selectOption('#rackFondos', '2');
  await pagina.fill('#rackSeparacion', '200');
  await pagina.click('#formGeometria button[type=submit]');
  await pagina.locator('#listaPlanos [data-plano]').first().waitFor();
  assert.equal(await pagina.locator('#listaPlanos svg rect[data-fondo]').count(), 4, 'dos fondos en planta y dos en perfil');
  await pagina.fill('#elementosNave', 'pilar: 1000, 1000, 400, 400\npasillo: 0, 2400, 20000, 3000\npuerta: 8000, 0, 3000, 200');
  await pagina.click('#formElementos button[type=submit]');
  await pagina.waitForFunction(() => document.querySelector('#planoGeneral').textContent.includes('Interferencia'));
  assert.equal(await pagina.locator('#planoGeneral svg [data-elemento]').count(), 3);
  const [informe] = await Promise.all([pagina.waitForEvent('popup'), pagina.click('button:has-text("informe consolidado")')]);
  await informe.waitForSelector('.firma');
  assert.equal(await informe.locator('table.elementos tbody tr').count(), 3);
  const texto = await informe.textContent('body');
  assert.ok(texto.includes('R-DF interfiere con pilar'), 'falta la interferencia');
  assert.ok(texto.includes('Doble fondo'));
  await contexto.close();
});

await comprobar('no corta cotas en estanterías anchas', async () => {
  const { contexto, pagina } = await prepararProyecto();
  await pagina.fill('#rackIdentificador', 'R-W');
  await pagina.fill('#rackNombre', 'Ancha');
  await pagina.fill('#rackVanos', '2700,2700,2700,2700');
  await pagina.click('#formGeometria button[type=submit]');
  await pagina.locator('#listaPlanos [data-plano]').first().waitFor();
  const fuera = await pagina.locator('#listaPlanos .vista-plano svg').evaluateAll(lista => lista.flatMap(svg => {
    const m = svg.getBoundingClientRect();
    return [...svg.querySelectorAll('text')].filter(t => { const b = t.getBoundingClientRect(); return b.left < m.left || b.right > m.right; }).map(t => t.textContent);
  }));
  assert.deepEqual(fuera, []);
  await contexto.close();
});

await comprobar('emite certificado solo con todo completo y lo retira si cambia la geometría', async () => {
  const { contexto, pagina } = await prepararProyecto();
  const estado = texto => pagina.waitForFunction(t => document.querySelector('#estado').textContent.includes(t), texto);
  const guardarRack = async id => {
    await pagina.fill('#rackIdentificador', id);
    await pagina.fill('#rackNombre', id);
    await pagina.click('#formGeometria button[type=submit]');
    await estado('Geometría guardada');
  };
  const titulo = async () => {
    const [informe] = await Promise.all([pagina.waitForEvent('popup'), pagina.click('button:has-text("informe consolidado")')]);
    await informe.waitForSelector('.firma');
    const datos = { h1: await informe.textContent('h1'), cuerpo: await informe.textContent('body') };
    await informe.close();
    return datos;
  };
  await guardarRack('R-C');
  await pagina.fill('#ingNombre', 'Ana Prueba');
  await pagina.fill('#ingTitulacion', 'Ingeniera industrial');
  await pagina.click('#formIngeniero button[type=submit]');
  await estado('ingeniero guardados');
  await pagina.fill('#fechaInstalacion', '2026-12-01');
  await pagina.fill('#fechaEvaluacion', '2027-01-02');
  await pagina.selectOption('#condicionInstalacion', 'NUEVA');
  await pagina.click('#formAntiguedad button[type=submit]');
  await pagina.waitForFunction(() => document.querySelector('#resultadoIT').textContent.includes('NO EXIGIBLE'));
  await pagina.selectOption('#tipoValidacion', 'DOCUMENTAL');
  await pagina.selectOption('#estadoValidacion', 'CONFORME');
  await pagina.fill('#alcanceValidacion', 'Total');
  await pagina.fill('#criteriosValidacion', 'Criterio');
  await pagina.fill('#resultadoValidacion', 'Cumple');
  await pagina.click('#formValidacionTecnica button[type=submit]');
  await estado('responsable, norma aplicada y justificación');
  assert.equal((await titulo()).h1, 'Informe técnico consolidado de validación');
  await pagina.fill('#normaValidacion', 'Norma de prueba');
  await pagina.fill('#justificacionValidacion', 'Justificación de prueba');
  await pagina.fill('#responsableValidacion', 'Ana Prueba');
  for (const tipo of ['DOCUMENTAL', 'ESTATICA', 'MONTAJE', 'COMPONENTES', 'CARGAS', 'USO']) {
    await pagina.evaluate(() => { document.querySelector('#estado').textContent = ''; });
    await pagina.selectOption('#tipoValidacion', tipo);
    await pagina.click('#formValidacionTecnica button[type=submit]');
    await estado('Validación guardada');
  }
  const certificado = await titulo();
  assert.equal(certificado.h1, 'Certificado de validación técnica', certificado.cuerpo.slice(0, 600));
  assert.ok(certificado.cuerpo.includes('Ana Prueba, Ingeniera industrial, certifica bajo su responsabilidad'));
  await pagina.evaluate(() => { document.querySelector('#estado').textContent = ''; });
  await pagina.fill('#rackX', '8000');
  await guardarRack('R-D');
  const despues = await titulo();
  assert.equal(despues.h1, 'Informe técnico consolidado de validación');
  assert.ok(despues.cuerpo.includes('la geometría cambió después de validar'));
  await contexto.close();
});

await navegador.close();
servidor.close();
process.exit(fallos.length ? 1 : 0);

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

await navegador.close();
servidor.close();
process.exit(fallos.length ? 1 : 0);

import { validarDatoTecnico } from '../../certificacion/datos-tecnicos.mjs';

const DB_NAME = 'pilot-racks-local';
const DB_VERSION = 3;
const STORES = ['espacios', 'proyectos', 'documentos', 'auditoria', 'metodos', 'componentes', 'datosTecnicos'];

function abrirDB() {
  return new Promise((resolve, reject) => {
    if (!('indexedDB' in window)) {
      reject(new Error('Este navegador no dispone de IndexedDB. No se puede iniciar el almacenamiento local.'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains('espacios')) db.createObjectStore('espacios', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('proyectos')) {
        const store = db.createObjectStore('proyectos', { keyPath: 'id' });
        store.createIndex('espacioId', 'espacioId', { unique: false });
      }
      if (!db.objectStoreNames.contains('documentos')) {
        const store = db.createObjectStore('documentos', { keyPath: 'id' });
        store.createIndex('espacioId', 'espacioId', { unique: false });
      }
      if (!db.objectStoreNames.contains('auditoria')) {
        const store = db.createObjectStore('auditoria', { keyPath: 'id' });
        store.createIndex('espacioId', 'espacioId', { unique: false });
      }
      if (!db.objectStoreNames.contains('metodos')) {
        const store = db.createObjectStore('metodos', { keyPath: 'id' });
        store.createIndex('espacioId', 'espacioId', { unique: false });
        store.createIndex('proyectoId', 'proyectoId', { unique: false });
      }
      if (!db.objectStoreNames.contains('componentes')) {
        const store = db.createObjectStore('componentes', { keyPath: 'id' });
        store.createIndex('espacioId', 'espacioId', { unique: false });
        store.createIndex('proyectoId', 'proyectoId', { unique: false });
      }
      if (!db.objectStoreNames.contains('datosTecnicos')) {
        const store = db.createObjectStore('datosTecnicos', { keyPath: 'id' });
        store.createIndex('espacioId', 'espacioId', { unique: false });
        store.createIndex('proyectoId', 'proyectoId', { unique: false });
        store.createIndex('documentoId', 'documentoId', { unique: false });
        store.createIndex('datoRaizId', 'datoRaizId', { unique: false });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('No se pudo abrir la base local.'));
    request.onblocked = () => reject(new Error('Cierra otras pestañas de Pilot_racks para completar la actualización local.'));
  });
}

function transaccion(db, stores, mode, ejecutar) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(stores, mode);
    let resultado;
    try { resultado = ejecutar(tx); } catch (error) { reject(error); return; }
    tx.oncomplete = () => resolve(resultado);
    tx.onerror = () => reject(tx.error || new Error('Falló la transacción local.'));
    tx.onabort = () => reject(tx.error || new Error('La transacción local fue cancelada.'));
  });
}

function peticion(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Falló la operación local.'));
  });
}

function id() {
  if (crypto.randomUUID) return crypto.randomUUID();
  return 'pr-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2);
}

function leerTodos(store) {
  return peticion(store.getAll());
}

async function hashArchivo(file) {
  if (!crypto.subtle) throw new Error('SHA-256 requiere un contexto seguro HTTPS o localhost.');
  const bytes = await file.arrayBuffer();
  const hash = await crypto.subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(hash)].map(value => value.toString(16).padStart(2, '0')).join('');
}

async function registrarEvento(db, espacioId, tipo, detalle) {
  const evento = { id: id(), espacioId, tipo, detalle, fecha: new Date().toISOString() };
  await transaccion(db, ['auditoria'], 'readwrite', tx => tx.objectStore('auditoria').add(evento));
}

export async function iniciarAlmacenLocal() {
  const db = await abrirDB();
  let persistente = false;
  if (navigator.storage?.persist) {
    try { persistente = await navigator.storage.persist(); } catch { /* La persistencia depende del navegador. */ }
  }
  return {
    persistente,
    crearEspacio: async ({ nombre, profesional = '' }) => {
      const limpio = String(nombre || '').trim();
      if (!limpio) throw new Error('Indica un nombre para el espacio de trabajo.');
      const espacio = { id: id(), schemaVersion: 1, nombre: limpio, profesional: String(profesional).trim(), creado: new Date().toISOString(), actualizado: new Date().toISOString() };
      await transaccion(db, ['espacios'], 'readwrite', tx => tx.objectStore('espacios').add(espacio));
      return espacio;
    },
    listarEspacios: () => peticion(db.transaction(['espacios'], 'readonly').objectStore('espacios').getAll()),
    crearProyecto: async (espacioId, datos) => {
      const espacio = await peticion(db.transaction(['espacios'], 'readonly').objectStore('espacios').get(espacioId));
      if (!espacio) throw new Error('El espacio de trabajo no existe en este dispositivo.');
      const nombre = String(datos.nombre || '').trim();
      if (!nombre) throw new Error('El proyecto necesita un nombre.');
      const proyecto = { id: id(), espacioId, nombre, cliente: String(datos.cliente || '').trim(), sistema: String(datos.sistema || 'Sin clasificar'), estado: 'BORRADOR', creado: new Date().toISOString(), actualizado: new Date().toISOString() };
      await transaccion(db, ['proyectos'], 'readwrite', tx => tx.objectStore('proyectos').add(proyecto));
      await registrarEvento(db, espacioId, 'PROYECTO_CREADO', { proyectoId: proyecto.id, nombre });
      return proyecto;
    },
    listarProyectos: async espacioId => {
      const store = db.transaction(['proyectos'], 'readonly').objectStore('proyectos');
      return peticion(store.index('espacioId').getAll(espacioId));
    },
    guardarMetodo: async (espacioId, proyectoId, datos = {}) => {
      const proyecto = await peticion(db.transaction(['proyectos'], 'readonly').objectStore('proyectos').get(proyectoId));
      if (!proyecto || proyecto.espacioId !== espacioId) throw new Error('Selecciona un proyecto perteneciente al espacio activo.');
      const nombre = String(datos.nombre || '').trim();
      if (!nombre) throw new Error('El método necesita un nombre.');
      const documentoId = String(datos.documentoId || '').trim() || null;
      if (documentoId) { const documento = await peticion(db.transaction(['documentos'], 'readonly').objectStore('documentos').get(documentoId)); if (!documento || documento.espacioId !== espacioId) throw new Error('El documento de origen no pertenece al espacio activo.'); }
      const metodo = { id: id(), espacioId, proyectoId, nombre, disciplina: String(datos.disciplina || 'Estructural'), version: String(datos.version || '1.0'), objetivo: String(datos.objetivo || '').trim(), alcance: String(datos.alcance || '').trim(), entradas: String(datos.entradas || '').trim(), procedimiento: String(datos.procedimiento || '').trim(), limitaciones: String(datos.limitaciones || '').trim(), documentoId, estado: 'PENDIENTE_VALIDACION', ejecutable: false, creado: new Date().toISOString(), actualizado: new Date().toISOString() };
      await transaccion(db, ['metodos'], 'readwrite', tx => tx.objectStore('metodos').add(metodo));
      await registrarEvento(db, espacioId, 'METODO_REGISTRADO_PENDIENTE', { metodoId: metodo.id, proyectoId, nombre, documentoId: metodo.documentoId });
      return metodo;
    },
    listarMetodos: async espacioId => {
      const store = db.transaction(['metodos'], 'readonly').objectStore('metodos');
      return peticion(store.index('espacioId').getAll(espacioId));
    },
    guardarComponente: async (espacioId, proyectoId, datos = {}) => {
      const proyecto = await peticion(db.transaction(['proyectos'], 'readonly').objectStore('proyectos').get(proyectoId));
      if (!proyecto || proyecto.espacioId !== espacioId) throw new Error('Selecciona un proyecto perteneciente al espacio activo.');
      const tipo = String(datos.tipo || '').trim();
      const nombre = String(datos.nombre || '').trim();
      if (!tipo || !nombre) throw new Error('El tipo y el nombre del componente son obligatorios.');
      const documentoId = String(datos.documentoId || '').trim() || null;
      if (documentoId) { const documento = await peticion(db.transaction(['documentos'], 'readonly').objectStore('documentos').get(documentoId)); if (!documento || documento.espacioId !== espacioId) throw new Error('El documento asociado no pertenece al espacio activo.'); }
      const componente = { id: id(), espacioId, proyectoId, tipo, nombre, fabricante: String(datos.fabricante || '').trim(), referencia: String(datos.referencia || '').trim(), ubicacion: String(datos.ubicacion || '').trim(), documentoId, notas: String(datos.notas || '').trim(), estadoIdentificacion: 'PENDIENTE_REVISION', creado: new Date().toISOString(), actualizado: new Date().toISOString() };
      await transaccion(db, ['componentes'], 'readwrite', tx => tx.objectStore('componentes').add(componente));
      await registrarEvento(db, espacioId, 'COMPONENTE_REGISTRADO_PENDIENTE', { componenteId: componente.id, proyectoId, tipo, nombre, documentoId: componente.documentoId });
      return componente;
    },
    listarComponentes: async espacioId => {
      const store = db.transaction(['componentes'], 'readonly').objectStore('componentes');
      return peticion(store.index('espacioId').getAll(espacioId));
    },
    guardarDatoTecnico: async (espacioId, proyectoId, datos = {}) => {
      const proyecto = await peticion(db.transaction(['proyectos'], 'readonly').objectStore('proyectos').get(proyectoId));
      if (!proyecto || proyecto.espacioId !== espacioId) throw new Error('El proyecto no pertenece al espacio activo.');
      const documentoId = String(datos.documentoId || '').trim();
      if (!documentoId) throw new Error('Cada dato técnico debe proceder de un documento local.');
      const documento = await peticion(db.transaction(['documentos'], 'readonly').objectStore('documentos').get(documentoId));
      if (!documento || documento.espacioId !== espacioId) throw new Error('El documento de origen no pertenece al espacio activo.');
      const idDato = id();
      const dato = {
        id: idDato, datoRaizId: idDato, revision: 1, espacioId, proyectoId, documentoId,
        fabricante: String(datos.fabricante || documento.fabricante || '').trim(),
        referencia: String(datos.referencia || documento.referencia || '').trim(),
        revisionDocumento: String(datos.revisionDocumento || '').trim(),
        localizador: { pagina: String(datos.pagina || '').trim(), seccion: String(datos.seccion || '').trim(), tabla: String(datos.tabla || '').trim(), celda: String(datos.celda || '').trim() },
        nombreDato: String(datos.nombreDato || '').trim(), valor: typeof datos.valor === 'number' ? datos.valor : String(datos.valor ?? '').trim(),
        unidad: String(datos.unidad || '').trim(), condiciones: String(datos.condiciones || '').trim(),
        origen: String(datos.origen || 'TRANSCRIPCION_MANUAL').trim(),
        estado: 'PENDIENTE_VALIDACION', validacion: null, hashDocumento: documento.sha256,
        ejecutable: false, creado: new Date().toISOString(), actualizado: new Date().toISOString()
      };
      if (!dato.fabricante || !dato.referencia || !dato.revisionDocumento || !dato.nombreDato || dato.valor === '' || !dato.unidad || !dato.condiciones) throw new Error('Completa fabricante, referencia, revisión documental, dato, valor, unidad y condiciones.');
      if (!Object.values(dato.localizador).some(Boolean)) throw new Error('Indica página, sección, tabla o celda de origen.');
      validarDatoTecnico(dato, { espacioId, proyectoIds: new Set([proyectoId]), documento });
      if (documento.fabricante && dato.fabricante !== documento.fabricante) throw new Error('El fabricante del dato no coincide con los metadatos del documento.');
      if (documento.referencia && dato.referencia !== documento.referencia) throw new Error('La referencia del dato no coincide con los metadatos del documento.');
      await transaccion(db, ['datosTecnicos'], 'readwrite', tx => tx.objectStore('datosTecnicos').add(dato));
      await registrarEvento(db, espacioId, 'DATO_TECNICO_REGISTRADO_PENDIENTE', { datoId: dato.id, proyectoId, documentoId, hashDocumento: dato.hashDocumento });
      return dato;
    },
    listarDatosTecnicos: async espacioId => {
      const store = db.transaction(['datosTecnicos'], 'readonly').objectStore('datosTecnicos');
      return peticion(store.index('espacioId').getAll(espacioId));
    },
    aprobarDatoTecnico: async (espacioId, datoId, responsable) => {
      const dato = await peticion(db.transaction(['datosTecnicos'], 'readonly').objectStore('datosTecnicos').get(datoId));
      if (!dato || dato.espacioId !== espacioId) throw new Error('El dato técnico no pertenece al espacio activo.');
      if (dato.estado !== 'PENDIENTE_VALIDACION') throw new Error('Solo se pueden aprobar datos pendientes. Para corregir un dato aprobado, crea una nueva revisión.');
      const nombreResponsable = String(responsable || '').trim();
      if (!nombreResponsable) throw new Error('Identifica al responsable de la revisión humana.');
      const documento = await peticion(db.transaction(['documentos'], 'readonly').objectStore('documentos').get(dato.documentoId));
      if (!documento || documento.espacioId !== espacioId) throw new Error('No se encuentra el documento original local.');
      const proyecto = await peticion(db.transaction(['proyectos'], 'readonly').objectStore('proyectos').get(dato.proyectoId));
      if (!proyecto || proyecto.espacioId !== espacioId) throw new Error('El proyecto asociado ya no pertenece al espacio activo.');
      if (documento.fabricante && dato.fabricante !== documento.fabricante) throw new Error('El fabricante no coincide con el documento original.');
      if (documento.referencia && dato.referencia !== documento.referencia) throw new Error('La referencia no coincide con el documento original.');
      const hashActual = await hashArchivo(documento.blob);
      if (hashActual !== dato.hashDocumento || documento.sha256 !== dato.hashDocumento) throw new Error('El documento original no supera la comprobación SHA-256.');
      const validacion = { estado: 'APROBADA', responsable: nombreResponsable, fecha: new Date().toISOString().slice(0, 10), hashComprobado: hashActual };
      const actualizado = { ...dato, estado: 'APROBADO', validacion, actualizado: new Date().toISOString() };
      validarDatoTecnico(actualizado, { espacioId, proyectoIds: new Set([dato.proyectoId]), documento });
      await new Promise((resolve, reject) => {
        const tx = db.transaction(['datosTecnicos', 'auditoria'], 'readwrite');
        tx.objectStore('datosTecnicos').put(actualizado);
        tx.objectStore('auditoria').add({ id: id(), espacioId, tipo: 'DATO_TECNICO_APROBADO', detalle: { datoId, revision: dato.revision, responsable: nombreResponsable, documentoId: dato.documentoId, hashDocumento: hashActual }, fecha: new Date().toISOString() });
        tx.oncomplete = resolve; tx.onerror = () => reject(tx.error); tx.onabort = () => reject(tx.error || new Error('Aprobación cancelada.'));
      });
      return actualizado;
    },
    crearRevisionDatoTecnico: async (espacioId, datoId, cambios = {}) => {
      const anterior = await peticion(db.transaction(['datosTecnicos'], 'readonly').objectStore('datosTecnicos').get(datoId));
      if (!anterior || anterior.espacioId !== espacioId) throw new Error('El dato técnico no pertenece al espacio activo.');
      const documentoId = String(cambios.documentoId || anterior.documentoId);
      const documento = await peticion(db.transaction(['documentos'], 'readonly').objectStore('documentos').get(documentoId));
      if (!documento || documento.espacioId !== espacioId) throw new Error('El nuevo documento de origen no pertenece al espacio activo.');
      const proyecto = await peticion(db.transaction(['proyectos'], 'readonly').objectStore('proyectos').get(anterior.proyectoId));
      if (!proyecto || proyecto.espacioId !== espacioId) throw new Error('El proyecto asociado ya no pertenece al espacio activo.');
      const nuevoId = id();
      const nuevo = { ...anterior, ...cambios, id: nuevoId, espacioId: anterior.espacioId, proyectoId: anterior.proyectoId, datoRaizId: anterior.datoRaizId || anterior.id, revision: anterior.revision + 1, documentoId, hashDocumento: documento.sha256, estado: 'PENDIENTE_VALIDACION', validacion: null, ejecutable: false, creado: new Date().toISOString(), actualizado: new Date().toISOString() };
      validarDatoTecnico(nuevo, { espacioId, proyectoIds: new Set([nuevo.proyectoId]), documento });
      if (documento.fabricante && nuevo.fabricante !== documento.fabricante) throw new Error('El fabricante de la nueva revisión no coincide con el documento.');
      if (documento.referencia && nuevo.referencia !== documento.referencia) throw new Error('La referencia de la nueva revisión no coincide con el documento.');
      await transaccion(db, ['datosTecnicos'], 'readwrite', tx => tx.objectStore('datosTecnicos').add(nuevo));
      await registrarEvento(db, espacioId, 'NUEVA_REVISION_DATO_TECNICO', { datoAnteriorId: anterior.id, datoNuevoId: nuevoId, revision: nuevo.revision });
      return nuevo;
    },
    guardarDocumento: async (espacioId, file, datos = {}) => {
      if (!(file instanceof Blob)) throw new Error('Selecciona un archivo válido.');
      const espacio = await peticion(db.transaction(['espacios'], 'readonly').objectStore('espacios').get(espacioId));
      if (!espacio) throw new Error('El espacio de trabajo no existe en este dispositivo.');
      const documento = {
        id: id(), espacioId, nombre: file.name || 'documento-sin-nombre', tipoMime: file.type || 'application/octet-stream',
        tamanoBytes: file.size, sha256: await hashArchivo(file), blob: file,
        fabricante: String(datos.fabricante || '').trim(), referencia: String(datos.referencia || '').trim(),
        categoria: String(datos.categoria || 'OTRO'), estadoValidacion: 'PENDIENTE_VALIDACION',
        incorporado: new Date().toISOString()
      };
      await transaccion(db, ['documentos'], 'readwrite', tx => tx.objectStore('documentos').add(documento));
      await registrarEvento(db, espacioId, 'DOCUMENTO_INCORPORADO', { documentoId: documento.id, nombre: documento.nombre, sha256: documento.sha256 });
      return { ...documento, blob: undefined };
    },
    listarDocumentos: async espacioId => {
      const store = db.transaction(['documentos'], 'readonly').objectStore('documentos');
      return (await peticion(store.index('espacioId').getAll(espacioId))).map(({ blob, ...doc }) => doc);
    },
    descargarDocumento: async documentoId => {
      const documento = await peticion(db.transaction(['documentos'], 'readonly').objectStore('documentos').get(documentoId));
      if (!documento) throw new Error('Documento no encontrado en este dispositivo.');
      return { blob: documento.blob, nombre: documento.nombre, tipoMime: documento.tipoMime };
    },
    exportarCopia: async espacioId => {
      const espacio = await peticion(db.transaction(['espacios'], 'readonly').objectStore('espacios').get(espacioId));
      if (!espacio) throw new Error('Espacio de trabajo no encontrado.');
      const [proyectos, documentos, auditoria, metodos, componentes, datosTecnicos] = await Promise.all([
        peticion(db.transaction(['proyectos'], 'readonly').objectStore('proyectos').index('espacioId').getAll(espacioId)),
        peticion(db.transaction(['documentos'], 'readonly').objectStore('documentos').index('espacioId').getAll(espacioId)),
        peticion(db.transaction(['auditoria'], 'readonly').objectStore('auditoria').index('espacioId').getAll(espacioId)),
        peticion(db.transaction(['metodos'], 'readonly').objectStore('metodos').index('espacioId').getAll(espacioId)),
        peticion(db.transaction(['componentes'], 'readonly').objectStore('componentes').index('espacioId').getAll(espacioId)),
        peticion(db.transaction(['datosTecnicos'], 'readonly').objectStore('datosTecnicos').index('espacioId').getAll(espacioId))
      ]);
      const archivos = await Promise.all(documentos.map(async doc => {
        const bytes = new Uint8Array(await doc.blob.arrayBuffer());
        let binario = '';
        for (let i = 0; i < bytes.length; i += 0x8000) binario += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
        return { ...doc, blob: undefined, contenidoBase64: btoa(binario) };
      }));
      return { producto: 'Pilot_racks', formato: 'copia-local', versionFormato: 3, exportado: new Date().toISOString(), espacio, proyectos, documentos: archivos, auditoria, metodos, componentes, datosTecnicos };
    },
    cerrar: () => db.close()
  };
}

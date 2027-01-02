import { validarDatoTecnico } from '../../certificacion/datos-tecnicos.mjs';
import { detectarTipoCroquis, validarCroquis } from '../../certificacion/croquis.mjs';
import { validarRegistroExpediente } from '../../certificacion/expediente.mjs';
import { validarHallazgo } from '../../certificacion/hallazgos.mjs';

const DB_NAME = 'pilot-racks-local';
const DB_VERSION = 7;
const STORES = ['espacios', 'proyectos', 'documentos', 'auditoria', 'metodos', 'componentes', 'datosTecnicos', 'registrosExpediente', 'hallazgos', 'modelosGeometricos', 'validacionesTecnicas', 'contextosInstalacion'];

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
      if (!db.objectStoreNames.contains('registrosExpediente')) {
        const store = db.createObjectStore('registrosExpediente', { keyPath: 'id' });
        store.createIndex('espacioId', 'espacioId', { unique: false });
        store.createIndex('proyectoId', 'proyectoId', { unique: false });
        store.createIndex('tipo', 'tipo', { unique: false });
      }
      if (!db.objectStoreNames.contains('modelosGeometricos')) {
        const store = db.createObjectStore('modelosGeometricos', { keyPath: 'id' });
        store.createIndex('espacioId', 'espacioId', { unique: false });
        store.createIndex('proyectoId', 'proyectoId', { unique: false });
      }
      if (!db.objectStoreNames.contains('validacionesTecnicas')) {
        const store = db.createObjectStore('validacionesTecnicas', { keyPath: 'id' });
        store.createIndex('espacioId', 'espacioId', { unique: false });
        store.createIndex('proyectoId', 'proyectoId', { unique: false });
        store.createIndex('tipo', 'tipo', { unique: false });
      }
      if (!db.objectStoreNames.contains('contextosInstalacion')) {
        const store = db.createObjectStore('contextosInstalacion', { keyPath: 'id' });
        store.createIndex('espacioId', 'espacioId', { unique: false });
        store.createIndex('proyectoId', 'proyectoId', { unique: true });
      }
      if (!db.objectStoreNames.contains('hallazgos')) {
        const store = db.createObjectStore('hallazgos', { keyPath: 'id' });
        store.createIndex('espacioId', 'espacioId', { unique: false });
        store.createIndex('proyectoId', 'proyectoId', { unique: false });
        store.createIndex('componenteId', 'componenteId', { unique: false });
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
      const documentoId = String(datos.documentoId || '').trim() || null;
      let documento = null;
      if (documentoId) {
        documento = await peticion(db.transaction(['documentos'], 'readonly').objectStore('documentos').get(documentoId));
        if (!documento || documento.espacioId !== espacioId) throw new Error('El documento asociado no pertenece al espacio activo.');
      }
      const idDato = id();
      const decision = String(datos.decisionProfesional || '').trim();
      const decisionProfesional = decision ? {
        decision,
        justificacion: String(datos.justificacionDecision || '').trim(),
        responsable: String(datos.responsableDecision || '').trim(),
        fecha: new Date().toISOString().slice(0, 10)
      } : null;
      const dato = {
        id: idDato, datoRaizId: idDato, revision: 1, espacioId, proyectoId, documentoId,
        fabricante: String(datos.fabricante || '').trim(),
        referencia: String(datos.referencia || '').trim(),
        revisionDocumento: String(datos.revisionDocumento || '').trim(),
        localizador: { pagina: String(datos.pagina || '').trim(), seccion: String(datos.seccion || '').trim(), tabla: String(datos.tabla || '').trim(), celda: String(datos.celda || '').trim() },
        nombreDato: String(datos.nombreDato || '').trim(),
        valor: typeof datos.valor === 'number' ? datos.valor : String(datos.valor ?? '').trim(),
        unidad: String(datos.unidad || '').trim(),
        condiciones: String(datos.condiciones || '').trim(),
        origen: String(datos.origen || 'FUENTE_DECLARADA').trim(),
        estadoFuente: String(datos.estadoFuente || 'NO_VERIFICADO').trim(),
        decisionProfesional,
        hashDocumento: documento?.sha256 || null,
        ejecutable: false, creado: new Date().toISOString(), actualizado: new Date().toISOString()
      };
      validarDatoTecnico(dato, { espacioId, proyectoIds: new Set([proyectoId]) });
      await transaccion(db, ['datosTecnicos'], 'readwrite', tx => tx.objectStore('datosTecnicos').add(dato));
      await registrarEvento(db, espacioId, 'DATO_TECNICO_REGISTRADO', {
        datoId: dato.id, proyectoId, documentoId, origen: dato.origen,
        decisionProfesional: decisionProfesional?.decision || 'SIN_DECISION_REGISTRADA'
      });
      return dato;
    },
    listarDatosTecnicos: async espacioId => {
      const store = db.transaction(['datosTecnicos'], 'readonly').objectStore('datosTecnicos');
      return peticion(store.index('espacioId').getAll(espacioId));
    },
    crearRevisionDatoTecnico: async (espacioId, datoId, cambios = {}) => {
      const anterior = await peticion(db.transaction(['datosTecnicos'], 'readonly').objectStore('datosTecnicos').get(datoId));
      if (!anterior || anterior.espacioId !== espacioId) throw new Error('El dato técnico no pertenece al espacio activo.');
      const documentoId = Object.prototype.hasOwnProperty.call(cambios, 'documentoId')
        ? (String(cambios.documentoId || '').trim() || null)
        : (anterior.documentoId || null);
      let documento = null;
      if (documentoId) {
        documento = await peticion(db.transaction(['documentos'], 'readonly').objectStore('documentos').get(documentoId));
        if (!documento || documento.espacioId !== espacioId) throw new Error('El documento asociado no pertenece al espacio activo.');
      }
      const proyecto = await peticion(db.transaction(['proyectos'], 'readonly').objectStore('proyectos').get(anterior.proyectoId));
      if (!proyecto || proyecto.espacioId !== espacioId) throw new Error('El proyecto asociado ya no pertenece al espacio activo.');
      const nuevoId = id();
      const nuevo = {
        ...anterior, ...cambios, id: nuevoId, espacioId: anterior.espacioId, proyectoId: anterior.proyectoId,
        datoRaizId: anterior.datoRaizId || anterior.id, revision: (anterior.revision || 1) + 1,
        documentoId, hashDocumento: documento?.sha256 || null,
        creado: new Date().toISOString(), actualizado: new Date().toISOString()
      };
      validarDatoTecnico(nuevo, { espacioId, proyectoIds: new Set([nuevo.proyectoId]) });
      await transaccion(db, ['datosTecnicos'], 'readwrite', tx => tx.objectStore('datosTecnicos').add(nuevo));
      await registrarEvento(db, espacioId, 'NUEVA_REVISION_DATO_TECNICO', { datoAnteriorId: anterior.id, datoNuevoId: nuevoId, revision: nuevo.revision });
      return nuevo;
    },
    guardarRegistroExpediente: async (espacioId, proyectoId, datos = {}) => {
      const proyecto = await peticion(db.transaction(['proyectos'], 'readonly').objectStore('proyectos').get(proyectoId));
      if (!proyecto || proyecto.espacioId !== espacioId) throw new Error('El proyecto del registro no pertenece al espacio activo.');
      const documentoIds = [...new Set((datos.documentoIds || []).map(value => String(value).trim()).filter(Boolean))];
      for (const documentoId of documentoIds) {
        const documento = await peticion(db.transaction(['documentos'], 'readonly').objectStore('documentos').get(documentoId));
        if (!documento || documento.espacioId !== espacioId) throw new Error('Uno de los documentos asociados no pertenece al espacio activo.');
        if (documento.proyectoId && documento.proyectoId !== proyectoId) throw new Error('Un documento vinculado a otro proyecto no se puede asociar a este expediente; utiliza documentos compartidos o del mismo proyecto.');
      }
      const registro = {
        id: id(), espacioId, proyectoId, tipo: String(datos.tipo || '').trim(),
        estado: String(datos.estado || 'BORRADOR').trim(),
        responsable: String(datos.responsable || '').trim(),
        datos: datos.campos && typeof datos.campos === 'object' ? datos.campos : {},
        documentoIds, revision: 1,
        creado: new Date().toISOString(), actualizado: new Date().toISOString()
      };
      validarRegistroExpediente(registro, { espacioId, proyectoIds: new Set([proyectoId]), documentoIds: new Set(documentoIds) });
      await transaccion(db, ['registrosExpediente'], 'readwrite', tx => tx.objectStore('registrosExpediente').add(registro));
      await registrarEvento(db, espacioId, 'REGISTRO_EXPEDIENTE_CREADO', {
        registroId: registro.id, proyectoId, tipo: registro.tipo, estado: registro.estado, documentoIds
      });
      return registro;
    },
    listarRegistrosExpediente: async espacioId => {
      const store = db.transaction(['registrosExpediente'], 'readonly').objectStore('registrosExpediente');
      return peticion(store.index('espacioId').getAll(espacioId));
    },
    guardarContextoInstalacion: async (espacioId, proyectoId, datos = {}) => {
      const proyecto = await peticion(db.transaction(['proyectos'], 'readonly').objectStore('proyectos').get(proyectoId));
      if (!proyecto || proyecto.espacioId !== espacioId) throw new Error('El contexto no pertenece al proyecto.');
      const informeIT = {
        documentoId: String(datos.informeIT?.documentoId || '').trim() || null,
        identificacion: String(datos.informeIT?.identificacion || '').trim(),
        fecha: String(datos.informeIT?.fecha || '').trim(),
        alcance: String(datos.informeIT?.alcance || '').trim()
      };
      if (informeIT.documentoId) {
        const documento = await peticion(db.transaction(['documentos'], 'readonly').objectStore('documentos').get(informeIT.documentoId));
        if (!documento || documento.espacioId !== espacioId || documento.categoria !== 'INFORME_IT_EXTERNO' ||
            (documento.proyectoId && documento.proyectoId !== proyectoId)) {
          throw new Error('El archivo IT debe estar registrado como documento externo y pertenecer al proyecto o biblioteca compartida.');
        }
      }
      const registro = {
        id: proyectoId, espacioId, proyectoId,
        fechaInstalacion: String(datos.fechaInstalacion || '').trim(),
        fechaEvaluacion: String(datos.fechaEvaluacion || '').trim(),
        condicion: String(datos.condicion || '').trim(), informeIT,
        actualizado: new Date().toISOString()
      };
      if (!registro.fechaInstalacion || !registro.fechaEvaluacion || !['NUEVA','USADA'].includes(registro.condicion)) {
        throw new Error('Completa fecha de instalación, fecha de evaluación y condición.');
      }
      const store = db.transaction(['contextosInstalacion'], 'readwrite').objectStore('contextosInstalacion');
      await peticion(store.put(registro));
      await registrarEvento(db, espacioId, 'CONTEXTO_INSTALACION_ACTUALIZADO', { proyectoId, condicion: registro.condicion });
      return registro;
    },
    listarContextosInstalacion: async espacioId => {
      const store = db.transaction(['contextosInstalacion'], 'readonly').objectStore('contextosInstalacion');
      return peticion(store.index('espacioId').getAll(espacioId));
    },
    obtenerProyecto: async proyectoId => peticion(db.transaction(['proyectos'], 'readonly').objectStore('proyectos').get(proyectoId)),
    guardarElementosNave: async (espacioId, proyectoId, elementosNave = []) => {
      const proyecto = await peticion(db.transaction(['proyectos'], 'readonly').objectStore('proyectos').get(proyectoId));
      if (!proyecto || proyecto.espacioId !== espacioId) throw new Error('El proyecto no pertenece al espacio activo.');
      const actualizado = { ...proyecto, elementosNave, elementosActualizados: new Date().toISOString() };
      await transaccion(db, ['proyectos'], 'readwrite', tx => tx.objectStore('proyectos').put(actualizado));
      await registrarEvento(db, espacioId, 'ELEMENTOS_NAVE_ACTUALIZADOS', { proyectoId, total: elementosNave.length });
      return actualizado;
    },
    guardarIngeniero: async (espacioId, proyectoId, datos = {}) => {
      const proyecto = await peticion(db.transaction(['proyectos'], 'readonly').objectStore('proyectos').get(proyectoId));
      if (!proyecto || proyecto.espacioId !== espacioId) throw new Error('El proyecto no pertenece al espacio activo.');
      const ingeniero = Object.fromEntries(['nombre', 'titulacion', 'colegiado', 'entidad'].map(campo => [campo, String(datos[campo] || '').trim()]));
      if (!ingeniero.nombre || !ingeniero.titulacion) throw new Error('Indica al menos el nombre y la titulación del ingeniero.');
      await transaccion(db, ['proyectos'], 'readwrite', tx => tx.objectStore('proyectos').put({ ...proyecto, ingeniero }));
      await registrarEvento(db, espacioId, 'INGENIERO_ACTUALIZADO', { proyectoId });
      return ingeniero;
    },
    guardarModeloGeometrico: async (espacioId, proyectoId, datos = {}) => {
      const proyecto = await peticion(db.transaction(['proyectos'], 'readonly').objectStore('proyectos').get(proyectoId));
      if (!proyecto || proyecto.espacioId !== espacioId) throw new Error('El proyecto geométrico no pertenece al espacio activo.');
      const vanos = Array.isArray(datos.vanos) ? datos.vanos : [];
      if (!vanos.length) throw new Error('Define al menos un vano.');
      const modelo = {
        id: id(), espacioId, proyectoId, identificador: String(datos.identificador || '').trim(),
        nombre: String(datos.nombre || '').trim(), profundidadMm: Number(datos.profundidadMm),
        fondos: Number(datos.fondos || 1), separacionFondosMm: Number(datos.fondos) === 2 ? Number(datos.separacionFondosMm || 0) : 0,
        alturaMm: Number(datos.alturaMm), posicionXMm: Number(datos.posicionXMm || 0),
        posicionYMm: Number(datos.posicionYMm || 0), orientacionGrados: Number(datos.orientacionGrados || 0),
        naveAnchoMm: Number(datos.naveAnchoMm), naveLongitudMm: Number(datos.naveLongitudMm),
        vanos: vanos.map((vano, index) => ({
          id: String(vano.id || 'V' + (index + 1)).trim(),
          anchuraMm: Number(vano.anchuraMm),
          niveles: (Array.isArray(vano.niveles) ? vano.niveles : []).map((nivel, nivelIndex) => ({
            id: String(nivel.id || 'N' + (nivelIndex + 1)).trim(), cotaMm: Number(nivel.cotaMm)
          }))
        })),
        revision: 1, creado: new Date().toISOString(), actualizado: new Date().toISOString()
      };
      if (!modelo.identificador || !modelo.nombre || !Number.isFinite(modelo.profundidadMm) || modelo.profundidadMm <= 0 ||
          ![1,2].includes(modelo.fondos) || !(modelo.separacionFondosMm >= 0) || modelo.separacionFondosMm >= modelo.profundidadMm ||
          !Number.isFinite(modelo.alturaMm) || modelo.alturaMm <= 0 ||
          !Number.isFinite(modelo.posicionXMm) || modelo.posicionXMm < 0 ||
          !Number.isFinite(modelo.posicionYMm) || modelo.posicionYMm < 0 ||
          ![0,90,180,270].includes(modelo.orientacionGrados) ||
          !Number.isFinite(modelo.naveAnchoMm) || modelo.naveAnchoMm <= 0 ||
          !Number.isFinite(modelo.naveLongitudMm) || modelo.naveLongitudMm <= 0 ||
          modelo.vanos.some(v => !v.id || !Number.isFinite(v.anchuraMm) || v.anchuraMm <= 0 ||
            v.niveles.some(n => !n.id || !Number.isFinite(n.cotaMm) || n.cotaMm <= 0 || n.cotaMm >= modelo.alturaMm))) {
        throw new Error('La geometría contiene identificadores o dimensiones no válidos. Comprueba unidades en mm y cotas de niveles.');
      }
      await transaccion(db, ['modelosGeometricos'], 'readwrite', tx => tx.objectStore('modelosGeometricos').add(modelo));
      await registrarEvento(db, espacioId, 'MODELO_GEOMETRICO_CREADO', { modeloId: modelo.id, proyectoId, identificador: modelo.identificador });
      return modelo;
    },
    listarModelosGeometricos: async espacioId => {
      const store = db.transaction(['modelosGeometricos'], 'readonly').objectStore('modelosGeometricos');
      return peticion(store.index('espacioId').getAll(espacioId));
    },
    guardarValidacionTecnica: async (espacioId, proyectoId, datos = {}) => {
      const proyecto = await peticion(db.transaction(['proyectos'], 'readonly').objectStore('proyectos').get(proyectoId));
      if (!proyecto || proyecto.espacioId !== espacioId) throw new Error('La validación no pertenece al espacio activo.');
      const tipos = ['DOCUMENTAL', 'ESTATICA', 'MONTAJE', 'COMPONENTES', 'CARGAS', 'USO'];
      const estados = ['CONFORME', 'NO_CONFORME', 'PENDIENTE', 'NO_APLICABLE', 'SIN_EVIDENCIA'];
      const tipo = String(datos.tipo || '').trim();
      const estado = String(datos.estado || '').trim();
      const justificacion = String(datos.justificacion || '').trim();
      if (!tipos.includes(tipo) || !estados.includes(estado)) throw new Error('Tipo o estado de validación no reconocido.');
      if (estado === 'NO_APLICABLE' && !justificacion) throw new Error('Una validación no aplicable requiere justificación.');
      if (estado === 'CONFORME' && (!String(datos.alcance || '').trim() || !String(datos.criterios || '').trim() || !String(datos.resultado || '').trim())) {
        throw new Error('Para declarar una validación conforme debes documentar alcance, criterios aplicados y resultado.');
      }
      const norma = String(datos.norma || '').trim();
      if (['CONFORME', 'NO_APLICABLE'].includes(estado) && (!norma || !justificacion || !String(datos.responsable || '').trim())) {
        throw new Error('Para declarar conforme o no aplicable indica responsable, norma aplicada y justificación.');
      }
      if (estado === 'NO_CONFORME' && !String(datos.resultado || '').trim()) {
        throw new Error('Una validación no conforme debe describir el resultado desfavorable.');
      }
      const documentoIds = [...new Set((datos.documentoIds || []).map(value => String(value).trim()).filter(Boolean))];
      for (const documentoId of documentoIds) {
        const doc = await peticion(db.transaction(['documentos'], 'readonly').objectStore('documentos').get(documentoId));
        if (!doc || doc.espacioId !== espacioId || (doc.proyectoId && doc.proyectoId !== proyectoId)) throw new Error('La evidencia debe pertenecer al espacio y al proyecto o biblioteca compartida.');
      }
      const registro = {
        id: id(), espacioId, proyectoId, tipo, estado, justificacion, norma,
        alcance: String(datos.alcance || '').trim(), criterios: String(datos.criterios || '').trim(),
        resultado: String(datos.resultado || '').trim(), limitaciones: String(datos.limitaciones || '').trim(),
        documentoIds, responsable: String(datos.responsable || '').trim(),
        revision: 1, creado: new Date().toISOString(), actualizado: new Date().toISOString()
      };
      await transaccion(db, ['validacionesTecnicas'], 'readwrite', tx => tx.objectStore('validacionesTecnicas').add(registro));
      await registrarEvento(db, espacioId, 'VALIDACION_TECNICA_REGISTRADA', { validacionId: registro.id, proyectoId, tipo, estado, documentoIds });
      return registro;
    },
    listarValidacionesTecnicas: async espacioId => {
      const store = db.transaction(['validacionesTecnicas'], 'readonly').objectStore('validacionesTecnicas');
      return peticion(store.index('espacioId').getAll(espacioId));
    },
    guardarHallazgo: async (espacioId, proyectoId, datos = {}) => {
      const proyecto = await peticion(db.transaction(['proyectos'], 'readonly').objectStore('proyectos').get(proyectoId));
      if (!proyecto || proyecto.espacioId !== espacioId) throw new Error('El proyecto del hallazgo no pertenece al espacio activo.');
      const componenteId = String(datos.componenteId || '').trim() || null;
      if (componenteId) {
        const componente = await peticion(db.transaction(['componentes'], 'readonly').objectStore('componentes').get(componenteId));
        if (!componente || componente.espacioId !== espacioId || componente.proyectoId !== proyectoId) throw new Error('El componente del hallazgo no pertenece al proyecto.');
      }
      const croquisIds = [...new Set((datos.croquisIds || []).map(value => String(value).trim()).filter(Boolean))];
      for (const croquisId of croquisIds) {
        const croquis = await peticion(db.transaction(['documentos'], 'readonly').objectStore('documentos').get(croquisId));
        if (!croquis || croquis.categoria !== 'CROQUIS' || croquis.espacioId !== espacioId || croquis.proyectoId !== proyectoId) throw new Error('Cada croquis asociado debe pertenecer al mismo proyecto.');
      }
      const hallazgo = {
        id: id(), espacioId, proyectoId, componenteId, croquisIds,
        codigo: String(datos.codigo || '').trim(), titulo: String(datos.titulo || '').trim(),
        descripcion: String(datos.descripcion || '').trim(), ubicacion: String(datos.ubicacion || '').trim(),
        clasificacion: String(datos.clasificacion || 'PENDIENTE_EVALUACION'),
        estado: String(datos.estado || 'ABIERTO'), fechaDeteccion: String(datos.fechaDeteccion || new Date().toISOString().slice(0,10)),
        responsable: String(datos.responsable || '').trim(), medidasInmediatas: String(datos.medidasInmediatas || '').trim(),
        accionCorrectora: String(datos.accionCorrectora || '').trim(), fechaLimite: String(datos.fechaLimite || '').trim(),
        referencia: String(datos.referencia || '').trim(), decisionProfesional: String(datos.decisionProfesional || '').trim(),
        justificacion: String(datos.justificacion || '').trim(), cierre: String(datos.cierre || '').trim(),
        fechaCierre: String(datos.fechaCierre || '').trim(), creado: new Date().toISOString(), actualizado: new Date().toISOString()
      };
      const componentes = await peticion(db.transaction(['componentes'], 'readonly').objectStore('componentes').index('espacioId').getAll(espacioId));
      const documentos = await peticion(db.transaction(['documentos'], 'readonly').objectStore('documentos').index('espacioId').getAll(espacioId));
      validarHallazgo(hallazgo, {
        espacioId, proyectoIds: new Set([proyectoId]),
        componenteIds: new Set(componentes.filter(item => item.proyectoId === proyectoId).map(item => item.id)),
        croquisIds: new Set(documentos.filter(item => item.categoria === 'CROQUIS' && item.proyectoId === proyectoId).map(item => item.id))
      });
      await transaccion(db, ['hallazgos'], 'readwrite', tx => tx.objectStore('hallazgos').add(hallazgo));
      await registrarEvento(db, espacioId, 'HALLAZGO_REGISTRADO', { hallazgoId: hallazgo.id, proyectoId, componenteId, croquisIds, clasificacion: hallazgo.clasificacion });
      return hallazgo;
    },
    listarHallazgos: async espacioId => {
      const store = db.transaction(['hallazgos'], 'readonly').objectStore('hallazgos');
      return peticion(store.index('espacioId').getAll(espacioId));
    },
    guardarDocumento: async (espacioId, file, datos = {}) => {
      if (!(file instanceof Blob)) throw new Error('Selecciona un archivo válido.');
      const espacio = await peticion(db.transaction(['espacios'], 'readonly').objectStore('espacios').get(espacioId));
      if (!espacio) throw new Error('El espacio de trabajo no existe en este dispositivo.');
      const proyectoId = String(datos.proyectoId || '').trim() || null;
      if (proyectoId) {
        const proyecto = await peticion(db.transaction(['proyectos'], 'readonly').objectStore('proyectos').get(proyectoId));
        if (!proyecto || proyecto.espacioId !== espacioId) throw new Error('El proyecto del documento no pertenece al espacio activo.');
      }
      const documento = {
        id: id(), espacioId, proyectoId, nombre: file.name || 'documento-sin-nombre', tipoMime: file.type || 'application/octet-stream',
        tamanoBytes: file.size, sha256: await hashArchivo(file), blob: file,
        fabricante: String(datos.fabricante || '').trim(), referencia: String(datos.referencia || '').trim(),
        categoria: String(datos.categoria || 'OTRO'), estadoValidacion: 'PENDIENTE_VALIDACION',
        incorporado: new Date().toISOString()
      };
      await transaccion(db, ['documentos'], 'readwrite', tx => tx.objectStore('documentos').add(documento));
      await registrarEvento(db, espacioId, 'DOCUMENTO_INCORPORADO', { documentoId: documento.id, nombre: documento.nombre, sha256: documento.sha256 });
      return { ...documento, blob: undefined };
    },
    guardarCroquis: async (espacioId, proyectoId, file, datos = {}) => {
      if (!(file instanceof Blob)) throw new Error('Selecciona un archivo gráfico o PDF válido.');
      const proyecto = await peticion(db.transaction(['proyectos'], 'readonly').objectStore('proyectos').get(proyectoId));
      if (!proyecto || proyecto.espacioId !== espacioId) throw new Error('El proyecto del croquis no pertenece al espacio activo.');
      const componenteId = String(datos.componenteId || '').trim() || null;
      if (componenteId) {
        const componente = await peticion(db.transaction(['componentes'], 'readonly').objectStore('componentes').get(componenteId));
        if (!componente || componente.espacioId !== espacioId || componente.proyectoId !== proyectoId) {
          throw new Error('El componente asociado no pertenece al proyecto seleccionado.');
        }
      }
      const tipoAdjunto = detectarTipoCroquis(file);
      const croquis = {
        id: id(), espacioId, proyectoId, componenteId,
        nombre: file.name || 'croquis-sin-nombre',
        titulo: String(datos.titulo || '').trim() || file.name || 'Croquis sin título',
        tipoMime: file.type || ({ PDF: 'application/pdf', JPG: 'image/jpeg', JPEG: 'image/jpeg', PNG: 'image/png', WEBP: 'image/webp', HEIC: 'image/heic', HEIF: 'image/heif' }[tipoAdjunto]),
        tipoAdjunto, tamanoBytes: file.size, sha256: await hashArchivo(file), blob: file,
        categoria: 'CROQUIS', identificadorCroquis: String(datos.identificador || '').trim(),
        revision: String(datos.revision || '').trim(), autor: String(datos.autor || '').trim(),
        procedencia: String(datos.procedencia || '').trim(), referencias: String(datos.referencias || '').trim(),
        observaciones: String(datos.observaciones || '').trim(),
        etiquetas: String(datos.etiquetas || '').split(',').map(item => item.trim()).filter(Boolean),
        estadoValidacion: 'PENDIENTE_VALIDACION', incorporado: new Date().toISOString()
      };
      validarCroquis(croquis, { espacioId, proyectoIds: new Set([proyectoId]) });
      await transaccion(db, ['documentos'], 'readwrite', tx => tx.objectStore('documentos').add(croquis));
      await registrarEvento(db, espacioId, 'CROQUIS_INCORPORADO', {
        croquisId: croquis.id, proyectoId, componenteId, nombre: croquis.nombre, sha256: croquis.sha256
      });
      const { blob, ...metadata } = croquis;
      return metadata;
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
      const [proyectos, documentos, auditoria, metodos, componentes, datosTecnicos, registrosExpediente, hallazgos, modelosGeometricos, validacionesTecnicas, contextosInstalacion] = await Promise.all([
        peticion(db.transaction(['proyectos'], 'readonly').objectStore('proyectos').index('espacioId').getAll(espacioId)),
        peticion(db.transaction(['documentos'], 'readonly').objectStore('documentos').index('espacioId').getAll(espacioId)),
        peticion(db.transaction(['auditoria'], 'readonly').objectStore('auditoria').index('espacioId').getAll(espacioId)),
        peticion(db.transaction(['metodos'], 'readonly').objectStore('metodos').index('espacioId').getAll(espacioId)),
        peticion(db.transaction(['componentes'], 'readonly').objectStore('componentes').index('espacioId').getAll(espacioId)),
        peticion(db.transaction(['datosTecnicos'], 'readonly').objectStore('datosTecnicos').index('espacioId').getAll(espacioId)),
        peticion(db.transaction(['registrosExpediente'], 'readonly').objectStore('registrosExpediente').index('espacioId').getAll(espacioId)),
        peticion(db.transaction(['hallazgos'], 'readonly').objectStore('hallazgos').index('espacioId').getAll(espacioId)),
        peticion(db.transaction(['modelosGeometricos'], 'readonly').objectStore('modelosGeometricos').index('espacioId').getAll(espacioId)),
        peticion(db.transaction(['validacionesTecnicas'], 'readonly').objectStore('validacionesTecnicas').index('espacioId').getAll(espacioId)),
        peticion(db.transaction(['contextosInstalacion'], 'readonly').objectStore('contextosInstalacion').index('espacioId').getAll(espacioId))
      ]);
      const archivos = await Promise.all(documentos.map(async doc => {
        const bytes = new Uint8Array(await doc.blob.arrayBuffer());
        let binario = '';
        for (let i = 0; i < bytes.length; i += 0x8000) binario += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
        return { ...doc, blob: undefined, contenidoBase64: btoa(binario) };
      }));
      return { producto: 'Pilot_racks', formato: 'copia-local', versionFormato: 9, exportado: new Date().toISOString(), espacio, proyectos, documentos: archivos, auditoria, metodos, componentes, datosTecnicos, registrosExpediente, hallazgos, modelosGeometricos, validacionesTecnicas, contextosInstalacion };
    },
    cerrar: () => db.close()
  };
}

const TIPOS = {
  pdf: { tipo: 'PDF', mime: 'application/pdf' },
  jpg: { tipo: 'JPG', mime: 'image/jpeg' },
  jpeg: { tipo: 'JPEG', mime: 'image/jpeg' },
  png: { tipo: 'PNG', mime: 'image/png' },
  webp: { tipo: 'WEBP', mime: 'image/webp' },
  heic: { tipo: 'HEIC', mime: 'image/heic' },
  heif: { tipo: 'HEIF', mime: 'image/heif' }
};

const HASH_SHA256 = /^[a-f0-9]{64}$/i;

export function detectarTipoCroquis(archivo) {
  const nombre = String(archivo?.name || '').trim();
  if (!nombre) throw new Error('El archivo del croquis debe tener un nombre.');
  const extension = nombre.includes('.') ? nombre.split('.').pop().toLowerCase() : '';
  const porExtension = TIPOS[extension];
  const mime = String(archivo?.type || '').toLowerCase();
  const porMime = Object.values(TIPOS).find(tipo => tipo.mime === mime);
  if (!porExtension && !porMime) {
    throw new Error('Formato no admitido. Utiliza PDF, JPG, PNG, WebP o HEIC/HEIF.');
  }
  if (porExtension && porMime && porExtension.mime !== porMime.mime) {
    throw new Error('La extensión del archivo no coincide con su tipo MIME declarado.');
  }
  return porExtension?.tipo || Object.entries(TIPOS).find(([, tipo]) => tipo === porMime)?.[1].tipo;
}

export function validarCroquis(croquis, { espacioId, proyectoIds, componenteIds } = {}) {
  if (!croquis || typeof croquis !== 'object') throw new Error('El registro de croquis no es válido.');
  for (const campo of ['id', 'espacioId', 'proyectoId', 'nombre', 'titulo', 'tipoAdjunto']) {
    if (typeof croquis[campo] !== 'string' || !croquis[campo].trim()) {
      throw new Error('El croquis necesita el campo ' + campo + '.');
    }
  }
  if (croquis.categoria !== 'CROQUIS') throw new Error('El archivo no está clasificado como croquis.');
  if (!Object.values(TIPOS).some(tipo => tipo.tipo === croquis.tipoAdjunto)) {
    throw new Error('El tipo de archivo del croquis no está admitido.');
  }
  if (!Number.isSafeInteger(croquis.tamanoBytes) || croquis.tamanoBytes <= 0) {
    throw new Error('El tamaño del archivo del croquis no es válido.');
  }
  if (!HASH_SHA256.test(String(croquis.sha256 || ''))) throw new Error('El croquis necesita una huella SHA-256 válida.');
  if (espacioId && croquis.espacioId !== espacioId) throw new Error('El croquis no pertenece al espacio activo.');
  if (proyectoIds && !proyectoIds.has(croquis.proyectoId)) throw new Error('El croquis apunta a un proyecto que no está incluido.');
  if (componenteIds && croquis.componenteId && !componenteIds.has(croquis.componenteId)) {
    throw new Error('El croquis apunta a un componente que no está incluido.');
  }
  return true;
}

export const FORMATOS_CROQUIS_ADMITIDOS = Object.freeze(Object.keys(TIPOS));

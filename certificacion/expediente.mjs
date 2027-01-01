const campo = (id, etiqueta, tipo = 'textarea') => ({ id, etiqueta, tipo });

export const VERSION_ESQUEMA_EXPEDIENTE = 1;

export const ESTADOS_REGISTRO_EXPEDIENTE = Object.freeze([
  'BORRADOR', 'EN_REVISION', 'EMITIDO', 'SUSTITUIDO', 'ANULADO'
]);

// Categorías para inventariar la documentación del proyecto. La presencia local
// acredita únicamente que se ha incorporado un archivo, no su suficiencia o validez.
export const DOCUMENTOS_BASE_EXPEDIENTE = Object.freeze([
  { id: 'ESPECIFICACION_CONTRACTUAL', nombre: 'Especificaciones técnicas contractuales', referencia: 'UNE-EN 15629', obligatorioUniversal: false },
  { id: 'PLANOS_INSTALACION', nombre: 'Planos actualizados de la instalación', referencia: 'UNE 58014 §8.3', obligatorioUniversal: false },
  { id: 'PLACAS_CARGA', nombre: 'Placas de características y cargas', referencia: 'UNE 58014 §8.3; UNE 58018', obligatorioUniversal: false },
  { id: 'MANUAL_PROVEEDOR', nombre: 'Manual de instrucciones del proveedor', referencia: 'UNE 58014 §8.3', obligatorioUniversal: false },
  { id: 'NOMBRAMIENTO_PRSES', nombre: 'Nombramiento del PRSES', referencia: 'UNE-EN 15635; UNE 58018', obligatorioUniversal: false },
  { id: 'PROCEDIMIENTO_PRSES', nombre: 'Procedimiento de gestión, inspección y mantenimiento', referencia: 'UNE-EN 15635; UNE 58018', obligatorioUniversal: false },
  { id: 'VALIDACION_ESTATICA', nombre: 'Certificado / informe de validación estática', referencia: 'UNE 58014 §8.1', obligatorioUniversal: false },
  { id: 'VALIDACION_MONTAJE', nombre: 'Certificado / acta de validación de montaje', referencia: 'UNE 58014 §8.2', obligatorioUniversal: false },
  { id: 'VALIDACION_DOCUMENTAL', nombre: 'Registro de validación documental', referencia: 'UNE 58014 §8.3', obligatorioUniversal: false },
  { id: 'INSPECCION_EXPERTO', nombre: 'Informe de inspección por experto', referencia: 'UNE 58014 §5.3; UNE 58018 §4.3', obligatorioUniversal: false }
]);

export const PLANTILLAS_EXPEDIENTE = Object.freeze([
  {
    id: 'CERTIFICADO_VALIDACION_USO', nombre: 'Certificado de validación del equipo para su uso',
    referencia: 'UNE 58014:2025, Anexo B.1',
    nota: 'El certificado global debe referenciar las validaciones parciales que correspondan a la situación concreta de la instalación.',
    campos: [
      campo('quien_certifica', 'Quién certifica: persona u organización'),
      campo('identificacion_certificador', 'Identificación fiscal / registro / acreditación (si procede)'),
      campo('direccion_contacto', 'Dirección y datos de contacto'),
      campo('cliente', 'A quién se certifica: cliente / usuario'),
      campo('identificacion_cliente', 'Identificación del cliente'),
      campo('emplazamiento', 'Emplazamiento de la instalación'),
      campo('objeto', 'Qué se certifica: tipo de equipo, fabricante/proveedor si se conoce, proyecto/pedido y estado nuevo/usado'),
      campo('alcance', 'Ámbito: zonas, pasillos, alineaciones, módulos, bastidores y dimensiones'),
      campo('carga_alveolo', 'Carga máxima por alvéolo / nivel (kg) y condiciones'),
      campo('carga_modulo', 'Carga máxima por módulo (kg) y configuración'),
      campo('carga_bastidor', 'Capacidad / carga del bastidor, si está definida separadamente (kg)'),
      campo('unidad_carga', 'Tipo, dimensiones y peso máximo de la unidad de carga'),
      campo('configuracion_niveles', 'Configuración de niveles: número, alturas y separaciones'),
      campo('referencias_validaciones', 'Referencias a validaciones estática, de montaje y documental e inspección experta aplicable'),
      campo('condiciones_uso', 'Condiciones, restricciones, reservas y exclusiones de uso'),
      campo('fecha_certificacion', 'Fecha de certificación', 'date'),
      campo('firma', 'Identificación de firma y persona competente/experto'),
      campo('anexo_cualificacion', 'Referencia al anexo de cualificación')
    ]
  },
  {
    id: 'ANEXO_CUALIFICACION_EXPERTO', nombre: 'Anexo de cualificación de la persona competente / experto',
    referencia: 'UNE 58014:2025, Anexo B.1 punto 9 y capítulo 9',
    nota: 'Registrar evidencias reales de cualificación, formación y experiencia. No marcar acreditaciones o independencia como acreditadas sin soporte.',
    campos: [
      campo('nombre', 'Nombre y apellidos'),
      campo('titulacion', 'Titulación / cualificación profesional'),
      campo('formacion', 'Formación específica y actualización técnica'),
      campo('experiencia', 'Experiencia relevante y periodos'),
      campo('conocimiento_tecnico', 'Conocimientos de diseño, fabricación, uso y defectos de equipos de almacenaje'),
      campo('juicio_profesional', 'Competencia para emitir juicios y evaluar desviaciones'),
      campo('evidencias', 'Evidencias adjuntas: certificados, experiencia, formación y registros'),
      campo('independencia_imparcialidad', 'Declaración y análisis de independencia / imparcialidad aplicables'),
      campo('organismo_tipo', 'Tipo de organismo de inspección A/B/C, si procede; no equivale por sí mismo a acreditación'),
      campo('seguro_rc', 'Seguro de responsabilidad civil profesional, si procede'),
      campo('fecha_firma', 'Fecha y firma', 'date')
    ]
  },
  {
    id: 'INFORME_VALIDACION', nombre: 'Informe técnico de validación',
    referencia: 'UNE 58014:2025, Anexo B.2',
    nota: 'Debe ser un registro completo, preciso, conciso y claro; fechado, revisado y aprobado según el procedimiento acordado.',
    campos: [
      campo('objetivos', 'Objetivos de la validación'),
      campo('alcance', 'Alcance e identificación de equipos, zonas y elementos'),
      campo('cliente', 'Identificación del cliente'),
      campo('equipo', 'Identificación del equipo validador'),
      campo('fechas_lugares', 'Fechas, lugares y emplazamiento'),
      campo('criterios', 'Criterios de validación'),
      campo('normativa', 'Normativa y ediciones aplicadas'),
      campo('herramientas', 'Herramientas y equipos utilizados'),
      campo('prestaciones', 'Prestaciones del equipo, zonas y elementos validados'),
      campo('hallazgos', 'Hallazgos, desviaciones, hipótesis y limitaciones'),
      campo('conclusion', 'Conclusiones y condiciones de uso'),
      campo('revision_aprobacion', 'Revisión, aprobación y distribución del informe')
    ]
  },
  {
    id: 'ACTA_VALIDACION_ESTATICA', nombre: 'Acta de validación estática',
    referencia: 'UNE 58014:2025 §8.1',
    nota: 'La validación estática verifica la capacidad conforme al estado de la técnica y normativa aplicable en la fecha de validación.',
    campos: [
      campo('cliente_emplazamiento', 'Cliente y emplazamiento'),
      campo('proyecto', 'Proyecto, configuración y alcance'),
      campo('sistema', 'Sistema, geometría, materiales y configuración considerados'),
      campo('normativa_diseno', 'Normativa / estado de la técnica y ediciones utilizadas'),
      campo('acciones', 'Acciones, combinaciones, hipótesis y condiciones consideradas'),
      campo('capacidad_alveolo', 'Carga máxima uniformemente distribuida por alvéolo / nivel'),
      campo('capacidad_modulo', 'Carga máxima por módulo / configuración'),
      campo('capacidad_bastidor', 'Capacidad del bastidor, si se define separadamente'),
      campo('unidad_carga', 'Unidad de carga, dimensiones, peso y distribución'),
      campo('calculos', 'Referencias a cálculos, ensayos, datos y documentos de soporte'),
      campo('limitaciones', 'Limitaciones, reservas y elementos no verificados'),
      campo('conclusion', 'Conclusión técnica y condiciones de utilización'),
      campo('responsable_fecha', 'Proveedor o persona competente, fecha y firma')
    ]
  },
  {
    id: 'ACTA_VALIDACION_MONTAJE', nombre: 'Acta de validación de montaje',
    referencia: 'UNE 58014:2025 §8.2',
    nota: 'Comprobar conforme a la norma especificada en el diseño y al manual del proveedor. Registrar medidas y tolerancias reales, no solo casillas.',
    campos: [
      campo('montador_responsable', 'Empresa montadora y responsable técnico'),
      campo('cliente_fecha', 'Cliente, instalación y fecha de finalización'),
      campo('planos_revision', 'Planos de montaje y revisión utilizada'),
      campo('verticalidad_alineacion', 'Alineación, verticalidad, nivelación y mediciones'),
      campo('anclajes_losa', 'Anclajes, placas base, losa y especificación de diseño'),
      campo('conectores_seguridad', 'Conectores, seguros y dispositivos de retención instalados'),
      campo('arriostramientos', 'Arriostramientos y configuración ejecutada'),
      campo('protecciones', 'Protecciones y elementos de seguridad'),
      campo('desviaciones', 'Desviaciones, mediciones, tolerancias y acciones correctoras'),
      campo('conclusion', 'Conclusión de montaje y condiciones'),
      campo('responsable_firma', 'Persona competente / responsable, fecha y firma')
    ]
  },
  {
    id: 'ACTA_VALIDACION_DOCUMENTAL', nombre: 'Acta de validación documental',
    referencia: 'UNE 58014:2025 §8.3',
    nota: 'Registrar existencia y correspondencia documental. La lista se adapta al sistema, situación y normativa aplicable; la presencia de un archivo no demuestra su suficiencia.',
    campos: [
      campo('proyecto_especificaciones', 'Proyecto y especificaciones contractuales: referencias y estado'),
      campo('planos', 'Planos de distribución y configuración: referencias y revisión'),
      campo('placas', 'Placas de características y cargas: referencias y comprobación en campo'),
      campo('manual', 'Manual de instrucciones y mantenimiento: referencia y edición'),
      campo('prses', 'Nombramiento del PRSES y procedimiento de gestión'),
      campo('validaciones', 'Certificados / informes de validación estática, montaje y uso'),
      campo('inspecciones', 'Informes de inspección experta aplicables'),
      campo('faltantes_discrepancias', 'Documentos no localizados, discrepancias, reservas y justificación'),
      campo('conclusion', 'Conclusión documental y alcance de la revisión'),
      campo('responsable_fecha', 'Persona competente, fecha y firma')
    ]
  },
  {
    id: 'INFORME_INSPECCION_EXPERTO', nombre: 'Informe de inspección técnica por experto',
    referencia: 'UNE 58014:2025 §5.3 y Anexo B.3; UNE 58018:2022',
    nota: 'La periodicidad mínima general es 12 meses. En equipos manuales la inspección cubre el 100%; en automáticos se inspecciona al menos el 20% anual y se completa el 100% en 60 meses.',
    campos: [
      campo('inspector_organismo', 'Inspector experto y organismo / empresa'),
      campo('cliente_emplazamiento', 'Cliente y emplazamiento'),
      campo('fecha_antiguedad', 'Fecha, antigüedad y tipo de inspección'),
      campo('operativa_cobertura', 'Operativa manual/automática, zonas y porcentaje realmente inspeccionado'),
      campo('documentacion', 'Revisión documental, unidades de carga y equipo de manutención'),
      campo('entorno', 'Condiciones del entorno, suelo, pasillos, iluminación y protecciones'),
      campo('elementos', 'Elementos inspeccionados y cantidades'),
      campo('danos_verde', 'Daños / observaciones nivel verde y localización'),
      campo('danos_ambar', 'Daños nivel ámbar, medidas de aislamiento y fecha límite de actuación'),
      campo('danos_rojo', 'Daños nivel rojo, descarga/aislamiento inmediato y acciones'),
      campo('placas_holguras', 'Placas de carga, unidades de carga y holguras'),
      campo('causas', 'Causas probables y evaluación de riesgos'),
      campo('acciones', 'Acciones correctoras, responsables y seguimiento'),
      campo('conclusion', 'Conclusiones y áreas no cubiertas'),
      campo('fecha_proxima', 'Fecha prevista de próxima inspección', 'date'),
      campo('plan_inspeccion', 'Plan de inspección y representantes del inspeccionado, si procede'),
      campo('obstaculos', 'Obstáculos que puedan reducir la fiabilidad de las conclusiones'),
      campo('areas_no_cubiertas', 'Áreas incluidas en el alcance pero no inspeccionadas'),
      campo('opiniones_divergentes', 'Opiniones divergentes no resueltas, si existen'),
      campo('recomendaciones', 'Recomendaciones y oportunidades de mejora'),
      campo('seguimiento', 'Plan de seguimiento de acciones correctoras'),
      campo('confidencialidad_distribucion', 'Declaración de confidencialidad y lista de distribución'),
      campo('aprobacion_distribucion', 'Fecha, revisión y aprobación del informe')
    ]
  }
]);

export const CRITERIOS_INSPECCION = Object.freeze({
  periodicidadMaximaMeses: 12,
  inspeccionExpertoParaValidacionUso: { equipoUsado: true, equipoNuevoAntiguedadMayorMeses: 12 },
  manual: { coberturaMinimaPorcentaje: 100 },
  automatizado: { coberturaMinimaAnualPorcentaje: 20, cicloCompletoMeses: 60 },
  riesgoAmbar: { plazoActuacionSemanas: 4, recalificarRojoSiNoReparado: true },
  riesgoRojo: { descargarYAislarInmediatamente: true }
});

export function validarRegistroExpediente(registro, { espacioId, proyectoIds, documentoIds } = {}) {
  if (!registro || typeof registro !== 'object' || Array.isArray(registro)) throw new Error('El registro de expediente debe ser un objeto.');
  if (!registro.id || !registro.espacioId || registro.espacioId !== espacioId) throw new Error('El registro no pertenece al espacio activo.');
  if (!registro.proyectoId || !proyectoIds?.has(registro.proyectoId)) throw new Error('El registro debe pertenecer a un proyecto existente.');
  if (!PLANTILLAS_EXPEDIENTE.some(item => item.id === registro.tipo)) throw new Error('Tipo de documento de expediente no reconocido.');
  if (!ESTADOS_REGISTRO_EXPEDIENTE.includes(registro.estado)) throw new Error('Estado de registro de expediente no reconocido.');
  if (!registro.datos || typeof registro.datos !== 'object' || Array.isArray(registro.datos)) throw new Error('Los campos del documento deben ser un objeto.');
  if (!Array.isArray(registro.documentoIds || [])) throw new Error('Las referencias documentales deben ser una lista.');
  for (const documentoId of registro.documentoIds || []) {
    if (!documentoIds?.has(documentoId)) throw new Error('El registro hace referencia a un documento que no está en el espacio.');
  }
  return true;
}

export function evaluarDocumentacionExpediente(documentos = [], proyectoId = null) {
  return DOCUMENTOS_BASE_EXPEDIENTE.map(requisito => {
    const delProyecto = documentos.filter(documento => documento.categoria === requisito.id && documento.proyectoId === proyectoId);
    const compartidos = documentos.filter(documento => documento.categoria === requisito.id && !documento.proyectoId);
    return {
      ...requisito,
      estado: delProyecto.length ? 'ARCHIVO_VINCULADO_AL_PROYECTO' : compartidos.length ? 'ARCHIVO_COMPARTIDO_SIN_VINCULAR' : 'NO_LOCALIZADO_EN_BIBLIOTECA',
      cantidad: delProyecto.length,
      compartidos: compartidos.length,
      documentoIds: delProyecto.map(documento => documento.id),
      documentoCompartidoIds: compartidos.map(documento => documento.id)
    };
  });
}

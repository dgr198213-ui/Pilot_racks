# Registro de desarrollo

## 2027-01-01 — Inicio en GitHub

- Repositorio: `dgr198213-ui/Pilot_racks`.
- Rama: `main`.
- Se incorpora un núcleo mecánico experimental para viga biapoyada con carga uniformemente distribuida.
- Se definen estados cerrados y pruebas unitarias iniciales.
- Se bloquea expresamente cualquier emisión certificable.

### Pendiente de validar

- El módulo mecánico no implementa por sí solo las comprobaciones completas de UNE-EN 15512 ni otras normas.
- La resistencia de cálculo es un dato de entrada; todavía no hay flujo completo de evidencias para autorizarlo.
- No se ha implementado cálculo de deformaciones, estabilidad, conexiones, anclajes ni suelo.
- El repositorio todavía no incluye la totalidad del motor heredado ni el registro documental de fabricantes.

## 2027-01-01 — Evidencias e inventario

- Se añade `certificacion/evidencias.js`: validación estructural de registros, estados documentales, comprobación SHA-256 y política de uso por fecha, fabricante y referencia exacta.
- Se añade `evidencias/registro.json` vacío; no se han inventado capacidades, fabricantes ni referencias.
- Se añade `certificacion/componentes.js` para bloquear inventarios vacíos o incompletos.
- Se corrige `agregarEstado([])`: ahora devuelve `SIN_EVIDENCIA`; también rechaza estados no reconocidos.
- Se amplían las pruebas a 24 comprobaciones declaradas en `test/run.js`.
- Se incorpora `.github/workflows/tests.yml` para ejecutar pruebas y verificación demo en GitHub Actions.

### Límites pendientes

- No hay almacenamiento binario ni subida de documentos; SHA-256 se calcula sobre el contenido que proporcione la futura capa de almacenamiento.
- El hash no acredita autenticidad ni validez técnica.
- El registro no contiene evidencias reales de fabricante y no habilita ningún cálculo estructural.
- Debe confirmarse el resultado de GitHub Actions; la creación del workflow no equivale a una ejecución superada.

## 2027-01-01 — Evidencia conectada al cálculo

- Se elimina del núcleo mecánico la confianza en el booleano `evidencia_validada` como autorización suficiente.
- `comprobarVigaBiapoyadaUDL` exige ahora un registro de evidencia, fabricante, referencia, fecha de evaluación y contenido documental; la política valida metadatos, vigencia, aprobación y SHA-256 antes de calcular.
- El escenario demo queda sin evidencia y debe devolver `SIN_EVIDENCIA`; sus parámetros están identificados expresamente como ficticios y no representan capacidades de fabricante.
- CI remoto: run `53180946395` para el commit `7a42d7c` completó con éxito `npm test` y `npm run verify`. Ese run validó la capa de hash/evidencias previa a la integración del núcleo mecánico; los commits posteriores deben verificarse en sus propios runs.
- Un run anterior (`45619f5`) falló porque el test todavía usaba la interfaz anterior; el test se actualizó después y el run `7a42d7c` pasó. Se conserva este dato para trazabilidad, no se oculta el fallo intermedio.

### Pendiente

- Añadir pruebas explícitas de hash alterado en la ruta integrada del núcleo mecánico.
- Persistencia/almacenamiento seguro de documentos y flujo auditado de aprobación humana.
- Validar y endurecer el esquema del inventario de componentes obligatorios.

## 2027-01-01 — Validación del registro documental

- Se incorpora `validarRegistroEvidencias`, que valida la estructura del registro y rechaza identificadores de evidencia duplicados.
- Se amplían las pruebas a 29 aserciones; el test carga y valida `evidencias/registro.json`.
- Se documenta el límite de confianza: el prototipo verifica campos declarados, pero aún no autentica al aprobador ni protege el registro frente a modificaciones no autorizadas.
- La suite cubre ahora el bloqueo del cálculo cuando el contenido documental no coincide con su SHA-256.

## 2027-01-01 — CLI conectada al registro

- La CLI valida el registro de evidencias antes de procesar el escenario.
- Los escenarios solo pueden referenciar evidencias por `evidencia_id`; la CLI resuelve el registro y no confía en un objeto de evidencia embebido.
- Como todavía no hay almacenamiento documental, la CLI no puede aportar los bytes para SHA-256 y bloquea el uso de cualquier evidencia. La emisión sigue deshabilitada.
- El escenario demo usa `evidencia_id: null` y debe terminar en `SIN_EVIDENCIA`.

## 2027-01-01 — Aclaración del producto objetivo

- El repositorio permanece público temporalmente para facilitar GitHub Pages; el propietario prevé hacerlo privado más adelante. No se debe cambiar la visibilidad sin autorización. La privacidad futura no autoriza a redistribuir materiales de fabricantes.
- Se prohíbe incluir en el repositorio materiales propietarios de fabricantes (manuales, catálogos, tablas, capacidades y documentos técnicos). Sí se permiten modelos genéricos de los tipos de piezas/componentes que componen una instalación, sin datos técnicos propietarios.
- El producto objetivo es una herramienta para ingenieros independientes: cada profesional incorpora documentación, tablas/métodos de cálculo y evidencias propias, configura sus instalaciones y genera informes/certificados trazables.
- Se añade a la hoja de ruta aislamiento de espacios de trabajo, privacidad y permisos por usuario/organización.
- Se documentan dos modalidades de firma diferenciadas: firma manuscrita/digitalizada y firma electrónica verificable. No se equipara una imagen de firma con una firma electrónica cualificada ni se presume validez legal automática.

## 2027-01-01 — Decisión local-first e inicio de interfaz

- Decisión arquitectónica rectora: toda la información de cada usuario se almacena en su propio ordenador/dispositivo. Se descarta backend de datos, base de datos central, almacenamiento documental remoto, cuentas obligatorias y sincronización en nube.
- GitHub Pages se limita a distribuir archivos estáticos y actualizaciones. No se cambiará la visibilidad pública actual sin autorización.
- Se crea la primera interfaz web: `index.html`, `app/app.js` y `app/styles.css`.
- Se incorpora `app/local/almacen-local.js` con IndexedDB para espacios de trabajo, proyectos, documentos binarios y eventos de auditoría.
- La carga documental calcula SHA-256 y etiqueta cada documento `PENDIENTE_VALIDACION`; no se produce aprobación automática.
- Se incorpora exportación de copia JSON con contenido documental en base64 e importación local. La importación verifica la huella SHA-256 de cada documento y la pertenencia de los registros al espacio antes de persistirlos.
- Se añaden `manifest.webmanifest` y `sw.js` para PWA y caché de shell estático. El service worker solo cachea recursos del mismo origen; no se transmiten documentos.
- Se añade `certificacion/contratos-locales.js` para validar contratos de espacio, proyecto, documento y copia, con pruebas automatizadas.
- Limitación: IndexedDB pertenece al perfil/origen del navegador; no es una carpeta visible del sistema de archivos. La persistencia ampliada depende del navegador y puede no concederse. El usuario debe exportar copias periódicas fuera del dispositivo.
- Pendiente: verificar importación en navegador real, añadir manejo de cuotas/errores, validar los metadatos de copia antes de importar, conectar archivos locales con el registro de evidencias y añadir gestión de métodos de cálculo y resultados. No habilitar emisión certificable.

## 2027-01-01 — Catálogo neutral de componentes

- Se añade `certificacion/tipos-componentes.js` con taxonomía neutral de estructura, conexiones, apoyos, protecciones, accesorios, dinámica, entreplanta y seguridad.
- El catálogo no contiene capacidades, dimensiones, materiales, referencias comerciales ni compatibilidades de fabricante.
- Se añade validación del tipo de componente y de los campos opcionales de fabricante, referencia y ubicación.
- Se amplían las pruebas automatizadas para comprobar el catálogo y rechazar tipos no reconocidos.
- Se amplía GitHub Actions para comprobar sintaxis de módulos de navegador y service worker antes de las pruebas.


### Aclaración de seguridad de almacenamiento local

- IndexedDB no implica cifrado de datos en reposo. La protección depende de la cuenta y controles del dispositivo.
- La aplicación no debe almacenar contraseñas, tokens ni claves privadas en los espacios de trabajo.
- La transferencia entre dispositivos se realizará mediante copia exportada y custodia manual del usuario; no habrá sincronización remota por defecto.


## 2027-01-01 — Métodos de cálculo y componentes por proyecto (v0.6.0)

- Se amplía IndexedDB de versión 1 a 2 mediante migración no destructiva; se crean almacenes locales `metodos` y `componentes`, indexados por espacio/proyecto.
- Se añade `certificacion/metodos.js` con contrato de métodos versionados y estados de validación. Se prohíbe expresamente que un método registrado sea ejecutable.
- Se añade `certificacion/componentes-proyecto.js` para validar elementos asociados a espacio y proyecto, con estado inicial pendiente de revisión.
- La interfaz incorpora formularios de componentes y métodos; permite vincularlos a proyectos y documentos guardados localmente.
- Los métodos guardan objetivo, alcance, entradas/unidades, procedimiento y limitaciones. Se almacenan como documentación estructurada, no se interpretan ni ejecutan.
- Las copias locales pasan a formato 2 e incluyen métodos y componentes; la importación acepta también formato 1, comprobando pertenencia al espacio y hash SHA-256 de los archivos.
- Se amplía la taxonomía neutral con clases genéricas derivadas de la revisión del inventario aportado. No se trasladan al repositorio público nombres comerciales, modelos, cotas ni capacidades del CSV.
- Estados por defecto: métodos `PENDIENTE_VALIDACION`; componentes `PENDIENTE_REVISION`. No se permite aprobarlos automáticamente ni emitir certificados.
- Pendiente: probar migración real v1→v2 e importación/exportación en navegador, enlazar documentos con evidencias del motor, implementar revisión humana local y gestión de revisiones de métodos/componentes.


### Refuerzo de validación de referencias

- La capa de almacenamiento local comprueba que el documento opcional asociado a un método o componente existe y pertenece al espacio activo.
- La importación de copias comprueba que métodos y componentes apuntan a proyectos existentes de esa misma copia y que los documentos asociados están incluidos.
- Se corrige el identificador de categoría de ménsula para usar el ID neutral `mensula` sin tilde.


## 2027-01-01 — Datos técnicos trazables y revisión local (v0.7.0)

- Se incorpora `certificacion/datos-tecnicos.mjs` con contrato estricto para datos vinculados a documento, revisión, localizador, fabricante/referencia, valor/unidad y condiciones.
- IndexedDB migra de versión 2 a 3 y añade `datosTecnicos`, indexado por espacio, proyecto, documento y raíz de revisión.
- La interfaz registra datos como pendientes; no existe extracción IA integrada ni aprobación automática.
- La aprobación vuelve a calcular SHA-256 sobre el Blob local, comprueba los metadatos de fabricante/referencia cuando están declarados en el documento y registra responsable/fecha/huella en el dato y en auditoría local.
- Las revisiones nuevas conservan el registro anterior y enlazan con `datoRaizId`; los datos no son ejecutables.
- Las copias locales pasan a formato 3, incluyen los datos técnicos y mantienen importación de formatos 1 y 2. La importación comprueba esquema, ámbito, proyecto, documento y huella.
- Se añaden 15 comprobaciones específicas de datos técnicos y CI comprueba la sintaxis del módulo.
- Límite: el nombre del revisor es una declaración local, no autenticación. La auditoría no es inmutable. El motor y la CLI aún no consumen estos datos locales. No se emiten certificados.


## 2027-01-01 — Datos técnicos bajo criterio profesional (v0.8.0)

- Se rediseña `certificacion/datos-tecnicos.mjs`: fabricante, referencia, revisión, localizador, documento, unidad, condiciones y hash dejan de ser requisitos universales. Se mantienen los campos matemáticos y de ámbito que realmente necesita el registro.
- Se incorporan estados declarativos de fuente (`VIGENTE`, `ANTIGUO`, `PENDIENTE`, `NO_VERIFICADO`, `NO_ESPECIFICADO`) y decisiones profesionales (`UTILIZAR`, `UTILIZAR_CON_RESERVAS`, `NO_UTILIZAR`). La decisión con reservas exige justificación.
- Las fuentes antiguas, no verificadas, sin fabricante/referencia, con discrepancias o con hash distinto generan advertencias. No existe aprobación previa de Pilot_racks como condición de uso.
- La interfaz permite registrar datos de ensayos, cálculos propios, tablas, bibliografía, mediciones y experiencia profesional, además de fuentes comerciales. El documento local es opcional.
- Se elimina de la interfaz el flujo de “revisar y aprobar” como puerta de entrada al uso. La decisión se declara y conserva como responsabilidad profesional.
- El motor experimental de viga realiza la operación con la resistencia introducida, aunque no exista evidencia documental estructurada. La falta o discrepancia de evidencia pasa a advertencias; los controles matemáticos de entradas permanecen.
- Las copias locales pasan a formato 4; la importación admite formatos 1 a 4. Los archivos incluidos siguen sujetos a comprobación SHA-256; una discrepancia de hash entre el dato y el documento no elimina automáticamente el registro.
- Se incorpora la categoría de proyecto “Fabricación propia / independiente”.
- Se actualiza la caché del service worker a `pilot-racks-shell-v3`.

### Límites pendientes

- CI remoto: run `53186344853` falló en `test/datos-tecnicos.mjs` por un fixture que comparaba una huella con el mismo valor; se corrigió el escenario de prueba. Run `53186411243` (commit `2172a85778b89df51415802cc511671f391c9d12`) completó con éxito sintaxis, `npm test` y `npm run verify`.
- Pendiente probar en navegador la creación, exportación e importación de datos sin fabricante ni documento.
- Conectar de forma explícita los datos técnicos seleccionados al motor de cálculo de proyectos, preservando advertencias y decisiones.
- Desarrollar módulos completos de caracterización de materiales, soldaduras, uniones, estabilidad, anclajes y cimentación/suelo.
- No se ha habilitado emisión automática ni certificación legal.


## 2027-01-01 — Croquis y evidencias gráficas locales (v0.9.0)

- Se incorpora `certificacion/croquis.mjs` para reconocer formatos admitidos y validar metadatos, huella y asociaciones.
- Se amplía el almacén documental existente; no se crea un segundo almacén de binarios. Los croquis se guardan en IndexedDB como documentos de categoría `CROQUIS`.
- Formatos reconocidos: PDF, JPG/JPEG, PNG, WebP y HEIC/HEIF. No se convierte ni modifica el archivo original.
- Cada registro requiere proyecto y admite componente opcional del mismo proyecto. Conserva título, identificador, revisión, autor/procedencia declarados, referencias, observaciones y etiquetas.
- La interfaz muestra miniaturas locales para JPG/JPEG, PNG y WebP y permite descargar el original sin modificaciones. PDF y HEIC/HEIF se conservan aunque la previsualización dependa del dispositivo.
- Las referencias, cotas y mediciones se registran como texto independiente; no se implementa dibujo sobre la imagen ni edición CAD.
- Las copias locales pasan a formato 5. Los binarios y metadatos se exportan dentro de la colección documental; la importación mantiene compatibilidad con formatos 1–4, valida asociaciones y verifica SHA-256.
- Se actualiza el shell PWA a `pilot-racks-shell-v4` e incluye el módulo de contrato de croquis.
- Se añade `test/croquis.mjs` para formatos admitidos, discrepancias MIME/extensión, metadatos y asociaciones. CI remoto: run 53188073006 para el commit 24bf7641df633bb2dd009c61aa122f2e298f8207 completó con éxito el workflow de pruebas. El run `53188280394` para el commit `cbe03a27acc579bed304eebb9a7e4a27a63c95cb` completó con éxito: sintaxis de módulos, `npm test` y `npm run verify`.

### Límites pendientes

- La miniatura no constituye una lectura técnica ni una medición calibrada. No hay reconocimiento automático de elementos ni extracción de cotas.
- Todavía no existe un modelo general de anotaciones estructuradas con coordenadas, capas o relaciones con resultados; las referencias se guardan como texto.
- La integración de croquis en informes/expedientes técnicos queda pendiente.
- Debe realizarse prueba manual en navegador real para carga, miniaturas, descarga, exportación e importación con imágenes y PDF.


## 2027-01-01 — Expediente técnico y plantillas de validación (v1.0.0)

- Se incorpora `certificacion/expediente.mjs` con siete plantillas estructuradas: certificado de validación para uso, anexo de cualificación, informe de validación, actas de validación estática, montaje y documental, e informe de inspección por experto.
- Se incorpora un checklist de documentación de proyecto: especificaciones contractuales, planos, placas de carga, manual, nombramiento/procedimiento PRSES, validaciones parciales e inspección experta.
- El checklist distingue documentos vinculados al proyecto, archivos de biblioteca compartida y documentos no localizados en la biblioteca local. No interpreta ausencia local como inexistencia ni presencia como conformidad.
- Los documentos pueden vincularse a un proyecto o permanecer en biblioteca compartida. Los registros de expediente pueden asociar documentos compartidos o del mismo proyecto; se impide vincular documentos de otro proyecto.
- IndexedDB migra a versión 4 con object store `registrosExpediente`. Las copias locales pasan a formato 6 e incluyen registros; la importación admite formatos 1–5 y comprueba pertenencia y referencias.
- Se incluyen criterios de inspección: periodicidad máxima de 12 meses; manual 100%; automático al menos 20% anual y ciclo completo en 60 meses; riesgo ámbar con cuatro semanas para actuar antes de recalificación a rojo; riesgo rojo con descarga/aislamiento inmediato.
- Se separan carga por alvéolo, carga de módulo y capacidad de bastidor para evitar confundir magnitudes.
- Se documenta el contraste de UNE 58014:2025, UNE 58018:2022, UNE-EN 15629:2009, UNE-EN 15512:2021+A1:2024 y UNE 58013:2016 en `docs/referencias-normativas-expediente.md`. No se copia contenido normativo protegido al repositorio.
- La PWA actualiza el shell a `pilot-racks-shell-v6`; la versión declarada del paquete es 1.0.0.

### Límites pendientes

- Los registros son fichas estructuradas y estados declarativos; no se generan aún PDF/Word normalizados, no hay firma electrónica ni autenticación de firmante y no se emiten certificados.
- La revisión de suficiencia documental y la decisión de aplicabilidad siguen siendo del profesional.
- Debe probarse en navegador la migración IndexedDB v3→v4 y la exportación/importación de una copia formato 6 con binarios y registros enlazados.
- CI run `53196306504` para el commit `e734aaa276f1fe409d7f56120aad8c37dfb2cccd` terminó con éxito: sintaxis de módulos, `npm test` y `npm run verify`. La prueba manual en navegador sigue pendiente; no se ha fusionado ni desplegado.


## 2027-01-01 — Informes imprimibles locales (v1.0.1)

- Se incorpora `certificacion/informe-html.mjs`, renderer determinista de la vista imprimible con escape de HTML para todos los campos de usuario.
- Se incorpora `app/reportes.mjs`: selector de registros existentes, carga local de los datos del espacio/proyecto, componentes, documentos y croquis; abre una ventana de impresión mediante una acción directa del usuario.
- El informe incluye todos los croquis del proyecto seleccionado, referencia el componente cuando está asociado y muestra referencias/cotas, observaciones y SHA-256. Incrusta las imágenes compatibles; los PDF y HEIC/HEIF se mantienen referenciados por metadatos/huella sin convertirlos.
- Se evita incluir componentes de otros proyectos del mismo espacio. Los documentos relacionados se limitan a los IDs asociados al registro.
- Se añade `test/reportes.mjs` para escape HTML, contenido, adjuntos, componentes, múltiples croquis y límites de certificación. La suite y CI incluyen el nuevo renderer.
- Se actualiza la PWA a `pilot-racks-shell-v7` y se precargan los módulos de informes.
- Versión de paquete: 1.0.1.

### Límites pendientes

- La salida actual es HTML imprimible; el usuario puede guardarla como PDF con el navegador. No es todavía un PDF normalizado ni un DOCX editable.
- No se ha implementado todavía el registro estructurado de hallazgos vinculado a componentes y croquis, ni anotaciones gráficas con coordenadas.
- El informe incluye los croquis del proyecto, pero no ofrece todavía una selección de subconjunto ni una vista PDF de archivos PDF/HEIC adjuntos.
- Sigue pendiente prueba manual en navegador real de impresión, migración IndexedDB v3→v4 y exportación/importación formato 6 con binarios y referencias enlazadas.


## 2027-01-01 — Hallazgos vinculados a componentes y croquis (v1.1.0)

- Se incorpora `certificacion/hallazgos.mjs` con clasificación declarada (`PENDIENTE_EVALUACION`, `OBSERVACION`, `VERDE`, `AMBAR`, `ROJO`, `DESVIACION`) y estados de seguimiento. El contrato exige proyecto, título y descripción; un registro cerrado requiere descripción de cierre.
- Se añade el almacén IndexedDB `hallazgos` con índices por espacio, proyecto y componente. Migración de DB v4 a v5 sin eliminar los almacenes existentes.
- Se añade interfaz local para registrar hallazgos y asociarlos a un componente y a uno o varios croquis del mismo proyecto. Incluye ubicación, medidas inmediatas, acción correctora, responsable, fecha límite, referencia y justificación profesional.
- Se amplía la copia local al formato 7, incluyendo hallazgos y manteniendo importación de formatos 1–6. La importación valida espacio, proyecto, componente y croquis antes de persistir la copia.
- Se amplía el informe imprimible para incluir los hallazgos del proyecto, componente asociado, croquis relacionados, medidas y acciones.
- Se añaden pruebas unitarias del contrato de hallazgos y de su inclusión en el informe. CI comprueba sintaxis de los nuevos módulos.
- La PWA actualiza la caché a `pilot-racks-shell-v9`.

### Límites pendientes

- No hay edición/revisión de un hallazgo ya guardado ni flujo de aprobación/cierre con identidad autenticada.
- Las clasificaciones verde/ámbar/rojo son declarativas; no se automatiza la evaluación del daño ni se presume cumplimiento de UNE 58018.
- La salida PDF sigue dependiendo de la impresión del navegador; no hay PDF normalizado ni DOCX.
- Pendiente prueba manual en navegador de migración IndexedDB v4→v5, exportación/importación formato 7 con binarios, hallazgos y referencias enlazadas, y revisión de impresión con fotografías reales.

## 2027-01-01 — Corrección del panel de informes

- Se añade a `app/reportes.mjs` la importación faltante de `PLANTILLAS_EXPEDIENTE`.
- Se incorpora una comprobación en `test/reportes.mjs` para detectar la ausencia de esa dependencia.
- Se añade `favicon.svg`, se enlaza desde `index.html` y se incorpora a la caché PWA con `pilot-racks-shell-v10`.
- Se actualiza el estado y la versión de las notas operativas para reflejar el paquete actual 1.1.0 y evitar referencias obsoletas a la entrega anterior.


## 2027-01-01 — Reorientación a validación integral y planos

- Se crea la rama de trabajo `feat/validacion-integral-planos-certificado` desde `main`; no se modifica `main`, no se hace merge ni despliegue.
- Se fija el alcance rector en `README.md`: expediente único, validaciones documental/estática/montaje/componentes/cargas/uso, informe consolidado, certificado conjunto y planos por estantería.
- Se excluye expresamente el desarrollo de inspecciones. El informe de IT es únicamente un documento externo que se comprueba cuando resulta exigible.
- Se contrastan las referencias de los PDF aportados: UNE 58014:2025 §8.3, §8.4, Anexo A y Anexo B.1/B.2; UNE-EN 15629:2009 §8.1 y Anexo B(a); UNE-EN 15512:2021+A1:2024, figuras de vistas lateral y planta.
- Se añade `certificacion/validaciones-consolidadas.mjs`: contratos de seis validaciones, determinación de exigencia documental de IT para equipos usados o nuevos con más de un año, y agregación que solo prepara el expediente para aprobación profesional; no habilita emisión automática.
- Se añade `test/validaciones-consolidadas.mjs` con casos de antigüedad, IT externa, estados, bloqueos y justificación de no aplicabilidad.
- Se añade `certificacion/planos-estanteria.mjs`: primera generación paramétrica de vistas SVG de planta, alzado y perfil a partir de anchuras de vanos, profundidad, altura y cotas de niveles explícitas. No inventa secciones, arriostramientos, uniones ni capacidades.
- Se añade `test/planos-estanteria.mjs` con casos de dimensiones, vistas y validación de entradas.
- Se amplía `npm test` para incluir ambas suites.
- **Pendiente de integración:** los nuevos contratos/generadores aún no están conectados a los formularios, persistencia IndexedDB ni al informe HTML existente. El selector y plantillas heredados todavía contienen el flujo de inspección y deben retirarse/refactorizarse. Los SVG son una primera representación geométrica y todavía no son planos constructivos completos ni PDF normalizados.
- **Verificación:** no se pudo ejecutar Node/npm ni consultar CI desde el entorno actual porque el contenedor no pudo resolver GitHub para clonar el repositorio. Los archivos se escribieron en la rama remota mediante GitHub; no se afirma que las pruebas hayan pasado.


## 12. Planta general de implantación y verificación CI (2027-01-01)

- Se amplía la geometría por estantería con coordenadas X/Y, orientación 0/90/180/270° y dimensiones interiores comunes de nave.
- Se incorpora `generarPlanoGeneralInstalacion`: genera una planta general SVG con la envolvente de la nave y la posición/orientación de las estanterías. Comprueba límites de nave, coherencia de dimensiones y solapes entre estanterías.
- El informe consolidado incorpora la planta general además de las tres vistas por estantería.
- Se actualiza el service worker PWA (shell v11) para precargar los nuevos módulos y dejar de precargar la antigua interfaz de hallazgos.
- La restauración de copias locales acepta formato 9 y restaura geometrías, validaciones y contexto IT; se valida la integridad de las referencias y de la geometría antes de importar.
- Se endurecen las reglas: una validación declarada CONFORME requiere alcance, criterios y resultado; una NO_CONFORME requiere resultado; NO_APLICABLE exige justificación. La IT exigible bloquea el estado preparado si no hay documento identificado con fecha/alcance y revisión documental profesional conforme.
- **CI verificado:** GitHub Actions, ejecución `53206588096`, commit `86da2e28270bd38e828552f78a0eeeff78b81aef`: sintaxis de módulos, `npm test` y `npm run verify` completados correctamente.
- **Estado del PR:** PR #3 en borrador, abierto y sin merge. `main` no se ha modificado ni desplegado.
- **Limitaciones no resueltas:** la planta general todavía no representa obstáculos, pasillos, anchuras/holguras, equipos de manutención ni zonas de seguridad exigidas en la especificación de la instalación (UNE-EN 15629:2009 §8.1 y Anexo B(a)). Debe añadirse ese modelo antes de considerar completo el plano general. Las vistas de estantería siguen siendo esquemáticas y no muestran perfiles reales, uniones, arriostramientos, placas base, anclajes, protecciones ni componentes específicos. Tampoco se han implementado los cálculos estructurales completos ni toda la matriz normativa por familia de sistema.

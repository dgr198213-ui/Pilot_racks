# Arquitectura y límites de validación

## Capas

1. **Entrada de datos**: geometría, acciones y propiedades resistentes con unidades explícitas.
2. **Fuentes y trazabilidad**: cada dato conserva los metadatos disponibles (origen, documento, revisión, localizador y SHA-256); los campos ausentes se advierten, no impiden registrar ni evaluar por sí solos.
3. **Núcleo determinista**: funciones puras, entradas validadas, resultados reproducibles.
4. **Reglas de evaluación**: estados cerrados y bloqueos explícitos.
5. **Informe**: trazabilidad de datos, reglas, versión del motor y huella de salida.

## Estados

- `CONFORME`: únicamente cuando todas las comprobaciones aplicables estén resueltas.
- `NO_CONFORME`: incumplimiento demostrado.
- `SIN_EVIDENCIA`: falta información válida o verificable.
- `REQUIERE_JUSTIFICACION_INGENIERO`: requiere evaluación/justificación técnica.

## Regla de evidencia

Una extracción automática o propuesta asistida no equivale a una medición ni a una validación técnica. El ingeniero decide si utiliza el dato, lo utiliza con reservas o lo descarta, y registra su justificación. Pilot_racks no crea una aprobación propia ni impone una puerta documental previa.

## Núcleo mecánico actual

El cálculo experimental implementado es una viga biapoyada con carga uniformemente distribuida. Admite una resistencia aportada directamente o mediante un dato técnico seleccionado por el profesional. No exige fabricante ni documento local; las fuentes antiguas, pendientes, no verificadas o con discrepancias producen advertencias trazables. La decisión `NO_UTILIZAR` excluye el dato. SHA-256 se usa para comprobar integridad de bytes, no para aprobar la aplicabilidad técnica:
- Momento máximo: M = q·L²/8.
- Reacción por apoyo: R = q·L/2.
- Utilización: M_Ed/M_Rd.

La función mecánica ya no acepta el booleano `evidencia_validada` como autorización. Un resultado con utilización <= 1 no se eleva a CONFORME: quedan fuera del modelo la flecha, estabilidad lateral, uniones, interacción de esfuerzos, condiciones de apoyo, factores parciales, combinaciones y aplicabilidad de la resistencia declarada. Por ello el resultado se mantiene como `REQUIERE_JUSTIFICACION_INGENIERO` y `vinculante=false`.

## Próximas verificaciones

- Identificación y validación de evidencias/versiones.
- Largueros: flexión, cortante, flecha, interacción y uniones.
- Bastidores: montantes, diagonales, imperfecciones y estabilidad.
- Placas base, anclajes y transmisión de acciones al suelo.
- Acciones y combinaciones según el marco aplicable y evidencia de fabricante.
- Interfaces multimarca explícitas; nunca inferir compatibilidad.

## Registro de evidencias heredado y compatibilidad CLI

`certificacion/evidencias.js` conserva un contrato documental heredado para registros estructurados y escenarios JSON de CLI. `evidencias/registro.json` permanece vacío deliberadamente. Este contrato no constituye una puerta documental global para la interfaz local ni para los datos técnicos independientes introducidos por el ingeniero.

La función `evaluarUsoEvidencia` informa de la estructura, vigencia, coincidencia de fabricante/referencia y comprobación SHA-256 de una evidencia cuando se aporta ese objeto al cálculo. En el motor actual, las incidencias de esa evidencia se incorporan como advertencias; no impiden por sí solas realizar la operación matemática. El flujo de datos técnicos `datoTecnico` puede operar sin fabricante, referencia ni documento local. La decisión `NO_UTILIZAR` del profesional sí excluye expresamente el dato.

`verificarIntegridad` compara el SHA-256 del contenido disponible con la huella registrada. `validarRegistroEvidencias` valida la estructura del registro heredado y rechaza identificadores duplicados. SHA-256 demuestra coincidencia de bytes, no autenticidad, autoría, vigencia ni validez técnica. La CLI procesa escenarios JSON; todavía no accede directamente al almacén IndexedDB del navegador. Esta limitación de integración no bloquea la interfaz local ni obliga a utilizar el registro heredado.

**Límite de confianza:** los campos declarados en el registro no autentican al responsable ni crean una auditoría inviolable. No se debe presentar ese registro como un sistema de aprobación acreditado ni como prueba suficiente de validez técnica. No se añadirá autenticación central ni backend.

## Inventario de componentes obligatorios

`certificacion/componentes.js` impide que una lista vacía o incompleta de componentes obligatorios se interprete como instalación conforme. Los identificadores requeridos deben ser textos no vacíos y únicos; los IDs de componentes se normalizan y los duplicados se rechazan. Si todos los identificadores requeridos están presentes, el resultado permanece en `REQUIERE_JUSTIFICACION_INGENIERO`: el inventario completo no demuestra por sí solo la seguridad estructural.

La agregación de estados en `certificacion/estados.js` devuelve `SIN_EVIDENCIA` para una colección vacía y rechaza estados desconocidos.

## Automatización de pruebas

`.github/workflows/tests.yml` ejecuta `npm test` y `npm run verify` en push a `main` y pull requests dirigidas a `main`. El estado remoto debe consultarse en GitHub Actions antes de declarar CI superado.

## Integración CLI y registro

La CLI carga y valida `evidencias/registro.json`. Cuando un escenario aporta `evidencia_id`, la evidencia se resuelve exclusivamente contra ese registro; no se acepta un objeto de evidencia embebido en el escenario. La CLI todavía no accede al documento binario guardado en IndexedDB, por lo que pasa contenido nulo y la política bloquea el uso de cualquier evidencia. La conexión entre CLI/motor y repositorio documental local sigue pendiente.

## Arquitectura de persistencia local-first

La aplicación no dispone de backend de datos. `app/local/almacen-local.js` abre IndexedDB (`pilot-racks-local`) en el dispositivo del usuario y guarda espacios, proyectos, documentos binarios, croquis, eventos, métodos, componentes y datos técnicos versionados. `app/app.js` ofrece creación/listado, descarga de originales, miniaturas de imágenes y copia JSON exportable/importable.

GitHub Pages sirve archivos estáticos. El service worker (`sw.js`) cachea el shell de la aplicación; no existe endpoint de subida. La CSP limita `connect-src` al mismo origen. No se incluyen SDKs de analítica ni API externas.

### Persistencia y límites

- IndexedDB reside en el perfil local del navegador y no en un servidor de Pilot_racks.
- La aplicación no cifra los datos en reposo; la seguridad depende de las protecciones del sistema operativo y del perfil del navegador. No almacenar credenciales ni secretos en los proyectos.
- La concesión de `navigator.storage.persist()` depende del navegador; no se garantiza.
- El usuario debe exportar copias periódicas y conservarlas fuera del dispositivo.
- La copia importada valida que los registros pertenezcan al mismo espacio y verifica SHA-256 de cada archivo antes de escribir.
- El hash no autentica el origen ni aprueba técnicamente el documento.
- La primera interfaz no constituye todavía un gestor documental completo, ni un motor de cálculo certificador.

## Taxonomía neutral de componentes

`certificacion/tipos-componentes.js` define clases neutrales (estructura, conexiones, apoyos, protecciones, accesorios, dinámica, entreplanta y seguridad). No incluye geometrías, materiales, resistencias, capacidades, referencias comerciales ni compatibilidades. Cada instalación podrá asignar fabricante/referencia aportados por el usuario a cada elemento.


## Métodos de cálculo configurables

`certificacion/metodos.js` define el contrato de un método registrado: identificador, espacio, proyecto, nombre, versión, estado, documento de origen y marca no ejecutable. Los métodos introducidos desde la interfaz son descripciones estructuradas (objetivo, alcance, entradas/unidades, procedimiento y limitaciones); no se evalúan expresiones ni código suministrado por el usuario.

Estados actuales: `PENDIENTE_VALIDACION`, `VALIDADO`, `OBSOLETO` y `RECHAZADO`. La interfaz solo crea registros pendientes; aún no existe flujo de aprobación. Un método pendiente no puede alimentar el motor.

## Componentes por proyecto

`certificacion/componentes-proyecto.js` valida los registros de elementos asociados a un proyecto y espacio local. Los componentes admiten nombre descriptivo, tipo genérico, fabricante/referencia introducidos por el usuario, ubicación, notas y vínculo opcional a un documento local. El estado inicial es `PENDIENTE_REVISION`. No se importan al repositorio público dimensiones, capacidades ni nombres de producto del inventario de referencia.


### Persistencia local v2

La base IndexedDB migra de versión 1 a versión 2 añadiendo almacenes `metodos` y `componentes`, con índices por espacio y proyecto. Las copias locales pasan a formato 2 e incluyen ambos conjuntos. La importación sigue aceptando formato 1 (sin esos registros) y los convierte en listas vacías; verifica pertenencia al espacio y comprueba SHA-256 de los documentos antes de escribir.


## Datos técnicos trazables — primera implementación (v0.7.0)

`certificacion/datos-tecnicos.mjs` define el contrato de un dato técnico extraído o transcrito desde una fuente. Exige ámbito (espacio/proyecto), documento local de origen, fabricante, referencia, revisión documental, localizador (página, sección, tabla o celda), nombre del dato, valor, unidad, condiciones de aplicación, origen, revisión del registro y estado. No admite datos ejecutables.

La interfaz permite registrar una transcripción manual o una propuesta asistida externa, siempre como `PENDIENTE_VALIDACION`. No incorpora todavía extracción IA integrada; una propuesta externa no equivale a una extracción verificada. La aprobación exige una acción humana explícita, reabre el archivo binario local y calcula de nuevo SHA-256 antes de guardar el estado `APROBADO` y un evento de auditoría local. Si el documento tiene fabricante/referencia en sus metadatos, deben coincidir exactamente con los del dato.

Las correcciones se conservan como una revisión nueva con `datoRaizId` y contador de revisión; el registro anterior no se sobrescribe. La importación de copias valida la estructura del dato, su pertenencia al espacio/proyecto, la referencia al documento incluido y la coincidencia de huellas. Las copias pasan a formato 3; se mantiene la importación de formatos 1 y 2.

**Límites:** la aprobación almacena el nombre declarado del revisor, pero no autentica su identidad. IndexedDB y su auditoría pueden modificarse desde el propio dispositivo; no son un registro inviolable. El dato aprobado todavía no se consume desde el motor mecánico ni habilita un cálculo vinculante. La extracción asistida integrada y el flujo de revisión de la documentación completa siguen pendientes.


## Decisión profesional y fuentes independientes — v0.8.0

La política anterior de aprobación documental obligatoria queda sustituida para el uso de datos técnicos y el núcleo mecánico experimental. El ingeniero puede registrar y evaluar datos procedentes de fabricantes, talleres, ensayos, cálculos propios, normas, bibliografía, mediciones u otras fuentes que considere técnicamente aplicables. No se exige fabricante, referencia comercial, documento local, revisión ni localizador como condición para registrar el dato.

El contrato de `certificacion/datos-tecnicos.mjs` exige únicamente identidad y ámbito del registro, nombre del dato, valor válido y que el dato no sea código ejecutable. Fabricante, referencia, revisión, localizador, unidad, condiciones, documento y huella son metadatos opcionales. La falta de esos metadatos, un estado de fuente antiguo/pendiente/no verificado, una discrepancia de fabricante/referencia o un cambio de hash producen advertencias trazables, no vetos automáticos.

La decisión profesional se registra como `UTILIZAR`, `UTILIZAR_CON_RESERVAS` o `NO_UTILIZAR`. La segunda requiere justificación. Si no existe decisión registrada, la aplicación lo advierte pero no presupone una prohibición. La decisión `NO_UTILIZAR` sí excluye expresamente ese dato porque refleja la decisión del propio profesional, no una aprobación de Pilot_racks.

El motor experimental de viga ya no exige una evidencia documental estructurada para efectuar la operación matemática. Puede calcular con la resistencia introducida por el profesional, registra su procedencia y justificación cuando se aportan y devuelve advertencias sobre la falta de evidencia o las limitaciones del modelo. Las entradas matemáticas indispensables (luz, carga y resistencia positiva) siguen siendo obligatorias. El resultado nunca es vinculante y no equivale a una certificación completa.

Las copias locales pasan a formato 4. La importación mantiene compatibilidad con formatos 1, 2 y 3. La integridad de los archivos incluidos en la copia sigue verificándose; una discrepancia entre la huella asociada a un dato y el archivo actual se conserva como advertencia y no elimina el dato.

**Límite:** esta versión todavía no implementa un cálculo completo de estructuras artesanales ni un procedimiento completo de certificación. La ampliación elimina barreras documentales artificiales; no sustituye la caracterización del material, la evaluación de soldaduras/uniones, estabilidad, anclajes, suelo, acciones, combinaciones ni la comprobación de las normas aplicables. No se habilita emisión automática de certificados.


### Consumo de datos técnicos por el núcleo experimental

`comprobarVigaBiapoyadaUDL` admite `datoTecnico` como fuente de la resistencia a flexión. Convierte explícitamente unidades de momento admitidas a N·mm, conserva el ID y origen del dato y registra su decisión profesional. No exige fabricante ni documento. Si el profesional ha marcado el dato como `NO_UTILIZAR`, el motor no lo emplea; si la fuente es antigua, no está verificada o carece de documento/condiciones, añade advertencias. Las unidades no reconocidas y los valores no numéricos sí se rechazan porque impedirían una operación dimensionalmente coherente.

Este enlace es experimental y limitado a una resistencia de momento para una viga biapoyada con carga uniforme. No representa todavía un flujo general de selección de datos ni un cálculo completo de estanterías.


## Croquis y evidencias gráficas locales — v0.9.0

Pilot_racks incorpora croquis y material gráfico reutilizando el almacén documental binario existente. No se crea un editor CAD ni una herramienta de dibujo. El profesional aporta archivos que ya existen: fotografías de la instalación, croquis manuales fotografiados o escaneados, imágenes y documentos PDF.

Los formatos reconocidos son PDF, JPG/JPEG, PNG, WebP y HEIC/HEIF. La aplicación conserva el Blob original sin transformarlo y calcula SHA-256 sobre sus bytes. Las imágenes JPG/JPEG, PNG y WebP pueden mostrarse como miniaturas locales; HEIC/HEIF y PDF se conservan para descarga/apertura con las capacidades del dispositivo. La falta de previsualización no impide conservar ni incorporar el archivo.

Cada croquis se asocia obligatoriamente a un proyecto y opcionalmente a un componente del mismo proyecto. Se registran título, identificador, revisión, autor/procedencia declarados, referencias, cotas y mediciones descritas en texto, observaciones y etiquetas. Estas anotaciones son metadatos separados; no se insertan ni dibujan sobre el original. La relación con cálculos y resultados se ampliará cuando se implemente el expediente técnico y el sistema de informes.

Los croquis se almacenan en el object store local `documentos` con categoría `CROQUIS`, sin un almacén binario duplicado. Las copias locales pasan a formato 5 e incluyen automáticamente el binario y sus metadatos dentro de `documentos`. La importación sigue aceptando formatos 1 a 4; valida las asociaciones proyecto/componente y comprueba SHA-256 antes de escribir los archivos.

**Límites:** las miniaturas son una vista previa, no una interpretación técnica. La aplicación no reconoce automáticamente elementos, no extrae cotas, no escala imágenes, no modifica PDF y no genera geometría CAD. La identificación de elementos, mediciones, hipótesis y su relación con verificaciones queda bajo el control del ingeniero. SHA-256 acredita únicamente que los bytes comparados coinciden con la huella registrada; no prueba autoría, autenticidad ni validez técnica. Todo permanece en IndexedDB local y no se transmite a un servidor de Pilot_racks.


## Expediente técnico y plantillas locales — v1.0.0

`certificacion/expediente.mjs` define siete modelos de documento (certificado de validación para uso, anexo de cualificación, informe de validación, actas estática/montaje/documental e informe de inspección experta), un inventario documental base y criterios de inspección derivados de las referencias contrastadas. Las plantillas son esquemas de captura editables, no texto normativo ni documentos emitidos automáticamente.

La checklist se calcula por proyecto y distingue `ARCHIVO_VINCULADO_AL_PROYECTO`, `ARCHIVO_COMPARTIDO_SIN_VINCULAR` y `NO_LOCALIZADO_EN_BIBLIOTECA`. La presencia de un archivo no demuestra suficiencia, vigencia o conformidad. La lista es contextual, no una lista cerrada de documentos universalmente obligatorios. Los registros pueden asociar varios documentos locales, pero no documentos vinculados a otro proyecto.

Los registros se almacenan en el object store IndexedDB `registrosExpediente`, con índices por espacio, proyecto y tipo. La base migra a versión 4. Las copias locales pasan a formato 6 e incluyen estos registros; la importación conserva compatibilidad con formatos 1–5 y verifica referencias y hashes de binarios. Los archivos de soporte siguen residiendo localmente.

Los criterios de trabajo distinguen validación estática, de montaje, documental y validación global para uso según la situación de la instalación. La inspección experta se programa al menos cada 12 meses; para la validación de uso se contempla equipo usado o nuevo con más de un año. La cobertura de inspección se diferencia entre manual (100%) y automático (mínimo 20% anual, ciclo completo 60 meses). El riesgo ámbar recoge el plazo de cuatro semanas de UNE 58018:2022 y el riesgo rojo exige descarga/aislamiento inmediato. La clasificación de daños no se automatiza: depende de mediciones y límites aplicables.

La referencia detallada y las cautelas se registran en `docs/referencias-normativas-expediente.md`. En particular, los documentos no localizados se describen como no localizados en la biblioteca local, no como inexistentes; la cualificación y acreditación no se presumen; la fecha de próxima inspección es planificación y no se presenta como caducidad universal de un certificado.

**Límite:** la interfaz permite generar una vista HTML imprimible desde un registro guardado y utilizar la impresión del navegador para guardar un PDF. Esta salida no es todavía un PDF normalizado con numeración/cajetín controlados ni un documento Word editable. No incorpora firma electrónica, no autentica al firmante y no emite validación/certificación vinculante. La revisión de los datos, el juicio profesional y la aprobación corresponden a la persona competente.


## Informes imprimibles locales — v1.0.1

- `certificacion/informe-html.mjs` genera una representación HTML imprimible a partir de un registro guardado, con escape de contenido para evitar interpretar texto introducido como marcado.
- `app/reportes.mjs` añade a la interfaz un selector de registros y prepara una ventana de impresión; el usuario puede guardar el resultado como PDF desde el navegador.
- El informe incorpora identificación del espacio/proyecto, estado y revisión declarados del registro, campos cumplimentados, componentes del proyecto, documentos relacionados y croquis del proyecto con sus referencias, observaciones y SHA-256. Las imágenes JPG/JPEG, PNG y WebP se incrustan como vista visual; los PDF/HEIC/HEIF se identifican mediante metadatos y huella, sin conversión.
- Se preservan los archivos originales. La salida advierte que no autentica al firmante, no aplica firma electrónica ni convierte el registro en una certificación.
- El renderer es independiente de la interfaz y dispone de pruebas de escape HTML, selección de proyecto, adjuntos y múltiples croquis.
- La PWA actualiza el shell a `pilot-racks-shell-v7` e incluye los módulos de informe en precaché.

**Pendiente:** plantilla PDF normalizada y Word editable; registro estructurado de hallazgos con vínculos a croquis/componentes; anotaciones gráficas con coordenadas; pruebas de migración IndexedDB v3→v4 y de exportación/importación formato 6 en navegador real. La salida actual no sustituye la revisión técnica ni el control de versiones/firma.


## Hallazgos estructurados y relación con evidencias — v1.1.0

- `certificacion/hallazgos.mjs` define un contrato local para observaciones, daños, desviaciones y asuntos pendientes de evaluación. La clasificación y el estado son declaraciones del profesional; la aplicación no evalúa automáticamente el daño ni determina por sí sola el riesgo.
- Cada hallazgo pertenece a un proyecto y puede asociarse a un componente y a uno o varios croquis/fotografías del mismo proyecto. Se conservan descripción, ubicación, fecha, responsable, medidas inmediatas, acción correctora, fecha límite, referencia, decisión/justificación y cierre.
- IndexedDB migra de versión 4 a 5 mediante la creación del almacén `hallazgos`; no se eliminan ni reescriben los almacenes anteriores.
- Las copias locales pasan a formato 7 e incluyen hallazgos. La importación mantiene compatibilidad con formatos 1–6, valida pertenencia al espacio/proyecto y comprueba las referencias a componentes y croquis antes de escribir.
- El informe imprimible incorpora los hallazgos del proyecto y sus relaciones con componentes y croquis.

**Límite:** no existe todavía un flujo de edición/revisión de hallazgos ni un motor de clasificación de daños. Los códigos verde/ámbar/rojo son etiquetas introducidas por el profesional y deben justificarse con la norma, mediciones y condiciones aplicables. La migración v4→v5 y las copias formato 7 necesitan prueba manual en navegador real.

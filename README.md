# Pilot Racks

## Documento rector del proyecto

Este README es la memoria operativa persistente del repositorio. Antes de modificar código, una persona o agente que retome el trabajo debe leer este documento, `docs/arquitectura.md` y `docs/registro-de-desarrollo.md`, inspeccionar el estado real de la rama y actualizar el registro al terminar cada incremento.

**Objetivo:** desarrollar un motor determinista, reproducible y trazable para evaluar técnicamente instalaciones de almacenamiento industrial, con soporte monomarca y multimarca. El sistema debe distinguir con rigor entre datos disponibles, evidencias validadas, resultados calculados, hipótesis y asuntos pendientes.

**No es el objetivo** crear un lector de catálogos que emita un OK automático, ni una herramienta que certifique por el mero hecho de ejecutar cálculos. La aplicación no debe emitir dictámenes certificables hasta que estén implementadas y justificadas todas las verificaciones aplicables y exista un proceso de aprobación competente.

## 1. Principios no negociables

1. **Determinismo:** mismas entradas, versiones de reglas y evidencias deben producir los mismos resultados.
2. **Trazabilidad proporcional:** cada dato conserva el origen y los metadatos disponibles. Fabricante, referencia, documento, revisión, localizador y huella son opcionales cuando no existen o no resultan aplicables; su ausencia se advierte, no impide trabajar.
3. **Criterio profesional:** el ingeniero decide la aplicabilidad de documentación, tablas, ensayos, cálculos propios e hipótesis. Pilot_racks informa de incoherencias y limitaciones, pero no se atribuye autoridad para aprobar fuentes ni sustituye al profesional.
4. **No inferencia:** no completar huecos con conocimiento general, no extrapolar capacidades entre referencias y no asumir compatibilidad entre fabricantes.
5. **Estados cerrados:** usar exclusivamente `CONFORME`, `NO_CONFORME`, `SIN_EVIDENCIA` y `REQUIERE_JUSTIFICACION_INGENIERO` para los resultados técnicos.
6. **Controles proporcionados:** la integridad matemática y las entradas indispensables sí se validan. La antigüedad, ausencia o discrepancia documental genera advertencias justificables y no bloqueos automáticos; una decisión profesional explícita de NO_UTILIZAR excluye el dato.
7. **Reproducibilidad:** registrar versión del motor, reglas, datos de entrada y huella del resultado; los cambios en fórmulas o tablas requieren pruebas de regresión.
8. **Separación de responsabilidades:** una extracción documental, una comprobación aislada y un dictamen técnico son niveles distintos. No presentarlos como equivalentes.
9. **Preservación:** conservar intactos los archivos fuente aportados. Las adaptaciones se realizan en archivos nuevos o módulos separados y se documentan.
10. **Seguridad documental:** este repositorio es público temporalmente para facilitar la visualización y publicación mediante GitHub Pages. El usuario prevé cambiarlo a privado más adelante; no cambiar la visibilidad sin autorización expresa. En ningún caso se deben subir aquí materiales propietarios de fabricantes, normas completas, manuales, tablas de cálculo, capacidades, informes de clientes ni documentación técnica protegida. Que el repositorio pase a privado no concede derechos de reproducción o redistribución.
11. **Local-first, sin custodia central:** todos los datos de trabajo de cada persona (espacios, proyectos, documentos, métodos, tablas, evidencias, configuraciones, resultados, informes, firmas y auditoría) se almacenan en el ordenador/dispositivo del propio usuario. No existe backend de datos, base de datos central, almacenamiento documental en nube ni cuenta obligatoria. GitHub Pages distribuye exclusivamente los archivos estáticos de la aplicación y sus actualizaciones.
12. **Independencia de fabricantes:** no hay catálogo técnico cerrado ni biblioteca precargada de fabricante. La aplicación proporciona únicamente categorías neutrales de componentes; cada profesional incorpora los datos y documentos de los que tenga derecho de uso.
13. **Privacidad por diseño:** no añadir analítica, telemetría, sincronización remota, API externa ni carga de documentos a servicios de IA. Cualquier futura función que implique salida de datos del dispositivo requiere decisión explícita, consentimiento informado y diseño separado; no forma parte del producto base.

## Arquitectura local-first obligatoria (decisión 2027-01-01)

**Esta decisión sustituye cualquier referencia anterior a backend multiusuario, almacenamiento privado remoto o aislamiento mediante servidor.** Pilot_racks no custodia datos de usuarios.

- La aplicación se distribuye como sitio estático/PWA (GitHub Pages u otro hosting estático).
- Los espacios, proyectos, documentos binarios, métodos, tablas, evidencias, resultados, informes, firmas y auditoría se guardan en el almacenamiento local del navegador/dispositivo del usuario.
- La primera implementación usa IndexedDB en el origen de la aplicación. La persistencia duradera depende del navegador y del dispositivo; no se debe prometer que el navegador nunca borrará esos datos.
- IndexedDB no cifra por sí mismo los datos a nivel de aplicación. La protección depende también de la cuenta y seguridad del dispositivo; cualquier persona con acceso al mismo perfil del navegador podría acceder a ellos.
- Se proporcionan copias de seguridad exportables/importables. El usuario debe guardar copias periódicas en otro soporte; no hay sincronización automática ni copia en servidores de Pilot_racks. Para compartir un proyecto entre profesionales se deberá transferir manualmente una copia exportada y controlar su acceso fuera de Pilot_racks.
- El service worker almacena en caché únicamente el shell estático de la aplicación. No intercepta ni transmite archivos de usuario a servicios externos.
- No incorporar backend de datos, base de datos central, object storage remoto, cuentas obligatorias, telemetría, analítica, API de terceros ni IA remota para documentos en el producto base.
- La futura extracción con IA, si se autoriza, debe ejecutarse localmente o ser una función externa explícita y desactivada por defecto, con explicación y consentimiento antes de transmitir datos.
- La aplicación debe funcionar sin conexión después de cargar su shell y no depender de conectividad para consultar/editar datos locales.
- Los datos de fabricantes los aporta el profesional. El producto solo incorpora una taxonomía neutral de componentes sin capacidades ni dimensiones propietarias.

**Límite técnico:** IndexedDB guarda datos en el dispositivo, dentro del perfil/origen del navegador; no equivale a una carpeta ordinaria visible del sistema de archivos. Si se borra el almacenamiento del navegador o se pierde el dispositivo, pueden perderse datos. La copia de seguridad local exportada es obligatoria para uso profesional. En fases posteriores se puede añadir acceso a carpeta local mediante APIs del navegador, manteniendo siempre la opción de copia/exportación y sin enviar datos a servidores.

### Primera interfaz implementada

- `index.html`: interfaz de espacios, proyectos y biblioteca documental.
- `app/local/almacen-local.js`: IndexedDB local para espacios, proyectos, documentos binarios y eventos de auditoría.
- `app/app.js`: flujo de creación, carga, listado, descarga, exportación e importación.
- `manifest.webmanifest` y `sw.js`: instalación PWA y caché del shell estático.
- `certificacion/contratos-locales.js`: contratos de datos locales comprobables desde Node.
- Los documentos recién cargados se etiquetan `PENDIENTE_VALIDACION`. SHA-256 comprueba integridad del archivo, no autenticidad ni validez técnica.
- La importación de copias verifica SHA-256 antes de guardar. La emisión de certificados sigue bloqueada.
## 2. Alcance funcional previsto

### 2.1 Evidencias y documentación

- Registro de documentos de fabricante: catálogo, ficha, memoria, tabla de cargas, instrucciones de montaje y documentación de uniones/anclajes.
- Identificación por fabricante, referencia, familia, documento, edición/revisión y fecha.
- Estados documentales diferenciados: borrador, pendiente de validación, vigente validado, obsoleto o rechazado.
- Almacenamiento de SHA-256, origen, fecha de incorporación, responsable, validación y observaciones.
- Control de vigencia y sustitución: una versión nueva no debe borrar el historial ni actualizar silenciosamente instalaciones anteriores.
- La extracción asistida por IA solo genera propuestas pendientes de revisión.

### 2.2 Configuración de instalación

- Definición de geometría, distribución, niveles, módulos, calles, pasillos, obstáculos y condiciones del edificio.
- Definición de cargas, unidades, hipótesis, equipos de manutención y condiciones de operación.
- Asignación por componente y ubicación de fabricante y referencia exacta; no basta con asignar una marca global a toda la instalación.
- Registro de suelo/losa, placas base, anclajes y condiciones de apoyo cuando existan datos suficientes.

### 2.3 Motor técnico

- Cálculos mecánicos reproducibles con unidades explícitas y validación de entradas.
- Verificaciones de geometría, holguras, deformaciones, resistencia, estabilidad, uniones, anclajes y transmisión de acciones al suelo, según el alcance efectivamente implementado.
- Cada regla debe declarar fórmula/método, unidades, supuestos, límites de aplicación, fuente y versión.
- Una comprobación no implementada debe quedar identificada como pendiente o `SIN_EVIDENCIA`; nunca se presume superada.

### 2.4 Multimarca

- Mantener separadas las bases de datos y evidencias de cada fabricante.
- No combinar ni promediar capacidades de componentes de marcas distintas.
- Las interfaces entre fabricantes requieren evidencia explícita de compatibilidad y justificación técnica.
- Una interfaz cruzada sin evidencia comienza en `REQUIERE_JUSTIFICACION_INGENIERO`; si existe contradicción demostrada, puede resultar `NO_CONFORME`.
- El conjunto queda limitado por el componente o unión más restrictivo, siempre que el método de cálculo y la compatibilidad estén demostrados.

### 2.5 Informe y gobernanza

- Identificador único, emisor, instalación/cliente, fecha, alcance y versión del software.
- Inventario de componentes y evidencias utilizadas, con versiones y huellas.
- Resultados por regla, entradas, unidades, hipótesis, bloqueos y justificaciones.
- Identificación de quien revisa/aprueba y registro de cambios.
- No habilitar emisión certificable mientras existan verificaciones aplicables sin resolver o evidencias bloqueantes.

### 2.6 Producto para ingenieros independientes

El producto final no debe depender de una biblioteca de fabricante precargada ni de que el titular de la aplicación suministre los datos técnicos. Cada ingeniero debe poder:

- Crear y gestionar uno o varios espacios de trabajo y sus proyectos/instalaciones, almacenados localmente en su dispositivo.
- Incorporar sus propios manuales, tablas de cálculo, fichas, informes de ensayo y demás evidencias para las que tenga derecho de uso.
- Registrar sus propias hojas o métodos de cálculo, con versión, unidades, hipótesis, ámbito de aplicación, autoría y pruebas de validación.
- Introducir la geometría, cargas, condiciones de uso, equipos de manutención y configuración real de la instalación.
- Definir el inventario de piezas/componentes que forman cada instalación y asignar a cada uno su fabricante, referencia y evidencia, sin que la aplicación aporte ni redistribuya el material propietario.
- Ejecutar las comprobaciones aplicables y generar un informe o certificado técnico con resultados, límites, evidencias, versiones y trazabilidad.

La aplicación debe distinguir entre una plantilla genérica de componentes (por ejemplo, bastidor, montante, larguero, diagonal, unión, placa base, anclaje, protección, accesorio y elemento de seguridad) y los datos técnicos concretos de cada fabricante. Las plantillas genéricas describen qué elementos puede contener una instalación; no asignan dimensiones, resistencias, capacidades ni compatibilidades.

### 2.7 Identidad profesional, revisión y firma

El informe final debe permitir identificar al profesional responsable con los datos que correspondan a su actividad: nombre, organización o condición de independiente, datos profesionales/de contacto, identificación profesional cuando proceda, alcance de intervención, fecha y declaración de responsabilidad. Los campos obligatorios deberán configurarse según el tipo de informe y los requisitos aplicables; no inventar números de colegiación, acreditaciones ni habilitaciones.

Se contemplan dos vías de firma, claramente diferenciadas:

1. **Firma electrónica:** integración con un proveedor o mecanismo de firma que permita verificar la identidad, integridad, sello de tiempo y estado de la firma según el nivel de servicio elegido.
2. **Firma manuscrita:** apartado de firma dibujada a mano o imagen de firma, asociado al nombre y datos del profesional, fecha y versión exacta del documento firmado.

Una firma dibujada o una imagen insertada no debe etiquetarse como firma electrónica cualificada ni presentarse automáticamente como equivalente legal. La aplicación debe conservar el documento firmado, su huella, la versión previa a la firma, el método utilizado y el resultado de verificación disponible. La validez y suficiencia de cada modalidad dependerán del contexto y de los requisitos legales/contractuales aplicables.

## 3. Marcos técnicos y normativos de referencia

El proyecto contempla como marcos de trabajo, según su ámbito y aplicabilidad, UNE-EN ISO/IEC 17020:2012, UNE-EN 15629:2009, UNE-EN 15512, UNE-EN 15620, EN 10025, FEM 10.2.06, ISO 9001, ISO 14001, ISO 45001 y UNE-EN 1090. La mera mención de una norma no significa que el software implemente sus requisitos ni que una salida esté validada conforme a ella.

El usuario ha aportado al contexto del proyecto los documentos UNE 58014:2025, UNE 58018:2022, UNE 58013:2016, UNE-EN 15512:2021+A1:2024 y UNE-EN 15629:2009. Sus requisitos concretos deben consultarse en los documentos originales cuando se implemente una regla; no inventar cláusulas, valores ni criterios por memoria. No copiar los PDF al repositorio público.

Los valores de ejemplo mencionados en conversaciones (por ejemplo L/200, L/150, H/200, túneles peatonales de 2,1 m o altura de carretilla +250 mm) no son reglas universales. Solo podrán convertirse en reglas parametrizadas cuando se documente la fuente, el contexto, el sistema y la condición de aplicación.

Los controles de trazabilidad y revisión alineados con ISO/IEC 17020 no equivalen a acreditación del software, de la empresa ni de sus informes.

## 4. Estado real del repositorio

- Repositorio: `dgr198213-ui/Pilot_racks`.
- Rama principal: `main` (sin incorporar todavía los cambios de esta entrega). Rama de trabajo: `feature/criterio-profesional-datos-tecnicos`.
- Visibilidad comprobada: pública. No cambiarla sin autorización expresa.
- Versión declarada en `package.json`: `1.0.0` en la rama de trabajo. PR #1 permanece abierta; no se ha fusionado ni desplegado.
- Entorno: Node.js 18 o superior; no hay dependencias externas declaradas.
- La interfaz web estática (`index.html`, `app/`) utiliza IndexedDB local para espacios, proyectos, documentos, croquis, componentes, métodos, datos técnicos y registros de expediente; incluye copias JSON formato 6. El despliegue GitHub Pages debe comprobarse por separado.
- GitHub Actions está configurado; los resultados de cada ejecución deben comprobarse en la página de Actions.
- La ejecución remota de CI debe citarse por commit y resultado; no confundir un run anterior con el estado del último commit.

### Implementado

- `certificacion/estados.js`: estados técnicos cerrados; la agregación de una lista vacía devuelve `SIN_EVIDENCIA` y los estados desconocidos se rechazan.
- `certificacion/evidencias.js`: estructura, validación de metadatos, política de uso por vigencia/fabricante/referencia y comprobación SHA-256.
- `certificacion/componentes.js`: bloqueo de inventarios vacíos o incompletos.
- `evidencias/registro.json`: plantilla de registro vacía, sin datos de fabricante inventados.
- `certificacion/estructuras.js`: función experimental `comprobarVigaBiapoyadaUDL` para viga biapoyada con carga uniformemente distribuida; admite resistencia aportada como dato técnico, sin exigir fabricante ni documento. Las discrepancias de fuente producen advertencias; `NO_UTILIZAR` excluye el dato.
- `certificacion/cli.js`: valida el registro y resuelve evidencias únicamente por `evidencia_id`; bloquea el uso mientras no exista acceso al contenido documental para verificar SHA-256.
- `escenarios/demo.json`: escenario de demostración.
- `test/run.js`: pruebas del núcleo mecánico, agregación de estados, inventario y política de evidencias.
- `.github/workflows/tests.yml`: CI para `npm test` y `npm run verify` en push y pull request.
- `index.html`, `app/app.js`, `app/styles.css`: primera interfaz web local.
- `app/local/almacen-local.js`: IndexedDB para espacios, proyectos, documentos y eventos locales.
- `manifest.webmanifest`, `sw.js`: shell PWA y caché de recursos estáticos.
- `certificacion/contratos-locales.js`: contratos de espacios, proyectos, documentos y copias.
- `certificacion/expediente.mjs`: siete plantillas de validación/inspección, checklist documental por proyecto y criterios de periodicidad/cobertura; no emite certificados.
- `docs/referencias-normativas-expediente.md`: mapa de referencias y decisiones contrastadas con las ediciones aportadas.
- `certificacion/tipos-componentes.js`: taxonomía neutral de componentes sin datos propietarios.
- `docs/arquitectura.md`: arquitectura y límites actuales.
- `docs/registro-de-desarrollo.md`: registro cronológico de cambios.

### Límite del cálculo existente

El módulo de viga calcula `Mmax = q·L²/8`, `R = q·L/2` y la utilización frente a una resistencia aportada. La entrada `datoTecnico` permite utilizar un valor elegido por el ingeniero sin exigir fabricante ni documento local. Si la decisión profesional es `NO_UTILIZAR`, el dato se excluye; la ausencia de documento, una fuente antigua/no verificada o una discrepancia de huella se comunican como advertencias. Las entradas matemáticas indispensables y las unidades reconocidas sí se validan. Si la utilización supera 1 devuelve `NO_CONFORME` para el modelo introducido. Si no supera 1 devuelve `REQUIERE_JUSTIFICACION_INGENIERO`, nunca `CONFORME`, y mantiene `vinculante=false`.

Este módulo no implementa una verificación completa de UNE-EN 15512 ni cubre flecha, pandeo lateral, estabilidad global, uniones, interacción de esfuerzos, imperfecciones, combinaciones, factores parciales, placas base, anclajes o suelo. El resultado es experimental y no vinculante; la responsabilidad de seleccionar y justificar los datos corresponde al ingeniero.

### Pruebas y CI

Comandos: `npm test` y `npm run verify`. La suite incluye pruebas del núcleo mecánico, datos técnicos, croquis, contratos y plantillas del expediente, checklist documental y verificaciones de demo. El workflow `.github/workflows/tests.yml` comprueba sintaxis de módulos, ejecuta las pruebas y verifica la demo. La CI de la entrega v1.0.0 debe confirmarse para el último commit de la rama antes de fusionar.

## 5. Material heredado pendiente de integrar

Se dispone de un paquete fuente `verificador_motor.zip` que fue analizado localmente. Contenía:

- `verificador/trazado.js`: motor determinista de distribución/maquetación de estantería selectiva sobre rejilla de 50 mm, con filas simples/dobles, chimeneas, pilares y pasillos; incluye comprobación independiente y fuerza bruta de referencia.
- `verificador/verificar.js`: verificaciones legacy R-01 a R-07. No se consideran certificables ni normativamente validadas.
- `verificador/catalogo.js`: consultas a catálogos por fabricante.
- `verificador/autotest.js`: escenarios, comparaciones de fuerza bruta y pruebas de determinismo.
- Escenarios históricos de nave y catálogos de Kimer, Record, SP 80-115 y Esnova, además de scripts auxiliares.

Resultados de pruebas del paquete original registrados en el análisis previo: 6/6 escenarios, 60/60 comparaciones con fuerza bruta y 100/100 pruebas de determinismo. Estos resultados pertenecen al paquete original, no a la rama actual de `Pilot_racks`.

Decisiones de integración:

- Portar primero el motor de trazado y sus pruebas, conservando el algoritmo y comparando salidas con la versión fuente.
- Mantener las reglas legacy aisladas y etiquetadas como no validadas; no migrarlas como reglas normativas por defecto.
- No importar automáticamente catálogos ni convertir sus datos en evidencias aprobadas.
- No subir documentos de fabricante ni catálogos potencialmente protegidos al repositorio público.
- Corregir el riesgo de que una instalación sin componentes obligatorios pueda obtener un estado favorable: la ausencia de elementos requeridos debe bloquear la evaluación.

También existe una adaptación local previa `verificador_adaptado_v0.2.0.zip` con una propuesta inicial de registro de evidencias, estados, multimarca, CLI y pruebas. No asumir que está integrada en GitHub. Revisar y portar sus módulos de forma selectiva, verificando el código real antes de reutilizarlo.

## 6. Hoja de ruta priorizada

### Fase A — Consolidar el núcleo existente

1. Inspeccionar rama, archivos y commits actuales antes de cada intervención.
2. Añadir pruebas de validación de entradas, unidades, límites y casos extremos al módulo mecánico.
3. Corregir el tratamiento de instalaciones vacías y componentes obligatorios.
4. Definir contratos de datos comunes para componente, evidencia, regla, entrada y resultado.

### Fase B — Evidencias versionadas

1. Implementar registro de evidencias con identificador estable, fabricante, referencia, documento, revisión, fecha, SHA-256 y estado.
2. Implementar validación humana explícita y control de vigencia.
3. Crear una única función de política que determine si una evidencia puede usarse; por defecto, denegar.
4. Añadir pruebas para borrador, pendiente, validada, obsoleta, hash incorrecto, referencia no coincidente y sustitución de versión.
5. Mantener documentos fuente fuera del repositorio público; almacenar referencias seguras y metadatos no sensibles.

### Fase C — Trazado y configuración

1. Integrar `trazado.js` conservando el original y sus pruebas.
2. Modelar instalación y asignación de componentes por tramo/nivel/ubicación.
3. Separar geometría de distribución de las verificaciones estructurales.
4. Comprobar que escenarios sin datos obligatorios nunca generan `CONFORME`.

### Fase D — Verificaciones estructurales

Implementar de forma incremental y con pruebas independientes: largueros; bastidores y montantes; diagonales; uniones; estabilidad; placas base; anclajes; suelo/losa; acciones y combinaciones. Cada cálculo debe indicar explícitamente qué queda fuera.

### Fase E — Multimarca, espacios locales y dictamen

1. Modelar interfaces entre componentes y fabricantes.
2. Exigir evidencia específica para compatibilidad y capacidad de unión.
3. Resolver estados por regla y agregarlos sin ocultar bloqueos.
4. Añadir auditoría, control de cambios e informes reproducibles.
5. Mantener deshabilitada la emisión certificable hasta completar y revisar el alcance de validación.
6. Completar la gestión local de espacios/proyectos, validación de integridad de copias, exportación/importación y recuperación ante pérdida de dispositivo. No crear autenticación ni almacenamiento remoto.
7. Incorporar perfil profesional del firmante, flujo de revisión y dos modalidades separadas: firma manuscrita/digitalizada y firma electrónica verificable.

## 7. Política implementada de evidencias

El registro `evidencias/registro.json` está vacío de forma intencionada. Cada evidencia futura debe contener fabricante y referencia exactos, documento y revisión, SHA-256, estado, aprobación humana y fechas de vigencia. `evaluarUsoEvidencia` deniega el uso salvo que el registro sea estructuralmente válido, esté en `VIGENTE_VALIDADA`, tenga validación `APROBADA` con responsable y fecha, coincida exactamente con fabricante/referencia y esté vigente en la fecha evaluada. Una aprobación posterior a la fecha de evaluación también bloquea el uso.

La función SHA-256 solo compara los bytes que se le entregan con la huella registrada; no prueba autenticidad, autoría ni validez técnica. El núcleo mecánico exige que esa comparación se ejecute antes de utilizar la evidencia. `validarRegistroEvidencias` rechaza IDs duplicados y registros mal formados.

**Límite de confianza:** el prototipo comprueba que el registro declara una aprobación y un responsable, pero todavía no autentica al aprobador ni protege el registro frente a cambios no autorizados. No usarlo como flujo real de aprobación hasta incorporar autenticación, permisos, persistencia protegida y auditoría. La CLI no acepta objetos de evidencia embebidos en escenarios. La interfaz local inicial permite cargar documentos en IndexedDB, calcular SHA-256, listarlos y descargarlos. Todavía no existe un flujo completo de validación técnica; el estado inicial de cada documento es `PENDIENTE_VALIDACION`.

`comprobarComponentesObligatorios` impide que una instalación vacía o con componentes requeridos ausentes avance como conforme. Incluso con todos los componentes presentes, devuelve `REQUIERE_JUSTIFICACION_INGENIERO`, porque el inventario no sustituye las verificaciones estructurales.

## Métodos y componentes locales (incremento v0.6.0)

- El usuario puede registrar componentes por proyecto con tipo genérico, nombre, fabricante/referencia aportados por él, ubicación y vínculo a documento local.
- El usuario puede registrar métodos de cálculo con versión, objetivo, alcance, entradas/unidades, procedimiento, limitaciones y documento de origen.
- Ambos registros permanecen en IndexedDB local y se incluyen en copias de seguridad.
- Los componentes nacen como `PENDIENTE_REVISION`; los métodos nacen como `PENDIENTE_VALIDACION`.
- Los métodos son descriptivos y no ejecutables. No se usa `eval`, funciones dinámicas ni ejecución de fórmulas aportadas por usuarios.
- No se ha implementado aprobación de métodos ni su conexión vinculante con el motor.
- La copia de seguridad formato 2 incluye métodos y componentes; la importación mantiene compatibilidad con formato 1.

## 8. Protocolo obligatorio para continuar el trabajo

Al retomar el proyecto:

1. Leer este README, `docs/arquitectura.md` y `docs/registro-de-desarrollo.md`.
2. Consultar el estado real de `main` y de la rama de trabajo, los commits recientes y los archivos relevantes. No confiar solo en resúmenes de conversación.
3. Identificar qué está implementado, qué está probado y qué es únicamente una propuesta.
4. Elegir el siguiente incremento pequeño de la hoja de ruta; no abrir módulos paralelos sin necesidad.
5. Escribir o ampliar pruebas antes de considerar terminado el cambio.
6. Ejecutar `npm test` y `npm run verify`; ejecutar además lint, typecheck o build si se incorporan esos scripts.
7. Revisar el diff y confirmar que no se han añadido documentos protegidos, datos de clientes, secretos ni valores técnicos sin procedencia.
8. Actualizar este README solo cuando cambie el estado, la arquitectura, las decisiones o la hoja de ruta; añadir el detalle cronológico en `docs/registro-de-desarrollo.md`.
9. Informar con precisión: archivos cambiados, commit, pruebas ejecutadas y resultado, limitaciones y siguiente paso.
10. No afirmar despliegue, CI, conformidad normativa o certificación si no se han verificado expresamente.

## 9. Criterio de aceptación de cada incremento

Un cambio solo se considera terminado cuando:

- Tiene alcance definido y no introduce reglas universales sin fuente.
- Sus entradas, unidades, supuestos y salidas están documentados.
- Dispone de pruebas reproducibles, incluidos casos negativos y de bloqueo.
- Respeta el modelo de evidencias y no eleva datos pendientes a validados.
- No infiere compatibilidad multimarca.
- Conserva trazabilidad suficiente para reproducir el resultado.
- El registro de desarrollo refleja el cambio y sus limitaciones.

## 10. Próximo paso recomendado

Siguiente incremento recomendado: completar la generación/maquetación de informes a partir de estos registros, vincular croquis con componentes y hallazgos, y probar exportación/restauración con expedientes completos. Después desarrollar la caracterización de materiales, soldaduras/uniones, estabilidad, anclajes y suelo, con métodos, fuentes y límites explícitos. No incorporar backend de datos, autenticación central ni almacenamiento remoto.

---

Documento de continuidad del proyecto. Mantenerlo sincronizado con el código real; ante cualquier discrepancia, prevalece el estado verificable del repositorio y debe corregirse este documento.

## Datos técnicos y revisión documental (v0.7.0)

La biblioteca local permite registrar datos técnicos asociados a un documento del mismo espacio y proyecto, con fabricante/referencia, revisión, página/sección/tabla/celda, valor, unidad y condiciones. Los registros nacen pendientes y no son ejecutables. La aprobación humana vuelve a verificar el SHA-256 del archivo local. Las correcciones generan revisiones nuevas; las copias de seguridad formato 3 incluyen estos registros.

La interfaz no incorpora todavía extracción de IA ni conexión de datos locales con el motor de cálculo. La aprobación registra un nombre declarado, no autentica identidad ni crea una auditoría inviolable. Los resultados siguen siendo experimentales y no certificables.


## Criterio profesional y fuentes independientes (v0.8.0)

Pilot_racks permite trabajar con instalaciones sin fabricante comercial, incluidas estructuras diseñadas o fabricadas por talleres, siempre que el profesional pueda caracterizar los materiales, definir geometría y uniones, establecer acciones e hipótesis y justificar las verificaciones normativas aplicables. La aplicación no exige catálogo, tabla comercial ni referencia de fabricante para registrar datos o realizar cálculos experimentales.

Los datos técnicos pueden proceder de ensayos, cálculos propios, tablas, bibliografía, normas, mediciones, experiencia profesional o documentación comercial. Los metadatos no disponibles se dejan vacíos. Los estados de fuente y las discrepancias generan avisos; no bloquean automáticamente el uso. La decisión profesional se registra como utilizar, utilizar con reservas o no utilizar, con justificación cuando corresponda.

El motor de viga actual sigue siendo un modelo parcial y no vinculante. La capacidad de introducir una resistencia y calcular no significa que el material, la unión, la estabilidad o la estructura completa estén verificados. No se emiten certificados automáticos ni se presume cumplimiento normativo por obtener una utilización inferior a 1.


## Croquis y evidencias gráficas (v0.9.0)

La aplicación permite incorporar fotografías, croquis escaneados, imágenes y PDF a un proyecto, con asociación opcional a un componente. Conserva el original, registra procedencia, revisión, referencias y observaciones, y muestra miniaturas locales cuando el formato lo permite. No es un editor CAD ni modifica los archivos. Los croquis se incluyen en las copias locales formato 5; se mantiene la importación de formatos 1–4.


## Expediente técnico y validación (v1.0.0)

Se incorpora un primer modelo local de expediente por proyecto. Incluye checklist de documentación (especificaciones, planos, placas, manual, PRSES, validaciones e inspección) y siete plantillas estructuradas: certificado de validación para uso, anexo de cualificación, informe de validación, actas estática, montaje y documental, e informe de inspección experta. Los registros se guardan en IndexedDB, se asocian a documentos locales y se incluyen en copias formato 6; la importación sigue aceptando formatos 1–5.

La checklist distingue archivos vinculados al proyecto, documentos en biblioteca compartida y documentos no localizados en la biblioteca local. La presencia de un archivo no se interpreta como suficiencia ni conformidad. La aplicación no marca automáticamente validaciones como conformes, no acredita personas/organismos, no firma y no emite certificados. Los estados de registro son declarativos.

Los criterios codificados incluyen inspección al menos cada 12 meses; cobertura del 100% en almacenes manuales; cobertura mínima anual del 20% y ciclo completo de 60 meses en automáticos; actuación sobre riesgo ámbar dentro de cuatro semanas y descarga/aislamiento inmediato para riesgo rojo. La aplicación no clasifica daños automáticamente sin las mediciones y límites normativos aplicables.


## Informes imprimibles locales (v1.0.1)

Se añade un generador de informes a partir de los registros guardados en el expediente. El usuario selecciona el registro y abre una vista HTML preparada para imprimir o guardar como PDF desde el navegador. El contenido incluye los campos cumplimentados, datos del espacio y proyecto, componentes de ese proyecto, documentos relacionados y croquis con referencias, observaciones y huellas SHA-256. Las imágenes compatibles se incorporan como vista visual; los originales no se alteran.

La salida conserva el estado declarado del registro y advierte que no autentica al firmante, no aplica firma electrónica ni convierte el documento en una certificación. No existe todavía una plantilla PDF normalizada ni exportación Word editable.


## Hallazgos de inspección vinculados (v1.1.0)

Se incorpora un registro estructurado de hallazgos de inspección: observaciones, daños, desviaciones y asuntos pendientes de evaluación. Cada hallazgo se vincula a un proyecto y puede relacionarse con un componente y varios croquis/fotografías del mismo proyecto. Se guardan descripción, ubicación, clasificación y estado declarados, medidas inmediatas, acción correctora, responsable, fechas y justificación/cierre. La clasificación no es automática y sigue siendo responsabilidad del profesional.

IndexedDB migra a versión 5 y las copias locales pasan al formato 7. La importación mantiene compatibilidad con los formatos 1–6 y valida las asociaciones. Los informes imprimibles incorporan los hallazgos del proyecto seleccionado.

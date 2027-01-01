# Pilot_racks

## Documento rector y memoria de continuidad

Este README fija el objetivo funcional y las reglas que deben respetar todas las personas y agentes que continúen el desarrollo. **Debe leerse antes de modificar el repositorio.** Si una nota histórica, plantilla antigua o código contradice este documento, prevalece este alcance aprobado y la discrepancia debe corregirse sin borrar la trazabilidad histórica.

**Producto:** aplicación local-first para que un ingeniero reúna, ejecute y documente las validaciones técnicas necesarias para decidir si una instalación de almacenaje puede ser validada para su uso y certificada por el profesional competente.

**Pilot_racks NO es una aplicación de inspecciones.** No crea, programa ni gestiona inspecciones, inspectores, daños, semáforos, periodicidades, planes de inspección ni acciones correctoras de una IT. La inspección técnica por experto es una actividad externa. La aplicación únicamente comprueba y examina el informe de IT como documento de entrada cuando resulte exigible.

## 1. Reglas de producto no negociables

1. **Un expediente técnico único por instalación/proyecto.** Todas las validaciones y evidencias se integran en el mismo expediente.
2. **Un informe técnico consolidado y un certificado conjunto.** No generar actas separadas que el usuario tenga que ensamblar. El certificado debe recoger el resultado de todas las validaciones aplicables y referenciar el informe/anexos y planos que forman parte de él.
3. **La decisión y firma son profesionales.** La aplicación prepara cálculos, verificaciones, trazabilidad, informe y certificado propuesto. Nunca declara por sí sola conformidad normativa ni emite un certificado favorable automático.
4. **Validaciones integradas:** documental, estática/estructural, montaje, componentes, cargas y validación global para uso. Cada una debe mostrar alcance, criterios, evidencias, resultados, limitaciones y estado.
5. **Estados de validación:** `CONFORME`, `NO_CONFORME`, `PENDIENTE`, `NO_APLICABLE` (con justificación) y `SIN_EVIDENCIA`. No convertir ausencia de datos en conformidad.
6. **Regla de bloqueo:** una validación aplicable no resuelta, una comprobación desfavorable o una evidencia obligatoria insuficiente impide proponer un certificado favorable. Los resultados favorables de un cálculo aislado no bastan.
7. **IT externa, no módulo de inspección:** para instalación nueva con antigüedad de hasta un año no se exige informe de IT por experto por antigüedad. Para instalación nueva con más de un año y para instalación usada, se exige como documento de entrada cuando así lo establece UNE 58014:2025, §8.4 y Anexo A.3. Pilot_racks solo comprueba su existencia, identificación, fecha, alcance y relación con la instalación; no realiza ni gestiona la IT.
8. **Planos de la instalación:** Pilot_racks debe poder generar y mantener planos técnicos de cada estantería/sistema, como mínimo en vistas de **planta, alzado y perfil**, con identificación, cotas, configuración y referencias necesarias. Debe generar también la distribución general de la instalación. Cada vista debe corresponder a la geometría y revisión del expediente. Los croquis/fotos/PDF aportados por el usuario se conservan como evidencia y no sustituyen automáticamente los planos generados.
9. **No es CAD generalista:** el módulo gráfico se limita a la configuración técnica de sistemas de almacenaje y a la producción de sus planos; no es un editor CAD libre ni obliga a dibujar evidencias existentes.
10. **Trazabilidad:** conservar versiones de geometría, componentes, datos, fuentes, métodos, reglas, cálculos, planos, informe y certificado. Registrar unidades, hipótesis, alcance, exclusiones y responsable.
11. **No inferencia técnica:** no inventar características resistentes, dimensiones, compatibilidades, requisitos ni reglas. No extrapolar datos entre referencias o fabricantes.
12. **Preservación:** mantener intactos documentos originales; las anotaciones, transformaciones y planos derivados se guardan como nuevos elementos.
13. **Local-first:** documentos, evidencias, geometría, cálculos, métodos, planos, informes, certificados, firmas y auditoría permanecen en el dispositivo del usuario. No existe backend de datos, almacenamiento central, telemetría ni envío remoto.
14. **Distribución:** GitHub Pages distribuye solo el shell estático y actualizaciones. IndexedDB es almacenamiento del perfil/origen del navegador; deben existir copias exportables y advertencias claras sobre sus límites.
15. **Privacidad y propiedad intelectual:** el repositorio es público actualmente. No subir normas completas, documentos de clientes, catálogos, tablas, manuales ni datos propietarios de fabricantes. No cambiar la visibilidad sin autorización.

## 2. Arquitectura funcional objetivo

Un expediente contiene:

- Identificación de cliente, emplazamiento, instalación, sistema/sistemas y alcance.
- Antigüedad y condición (nuevo/usado), con regla documental condicional de IT.
- Edificio, suelo/losa, obstáculos, equipos de manutención, condiciones de uso y cargas.
- Geometría de distribución y configuración de cada alineación, módulo, vano, nivel y componente.
- Inventario de componentes con fabricante/referencia cuando se conozcan, datos técnicos y evidencias.
- Documentos originales y evidencias asociadas, incluidos croquis, fotografías, PDF y escaneos.
- Métodos de cálculo y reglas aplicables con fuente, versión, entradas, unidades y límites.
- Resultados de todas las validaciones y decisiones/justificaciones del ingeniero.
- Planos generados y sus revisiones.
- Informe técnico consolidado y certificado conjunto, con aprobación y firma profesional.

### Validaciones que forman el certificado conjunto

| Validación | Contenido |
|---|---|
| Documental | Existencia, correspondencia, suficiencia, revisión y vigencia de proyectos, especificaciones, planos, placas, manuales, certificados y documentos exigibles. La mera presencia de un archivo no acredita conformidad. |
| Estática/estructural | Acciones y combinaciones; resistencia y estabilidad global/local; largueros, bastidores, montantes, diagonales, uniones, placas base, anclajes, suelo/losa, deformaciones y demás verificaciones aplicables al sistema. |
| Montaje | Correspondencia entre configuración/proyecto y montaje documentado, componentes, geometría, tolerancias, anclajes, uniones, placas y evidencias disponibles. No es una inspección periódica ni un registro de daños. |
| Componentes | Identificación, características, propiedades resistentes, compatibilidad e interfaces entre componentes y fabricantes, con evidencia suficiente. |
| Cargas | Unidades de carga, cargas por nivel/vano/bastidor, configuración, hipótesis, limitaciones operativas, cálculos y placas de características/carga. |
| Validación global para uso | Agregación razonada de las anteriores, comprobación condicional del informe de IT externo y conclusión profesional sobre el alcance evaluado. |

Cada validación incluye estado, criterios, datos de entrada, documentos/evidencias, comprobaciones realizadas, resultados, reservas, exclusiones y asuntos pendientes. `NO_APLICABLE` exige justificación expresa.

## 3. Planos y documentación gráfica

La generación de planos es una función central del producto, no un anexo opcional.

- **Plano general de planta:** distribución de la instalación, calles/alineaciones, posición y orientación de estanterías, pasillos, cotas, obstáculos, zonas y referencias de identificación.
- **Plano de cada estantería:** vistas de planta, alzado y perfil, con dimensiones y configuración real del sistema; identificación de alineación, módulo/vano, niveles, bastidores, largueros, arriostramientos, apoyos y elementos relevantes según el tipo de sistema.
- **Cotas y anotaciones:** unidades, niveles, luces, alturas, profundidades, anchuras, separaciones, holguras y referencias que correspondan al sistema y a las verificaciones aplicables.
- **Trazabilidad gráfica:** escala, leyenda, cajetín, identificador de plano, proyecto, revisión, fecha, estado, autor y relación con los componentes/resultados. No inventar cotas: todo valor debe proceder de geometría introducida, medición o fuente identificada.
- **Salida:** visualización e impresión/exportación a PDF; la estructura debe permitir incorporar otros formatos técnicos en una fase posterior.
- **Croquis aportados:** adjuntar foto, imagen, PDF o escaneo como evidencia de entrada; conservar siempre el original. Asociarlo al proyecto y, cuando corresponda, a componente/ubicación/validación.

**Precisión normativa:** UNE-EN 15629:2009, §8.1 exige planos pertinentes del edificio, obstáculos y situación/medidas absolutas del sistema, incluyendo el equipo de manutención previsto. Su Anexo B(a) describe planos que detallan dimensiones y posición de la estantería, holguras y anchuras de pasillo. UNE-EN 15512:2021+A1:2024 contiene representaciones de sistemas en vistas lateral y de planta (por ejemplo, figuras 2 y 3). La exigencia de producir sistemáticamente las tres vistas (planta, alzado y perfil) queda además fijada como requisito funcional explícito de Pilot_racks; no se atribuirá literalmente a una cláusula que no lo diga.

## 4. Contenido del informe y certificado

El **informe técnico único** debe consolidar:

- Identificación del cliente, instalación, emplazamiento, sistemas, alcance, objetivos y fechas.
- Normativa y criterios aplicados, herramientas y versiones utilizadas.
- Relación de documentación recibida y examinada, con estado y trazabilidad.
- Resultados de validación documental, estática, montaje, componentes, cargas y validación global.
- Cálculos, entradas, unidades, hipótesis, justificaciones, planos y evidencias.
- Comprobación documental de IT cuando sea exigible; no incorpora ni reproduce una inspección gestionada por la aplicación.
- Deficiencias, pendientes, no aplicables justificados, reservas, exclusiones y verificaciones no realizadas.
- Conclusión conjunta y decisión/observaciones del profesional responsable.

El **certificado conjunto** incluirá como mínimo los elementos de UNE 58014:2025, Anexo B.1: quién certifica, qué certifica, a quién, qué equipo/elementos, ámbito, características/prestaciones, fecha, firma de persona competente/experto y anexo de cualificación. Debe enlazar inequívocamente con el informe consolidado, revisiones y planos que lo sustentan.

La aplicación no autentica por sí sola la identidad ni convierte una firma dibujada en firma electrónica cualificada. No afirmar validez legal automática. La persona competente revisa, aprueba y firma la versión exacta del conjunto documental.

## 5. Base normativa aportada y reglas de uso

Documentos fuente disponibles en el contexto del proyecto (no copiarlos al repositorio público):

- UNE 58014:2025.
- UNE 58018:2022.
- UNE 58013:2016.
- UNE-EN 15512:2021+A1:2024.
- UNE-EN 15629:2009.

Referencias ya contrastadas para este alcance:

- UNE 58014:2025, §8.3: validación documental de existencia de documentación necesaria (proyectos, planos, placas, manuales, etc.) y la requerida por la norma especificada.
- UNE 58014:2025, §8.4: validación para uso tras validaciones estática, de montaje y documental; IT por experto para equipo con más de un año o usado.
- UNE 58014:2025, Anexo A: responsabilidades sobre certificado conjunto y actualización de validaciones/IT.
- UNE 58014:2025, Anexo B.1 y B.2: contenido mínimo del certificado y contenido/preparación del informe de validación.
- UNE-EN 15629:2009, §5 y §8.1: especificación de la distribución/configuración y requisitos de planos del edificio, obstáculos, posición y dimensiones del sistema.
- UNE-EN 15629:2009, Anexo B(a): planos con dimensiones y posición de estantería, holguras y anchuras de pasillo.
- UNE-EN 15512:2021+A1:2024: criterios de diseño estructural; las vistas de figuras y los modelos de cálculo deben utilizarse en su ámbito, sin extrapolaciones.
- UNE 58018:2022: se utiliza como referencia de documentación y mantenimiento cuando proceda; sus procedimientos de inspección no se implementan como funciones de Pilot_racks.
- UNE 58013:2016: aplicar únicamente a procesos de reparación/sustitución cuando formen parte del alcance de una validación concreta; no convertirla en un módulo de inspecciones.

Toda regla de software debe registrar cláusula/figura/tabla exacta, edición, ámbito, entradas, unidades, método, condiciones de aplicación y prueba asociada. Si el requisito no se ha contrastado en el documento fuente, queda pendiente; no completar por memoria ni conocimiento general.

## 6. Arquitectura técnica obligatoria

- Aplicación estática/PWA, local-first y utilizable sin conexión tras cargar el shell.
- IndexedDB para datos y binarios locales; copias de seguridad exportables/importables con validación de integridad.
- Sin cuentas obligatorias, backend, base de datos central, almacenamiento en nube, analítica, telemetría, sincronización ni IA remota.
- Núcleo de cálculo determinista separado de UI, persistencia, dibujo y generación de documentos.
- Módulos de validación separados, orquestados por el expediente único.
- Modelo geométrico paramétrico de racks independiente del renderizador de planos.
- Generador único de informe/certificado que consume el estado consolidado del expediente.
- Pruebas automatizadas para estados, bloqueos, cálculos, geometría, planos, informes, copias y reglas condicionales.
- Preservar datos pendientes como pendientes. No tratar ejemplos ni simulaciones como datos reales o validados.

## 7. Estado del código conocido al iniciar esta consolidación

Repositorio: `dgr198213-ui/Pilot_racks`. Rama principal observada: `main`. La interfaz existente usa IndexedDB y dispone de proyectos, documentos, croquis, componentes, métodos, datos técnicos, registros de expediente y hallazgos. Existe un cálculo experimental de viga biapoyada con carga uniforme; no constituye un cálculo completo ni certificable de estanterías.

Módulos existentes relevantes:
- `certificacion/expediente.mjs`: plantillas de validación/inspección heredadas; deben refactorizarse para el expediente único y retirar las plantillas/funciones operativas de inspección.
- `certificacion/informe-html.mjs` y `app/reportes.mjs`: generación imprimible heredada; debe sustituirse por el informe consolidado y certificado conjunto.
- `certificacion/croquis.mjs`: contrato de adjuntos gráficos existentes; conservar la capacidad de incorporar originales.
- `app/local/almacen-local.js`: persistencia local.
- `app/app.js`, `index.html`, `app/styles.css`: interfaz existente.
- `test/`: pruebas Node existentes; ampliar con pruebas de regresión para las reglas de producto.

El HTML de simulación revisado generó un «Informe de inspección técnica por experto» y mezcló campos de IT con datos de diseño/validación. Es una salida de tipo incorrecto para el objetivo del producto. No debe corregirse solo cambiando el título: hay que corregir el modelo de expediente, el enrutamiento de plantillas y el generador de documentos.

## 8. Hoja de ruta de desarrollo

1. **Fijar el alcance y limpiar el modelo de expediente:** README, arquitectura, registro de desarrollo, contratos y pruebas. Eliminar el flujo de IT como tipo de expediente; conservar la referencia documental condicional.
2. **Modelo geométrico de instalación y estantería:** planta general, alineaciones, módulos, vanos, niveles, bastidores, largueros, perfil y apoyos, con cotas y unidades.
3. **Generador de planos:** planta, alzado y perfil por estantería más plano general; revisión, escala, leyenda y cajetín; exportación imprimible/PDF.
4. **Motor de requisitos y validaciones:** matriz de requisitos aplicables; validación documental, estática, montaje, componentes y cargas; regla de IT externa por antigüedad/condición.
5. **Agregación y decisión profesional:** estados y bloqueos conjuntos; no favorable automático.
6. **Informe único y certificado conjunto:** estructura normativa, anexos, planos, evidencias, resultados, cualificación, aprobación y firma.
7. **Pruebas integrales y revisión:** nuevos/ usados, antigüedad límite, ausencia de IT cuando no aplica, falta de evidencia, fallo estructural, sistema multimarca, planos incompletos, exportación/restauración local.
8. **Verificación de CI, revisión del diff y documentación:** sin merge ni despliegue hasta autorización expresa.

## 9. Protocolo para cualquier agente que retome el proyecto

1. Leer este README, `docs/arquitectura.md`, `docs/referencias-normativas-expediente.md` y `docs/registro-de-desarrollo.md`.
2. Consultar rama, commit, árbol y código real antes de actuar.
3. No preguntar otra vez por objetivos ya fijados aquí.
4. No introducir módulos de inspección, informes de IT ni campos de gestión de IT.
5. Mantener el informe único y el certificado conjunto como resultado de todas las validaciones.
6. Consultar los PDF originales antes de implementar requisitos normativos concretos.
7. Trabajar incrementalmente y con pruebas antes del código.
8. Ejecutar `npm test` y `npm run verify`; comprobar también CI remoto del commit concreto.
9. Actualizar README y registro de desarrollo al cerrar cada incremento.
10. No hacer merge, cambiar visibilidad ni desplegar sin autorización expresa.
11. Informar solo de cambios, pruebas y resultados realmente verificados.

---

**Regla de continuidad:** Pilot_racks valida técnicamente instalaciones y prepara su certificación profesional. No inspecciona estanterías ni gestiona inspecciones. Los planos y el certificado consolidado forman parte del producto central.


## 10. Incremento iniciado en rama de trabajo (2027-01-01)

Rama: `feat/validacion-integral-planos-certificado`.

- Se ha fijado el alcance rector de este README y se ha actualizado `docs/arquitectura.md`.
- Se han añadido los contratos iniciales `certificacion/validaciones-consolidadas.mjs` y `certificacion/planos-estanteria.mjs`.
- Se han añadido las pruebas `test/validaciones-consolidadas.mjs` y `test/planos-estanteria.mjs`, incorporadas al comando `npm test`.
- Se ha actualizado `docs/registro-de-desarrollo.md` con los cambios, límites y estado de verificación.
- Estos dos módulos son una primera base técnica, todavía no están conectados a la interfaz, IndexedDB ni al generador del informe. La interfaz heredada sigue mostrando plantillas de inspección y no debe considerarse alineada hasta completar su refactorización.
- No se ha ejecutado la suite ni se ha confirmado CI para esta rama. El entorno de ejecución no pudo clonar GitHub por falta de resolución DNS; no declarar pruebas superadas.
- No se ha hecho merge ni despliegue.



## 11. Integración funcional realizada en rama de desarrollo (2027-01-01)

- La interfaz incorpora un panel central de expediente único para guardar geometría por estantería, generar las vistas SVG de planta/alzado/perfil, registrar las seis validaciones y consultar su estado conjunto.
- La geometría y las validaciones se guardan en IndexedDB local. Se añade migración no destructiva de base de datos a versión 7 y se incluyen los nuevos registros en la copia local exportable (formato 9).
- Se guarda por proyecto la fecha de instalación, fecha de evaluación y condición nueva/usada. La regla de IT se limita a exigir el informe externo cuando corresponde; no se ejecuta ni planifica inspección.
- Cada validación permite asociar documentos del proyecto o biblioteca compartida, registrar alcance, criterio, resultado, limitaciones y responsable. Se conservan revisiones anteriores; para el estado agregado se utiliza el último registro por tipo.
- Se añade un generador de informe técnico consolidado que reúne las seis validaciones, documentación, componentes, planos y una propuesta de certificado conjunto. Si falta una validación o hay un bloqueo, el documento declara que no procede certificado favorable.
- La interfaz ya no carga el módulo de hallazgos/inspecciones. Los registros históricos existentes no se borran, pero no se incorporan al certificado ni se ofrecen como función operativa.
- La plantilla operativa de informe de inspección experta se ha retirado. El informe IT queda como documento externo de entrada.
- Se actualizan las pruebas de expediente e informe y el workflow CI comprueba sintaxis de los nuevos módulos.
- **Límites pendientes:** el generador de planos actual es esquemático y no representa aún secciones reales, arriostramientos, uniones, placas base, anclajes, protecciones ni componentes específicos de cada familia de rack. No es todavía un plano de fabricación/obra completo. Falta integrar los cálculos estructurales completos, requisitos normativos por tipo de sistema, metadatos de cliente/emplazamiento, anexos y revisión de suficiencia documental.
- **Verificación pendiente:** las pruebas todavía no se han ejecutado en GitHub Actions. Se abrirá PR en borrador para ejecutar CI; no se hará merge ni despliegue.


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

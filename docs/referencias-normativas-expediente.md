# Referencias normativas para el expediente técnico

## Alcance y control de fuentes

Este documento registra la interpretación de trabajo utilizada para estructurar el expediente de Pilot_racks. Se ha contrastado con las copias de normas aportadas al proyecto:

- UNE 58014:2025, *Validación de los equipos de almacenaje*.
- UNE 58018:2022, *Inspección técnica de equipos de almacenaje*.
- UNE-EN 15629:2009, *Especificación de los equipos de almacenaje*.
- UNE-EN 15512:2021+A1:2024, *Principios para el diseño estructural*.
- UNE 58013:2016, *Requisitos para el tratamiento de elementos dañados*.

Las normas originales permanecen fuera del repositorio de código. Este documento contiene referencias, decisiones de diseño y resúmenes propios; no reproduce tablas, figuras ni texto normativo extenso. La edición y aplicabilidad de cada referencia deben confirmarse para el caso concreto.

## 1. UNE 58014:2025 — validación

### Tipos de validación y validación para uso

- §5.3: inspección por experto al menos cada 12 meses, con registro e informe escrito a la PRSES. El alcance mínimo incluye revisión documental, unidades de carga, idoneidad del equipo de manutención, entorno, inspección visual, evaluación de riesgos, investigación de causas, acciones correctoras e información a responsables.
- §5.3: para sistemas automatizados, inspeccionar al menos el 20 % de la instalación cada 12 meses, de modo que se complete la instalación en 60 meses.
- §6 y §7, tabla 1: la validación estática, de montaje y documental se requieren según la situación concreta (cambio de unidad de carga, entorno, configuración, ampliación, reubicación, sustitución o reparación). No debe tratarse cada validación parcial como obligatoria de nuevo en toda circunstancia sin analizar la situación.
- §8.1: validación estática por proveedor o persona competente, conforme al estado de la técnica y normativa aplicable en el momento de validar.
- §8.2: validación de montaje al finalizar el montaje, conforme a la norma especificada en el diseño y al manual del proveedor.
- §8.3: validación documental de la existencia de los documentos necesarios para el uso seguro (por ejemplo, proyectos, planos, placas y manuales), además de los que requiera la norma aplicable. La relación es contextual; no es una lista cerrada universal.
- §8.4: la validación global para uso se apoya en las validaciones estática, de montaje y documental; requiere inspección por experto cuando el equipo supera un año de antigüedad o es usado.
- §9: la persona competente/experto debe disponer de cualificación, formación y experiencia apropiadas, capacidad de juicio profesional, conocimiento de la tecnología de diseño/fabricación/uso y capacidad para valorar la trascendencia de desviaciones.

### Certificados e informes

- Anexo B.1 (normativo): el certificado debe identificar quién certifica, qué certifica, a quién, el objeto, el alcance, las características/prestaciones, la fecha, la firma y un anexo con la cualificación de la persona competente/experto.
- Anexo B.2: el informe de validación debe recoger objetivos, alcance e identificación de equipos/zonas, cliente, equipo validador, fechas/lugares, criterios, normativa, herramientas y prestaciones. Debe fecharse, revisarse y aprobarse conforme a lo acordado; el informe es propiedad del cliente y debe protegerse su confidencialidad.
- Anexo B.3: el informe de inspección debe incluir objetivos, alcance, cliente, equipo inspector, fechas/lugares, criterios, hallazgos y conclusiones. Según proceda, también plan, representantes, obstáculos, áreas no cubiertas, opiniones divergentes, recomendaciones, seguimiento, confidencialidad y distribución.

### Interpretación aplicada en Pilot_racks

Las plantillas son modelos editables y no declaraciones automáticas de cumplimiento. La aplicación conserva estados declarados por el profesional y referencias a los documentos de soporte. No acredita cualificaciones, no verifica la independencia de un organismo ni crea una acreditación ISO/IEC 17020. Los campos de NIF, registro, seguro, acreditación y tipo de organismo se completan solo cuando procedan y exista evidencia.

La fecha de próxima inspección se registra como planificación. No se etiqueta automáticamente como vencimiento de un certificado ni se afirma que la validación global tenga una caducidad uniforme de 12 meses.

## 2. UNE 58018:2022 — inspección y clasificación de daños

- §4.3: inspección por experto u organismo al menos cada 12 meses.
- §5.1: en equipos de operativa manual, inspección del 100 % de la instalación, normalmente desde el nivel del suelo, salvo investigaciones adicionales justificadas.
- §5.2: en equipos automáticos, inspección escalonada de al menos el 20 % cada 12 meses, de modo que el conjunto se revise en 60 meses.
- §8.1.1: el nivel verde se determina frente a los límites del apartado 7.8; no implica reducción de capacidad ni reparación, aunque el daño debe identificarse para seguimiento.
- §8.1.2: el riesgo ámbar requiere sustitución/actuación cuanto antes. El componente dañado no debe volver a cargarse hasta su reparación y certificación como seguro. La zona debe aislarse. Si no se repara dentro de las cuatro semanas siguientes a la clasificación original, el daño ámbar debe recalificarse como rojo.
- §8.1.3: el riesgo rojo exige descarga y aislamiento inmediatos y prevención del uso hasta la reparación.

**Corrección respecto a la plantilla aportada:** no sustituir las cuatro semanas de UNE 58018 por 45 días. El motor de la aplicación registra el criterio de cuatro semanas y no calcula automáticamente una clasificación de daño sin las mediciones y límites aplicables del apartado 7.8.

## 3. UNE-EN 15629:2009 — especificación y datos de entrada

La norma distribuye responsabilidades e información entre usuario, especificador y proveedor:

- §4.1: datos relevantes para el proveedor: emplazamiento y entorno (incluidas acciones de viento/nieve/sismo cuando proceda), propiedades de suelo/cimentación, mercancías y accesorios de carga, cargas permitidas, rotación/configuración, equipo de manutención, responsabilidad de montaje y cambios futuros previstos.
- §5: información relevante para el usuario: distribución, carretilla y características, adecuación del suelo, instrucciones de montaje, capacidades permitidas, método de operación, paletas, inspección y mantenimiento y control de modificaciones.
- §6.2.2: información del suelo para placas base y anclajes: tipología, espesor, resistencia/calidad del hormigón, armaduras, juntas y comportamiento de materiales/capas del suelo.
- §6.5.2: unidades de carga paletizadas: peso máximo, tipo/calidad/tolerancias/direcciones de entrada de paleta, dimensiones máximas considerando vuelos/deformaciones y altura cargada.
- §6.6: cargas de diseño, incluida carga máxima por unidad y por alvéolo, cargas lineales, cargas sobre ménsulas y condiciones especiales; acciones del equipo mecánico cuando correspondan.

**Distinción de magnitudes:** la norma define carga de alvéolo y carga de módulo. La capacidad del bastidor puede ser un dato adicional del diseño, pero no debe confundirse automáticamente con la carga de módulo. Pilot_racks mantiene campos separados para alvéolo, módulo y bastidor cuando este último esté definido.

La especificación no se reduce a una lista fija: se adapta al tipo de sistema, unidad de carga, operación, entorno y alcance del proyecto.

## 4. UNE-EN 15512:2021+A1:2024 y UNE 58013:2016

- UNE-EN 15512:2021+A1:2024 constituye referencia de diseño estructural para estanterías regulables de carga paletizada. Su aplicación requiere definir el sistema, materiales, geometría, acciones, combinaciones, imperfecciones, estabilidad y verificaciones pertinentes; un formulario de validación estática no sustituye al cálculo.
- UNE 58013:2016 se incorpora como referencia para el tratamiento de elementos dañados y la documentación de reparación/sustitución. La aplicación debe registrar el criterio y las instrucciones aplicadas, sin deducir automáticamente que un repuesto es equivalente.

## 5. Criterios de producto

1. El checklist de documentación muestra archivos localizados en la biblioteca local, no conformidad documental.
2. Los elementos no localizados se expresan como “no localizado en la biblioteca local”, no como inexistentes en la instalación.
3. Los campos y documentos aplicables se deciden según el sistema, situación de la instalación y juicio profesional.
4. Los avisos y faltantes no bloquean la captura de datos ni sustituyen el juicio del profesional.
5. Los estados BORRADOR, EN_REVISION, EMITIDO, SUSTITUIDO y ANULADO son estados de registro declarados por el usuario; no son una aprobación de Pilot_racks.
6. No se emiten certificados firmados ni dictámenes automáticos en esta fase.
7. Todo el contenido y sus archivos permanecen en IndexedDB local y en las copias exportables del usuario.

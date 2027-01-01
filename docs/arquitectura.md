# Arquitectura de Pilot_racks

## Objetivo

Aplicación local-first de validación técnica y preparación de certificación de instalaciones de almacenaje. La unidad de trabajo es un expediente único por instalación/proyecto. Todas las validaciones alimentan un informe técnico consolidado y un certificado conjunto sujeto a aprobación y firma del profesional competente.

**Fuera de alcance:** Pilot_racks no ejecuta ni gestiona inspecciones técnicas. No contiene planificador de IT, registro de daños, clasificación de riesgos, seguimiento de acciones correctoras ni gestión de inspectores. La IT es un documento externo que se verifica documentalmente cuando resulte exigible.

## Capas

1. **Modelo de instalación:** edificio, suelo, obstáculos, unidades de carga, equipos de manutención, alineaciones, estanterías, vanos, niveles y componentes.
2. **Modelo geométrico y planos:** geometría paramétrica independiente de la representación. Generación de planta general y vistas de planta, alzado y perfil por estantería.
3. **Evidencias/documentos:** originales locales, metadatos, origen, revisión, relación con componente/ubicación/validación y SHA-256. La huella comprueba integridad, no autenticidad ni validez.
4. **Requisitos normativos:** matriz versionada de requisitos con norma, edición, cláusula/figura/tabla, aplicabilidad, entradas, método, unidad y pruebas.
5. **Validaciones:** documental, estática, montaje, componentes, cargas y validación global para uso.
6. **Núcleo determinista:** cálculos y reglas reproducibles, separados de interfaz, almacenamiento, planos e informes.
7. **Consolidación:** agregación de estados, pendientes, no conformidades, no aplicables justificados y reservas.
8. **Documentación final:** generador único del informe técnico consolidado y certificado conjunto, con planos, anexos, evidencias, resultados, cualificación, aprobación y firma.

## Estados

Las validaciones usan exclusivamente:
- `CONFORME`
- `NO_CONFORME`
- `PENDIENTE`
- `NO_APLICABLE` (requiere justificación)
- `SIN_EVIDENCIA`

La agregación solo devuelve `PREPARADO_PARA_APROBACION` cuando todas las validaciones aplicables constan conformes y las no aplicables están justificadas. En cualquier otro caso devuelve `BLOQUEADO`. Incluso en estado preparado, `puedeEmitirCertificado` permanece falso hasta revisión, aprobación y firma profesional explícitas.

## IT como evidencia externa

UNE 58014:2025 §8.4 y Anexo A.3 se interpretan en la aplicación como requisito documental: IT por experto para equipo usado y equipo nuevo con más de un año de antigüedad. Para equipo nuevo con antigüedad de hasta un año no se exige por antigüedad. El sistema solo examina identificación, fecha, alcance y correspondencia documental; no juzga los daños ni gestiona la actividad de inspección. La revisión de suficiencia corresponde al profesional.

## Planos

El generador produce vistas SVG a partir de dimensiones introducidas explícitamente. La primera versión dibuja envolventes, límites de vanos y cotas de niveles. No debe inferir secciones, uniones, arriostramientos, anclajes, materiales ni capacidades. Cada elemento gráfico debe poder rastrearse a un dato geométrico, componente o documento del expediente.

Los planos de planta, alzado y perfil son un requisito funcional de producto. Las normas aportadas contienen requisitos de distribución y planos de instalación, así como ejemplos de vistas; cualquier requisito gráfico normativo adicional debe citarse a su cláusula/figura exacta antes de codificarse.

## Reglas normativas y fuentes

- UNE 58014:2025: validaciones y validación para uso (§8.1–8.4), responsabilidades (Anexo A), contenido del certificado (Anexo B.1) e informe de validación (Anexo B.2).
- UNE-EN 15629:2009: especificación de la instalación, distribución, planos del edificio y obstáculos (§5 y §8.1); planos con dimensiones, posición, holguras y pasillos (Anexo B(a)).
- UNE-EN 15512:2021+A1:2024: diseño estructural dentro de su ámbito.
- UNE 58018:2022: referencia de documentación/mantenimiento cuando proceda; no se trasladan sus procedimientos de inspección a funciones de Pilot_racks.
- UNE 58013:2016: referencia para reparación/sustitución cuando sea parte del alcance de validación.

No se codifica una regla sin fuente exacta, ámbito de aplicación, unidades, hipótesis, limitaciones y pruebas. Si no está contrastada, permanece pendiente. Los PDF originales no se almacenan en el repositorio público.

## Persistencia y privacidad

- Aplicación estática/PWA, local-first.
- IndexedDB para proyectos, geometría, documentos, evidencias, cálculos, planos, informes, firmas y auditoría.
- Copias exportables/importables; advertir límites de almacenamiento del navegador.
- No backend de datos, cuentas obligatorias, telemetría, analítica, sincronización, API externa ni IA remota.
- GitHub Pages distribuye solo shell y actualizaciones.
- Preservar originales y almacenar derivados como nuevos archivos.


## Incremento de integración 2027-01-01

- IndexedDB DB_VERSION 7 añade `modelosGeometricos`, `validacionesTecnicas` y `contextosInstalacion`; las versiones anteriores se migran conservando los object stores existentes.
- Los datos nuevos se incorporan a las copias locales exportadas, formato 9. La restauración/importación del formato 9 debe completarse y probarse antes de considerar cerrada la compatibilidad de copias.
- `app/validacion-integral.mjs` conecta el modelo geométrico, las tres vistas SVG y las seis validaciones al proyecto seleccionado.
- `app/reportes.mjs` utiliza el generador único `certificacion/informe-consolidado-html.mjs`.
- Los datos de inspección históricos se mantienen en el almacenamiento existente para no destruir información, pero la interfaz ya no carga el módulo operativo de hallazgos ni los integra en el informe consolidado.
- La primera versión de geometría solo modela vano, anchura, profundidad, altura y cotas de nivel. No se debe presentar como plano completo ni como validación estructural.

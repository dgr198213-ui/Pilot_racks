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

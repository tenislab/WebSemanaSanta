/**
 * CUÁNDO UNA PASTILLA VA LLANA Y CUÁNDO RELLENA.
 *
 * ============================================================================
 * LA REGLA, QUE NO ES DE GUSTO
 * ============================================================================
 *
 * Al pasar las filas a llanas quedaron dieciocho pastillas rellenas y parecía
 * que faltaban por hacer. No: son otra cosa, y los dibujos las traen así.
 *
 *   · UN ESTADO VA LLANO —«Activo», «Renovada», «Pendiente», «Conciliado»—.
 *     Es un dato que cambia, hay uno por fila, y cincuenta filas con
 *     cincuenta manchas de color dejan el color sin significado.
 *   · UN TIPO O CATEGORÍA VA RELLENO —«Acta», «Campaña», «Tesorero/a»,
 *     «Hermanos» como módulo—. No es cómo va esa fila: es a qué familia
 *     pertenece, se repite poco y sirve para agrupar con el ojo.
 *
 * Es la diferencia entre «cómo está» y «qué es».
 *
 * ============================================================================
 * Y UNA CLASE QUE NO EXISTÍA
 * ============================================================================
 *
 * `pill--alerta` se usaba en cinco sitios y NO TENÍA NINGUNA REGLA en la
 * hoja. Esas pastillas salían sin color —texto normal con un punto—, y el
 * navegador no se queja de una clase que no existe. Dónde salía: «Sin acceso»
 * y «Sin acceso: no puede entrar» en Personal, que es precisamente el aviso
 * de que alguien NO PUEDE ENTRAR en el panel.
 */
export default async function ({ cargar, caso }) {
  const { fuente, sinComentarios } = await import('./fuentes.mjs')
  const css = sinComentarios(await fuente('src/styles/global.css'))

  /* ===================== LA CLASE QUE FALTABA ===================== */
  caso('`pill--alerta` existe en la hoja', true, /\.pill--alerta \{ background: var\(--warn-bg\); color: var\(--warn-fg\); \}/.test(css))
  /* Y su punto, para cuando va llana. */
  caso('y tiene punto cuando va llana', true, /\.pill--llano\.pill--alerta::before \{ background: var\(--warn-fg\); \}/.test(css))

  /*
   * ===================== LOS ESTADOS DE LAS FILAS, LLANOS =====================
   * Uno por uno, por los ficheros donde vive cada tabla. Partir esto en
   * «alguna pastilla lleva llano» no valdría: lo que se quiere saber es que
   * NINGUNA fila se ha quedado atrás.
   */
  const estados = [
    ['el tipo del apunte', 'src/pages/app/tesoreria/FilasDeApuntes.tsx', /pill pill--llano pill--\$\{m\.tipo === 'Ingreso'/],
    ['el estado del apunte', 'src/pages/app/tesoreria/FilasDeApuntes.tsx', /pill pill--llano \$\{m\.estado === 'Conciliado'/],
    ['la cuota por hermano', 'src/pages/app/cuotas/FilasPorHermano.tsx', /pill pill--llano \$\{etiqueta\.clase\}/],
    ['el estado del recibo', 'src/pages/app/cuotas/FilasDeRecibos.tsx', /pill pill--llano \$\{estadoClass\(c\.estado\)\}/],
    ['el estado del comunicado', 'src/pages/app/Comunicados.tsx', /pill pill--llano \$\{claseEstado\(c\.estado\)\}/],
    ['la conservación de la pieza', 'src/pages/app/Inventario.tsx', /pill pill--llano \$\{estadoClass\(e\.estadoConservacion\)\}/],
    ['cómo se publica el documento', 'src/pages/app/Archivo.tsx', /pill pill--llano \$\{comoSePublica\(d\)\.clase\}/],
    ['si la persona está activa', 'src/pages/app/Personal.tsx', /pill pill--llano \$\{p\.activo \? 'pill--ok' : 'pill--off'\}/],
    ['el estado de la papeleta', 'src/pages/app/papeletas/FilasDeLaCampana.tsx', /pill pill--llano \$\{claseEstado\(r\.estado\)\}/],
    ['el estado del hermano', 'src/pages/app/censo/FilasDelCenso.tsx', /pill pill--llano \$\{estadoClass\(h\.estado\)\}/],
  ]
  for (const [que, ruta, patron] of estados) {
    caso(`${que}, llano`, true, patron.test(sinComentarios(await fuente(ruta))))
  }

  /*
   * Y «Sin acceso» también, que es un estado y además el que peor se veía:
   * sin la clase que faltaba, ni color ni relieve.
   */
  const personal = sinComentarios(await fuente('src/pages/app/Personal.tsx'))
  caso('«Sin acceso» va llano en las dos tablas donde sale', 2,
    (personal.match(/pill pill--llano pill--alerta/g) ?? []).length)
}

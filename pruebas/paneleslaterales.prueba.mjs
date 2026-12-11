/**
 * LOS PANELES LATERALES, TODOS CON LA MISMA CARA.
 *
 * ============================================================================
 * QUÉ SE ARREGLA
 * ============================================================================
 *
 * La ficha del hermano se abría con su cabecera —avatar, quién es, pastillas—
 * y las demás no: Papeletas y Archivo empezaban con una fila de pastillas
 * sueltas flotando encima del primer dato, sin nada que dijera de qué va esto
 * más allá del título del panel. Mismo sitio, misma función, dos caras.
 *
 * Ahora las tres usan `.ficha-hero`, con una regla que vale para toda la
 * aplicación: REDONDO PARA LAS PERSONAS, CUADRADO PARA LAS COSAS. El hermano
 * y la papeleta llevan el avatar del hermano, redondo, con su tono y sus
 * iniciales; el documento lleva el dibujo de su categoría en el mismo
 * cuadradito que la cabecera de la pantalla y la de cada tarjeta.
 *
 * ============================================================================
 * Y TRES FALLOS QUE SE VIERON EN LA FOTO
 * ============================================================================
 *
 *   1. LA REJILLA DE CIFRAS DEL PANEL estaba rota. `.stat-tile` lleva raya a
 *      la izquierda y `.stat-grid` se la quita a la PRIMERA, que en cuatro
 *      columnas es la que sobra. En las dos columnas del panel sobra en toda
 *      la columna izquierda: con seis cifras, de la segunda fila en adelante
 *      las de la izquierda llevaban una raya suelta y un sangrado que las de
 *      arriba no tenían.
 *
 *   2. LA TABLA DEL INFORME se deslizaba SIN DECIRLO: la última columna salía
 *      cortada en el canto y nada sugería que hubiera más.
 *
 *   3. LAS PASTILLAS DE FORMATO DE LA PAPELETA eran EMOJIS —📱 y 🖨️—. Un
 *      emoji lo dibuja el sistema operativo: cada persona ve uno distinto, no
 *      hereda el color del texto, y al lado de los dibujos de esta casa
 *      desentona como una pegatina.
 */
export default async function ({ caso }) {
  const { fuente, sinComentarios } = await import('./fuentes.mjs')
  const css = sinComentarios(await fuente('src/styles/global.css'))
  const cssCrudo = await fuente('src/styles/global.css')
  const pap = sinComentarios(await fuente('src/pages/app/Papeletas.tsx'))
  const arc = sinComentarios(await fuente('src/pages/app/Archivo.tsx'))
  const inf = sinComentarios(await fuente('src/pages/app/Informes.tsx'))
  const her = sinComentarios(await fuente('src/pages/app/Hermanos.tsx'))

  /* ============ LA CABECERA, EN LOS TRES ============ */
  for (const [nombre, txt] of [['Hermanos', her], ['Papeletas', pap], ['Archivo', arc]]) {
    caso(`${nombre}: el panel abre con la cabecera de ficha`, true,
      /<header className="ficha-hero"/.test(txt))
  }
  /* Y NINGUNO se queda con la fila de pastillas sueltas de antes. */
  for (const [nombre, txt] of [['Papeletas', pap], ['Archivo', arc]]) {
    caso(`${nombre}: ya no hay fila de pastillas suelta en el panel`, false,
      /<div className="ficha">\n\s*<div className="ficha__row">/.test(txt))
  }

  /* ============ REDONDO PARA LAS PERSONAS, CUADRADO PARA LAS COSAS ============ */
  caso('existe la variante cuadrada, para lo que no es una persona', true,
    /\.ficha-hero__avatar--icono \{\n  border-radius: 12px;/.test(css))
  /* El mismo tinte al 15 % que la cabecera de pantalla y la de tarjeta: tres
     sitios con la misma receta, no tres recetas. */
  caso('con el mismo tinte al 15 % que las demás', true,
    /\.ficha-hero__avatar--icono \{[\s\S]{0,220}color-mix\(in srgb, var\(--tono, var\(--accent-text\)\) 15%, var\(--bg-sunken\)\)/.test(css))
  caso('Archivo usa la cuadrada: un documento no es una persona', true,
    /ficha-hero__avatar ficha-hero__avatar--icono/.test(arc))
  caso('y lleva el MISMO dibujo que su pastilla de filtro', true,
    /ficha-hero__avatar--icono"[^>]*>\s*\{iconoDeCategoria\(selected\.categoria\)\}/.test(arc))
  caso('Papeletas usa la redonda: ahí sí hay una persona', true,
    /<span className="ficha-hero__avatar" aria-hidden="true">\{initials\(h\.nombre\)\}<\/span>/.test(pap))
  /* Y con el MISMO tono que su fila en la tabla y que su ficha en Hermanos:
     es el mismo hermano en tres sitios. */
  caso('y con el mismo tono que en la tabla y en su ficha', true,
    /tonoDe\(h\.nombre\)\.fondo/.test(pap) && /tonoDe\(selected\.nombre\)\.fondo/.test(her))

  /* ============ 1. LA REJILLA DE CIFRAS ============ */
  caso('en dos columnas, la raya sobra en TODA la columna izquierda', true,
    /\.stat-grid--compact > \.stat-tile:nth-child\(odd\) \{ border-left: 0; padding-left: 0; \}/.test(css))
  /* Y la regla de cuatro columnas sigue como estaba: esto añade, no sustituye. */
  caso('y la de cuatro columnas sigue intacta', true,
    /\.stat-grid > \.stat-tile:first-child \{ border-left: 0; padding-left: 0; \}/.test(css))

  /* ============ 2. LA TABLA QUE SE DESLIZA, Y LO DICE ============ */
  caso('la tabla del informe usa TablaAncha', true,
    /<TablaAncha nombre=\{selected\.titulo\} className="table-card--in-drawer">/.test(inf))
  caso('y ya no es un div mudo', false, /<div className="table-card table-card--in-drawer">/.test(inf))
  /* El panel del informe, ancho: dentro va una tabla de cinco o seis
     columnas, y en 440 px cada nombre se partía en tres renglones. */
  caso('y el panel del informe es ancho', true, /ancho="ancho"/.test(inf))
  /*
   * Y ENTONCES EL PIE DEJA DE APILARSE. Las tres acciones caben en una fila
   * de 640; apiladas eran tres renglones de botones gigantes por un problema
   * que en el panel ancho no existe.
   */
  caso('el pie solo se apila en el panel estrecho', true,
    /\.drawer:not\(\.drawer--ancho\) \.drawer__foot:has\(> :nth-child\(3\)\) \{/.test(css))

  /* ============ 3. NI UN EMOJI EN LAS PASTILLAS ============ */
  caso('no quedan emojis en Papeletas', '',
    [...pap.matchAll(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu)].map((m) => m[0]).join(' '))
  caso('la pastilla de móvil lleva su dibujo', true, /<IconoMovil \/>\n\s*Móvil \(con QR\)/.test(pap))
  caso('y la de papel el suyo', true, /<IconoImprimir \/>\n\s*Física \(sin QR\)/.test(pap))
  caso('existe el dibujo de la impresora', true,
    /export function IconoImprimir\(\)/.test(await fuente('src/components/Iconos.tsx')))

  /* ============ Y NADA SE DICE DOS VECES ============ */
  /*
   * La cabecera va ENCIMA de una lista que ya lo decía todo, así que al
   * ponerla aparecieron repeticiones. Se vieron en la foto las dos:
   *   · Archivo: «Fecha de publicación: 01 feb 2026» salía en la cabecera y
   *     otra vez como primer renglón de la lista.
   *   · Papeletas: el tramo salía como título y otra vez debajo cuando el
   *     hermano había renovado EL MISMO sitio.
   */
  caso('Archivo no repite la fecha debajo de la cabecera', false,
    /<dl className="ficha__list">\n\s*<div>\n\s*<dt>\{etiquetaFecha\(selected\.categoria\)\}<\/dt>/.test(arc))
  caso('Papeletas no repite el tramo cuando es el mismo', true,
    /tramoActual && tramoAnterior\.id === tramoActual\.id\n\s*\? `El mismo sitio que en \$\{campana\.anio - 1\}`/.test(pap))

  /* El comentario del CSS tiene que contar el PORQUÉ, que es lo que impide
     que alguien «limpie» la regla dentro de un año. Se lee del crudo. */
  caso('queda escrito por qué la raya sobra en dos columnas', true,
    /la raya sobra en toda la columna izquierda/.test(cssCrudo))
}

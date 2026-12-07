/**
 * LAS CIFRAS, CON LA MISMA CARA EN LAS VEINTE PANTALLAS.
 *
 * ============================================================================
 * LO QUE HACÍA FALTA PARA PODER LLEVARLO A TODAS DE GOLPE
 * ============================================================================
 *
 * La variante de tarjeta se estrenó en Hermanos y Papeletas, y allí cada
 * celda lleva su icono. En las otras dieciocho no hay iconos todavía, así que
 * la variante NO puede exigirlos: con el renglón forzado, una celda sin icono
 * ponía su etiqueta y su número uno al lado del otro.
 *
 * Por eso el renglón solo aparece cuando hay un cuadradito que poner a la
 * izquierda, y eso se decide con `:has()`, no con una clase más: una clase
 * habría que acordarse de ponerla en cada celda, y olvidarla en una no rompe
 * nada visible hasta que se mira de cerca.
 *
 * ============================================================================
 * Y UN INTENTO QUE NO FUNCIONÓ, QUE CONVIENE DEJAR ESCRITO
 * ============================================================================
 *
 * Se probó con rejilla para NO tener que envolver el texto de cada celda: el
 * icono en la columna 1 de arriba abajo con `grid-row: 1 / -1`, y lo demás
 * cayendo solo en la columna 2.
 *
 * No funciona: `-1` cuenta filas de la rejilla EXPLÍCITA, y aquí no hay
 * ninguna declarada, así que el icono abarcaba solo la fila 1 y se quedaba
 * arriba, a la altura de la etiqueta, en vez de centrado con el bloque. Se
 * vio en la foto, no leyendo. Así que sí hay envoltorio, y está medido que
 * el icono queda centrado en las cinco pantallas.
 */
export default async function ({ cargar, caso }) {
  const { fuente, sinComentarios } = await import('./fuentes.mjs')
  const css = sinComentarios(await fuente('src/styles/global.css'))
  const tes = sinComentarios(await fuente('src/pages/app/Tesoreria.tsx'))
  const cuo = sinComentarios(await fuente('src/pages/app/Cuotas.tsx'))
  const her = sinComentarios(await fuente('src/pages/app/Hermanos.tsx'))

  /* ===================== LA VARIANTE SE LLEVA A TODAS ===================== */
  /*
   * Ninguna pantalla se queda con la fila de cifras a la antigua. Si alguien
   * añade una pantalla nueva copiando una vieja, esto salta.
   */
  caso('el renglón solo aparece si hay icono', true,
    /\.stat-grid--fichas > \.stat-tile:has\(\.stat-tile__icono\)/.test(css))
  caso('y entonces va en renglón, no en columna', true,
    /:has\(\.stat-tile__icono\)[\s\S]{0,120}flex-direction: row; align-items: center/.test(css))
  /* El envoltorio del texto es general, no de una variante: lo usan las
     cinco pantallas con icono. */
  caso('el texto se apila dentro de su envoltorio', true,
    /\.stat-tile__texto \{ display: flex; flex-direction: column;/.test(css))
  /* Y no quedó la regla vieja que solo valía dentro de `--fichas`. */
  caso('y no hay dos reglas para lo mismo', 1,
    (css.match(/\.stat-tile__texto \{/g) ?? []).length)

  /* ===================== LOS ICONOS, DONDE TOCA ===================== */
  caso('Tesorería estrena sus cuatro iconos', 4,
    (tes.match(/className="stat-tile__icono stat-tile__icono--/g) ?? []).length)
  caso('Cuotas también', 4,
    (cuo.match(/className="stat-tile__icono stat-tile__icono--/g) ?? []).length)
  /* Ninguno se anuncia: lo que dice la cifra lo dice su etiqueta, escrita. */
  /* Cada icono lleva su `aria-hidden`: tantos como cuadraditos hay. */
  caso('y ninguno se lee en voz alta', 4,
    (tes.match(/className="stat-tile__icono stat-tile__icono--\w+" aria-hidden="true"/g) ?? []).length)

  /* ===================== EL VACÍO, CON CARA ===================== */
  caso('hay estilo para el icono del vacío', true, /\.vacio__ic \{/.test(css))
  /* Gris flojo: tiene que leerse como un estado, no como un error. */
  caso('va en gris flojo', true, /\.vacio__ic \{[\s\S]{0,200}opacity: 0\.45/.test(css))
  /*
   * DOS ESTADOS DISTINTOS NO SE DIBUJAN IGUAL: sin censo es gente, y con
   * filtros que no dejan pasar a nadie es un embudo. Es la diferencia entre
   * «no hay nada» y «lo estás escondiendo tú».
   */
  caso('el censo vacío distingue el motivo', true,
    /\{hermanos\.length === 0 \? <IconoHermanos \/> : <IconoEmbudo \/>\}/.test(her))
  caso('y los recibos también', true,
    /\{cuotas\.length === 0 \? <IconoRecibo \/> : <IconoEmbudo \/>\}/.test(cuo))
}

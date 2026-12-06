/**
 * UNA TABLA QUE NO CABE, Y QUE LO DICE.
 *
 * ============================================================================
 * EL PROBLEMA, MEDIDO
 * ============================================================================
 *
 * `.table-card` lleva `overflow-x: auto`, así que una tabla ancha se desliza.
 * Funciona. Lo que no había era NADA que dijera que se desliza.
 *
 * De las diez pantallas con tabla, solo dos se desbordan de verdad:
 *
 *   · Personal y permisos: 1.993 px en un hueco de 1.313 en escritorio —se
 *     esconden 680— y 1.993 en 308 en un móvil de 390.
 *   · Informes, solo en móvil: 720 px en 355.
 *
 * En Personal la columna cortada justo en el borde es «Campañas y proyectos»:
 * alguien puede no enterarse nunca de que ese permiso existe.
 *
 * ============================================================================
 * POR QUÉ NO SE RESUELVE CON CSS, QUE ERA LO PRIMERO QUE SE PROBÓ
 * ============================================================================
 *
 * El truco clásico pinta la sombra en el FONDO del contenedor con
 * `background-attachment: local`, y se esconde sola al llegar al final. No
 * vale aquí: las celdas de estas tablas son blancas OPACAS —medido en el
 * navegador— y el fondo del contenedor va por detrás. La sombra quedaría
 * tapada por la propia tabla.
 *
 * Y «¿queda algo a la derecha?» no se puede preguntar en CSS.
 */
export default async function ({ cargar, caso }) {
  const { fuente, sinComentarios } = await import('./fuentes.mjs')
  const comp = sinComentarios(await fuente('src/components/TablaAncha.tsx'))
  const personal = sinComentarios(await fuente('src/pages/app/Personal.tsx'))
  const informes = sinComentarios(await fuente('src/pages/app/Informes.tsx'))
  const css = await fuente('src/styles/global.css')

  caso('el componente sigue existiendo (si no, esto no vigila nada)', true, comp.length > 800)

  /*
   * --- SE PONE DONDE SE MIDIÓ QUE HACÍA FALTA ---
   *
   * Y no en las diez: una tabla que cabe con un aviso de que no cabe es peor
   * que ninguna, porque enseña a no hacer caso del aviso.
   */
  caso('la tabla de permisos lo usa', true, /<TablaAncha nombre="Permisos por cargo">/.test(personal))
  caso('y la de informes también', true, /<TablaAncha nombre="Informes guardados">/.test(informes))
  caso('la tabla de permisos ya no es un div suelto', false, /<div className="table-card" style=\{\{ overflowX: 'auto' \}\}>/.test(personal))

  /*
   * --- EL AVISO SOLO SALE CUANDO SOBRA TABLA ---
   */
  caso('solo avisa si se desborda', true, /\{sobra > 0 && \(/.test(comp))
  caso('y dice hacia dónde sigue', true, /La tabla sigue a la derecha/.test(comp))
  /*
   * Y CAMBIA AL LLEGAR AL FINAL. Seguir pidiendo que deslices algo que ya no
   * se mueve es lo que hace que se deje de leer el aviso.
   */
  caso('al llegar al final lo dice, en vez de insistir', true, /Has llegado al final de la tabla/.test(comp))
  caso('para eso mira cuánto queda a la derecha', true, /setQuedaDerecha\(/.test(comp))

  /*
   * --- SE PUEDE RECORRER CON EL TECLADO ---
   *
   * Una zona que se desliza y no se puede enfocar no se puede recorrer sin
   * ratón: con el dedo se arrastra y con teclado no hay forma de llegar a la
   * última columna. Es un requisito, no un detalle.
   */
  caso('la zona que se desliza se puede enfocar', true, /tabIndex=\{sobra > 0 \? 0 : undefined\}/.test(comp))
  caso('y se anuncia como una región con nombre', true,
    /role=\{sobra > 0 \? 'region' : undefined\}/.test(comp) && /aria-label=\{sobra > 0/.test(comp))
  /*
   * SOLO CUANDO SE DESBORDA. Una parada de tabulador que no lleva a ninguna
   * parte estorba a quien navega así, y estas tablas son casi todas las de la
   * aplicación.
   */
  caso('pero no cuando la tabla cabe', true, /: undefined\}/.test(comp))
  caso('y el foco se ve', true, /\.table-card:focus-visible \{[\s\S]{0,120}outline: 2px solid/.test(css))

  /*
   * --- SE VUELVE A MEDIR CUANDO CAMBIA ALGO ---
   *
   * El contenedor cambia con la ventana y lo de dentro con los filtros: un
   * filtro que quita columnas deja de desbordar, y el aviso tiene que irse.
   * Mirándolo una sola vez al montar, se queda mintiendo.
   */
  caso('se vuelve a medir al cambiar de tamaño', true, /new ResizeObserver\(mirar\)/.test(comp))
  caso('mirando el contenedor y lo que lleva dentro', true,
    /ro\.observe\(e\)/.test(comp) && /ro\.observe\(e\.firstElementChild\)/.test(comp))
  caso('y al deslizar', true, /addEventListener\('scroll', mirar, \{ passive: true \}\)/.test(comp))
  caso('sin dejar los oyentes puestos al desmontar', true,
    /ro\.disconnect\(\)/.test(comp) && /removeEventListener\('scroll', mirar\)/.test(comp))

  /*
   * --- UN PÍXEL DE MARGEN ---
   *
   * `scrollWidth` y `clientWidth` se redondean distinto según el zoom del
   * navegador. Sin margen, una tabla que cabe justa enseña el aviso a unos sí
   * y a otros no, que es el fallo que nadie reproduce.
   */
  caso('no se fía de un píxel de diferencia', true, /dems > 1 \? dems : 0/.test(comp))
}

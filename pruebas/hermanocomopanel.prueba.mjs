/**
 * EL ÁREA DEL HERMANO Y EL PANEL DE GESTIÓN, LA MISMA CARA.
 *
 * ============================================================================
 * ERAN DOS APLICACIONES
 * ============================================================================
 *
 * La misma web vista por dos personas distintas, y se veían como dos cosas:
 *
 *                       panel de gestión            área del hermano
 *   el saludo           epígrafe y título           bloque granate a sangre
 *                                                   con degradado y sombra
 *   las cifras          sin marco, separador fino   tarjetas con fondo, borde,
 *                                                   redondeo, sombra y una
 *                                                   pestaña de color de 4 px
 *   las secciones       título con filete debajo    tarjetas con sombra y el
 *                                                   título colgando de una
 *                                                   pestaña de oro
 *
 * Llegó dicho así: «ponle la interfaz similar a la de la página de gestionar
 * hermandad».
 *
 * ============================================================================
 * LO QUE NO SE PIERDE AL IGUALARLAS
 * ============================================================================
 *
 *   · EL COLOR DE LA HERMANDAD. Seguía pintando el bloque granate; ahora tiñe
 *     el avatar y la cabecera. Lo que deja de hacer es pintar un rectángulo de
 *     150 px antes de que empiece la página.
 *   · EL COLOR DE ESTADO de cada cifra. Era una pestaña de 4 px pegada a la
 *     tarjeta; ahora es el propio separador de la columna. Dice lo mismo —ámbar
 *     si debe, verde si está al día— y no se fía solo del color: debajo de cada
 *     cifra sigue la frase que lo explica.
 */
export default async function ({ cargar, caso }) {
  const { fuente } = await import('./fuentes.mjs')
  const css = await fuente('src/styles/global.css')

  /*
   * EL SELECTOR SE BUSCA A PRINCIPIO DE LÍNEA.
   *
   * Sin el salto de línea delante, `indexOf('.portal__card-mini {')` encuentra
   * antes `.caja__articulos .portal__card-mini {`, que es otra regla y otra
   * pantalla: tres casos salieron rojos midiendo la de la tienda.
   */
  function bloqueDe(selector) {
    const i = css.indexOf('\n' + selector)
    if (i < 0) return null
    const abre = css.indexOf('{', i)
    let nivel = 0
    for (let j = abre; j < css.length; j += 1) {
      if (css[j] === '{') nivel += 1
      else if (css[j] === '}') { nivel -= 1; if (nivel === 0) return css.slice(abre + 1, j) }
    }
    return null
  }

  /* --- EL SALUDO --- */
  const saludo = bloqueDe('.portal__welcome {')
  caso('el saludo del hermano sigue teniendo su regla', true, !!saludo && saludo.length > 60)
  caso('ya no es un bloque de color', false, /linear-gradient/.test(saludo ?? ''))
  caso('ni lleva sombra', true, /box-shadow: none/.test(saludo ?? ''))
  caso('su tinta es la de la página', true, /color: var\(--text\)/.test(saludo ?? ''))
  /*
   * Y EL TÍTULO MIDE LO QUE EL DEL PANEL. Si uno es de 1,6 rem y el otro de
   * 1,9, las dos pantallas siguen sin parecerse aunque todo lo demás case.
   */
  const h1Panel = (bloqueDe('.dash-head h1 {') ?? (css.match(/\.dash-head h1 \{([^}]*)\}/) ?? ['',''])[1])
  const h1Hermano = (css.match(/\.portal__welcome h1 \{([^}]*)\}/) ?? ['', ''])[1]
  caso('los dos títulos se han leído', true, /font-size/.test(h1Panel) && /font-size/.test(h1Hermano))
  const tam = (t) => (t.match(/font-size:\s*([^;]+);/) ?? ['', ''])[1].trim()
  caso('el saludo del hermano mide lo que el del panel', tam(h1Panel), tam(h1Hermano))

  /* --- LAS CIFRAS --- */
  const cifra = bloqueDe('.portal__card-mini {')
  caso('la regla de las cifras sigue ahí', true, !!cifra && cifra.length > 60)
  caso('las cifras no son tarjetas', true,
    /background: none/.test(cifra ?? '') && /border: 0/.test(cifra ?? '') && /box-shadow: none/.test(cifra ?? ''))
  caso('se separan con un filete, como en el panel', true, /border-left: 1px solid var\(--line\)/.test(cifra ?? ''))
  caso('y la primera no lleva filete', true,
    /\.portal__cards > \.portal__card-mini:first-child \{ border-left: 0/.test(css))
  /*
   * EL ESTADO TIÑE EL SEPARADOR. Si se pierde, una cuota pendiente se lee
   * igual que una al día de un vistazo.
   */
  caso('el estado tiñe el separador', true,
    /\.portal__card-mini--warn \{ border-left: 2px solid var\(--warn-fg/.test(css) &&
    /\.portal__card-mini--ok \{ border-left: 2px solid var\(--ok-fg/.test(css))
  /*
   * Y SI LA PRIMERA LLEVA ESTADO, NO SE QUEDA SIN ÉL. La regla de «la primera
   * sin separador» va antes y se lo comía — justo a la que más se mira, que
   * es «Mi cuota».
   */
  caso('la primera cifra conserva su color de estado', true,
    /\.portal__cards > \.portal__card-mini--warn:first-child \{ border-left: 2px solid var\(--warn-fg/.test(css))
  /* Y el mismo tamaño de cifra que el panel, con su `clamp`. */
  caso('la cifra mide lo que la del panel', true,
    /\.portal__card-mini__value \{[^}]*clamp\(1\.15rem, 2\.1vw, 1\.45rem\)/.test(css) &&
    /\.stat-tile__value \{[\s\S]{0,120}clamp\(1\.15rem, 2\.1vw, 1\.45rem\)/.test(css))

  /* --- LAS SECCIONES --- */
  const seccion = bloqueDe('.portal__section {')
  caso('la regla de las secciones sigue ahí', true, !!seccion && seccion.length > 40)
  caso('las secciones no son tarjetas', true,
    /background: none/.test(seccion ?? '') && /border: 0/.test(seccion ?? '') && /box-shadow: none/.test(seccion ?? ''))
  const tituloSeccion = (css.match(/\.portal__section h2 \{([^}]*)\}/) ?? ['', ''])[1]
  caso('el título de sección lleva su filete debajo', true, /border-bottom: 1px solid var\(--line\)/.test(tituloSeccion))
  caso('y ya no cuelga de una pestaña de oro', true, /border-left: 0/.test(tituloSeccion))
  /*
   * CUANDO EL TÍTULO COMPARTE RENGLÓN CON UN BOTÓN, EL FILETE VA EN LA FILA.
   * Dentro de un flex el `h2` se encoge a su texto, y el filete salía del
   * ancho de «Mis notificaciones» en vez del de la sección: una rayita suelta
   * a la izquierda. Medido después del arreglo: los nueve filetes de la
   * pantalla miden exactamente lo que su sección.
   */
  const fila = bloqueDe('.portal__avisos-head {')
  caso('la fila del título lleva el filete cuando hay botón', true,
    /border-bottom: 1px solid var\(--line\)/.test(fila ?? ''))
  caso('y el h2 de dentro no lo repite', true,
    /\.portal__avisos-head h2 \{[^}]*border-bottom: 0/.test(css))
}

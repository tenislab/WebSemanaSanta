/**
 * LA CABECERA DE LA FICHA DEL HERMANO.
 *
 * ============================================================================
 * UN BLOQUE DE COLOR QUE DECÍA ALGO, Y LO QUE DECÍA ERA MENTIRA
 * ============================================================================
 *
 * La ficha abría con una tarjeta a sangre con degradado, y el color salía de
 * un hash del nombre: a uno le tocaba verde, al siguiente azul, al siguiente
 * naranja. Dentro, seis pastillas vestidas para ese fondo.
 *
 * Dos cosas no cuadraban:
 *
 *   · EL COLOR NO SIGNIFICABA NADA, pero lo parecía. En esta aplicación verde
 *     es «al día» y ámbar es «pendiente». Un hermano con la cuota sin emitir
 *     se abría dentro de una tarjeta VERDE porque su nombre sumaba lo que
 *     sumaba. Eso no es decoración: es un semáforo encendido al azar.
 *   · ERA LA ÚLTIMA CAJA, y la primera que se veía. El resto del panel ya son
 *     cifras sin marco y separadores finos desde la ronda de interfaz.
 *
 * Lo que se queda: el tono del nombre EN EL AVATAR, con la misma cuenta que en
 * la fila de la lista de la que se viene. Ahí sí sirve —se reconoce a la
 * persona de un vistazo— y son 44 px, no media ficha.
 */
export default async function ({ cargar, caso }) {
  const { fuente, fuenteDelCenso, sinComentarios } = await import('./fuentes.mjs')
  const css = await fuente('src/styles/global.css')
  const censo = sinComentarios(await fuenteDelCenso())

  function bloqueDe(selector) {
    const i = css.indexOf(selector)
    if (i < 0) return null
    const abre = css.indexOf('{', i)
    let nivel = 0
    for (let j = abre; j < css.length; j += 1) {
      if (css[j] === '{') nivel += 1
      else if (css[j] === '}') { nivel -= 1; if (nivel === 0) return css.slice(abre + 1, j) }
    }
    return null
  }

  const hero = bloqueDe('.ficha-hero {')
  caso('la cabecera de la ficha sigue teniendo su regla', true, !!hero && hero.length > 60)

  /* --- YA NO ES UN BLOQUE DE COLOR --- */
  caso('la cabecera no lleva degradado', false, /linear-gradient/.test(hero ?? ''))
  caso('ni se tiñe con el tono del nombre', false, /background:[^;]*var\(--tono\)/.test(hero ?? ''))
  caso('su tinta es la de la página', true, /color: var\(--text\)/.test(hero ?? ''))
  caso('y se separa con un filete, como lo demás', true, /border-bottom: 1px solid var\(--line\)/.test(hero ?? ''))
  /*
   * Y EN EL CÓDIGO TAMPOCO SE PASA YA LA TINTA. Si `--tono-tinta` vuelve, es
   * que ha vuelto el bloque de color: era la única cosa para la que servía.
   */
  caso('la ficha ya no pasa --tono-tinta', false, /--tono-tinta/.test(censo))
  caso('pero sigue pasando --tono para el avatar', true, /'--tono': tonoDe\(selected\.nombre\)\.fondo/.test(censo))

  /*
   * --- EL AVATAR SE VE IGUAL QUE EN LA FILA ---
   *
   * Es la misma persona en la misma pantalla: la ficha se abre pulsando la
   * fila, y si el círculo de la fila es de un color y el de la ficha de otro,
   * durante medio segundo no se sabe si se ha abierto el que se pulsó.
   *
   * Se comparan las DOS CUENTAS, no un color: los dos `color-mix` tienen que
   * llevar los mismos porcentajes. Y se leen de la hoja, no se copian aquí.
   */
  const avatarFicha = bloqueDe('.ficha-hero__avatar {')
  const avatarFila = bloqueDe('.row-avatar {')
  caso('las dos reglas del avatar siguen ahí', true, !!avatarFicha && !!avatarFila)
  const pctDe = (bloque, prop) => {
    const m = (bloque ?? '').match(new RegExp(`${prop}:\\s*color-mix\\(in srgb, var\\(--tono[\\s\\S]*?(\\d+)%`))
    return m ? m[1] : null
  }
  caso('el fondo del avatar lleva el mismo tanto por ciento en la ficha y en la fila',
    pctDe(avatarFila, 'background'), pctDe(avatarFicha, 'background'))
  caso('y el borde también',
    pctDe(avatarFila, 'border'), pctDe(avatarFicha, 'border'))
  caso('y la tinta de las iniciales, igual',
    pctDe(avatarFila, 'color'), pctDe(avatarFicha, 'color'))
  /*
   * Que no sean `null` las dos: si el `color-mix` desaparece de los dos
   * sitios, los tres casos de arriba comparan `null` con `null` y pasan sin
   * haber mirado nada.
   */
  caso('y los tantos por ciento se han leído de verdad', true, pctDe(avatarFila, 'background') !== null)

  /*
   * --- LAS PASTILLAS, SIN VESTIR ---
   *
   * Tenían su propio juego de colores para verse sobre el fondo de color. Sin
   * fondo de color, esa ropa sobra: las pastillas son las de siempre, y así
   * «Activo» es el mismo verde aquí que en la tabla de la que se viene.
   *
   * El contraste de las seis pastillas lo mide `contraste.prueba.mjs`, que de
   * paso cazó que `.pill--info` llevaba años en 3,26:1 en tema claro.
   */
  caso('las pastillas de la cabecera ya no llevan colores propios',
    false, /\.ficha-hero__pills \.pill \{/.test(css))
}

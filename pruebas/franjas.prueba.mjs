/**
 * LAS DOS FRANJAS DE PROGRESO: «PRIMEROS PASOS» Y EL % DE LA WEB.
 *
 * ============================================================================
 * QUÉ SE ARREGLÓ, MEDIDO
 * ============================================================================
 *
 * Las dos dicen lo mismo —cuánto llevas hecho— y las dos lo decían ocupando
 * mucho más de lo que vale el dato:
 *
 *   · «Primeros pasos», plegada: 70 px en escritorio y 133 en un móvil de 390,
 *     con tarjeta de fondo, una banda de oro de 4 px de lado a lado y un botón
 *     granate del tamaño de los botones de verdad. Para decir «5 de 10».
 *   · La barra del % de la web pública: 44 px en escritorio y 107 en el móvil,
 *     porque el texto se partía en tres renglones.
 *
 * Ahora: 45 y 76 la primera, 36 y 36 la segunda. Y se leen igual, que era la
 * otra mitad de lo pedido —«igual que el de inicio»—.
 *
 * ============================================================================
 * LOS TRES TROPIEZOS DEL CAMINO, QUE SON LO QUE VIGILAN LOS GUARDIAS
 * ============================================================================
 *
 *   1. `.guia { padding }` dentro de `@media (max-width: 640px)` PISABA al
 *      `padding: 0` de `.guia--plegada`: misma especificidad, gana la que va
 *      después en el fichero. 34 px de relleno invisibles desde donde uno los
 *      busca. Es la segunda vez que pasa esto en este fichero.
 *   2. Al dar `order` a la cuenta, a la barra y al paso, los dos enlaces se
 *      quedaron en `order: 0` y salieron LOS PRIMEROS, antes del título.
 *   3. En el móvil la franja mide 326 px y dentro hay que meter 154 + 48 +
 *      172. No cabe por nueve píxeles, y por nueve píxeles salían tres
 *      renglones en vez de dos.
 */
export default async function ({ cargar, caso }) {
  const { fuente } = await import('./fuentes.mjs')
  const css = await fuente('src/styles/global.css')
  const guia = await fuente('src/components/GuiaPrimerosPasos.tsx')

  /*
   * --- PLEGADA NO ES UNA TARJETA ---
   *
   * Un renglón dentro de una tarjeta con fondo, borde y sombra es una banda
   * vacía de parte a parte. Es lo mismo que ya se quitó en el cobro en mano de
   * Cuotas y en «mis datos» del área del hermano.
   */
  const bloque = css.slice(css.indexOf('.guia--plegada {'), css.indexOf('.guia__franja {'))
  caso('el bloque de la guía plegada sigue ahí (si no, esto no vigila nada)', true, bloque.length > 80)
  caso('plegada no lleva tarjeta', true, /background: none/.test(bloque) && /box-shadow: none/.test(bloque))
  caso('plegada es un filete arriba y otro abajo', true,
    /border-top: 1px solid var\(--line\)/.test(bloque) && /border-bottom: 1px solid var\(--line\)/.test(bloque))
  /*
   * Y EL RELLENO SIGUE A CERO TAMBIÉN POR DEBAJO DE 760 px. Este es el
   * tropiezo 1: sin esta línea, `.guia` de la media query le devuelve los
   * 34 px y nadie se entera leyendo `.guia--plegada`.
   */
  caso('y sigue sin relleno por debajo de 640 px, donde .guia se lo devolvía',
    true, /@media \(max-width: 640px\) \{\s*\n\s*\.guia \{ padding: [^}]*\}[\s\S]{0,600}\.guia--plegada \{ padding: 0; \}/.test(css))

  /*
   * --- LA BARRA, DENTRO DE LA FRANJA ---
   *
   * Fuera iba a sangre y de 4 px: cuatro píxeles de oro de punta a punta de la
   * pantalla gritan más que el dato que acompañan. Dentro se lee como la de la
   * web pública, que era lo pedido.
   */
  const franja = guia.slice(guia.indexOf('guia--plegada'), guia.indexOf('</section>', guia.indexOf('guia--plegada')))
  caso('la franja plegada sigue ahí', true, franja.length > 200)
  caso('la barra va DENTRO de la franja, no a sangre', true,
    franja.indexOf('guia__franja') < franja.indexOf('{barra}'))

  /*
   * --- EL BOTÓN ES PEQUEÑO DE VERDAD ---
   *
   * `btn-sm` dentro de una franja sigue siendo el botón grande de la página:
   * 36 px de alto. Aquí 28, que es el alto de un renglón de franja.
   */
  caso('el botón de la franja mide 28 px, no los 36 de btn-sm', true,
    /\.guia__franja \.btn-primary \{[\s\S]{0,160}min-height: 28px/.test(css))
  caso('y su letra es menor que la de un botón normal', true,
    /\.guia__franja \.btn-primary \{[\s\S]{0,160}font-size: 0\.82rem/.test(css))

  /*
   * --- EL ORDEN EN QUE SE LEE ---
   *
   * Tropiezo 2: sin `order` propio, los enlaces salen antes que el título.
   */
  caso('los dos enlaces van al final de la franja, no al principio', true,
    /\.guia__franja \.guia__acciones \{[^}]*order: 4/.test(css))
  caso('la cuenta va la primera', true, /\.guia__cuenta \{[^}]*order: 1/.test(css))

  /*
   * --- EL MÓVIL ---
   *
   * Tropiezo 3. Se cae la barra —que no dice nada que no esté escrito al lado
   * con todas sus letras— y los dos enlaces se acortan. Las dos cosas son para
   * que la franja quepa en DOS renglones y no en tres.
   */
  const movil = css.slice(css.indexOf('LA FRANJA DE PRIMEROS PASOS, EN MÓVIL'))
  caso('el bloque de móvil de la franja sigue ahí', true, movil.length > 200)
  caso('en el móvil la barra se cae', true, /\.guia--plegada \.guia__barra \{ display: none; \}/.test(movil))
  caso('y «Lo siguiente:» también, que el nombre en negrita ya lo dice',
    true, /\.guia__siguiente-eti \{ display: none; \}/.test(movil))
  /*
   * LAS DOS ETIQUETAS. Lo que NO se podía hacer era quitar «Seguir luego» en
   * el móvil: es la única forma de apartar esto hasta mañana, y quitarla justo
   * donde más estorba la banda sería al revés de lo pedido. Así que se acorta
   * lo que se ve y la frase entera va en el `aria-label`.
   */
  caso('los enlaces tienen etiqueta larga y corta', true,
    /guia__eti-larga/.test(guia) && /guia__eti-corta/.test(guia))
  caso('nunca se ven las dos a la vez', true,
    /\.guia__eti-corta \{ display: none; \}/.test(css) &&
    /@media \(max-width: 560px\) \{[\s\S]{0,200}\.guia__eti-larga \{ display: none; \}/.test(css))
  caso('y quien usa lector de pantalla sigue oyendo la frase entera', true,
    /aria-label="Seguir luego: apartar esto hasta mañana"/.test(guia))
  caso('«Seguir luego» NO se ha quitado en el móvil', false,
    /@media[\s\S]{0,600}\.guia__acciones .*:last-child \{ display: none/.test(css))

  /*
   * --- LA BARRA DEL % DE LA WEB: UNA LÍNEA ---
   *
   * Con `overflow-wrap: anywhere` el texto se partía en tres renglones y la
   * franja medía 107 px en un móvil de 390 —más que las dos filas de cifras de
   * debajo—. Lo que no cabe se lee abriendo, que para eso es un botón.
   */
  const prog = css.slice(css.indexOf('.cms-progreso__texto {'), css.indexOf('.cms-progreso__flecha'))
  caso('el texto del % sigue teniendo su regla', true, prog.length > 60)
  caso('el texto del % no se parte en renglones', true, /white-space: nowrap/.test(prog))
  caso('y lo que no cabe se recorta con puntos suspensivos', true, /text-overflow: ellipsis/.test(prog))
  caso('ya no parte las palabras por cualquier sitio', false, /overflow-wrap: anywhere/.test(prog))
  caso('la franja del % se aprieta a 0,45 rem', true,
    /\.cms-progreso \{[\s\S]{0,200}padding: 0\.45rem 0\.9rem/.test(css))

  /*
   * --- Y LAS DOS SE LEEN IGUAL ---
   *
   * Que era la mitad de lo pedido: «igual que el de inicio». Las dos barras
   * miden lo mismo de alto y arrancan del mismo ancho.
   */
  caso('las dos barras miden 6 px de alto', true,
    /\.guia--plegada \.guia__barra \{[\s\S]{0,120}height: 6px/.test(css) &&
    /\.cms-progreso__barra \{[\s\S]{0,120}height: 6px/.test(css))
  caso('y las dos arrancan de 7 rem', true,
    /\.guia--plegada \.guia__barra \{[\s\S]{0,160}flex: 0 1 7rem/.test(css) &&
    /\.cms-progreso__barra \{[\s\S]{0,120}flex: 0 1 7rem/.test(css))
}

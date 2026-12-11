/**
 * LOS TRES PANELES QUE FALTABAN: CAMPAÑAS, EVENTOS Y TIENDA.
 *
 * ============================================================================
 * NO ERAN EL MISMO PROBLEMA, Y ESO ES LO PRIMERO
 * ============================================================================
 *
 * Al mirarlos uno por uno resultó que de «panel lateral» solo uno era una
 * FICHA:
 *
 *   · CAMPAÑAS no tiene ninguna. Sus tres cajones son FORMULARIOS —nueva
 *     campaña, aportación, nuevo proyecto— y el detalle de la campaña es la
 *     tarjeta de la propia pantalla.
 *   · TIENDA tampoco: el cajón del artículo es el formulario con el que se
 *     vende, y ya tenía su pie bien puesto.
 *   · EVENTOS sí: la ficha del acto.
 *
 * Así que esta prueba vigila tres cosas distintas, cada una con su porqué.
 */
export default async function ({ caso }) {
  const { fuente, sinComentarios } = await import('./fuentes.mjs')
  const css = sinComentarios(await fuente('src/styles/global.css'))
  const cam = sinComentarios(await fuente('src/pages/app/Campanas.tsx'))
  const eve = sinComentarios(await fuente('src/pages/app/Eventos.tsx'))

  /* ===================== 1. CAMPAÑAS: LAS ACCIONES, EN EL PIE ===================== */
  /*
   * Estaban al final del formulario, DENTRO de lo que se desliza. El de la
   * campaña tiene nueve campos y una lista larga de partidas, así que
   * «Guardar» se iba de la pantalla en cuanto se empezaba a escribir y había
   * que volver a bajar a buscarlo. El pie no se mueve, que es su gracia, y es
   * donde ya estaban en «Nuevo evento» y en la ficha del artículo.
   */
  caso('Campañas: ya no hay botones sueltos al final del formulario', false,
    /assign-box__row/.test(cam))
  caso('Campañas: los tres cajones llevan pie', 3,
    (cam.match(/footer=\{/g) ?? []).length)
  /*
   * Y EL BOTÓN SIGUE ENVIANDO. Al sacarlo del `<form>` deja de enviarlo por
   * sí solo: hace falta `form="…"` apuntando al identificador del formulario.
   * Es HTML de siempre y es lo que ya hacía `Eventos`; sin esto el panel se
   * ve igual de bien y no guarda nada, que es la peor clase de arreglo.
   */
  for (const idForm of ['campana-form', 'aportacion-form', 'proyecto-form']) {
    caso(`${idForm}: el formulario tiene su identificador`, true,
      new RegExp(`<form id="${idForm}" className="app-form"`).test(cam))
    caso(`${idForm}: y el botón del pie apunta a él`, true,
      new RegExp(`<button type="submit" form="${idForm}"`).test(cam))
  }

  /* ===================== 2. EVENTOS: LA FICHA ===================== */
  caso('Eventos: el panel abre con la cabecera de ficha', true,
    /<header className="ficha-hero">/.test(eve))
  /*
   * EL CUADRADITO LLEVA EL COLOR DE SU TIPO, no un dibujo por tipo. El tipo ya
   * se distingue por color en la pastilla y en el punto del calendario;
   * inventar cuatro dibujos —culto, cabildo, salida, caridad— sería un
   * vocabulario nuevo que no significa nada fuera de esta pantalla.
   */
  caso('Eventos: el cuadradito toma el color del tipo', true,
    /ficha-hero__avatar--tipo \$\{claseTipo\(seleccionado\.tipo\)\}/.test(eve))
  caso('y la regla le gana al fondo macizo de la pastilla', true,
    /\.ficha-hero__avatar\.ficha-hero__avatar--tipo \{/.test(css))
  /*
   * EL RÓTULO DE ARRIBA, SOLO EL TIPO. Llevaba además la fecha larga y la
   * hora, y en el panel de 440 px se partía en dos renglones de mayúsculas
   * con letra espaciada, que es de lo que peor se lee. La fecha baja a la
   * cabecera, en minúsculas.
   */
  caso('Eventos: el rótulo de arriba es solo el tipo', true,
    /subtitle=\{seleccionado\?\.tipo\}/.test(eve))
  /*
   * BORRAR, EN EL PIE. Estaba al fondo del cuerpo, centrado, detrás de la
   * lista de tareas: lo único que no se desliza de un panel es el pie, y ahí
   * no había nada.
   */
  caso('Eventos: borrar va en el pie y no suelto en el cuerpo', true,
    /footer=\{seleccionado && \(\n\s*<button type="button" className="ticket-cancel"/.test(eve))
  /* NI UN EMOJI, como en Papeletas: lo dibuja el sistema operativo, cada
     persona ve uno distinto y no hereda el color del texto. */
  caso('Eventos: no quedan emojis', '',
    [...eve.matchAll(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu)].map((m) => m[0]).join(' '))
  caso('y el lugar lleva su chincheta dibujada', true, /<IconoLugar \/> \{seleccionado\.lugar\}/.test(eve))

  /* ===================== 3. EVENTOS: EL HUECO DE LA PANTALLA ===================== */
  /*
   * Los tres paneles de la rejilla se colocaban solos, y eso traía dos
   * problemas medidos:
   *   · «Próximos eventos» colgaba DEBAJO de la rejilla entera, que es tan
   *     alta como la columna de tareas —el triple que el calendario—: el
   *     calendario acababa a los 930 px y lo siguiente empezaba a los 1.660.
   *   · «Mis tareas» solo sale cuando a uno le toca algo, así que con ella
   *     puesta los paneles se recolocaban y la pantalla cambiaba de forma
   *     según quién la mirara.
   */
  caso('Eventos: la rejilla tiene dos columnas explícitas', 2,
    (eve.match(/<div className="eventos-layout__col">/g) ?? []).length)
  /* Y EN LA DEL CALENDARIO, no en la de las tareas: se comprueba que entre
     la apertura de la primera columna y la apertura de la segunda caen las
     dos cosas, el calendario y los próximos eventos. */
  const columnas = eve.split('<div className="eventos-layout__col">')
  /* Se busca por lo que de verdad se pinta —`<CalendarioMes`, el `<h2>`— y no
     por los rótulos de los comentarios: `sinComentarios()` se los lleva, y
     una prueba que busca un comentario pasa a vigilar la decoración. */
  caso('y los próximos eventos van en la del calendario', true,
    /<CalendarioMes/.test(columnas[1] ?? '') && /<h2>Próximos eventos<\/h2>/.test(columnas[1] ?? ''))
  caso('y las tareas, en la otra', true,
    /<h2>Tareas pendientes<\/h2>/.test(columnas[2] ?? ''))
  caso('con su CSS', true,
    /\.eventos-layout__col \{ display: flex; flex-direction: column; gap: 1\.2rem; min-width: 0; \}/.test(css))

  /* ===================== 4. TIENDA: LAS DOS COLUMNAS DEL FORMULARIO ===================== */
  /*
   * Cada `.form-row` es una columna de rótulo, campo y ayuda. Una al lado de
   * otra, si el rótulo de la izquierda cabe en una línea y el de la derecha
   * en dos, el campo de la derecha baja — y los dos campos, que es lo que se
   * mira, quedan a alturas distintas.
   *
   * Medido en la ficha del artículo: «IVA (%)» ocupa una línea y «Avisar
   * cuando queden menos de» ocupa dos, así que una caja salía cincuenta
   * píxeles por debajo de la otra.
   *
   * Y VA DENTRO DE UN `@supports` A PROPÓSITO: donde no haya `subgrid` la
   * regla entera se ignora y queda exactamente lo de antes. Con alturas
   * mínimas a mano se habrían estirado todos los formularios de la
   * aplicación para arreglar uno.
   */
  caso('las dos columnas del formulario se cuadran por bandas', true,
    /@supports \(grid-template-rows: subgrid\) \{[\s\S]{0,320}grid-template-rows: subgrid;/.test(css))
  caso('y abarcan las tres bandas: rótulo, campo y ayuda', true,
    /grid-template-rows: subgrid;\n\s*grid-row: span 3;/.test(css))
  caso('sin tocar la rejilla de siempre', true,
    /\.form-grid-2 \{ display: grid; grid-template-columns: 1fr 1fr; gap: 1\.1rem; \}/.test(css))
}

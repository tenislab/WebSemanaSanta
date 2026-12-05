/**
 * QUE UN CONTROL NUEVO NAZCA VESTIDO.
 *
 * ============================================================================
 * EL FALLO, Y POR QUÉ NO ERA UN DESPISTE SUELTO
 * ============================================================================
 *
 * En la tabla de Personal, la casilla del cargo era EL DESPLEGABLE DE FÁBRICA
 * DEL NAVEGADOR: borde negro fino, flecha del sistema, esquinas cuadradas — al
 * lado de una tabla que no tiene ni un borde negro.
 *
 * No era ese desplegable. Era que NO EXISTÍA UNA REGLA BASE para `select`: el
 * estilo se ponía por contextos (`.form-row select`, `.assign-box select`,
 * `.banner-inline select`, `.masiva select`…), y eso funciona mientras todos
 * los controles vivan en uno de esos contextos. El día que aparece uno en un
 * sitio nuevo —una celda de tabla, por ejemplo— nace sin vestir.
 *
 * Y no canta lo bastante como para que nadie lo reporte: canta lo justo para
 * que la pantalla parezca descuidada sin que se sepa por qué.
 *
 * Es el mismo patrón que ya costó caro dos veces aquí: algo que se resuelve
 * caso por caso acaba teniendo un caso que nadie resolvió.
 */
export default async function ({ caso }) {
  const { readFile } = await import('node:fs/promises')
  const css = await readFile('src/styles/global.css', 'utf8')

  // --- HAY SUELO, Y NO SOLO CONTEXTOS ---
  caso('los controles tienen una regla base', true,
    /\nselect,\n\s*textarea \{/.test(css) || /input:not\(\[type='checkbox'\]\)[\s\S]{0,200}?select,\n\s*textarea \{/.test(css))
  caso('y heredan la letra', true, /input, select, textarea, button \{[\s\S]{0,200}?font: inherit;/.test(css))

  const base = (css.match(/select,\n\s*textarea \{([\s\S]*?)\n\}/) ?? ['', ''])[1]
  caso('con el borde de la casa', true, /border: 1px solid var\(--line-strong\)/.test(base))
  caso('el radio de la casa', true, /border-radius: var\(--radius-sm\)/.test(base))
  caso('y el color del texto de la casa', true, /color: var\(--text\)/.test(base))
  /*
   * `min-width: 0` NO es adorno: un `<select>` mide lo que mide su opción más
   * larga, y sin esto se sale de su celda en cuanto alguien escribe un cargo
   * con nombre largo. Ya pasó una vez, con «Sin descuento» en la tienda.
   */
  caso('y no se sale de su hueco', true, /min-width: 0/.test(base))

  /*
   * --- Y NO SE TOCA EL FONDO. ESTA ES LA LECCIÓN CARA DE TODO EL FICHERO ---
   *
   * La primera versión ponía `appearance: none` y dibujaba su propio chevron
   * como imagen de fondo. Se veía perfecto en la tabla de Personal —que es
   * donde se probó— y ROMPÍA los desplegables del resto de la aplicación:
   * salían con el chevron REPETIDO en zigzag por todo el ancho, encima del
   * texto. Llegó reportado con una captura, desde producción.
   *
   * El porqué: las reglas de contexto (`.form-row select`, `.assign-box
   * select`…) redefinen el fondo con la FORMA CORTA, y una forma corta
   * reescribe TODAS sus propiedades — devolvía `background-repeat` a `repeat` y
   * `background-size` a `auto`, y el navegador se quedaba con la imagen de la
   * regla base y la tileaba.
   *
   * Y LO PEOR NO FUE EL FALLO, FUE QUE LAS PRUEBAS DABAN VERDE. Comprobaban
   * que el `appearance: none` estuviera escrito y que hubiera una flecha por
   * tema: todo eso era cierto y la pantalla estaba rota igual. Una prueba que
   * comprueba que una línea existe no comprueba lo que esa línea le hace al
   * resto de la hoja.
   *
   * Así que ahora se comprueba lo contrario: que el suelo NO entre en el fondo.
   * Es la regla que impide que vuelva a pasar, y no depende de acordarse de
   * mirar cinco contextos — que además serían seis en cuanto alguien escriba
   * el siguiente.
   */
  const bloqueSelect = (css.match(/\nselect \{([\s\S]*?)\n\}/) ?? ['', ''])[1]
  caso('el suelo no toca el fondo de los desplegables', [],
    Object.keys({ 'background-image': 1, 'background-repeat': 1, 'background-size': 1, 'background-position': 1 })
      .filter((prop) => new RegExp(`^\\s*${prop}:`, 'm').test(bloqueSelect)))
  caso('ni le quita la apariencia del sistema', false, /appearance/.test(bloqueSelect))
  /*
   * EL COLOR DE FONDO SÍ, LA IMAGEN NO. La diferencia es toda la lección: un
   * `background: var(--bg)` en el suelo es inofensivo —cualquier contexto lo
   * pisa entero y no queda nada colgando—, pero una IMAGEN puesta en el suelo
   * sobrevive a que el contexto reescriba el `repeat` y el `size`, y eso es lo
   * que tileaba el chevron por todo el ancho.
   */
  caso('el suelo pone color de fondo, que hace falta', true, /background: var\(--bg\)/.test(base))
  caso('pero ninguna imagen', false, /background-image/.test(base))

  // --- EL FOCO SE VE ---
  /*
   * Se quita el anillo del sistema, así que hay que poner otro: sin él, quien
   * navega con el teclado no sabe dónde está. Y es el MISMO que usan los
   * formularios del panel, para que no haya dos focos distintos.
   */
  caso('el foco se ve', true, /select:focus-visible,[\s\S]{0,120}?box-shadow: 0 0 0 3px var\(--ring\)/.test(css))
  caso('con el color de la casa', true, /select:focus-visible,[\s\S]{0,120}?border-color: var\(--gold\)/.test(css))
  // Y un control apagado lo parece, o se pulsa y no pasa nada.
  caso('un control apagado lo parece', true,
    /input:disabled, select:disabled, textarea:disabled \{[\s\S]{0,120}?cursor: not-allowed/.test(css))

  /*
   * --- Y ESTO NO PISA LO QUE YA HABÍA ---
   *
   * La regla base va con selector de ELEMENTO (especificidad 0,0,1), así que
   * cualquier regla con clase manda encima. Si se escribiera como `.app select`
   * o con `!important`, reventaría los estilos afinados de media aplicación —y
   * lo haría en sitios que nadie va a volver a mirar.
   */
  const conImportante = [...css.matchAll(/^(select|input|textarea)[^{]*\{([^}]*)\}/gm)]
    .filter((m) => /!important/.test(m[2]))
    .map((m) => m[1])
  caso('la regla base no usa !important', [], conImportante)
  // Y las de contexto siguen ahí: esto añade suelo, no sustituye nada.
  caso('las reglas de contexto siguen existiendo', true,
    /\.form-row input, \.form-row select, \.form-row textarea \{/.test(css))

  /*
   * --- NO SE TOCAN LAS CASILLAS NI LOS RADIOS ---
   *
   * Un `padding` y un `border-radius` puestos a un `checkbox` lo convierten en
   * un cuadrado gris sin marca visible. Se excluyen por su tipo, uno a uno, y
   * por eso el selector es tan largo.
   */
  caso('las casillas quedan fuera', true, /input:not\(\[type='checkbox'\]\)/.test(css))
  caso('los radios también', true, /:not\(\[type='radio'\]\)/.test(css))
  // Y el selector de color y el deslizador, que con borde y padding se rompen.
  caso('y el selector de color', true, /:not\(\[type='color'\]\)/.test(css))
  caso('y el deslizador', true, /:not\(\[type='range'\]\)/.test(css))


  /*
   * ==========================================================================
   * Y DOS COSAS QUE SOLO SE VIERON LEVANTANDO LA APLICACIÓN
   * ==========================================================================
   *
   * Las dos llevaban puestas desde siempre y ninguna prueba las tocaba, porque
   * no son un error: son cosas que se ven mal. Aparecieron al arrancar la
   * aplicación de verdad y mirar las pantallas, que es lo que no se había hecho
   * hasta ahora.
   */
  const shell = await readFile('src/components/AppShell.tsx', 'utf8')

  /*
   * 1. LA MARCA DE LA BARRA DE ARRIBA, Y DE QUÉ HERMANDAD ES ESTO.
   *
   * Esto vigilaba lo contrario, y era correcto en su día: la marca de arriba
   * salía SIEMPRE y en escritorio quedaba huérfana —un nazareno de 26 píxeles
   * solo en una barra ancha— porque la marca de verdad estaba justo encima, en
   * la cabecera de la barra lateral. Así que se escondía en escritorio.
   *
   * La barra lateral ya no existe: la navegación se fue abajo. Con ella se fue
   * el ÚNICO sitio donde ponía de qué hermandad era este panel, y la esquina
   * se quedó vacía. Para quien lleva dos hermandades, ese es justo el dato que
   * hace falta antes de tocar nada.
   *
   * Ahora se vigila que esté y que diga la casa, que es lo que importa de los
   * dos lados del cambio.
   */
  /*
   * 0. EL PANEL TIENE QUE TENER UN ANCHO MÁXIMO.
   *
   * Esto no se vio hasta mirarlo en un monitor de verdad. Mientras hubo barra
   * lateral, sus 260 px dejaban el contenido en unos 1180 POR CASUALIDAD, que
   * es justo el ancho de diseño. Al irse la barra abajo, `.app-content` se
   * quedó sin nada que lo limitara y pasó a ocupar la pantalla entera: en 1920,
   * cuatro cifras repartidas por 1920 px.
   *
   * Y el síntoma no era «se ve ancho». Era «está todo muy grande y no sé dónde
   * mirar», que suena a problema de tamaños de letra y no lo era: sin un ancho
   * de referencia, ninguna pieza guarda proporción con ninguna otra.
   *
   * Por eso se vigila aquí y no en la prueba de móvil: el fallo SOLO aparece en
   * pantalla ancha, que es donde nadie mira cuando desarrolla en un portátil.
   */
  caso('el contenido del panel tiene ancho máximo', true,
    /\.app-content \{[^}]*max-width:/.test(css))
  caso('y va centrado, no pegado a la izquierda', true,
    /\.app-content \{[^}]*margin-inline: auto/.test(css))

  /*
   * 0 bis. LA BARRA DE ARRIBA NO SE QUEDA PEGADA.
   *
   * Estaba `sticky`, y eso le robaba una franja a todas las pantallas todo el
   * rato: tapa contenido al bajar y no da nada a cambio, porque la navegación
   * ya no vive ahí — vive abajo, en `.barra`, que sí se queda. Dos barras fijas
   * son dos mordiscos a la pantalla.
   *
   * Se vigila que no vuelva, no que se vaya: lo segundo solo lo puede decir un
   * navegador de verdad (`sticky` depende de los antepasados), y eso lo mide
   * `scripts/caza/ver-la-barra.mjs` bajando la página en el censo.
   */
  caso('la barra de arriba no se queda pegada', false,
    /\.app-topbar \{[^}]*position: sticky/.test(css))

  /*
   * 0 ter. LA BARRA DE ABAJO SE APAGA SOLA, Y VUELVE CON EL TECLADO.
   *
   * Flota sobre el contenido, así que siempre tapa algo. Dormida baja la
   * opacidad y QUITA EL DESENFOQUE, que es la mitad que importa: con el
   * desenfoque puesto, bajar la opacidad deja una mancha borrosa donde había
   * texto, que es peor que taparlo.
   *
   * Y `:focus-within` no es un adorno. Sin él, quien llega con el tabulador se
   * encuentra la navegación desvaída y sin forma de devolverla, porque no está
   * moviendo ningún ratón.
   */
  const barraCss = (css.match(/\.barra\.esta-dormida \{[^}]*\}/) ?? [''])[0]
  caso('dormida pierde el desenfoque, no solo opacidad', true,
    /backdrop-filter: none/.test(barraCss))
  caso('y el teclado la devuelve entera', true,
    /\.barra\.esta-dormida:focus-within/.test(css))
  const barraTsx = await readFile('src/components/BarraInferior.tsx', 'utf8')
  caso('no se duerme con un grupo desplegado', true,
    /useSeDuermeSola\(abierto !== null\)/.test(barraTsx))
  caso('y se despierta con el teclado, no solo con el ratón', true,
    /'keydown'/.test(barraTsx))

  caso('la barra de arriba lleva la marca', true, /app-topbar__marca/.test(shell))
  caso('y dice de qué hermandad es el panel', true,
    /app-topbar__casa[\s\S]{0,120}\{hermandad\}/.test(shell))
  caso('y ya no se esconde en escritorio', false,
    /\.app-topbar__marca \{ display: none; \}/.test(css))
  /* En móvil solo el dibujo: el nombre se come la fila del buscador. */
  caso('en móvil se queda solo el dibujo', true,
    /@media \(max-width: 560px\) \{ \.app-topbar__casa \{ display: none; \} \}/.test(css))

  /*
   * 2. LAS ETIQUETAS DE ESTADO SE PARTÍAN EN DOS LÍNEAS.
   *
   * «Sin cuota emitida» cabía justo, y en la columna del censo se partía: esa
   * fila quedaba más alta que las demás. Con cincuenta filas seguidas, unas
   * altas y otras no, la tabla se lee escalonada sin que se sepa por qué.
   */
  const pill = (css.match(/\n\.pill \{([\s\S]*?)\n\}/) ?? ['', ''])[1]
  caso('una etiqueta de estado no se parte en dos líneas', true, /white-space: nowrap/.test(pill))
  // Y su punto de color no se encoge hasta volverse una raya.
  caso('y su punto no se encoge', true, /\.pill::before \{ flex: none; \}/.test(css))
}

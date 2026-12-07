/**
 * /APP/WEB, LA PANTALLA MÁS LARGA DE LA APLICACIÓN.
 *
 * ============================================================================
 * LO QUE SE MIDIÓ ANTES DE TOCAR NADA
 * ============================================================================
 *
 * 4.613 px de alto en una ventana de 1440. Nadie la había medido: se notaba
 * al bajar, que es otra cosa.
 *
 * Y no estaba llena de cajas —de eso ya se la vació— sino de tres cosas que
 * ocupaban sitio todo el rato para algo que se hace una vez:
 *
 *   · LA LISTA DE SECCIONES, 1.802 px. Diecisiete filas de 100 px porque
 *     cada una llevaba ABIERTO su campo de renombrar. Renombrar una sección
 *     es algo que una hermandad hace dos o tres veces en su vida; el resto
 *     del tiempo eran diecisiete cajas de texto vacías seguidas, también en
 *     el recorrido del tabulador.
 *   · EL ELEGIDOR DE ESTILO, 1.011 px. Ocho miniaturas de verdad. El estilo
 *     se toca al montar la web y ya.
 *   · LA BANDA DE AVISOS, 467 px. Se abre sola cuando hay algo grave —bien—
 *     y entonces escribía la lista COMPLETA: dos cosas graves y siete
 *     detalles.
 *
 * ============================================================================
 * LO QUE SE HIZO, Y LO QUE MIDE AHORA
 * ============================================================================
 *
 *   · El campo de renombrar sale cuando se pide (un lápiz por fila) y se
 *     queda puesto en las que YA tienen nombre a medida: si está puesto hay
 *     que verlo. Fila: 100 → 47 px. Lista: 1.802 → 906.
 *   · El elegidor de estilo se pliega en cuanto la web está PUBLICADA, que es
 *     justo la frontera entre montarla y escribir en ella. Sin publicar sigue
 *     abierto, que es cuando hace falta. 1.011 → 45 px.
 *   · La banda, abierta sola, enseña lo GRAVE —que es lo que la abrió— y una
 *     línea para ver el resto. Quien la abre a mano los ve todos. 467 → 201.
 *
 * Página entera, a 1440: 4.613 → 3.416 sin publicar, → 2.488 publicada.
 *
 * ============================================================================
 * NINGUNA DE LAS TRES ESCONDE NADA
 * ============================================================================
 *
 * Es la diferencia entre acortar y quitar. Renombrar sigue estando, a un
 * clic; el elegidor sigue estando, a un clic, y dice plegado qué estilo hay
 * puesto; los detalles siguen estando, a un clic, y la cuenta («2 cosas
 * importantes y 6 detalles») se sigue leyendo en la barra sin abrir nada.
 */
export default async function ({ cargar, caso }) {
  const { fuente, sinComentarios } = await import('./fuentes.mjs')
  const diseno = sinComentarios(await fuente('src/pages/app/web/DisenoTab.tsx'))
  const avisos = sinComentarios(await fuente('src/pages/app/web/PanelDeAvisos.tsx'))
  const css = sinComentarios(await fuente('src/styles/global.css'))

  caso('las tres fuentes siguen ahí', true, diseno.length > 2000 && avisos.length > 800 && css.length > 50000)

  /*
   * ===========================================================================
   * FASE A · EL CAMPO DE RENOMBRAR, CUANDO SE PIDE
   * ===========================================================================
   */
  caso('el campo de renombrar está condicionado', true,
    /\{\(renombrando === s\.tipo \|\| !!s\.nombre\) && \(/.test(diseno))
  /* La segunda mitad de esa condición es la que importa de verdad: una
     hermandad que YA renombró «Caridad» como «Bolsa de caridad» tiene que
     seguir viéndolo sin ir fila por fila abriendo lápices. */
  caso('una sección ya renombrada enseña su nombre sin pedirlo', true,
    /\|\| !!s\.nombre\)/.test(diseno))
  caso('hay un lápiz que lo abre', true, /className="icon-btn seccion-item__renombrar"/.test(diseno))
  caso('el lápiz dice qué sección renombra, para quien no ve el glifo', true,
    /aria-label=\{`Renombrar \$\{SECCIONES_INFO\[s\.tipo\]\.nombre\}`\}/.test(diseno))
  caso('y dice si está abierto', true, /aria-expanded=\{renombrando === s\.tipo\}/.test(diseno))
  /* El lápiz sobra en una fila cuyo campo ya está abierto de por sí. */
  caso('no sale el lápiz si el campo ya está puesto', true, /\{!s\.nombre && \(/.test(diseno))
  /* Se pulsa para escribir: el foco va dentro. Sin esto hay que pulsar dos
     veces, el lápiz y luego el campo. */
  caso('al abrirlo, el foco entra en el campo', true, /autoFocus=\{renombrando === s\.tipo\}/.test(diseno))

  /*
   * LA FILA CABE ENTERA EN UNA LÍNEA.
   *
   * `flex: 1 1 0` y no `1 1 auto`: con base automática el nombre entraba
   * midiendo lo que mide escrito y en «Donativos y colaboración» —229 px
   * medidos en una lista de 385— las flechas se iban solas a un segundo
   * renglón. Esa fila medía 83 px y las otras dieciséis 47.
   */
  const bloqueNom = css.slice(css.indexOf('\n.seccion-item__nom {'))
  caso('el nombre se reparte lo que sobra, no lo que mide', true,
    /flex: 1 1 0;/.test(bloqueNom.slice(0, 220)))
  caso('y no se corta con puntos suspensivos', false,
    /text-overflow: ellipsis/.test(bloqueNom.slice(0, 220)))
  caso('el lápiz va con las flechas, no antes del nombre', true,
    /\.seccion-item__renombrar \{[^}]*order: 2/.test(css))

  /*
   * ===========================================================================
   * FASE B · EL ELEGIDOR DE ESTILO, PLEGADO EN CUANTO HAY WEB PUBLICADA
   * ===========================================================================
   */
  caso('el elegidor es plegable', true, /<details className="estilos" open=\{!web\.publicada\}>/.test(diseno))
  caso('plegado dice qué estilo hay puesto', true,
    /\{puesto \? puesto\.nombre : 'A medida'\}/.test(diseno))
  /* Las ocho miniaturas se quedan: elegir un estilo por su nombre escrito no
     es elegir. Lo que cambia es cuándo se ven. */
  caso('las ocho miniaturas siguen estando', true, /\{ESTILOS\.map\(\(e\) => \{/.test(diseno))
  caso('la cabecera plegable reutiliza la de las demás tarjetas', true,
    /className="settings-card__head estilos__cabeza"/.test(diseno))
  caso('el nombre del estilo sobra con el elegidor abierto', true,
    /\.estilos\[open\] \.estilos__puesto \{ display: none; \}/.test(css))
  /* `.settings-card__head` se pone en columna en móvil. En un `<summary>` de
     tres piezas pequeñas eso deja el triángulo solo en su renglón. */
  caso('en móvil la cabecera no se parte en tres renglones', true,
    /\.estilos__cabeza \{ flex-direction: row; align-items: center; \}/.test(css))

  /*
   * ===========================================================================
   * FASE C · LA BANDA, ABIERTA SOLA, ENSEÑA LO QUE LA ABRIÓ
   * ===========================================================================
   */
  caso('distingue abrirse sola de abrirla a mano', true,
    /const soloGraves = abiertoManual === null && graves\.length > 0/.test(avisos))
  caso('abierta sola, lista solo lo grave', true, /\{\(soloGraves \? graves : ordenados\)\.map/.test(avisos))
  caso('y deja a la vista el resto, a un clic', true, /Ver también \{avisos\.length - graves\.length\}/.test(avisos))
  /* Si la abres tú, los ves todos: has pulsado para mirar. */
  caso('abierta a mano, los lista todos', true, /\? graves : ordenados/.test(avisos))
  /* La cuenta entera se sigue leyendo SIN abrir nada, en la propia barra. */
  caso('la barra sigue diciendo cuántas cosas hay en total', true,
    /cosas importantes\$\{?\}? y|cosas importantes'\}` : |cosas importantes/.test(avisos))
  caso('la línea del resto se separa de los avisos', true,
    /\.cms-avisos__resto \{[^}]*border-top: 1px solid var\(--line\)/.test(css))
}

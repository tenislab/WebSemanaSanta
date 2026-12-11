/**
 * LA WEB: PESTAÑA PROPIA EN LA BARRA, Y POR PESTAÑAS POR DENTRO.
 *
 * ============================================================================
 * LO PRIMERO: SALE DE «SECRETARÍA»
 * ============================================================================
 *
 * Estaba metida con Papeletas, Comunicados, Archivo e Informes. No es lo
 * mismo: aquellas cuatro son papeleo de puertas adentro y la web es la cara
 * que ve todo el mundo. Y se toca a menudo —un culto nuevo, una noticia, el
 * cartel—, así que esconderla a dos toques era cobrarle un peaje justo a lo
 * que más se abre de ese grupo.
 *
 * Se llama «Web» a secas: es una pestaña de una barra donde el sitio se mide
 * en píxeles, y «pública» no distingue de nada, porque no hay otra.
 *
 * ============================================================================
 * LO SEGUNDO: DOS FILAS DE PESTAÑAS, NO UN ÍNDICE
 * ============================================================================
 *
 * Por dentro era un raíl vertical de veintitrés renglones. Se leía como un
 * índice, no como las caras de una misma pantalla —que es lo que ya son
 * Tienda, Cuotas y la ficha del hermano—.
 *
 * Y AQUÍ ESTÁ LO QUE NO SE PUEDE PERDER DE VISTA: veintitrés pastillas en una
 * sola fila YA SE PROBARON en esta pantalla, y se partían en dos líneas donde
 * no se encontraba nada. Está escrito en el comentario viejo de
 * `pestanas.tsx`. Por eso van en DOS NIVELES y no en una tira: arriba los
 * tres grupos, abajo las secciones del grupo abierto. Lo más largo que sale
 * son las dieciséis de «Contenido».
 *
 * Esta prueba existe para que nadie «simplifique» esto a una fila sola dentro
 * de un año sin saber que eso ya falló.
 */
export default async function ({ cargar, caso }) {
  const { fuente, sinComentarios } = await import('./fuentes.mjs')
  const css = sinComentarios(await fuente('src/styles/global.css'))
  const web = sinComentarios(await fuente('src/pages/app/WebPublica.tsx'))
  const shell = sinComentarios(await fuente('src/components/AppShell.tsx'))

  /* ===================== LA BARRA ===================== */
  const m = await cargar('src/lib/barra.ts')
  const TODAS = ['/app', '/app/hermanos', '/app/papeletas', '/app/comunicados', '/app/archivo',
    '/app/informes', '/app/web', '/app/tesoreria', '/app/cortejo'].map((to) => ({ to, label: to }))
  const ranuras = m.ranurasDeLaBarra(TODAS)
  const sueltas = ranuras.filter((r) => r.tipo === 'sola').map((r) => r.seccion.to)
  caso('la web tiene ranura propia', true, sueltas.includes('/app/web'))
  caso('y va antes que Cortejo, que es de temporada', true,
    sueltas.indexOf('/app/web') < sueltas.indexOf('/app/cortejo'))
  const secre = ranuras.find((r) => r.tipo === 'grupo' && r.clave === 'secretaria')
  caso('y ya no cuelga de Secretaría', false, secre.secciones.some((s) => s.to === '/app/web'))
  caso('en la barra se llama «Web» a secas', true,
    /\{ to: '\/app\/web', label: 'Web', icon: ic\.web, modulo: 'web' \},/.test(shell))

  /* ===================== LAS DOS FILAS ===================== */
  caso('ya no hay raíl en la web', false, /cms-rail/.test(web))
  caso('hay una fila de grupos', true, /<div className="cms-pestanas__grupos">/.test(web))
  caso('y otra de secciones', true, /<div className="cms-pestanas__secciones">/.test(web))
  /*
   * LA DE ARRIBA PESA MÁS QUE LA DE ABAJO, y tiene que VERSE. Dos filas de
   * pastillas idénticas se leen como una sola fila partida, que es el
   * problema de antes otra vez y con más pasos.
   */
  caso('la fila de grupos se separa con una línea', true,
    /\.cms-pestanas__grupos \{[\s\S]{0,220}border-bottom: 1px solid var\(--line\);/.test(css))
  caso('y las de abajo son más pequeñas', true,
    /\.cms-pestanas__secciones \.chip \{ font-size: 0\.82rem;/.test(css))

  /*
   * PULSAR UN GRUPO ABRE SU PRIMERA SECCIÓN. Un grupo que solo cambia la fila
   * de abajo cobra dos toques por lo que debería costar uno.
   */
  caso('pulsar un grupo lleva a su primera sección', true,
    /onClick=\{\(\) => \{ setBusca\(''\); setPestana\(g\.items\[0\]\.id\) \}\}/.test(web))

  /*
   * EL GRUPO ABIERTO SE DEDUCE DE LA PESTAÑA, no se guarda aparte. Guardarlo
   * era tener dos verdades: se entra por un aviso a «Buzón de la web» y el
   * grupo seguiría marcando «Aspecto». La primera vez que discrepan, la fila
   * de arriba miente.
   */
  caso('el grupo abierto se deduce de la pestaña', true,
    /const grupoDeLaPestana = useMemo\(\n\s*\(\) => GRUPOS_PESTANAS\.find\(\(g\) => g\.items\.some\(\(it\) => it\.id === pestana\)\)/.test(web))
  caso('y no hay un estado aparte para el grupo', false, /useState.{0,30}grupoAbierto/.test(web))

  /* EL BUSCADOR SE QUEDA: con veintitrés secciones, dar con «itinerario» sin
     acordarse de que vive en «Estación de penitencia» ahorra las tres filas.
     Y mientras se busca, enseña las coincidencias VENGAN DEL GRUPO QUE
     VENGAN: buscar y que el resultado dependa de qué pestaña tenías puesta
     no es buscar. */
  caso('sigue habiendo buscador', true, /className="cms-pestanas__buscar"/.test(web))
  caso('y buscando salen las de todos los grupos', true,
    /busca\n\s*\? gruposFiltrados\.flatMap\(\(g\) => g\.items\)/.test(web))

  /* EL PUNTO DE «TODAVÍA SIN CONTENIDO» no se pierde por el camino: es media
     razón para abrir esta pantalla. */
  caso('el punto de «sin contenido» sigue estando', true,
    /vacias\.has\(it\.id\) && <span className="cms-pestanas__punto"/.test(web))

  /*
   * EN MÓVIL LA SEGUNDA FILA SE DESLIZA, no se parte. Dieciséis pastillas
   * envueltas en 390 px son seis renglones: la pantalla empieza por un índice
   * y el editor queda debajo del pliegue.
   */
  caso('en móvil la fila de secciones se desliza', true,
    /@media \(max-width: 820px\) \{\n\s*\.cms-pestanas__secciones \{\n\s*flex-wrap: nowrap; overflow-x: auto;/.test(css))

  /*
   * Y EL RAÍL SIGUE EXISTIENDO PARA AJUSTES, que no se ha tocado. Allí son
   * nueve secciones y cada una es un formulario largo, no una cara de lo
   * mismo: un índice a la izquierda es lo que se quiere. Esto saltó de
   * verdad: al quitar el raíl de la web se borró su CSS, y Ajustes se quedó
   * con los botones sin estilo.
   */
  const cfg = sinComentarios(await fuente('src/pages/app/Configuracion.tsx'))
  caso('Ajustes sigue usando el raíl', true, /className="cms-rail"/.test(cfg))
  caso('y su CSS sigue ahí', true, /\.cms-rail \{\n  position: sticky;/.test(css))
  caso('y el raíl ya no se lo come el ancho de la web', true,
    /\.cms-layout \{\n  display: grid;\n  grid-template-columns: minmax\(0, 30rem\) minmax\(0, 1fr\);/.test(css))
}

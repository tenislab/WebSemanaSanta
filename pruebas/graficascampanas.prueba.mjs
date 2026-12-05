/**
 * LAS GRÁFICAS DE CAMPAÑAS Y PROYECTOS.
 *
 * ============================================================================
 * QUÉ CONTESTA CADA UNA, Y POR QUÉ NO LO CONTESTABA YA LA PANTALLA
 * ============================================================================
 *
 *   · DENTRO DE CADA CAMPAÑA, cómo ha ido entrando el dinero mes a mes. La
 *     barra de la tarjeta dice CUÁNTO llevas; no dice si va rápida o está
 *     parada, que es lo que decide si hay que empujar. Dos campañas con la
 *     misma barra al 60 % no son lo mismo: una lleva tres meses subiendo y la
 *     otra lleva tres meses quieta.
 *   · ENTRE CAMPAÑAS, cuál va por delante. Con tres o cuatro abiertas —el
 *     paso, el reparto de Navidad, el tejado— lo que se pregunta al abrir la
 *     pantalla es en cuál hay que apretar, y eso son tres barras juntas, no
 *     tres tarjetas que hay que ir sumando de cabeza.
 *   · ENTRE PROYECTOS, cuál va más retrasado. Las tarjetas los enseñan uno a
 *     uno; cuál se ha quedado atrás no se ve en ninguna.
 *
 * ============================================================================
 * EL FALLO QUE SE VIO MIRANDO LA PANTALLA, NO EL CÓDIGO
 * ============================================================================
 *
 * `BarrasHorizontales` calcula el techo con el mayor valor de la lista, que es
 * lo correcto para comparar euros: la campaña que más lleva ocupa toda la fila
 * y las demás se miden contra ella.
 *
 * Con PORCENTAJES eso miente. Los dos proyectos iban al 50 % y los dos salían
 * con la barra LLENA de punta a punta —el mayor era 50, así que 50 de 50 es el
 * 100 % del ancho—. Y una barra llena se lee como «terminado». Medido después
 * del arreglo: el 50 % ocupa el 50 % del carril.
 */
export default async function ({ cargar, caso }) {
  const { fuente, sinComentarios } = await import('./fuentes.mjs')
  const campanas = sinComentarios(await fuente('src/pages/app/Campanas.tsx'))
  const graficas = sinComentarios(await fuente('src/components/Graficas.tsx'))
  const css = await fuente('src/styles/global.css')

  caso('la pantalla de campañas sigue siendo esta (si no, esto no vigila nada)',
    true, /TarjetaCampana/.test(campanas) && /TarjetaProyecto/.test(campanas))

  /* --- LAS TRES GRÁFICAS --- */
  caso('cada campaña enseña cómo ha ido entrando el dinero', true,
    /<ColumnasPorMes/.test(campanas) && /porMesesDeLaCampana/.test(campanas))
  caso('hay una comparativa entre campañas', true, /titulo="Lo recogido en cada campaña"/.test(campanas))
  caso('y otra del avance de los proyectos', true, /titulo="Cómo va cada proyecto"/.test(campanas))
  caso('todas salen del juego de gráficas de la casa', true,
    /from '\.\.\/\.\.\/components\/Graficas'/.test(campanas))

  /*
   * --- EL TECHO DE UN PORCENTAJE ES 100 ---
   *
   * El guardia que importa de este fichero.
   */
  caso('la gráfica admite que le fijen el techo', true, /techoFijo\?: number/.test(graficas))
  caso('y lo usa en vez de calcularlo', true,
    /const techo = techoFijo \?\? techoRedondo\(/.test(graficas))
  caso('el avance de los proyectos va sobre 100, no sobre el mayor',
    true, /techoFijo=\{100\}/.test(campanas))
  /*
   * Y la de euros NO lo fija: ahí comparar contra la mayor es lo correcto.
   * Si alguien le pone techo a la comparativa de campañas, la campaña que más
   * lleva deja de ocupar la fila entera y las demás se encogen contra un
   * número inventado.
   */
  caso('pero la comparativa de euros sigue midiéndose contra la mayor', false,
    /titulo="Lo recogido en cada campaña"[\s\S]{0,300}techoFijo/.test(campanas))

  /*
   * --- LAS GRÁFICAS NO APARECEN CUANDO NO COMPARAN NADA ---
   *
   * Con una sola campaña la comparativa sobra: la tarjeta ya lo dice todo. Y
   * cuatro barras a cero el día que se abren las campañas no comparan nada.
   */
  caso('la comparativa solo sale a partir de dos campañas', true,
    /comparativa\.length > 1 &&/.test(campanas))
  caso('y solo cuenta las que llevan algo recogido', true,
    /\.filter\(\(f\) => f\.valor > 0\)/.test(campanas))
  caso('el avance, a partir de dos proyectos', true, /avanceProyectos\.length > 1 &&/.test(campanas))
  /*
   * Un proyecto sin ni una tarea apuntada se queda fuera: una barra al 0 % de
   * cero tareas dice «va retrasado», y lo que pasa es que todavía no se ha
   * escrito qué hay que hacer.
   */
  caso('un proyecto sin tareas no sale como retrasado', true, /\.filter\(\(f\) => f\.total > 0\)/.test(campanas))
  /*
   * Y la evolución necesita MÁS DE UN MES: una sola columna no es una
   * evolución, es el mismo número que ya está arriba en grande.
   */
  caso('la evolución necesita más de un mes', true, /porMeses\.etiquetas\.length > 1 &&/.test(campanas))

  /*
   * --- EL ORDEN DE LOS PROYECTOS NO SE TOCA ---
   *
   * `ordenDeProyectos` pone delante lo que corre prisa. Reordenar la gráfica
   * por avance movería de sitio lo urgente.
   */
  caso('la gráfica respeta el orden de los proyectos', true, /ordenados\s*\n?\s*\.map\(\(p\) =>/.test(campanas))
  caso('y no los reordena por avance', false, /avanceProyectos[\s\S]{0,300}\.sort\(/.test(campanas))

  /*
   * --- LA EVOLUCIÓN VA PLEGADA ---
   *
   * Es el segundo dato, no el primero: quien abre la pantalla mira la barra.
   * Misma mecánica que «Mis datos y mi cuenta» y que «Ver el mes completo».
   */
  caso('la evolución es un plegable', true, /<details className="campana__evolucion">/.test(campanas))
  caso('que se pulsa con el pulgar (44 px)', true,
    /\.campana__evolucion > summary \{[\s\S]{0,240}min-height: 44px/.test(css))
  caso('sin tarjeta dentro de tarjeta', true,
    /\.campana__evolucion \.grafica \{[\s\S]{0,140}border: 0; background: none/.test(css))
  caso('y la flecha respeta a quien ha pedido menos movimiento', true,
    /@media \(prefers-reduced-motion: reduce\) \{ \.campana__evolucion > summary::after \{ transition: none/.test(css))
}

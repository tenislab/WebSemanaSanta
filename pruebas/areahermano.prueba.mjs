/**
 * EL ÁREA DEL HERMANO: LO QUE VIENE A HACER, PRIMERO.
 *
 * ============================================================================
 * QUÉ SE ARREGLÓ, Y POR QUÉ NO ERA SOLO ESTÉTICA
 * ============================================================================
 *
 * Medido en el navegador, con el hermano de muestra dentro: quince tarjetas
 * apiladas, 6.260 px de alto en escritorio y 8.830 px en un móvil de 390 px.
 * Y lo que el hermano entra a hacer —ver su papeleta de sitio, pagarla, saber
 * qué debe— estaba en las posiciones 5, 6 y 9, a unos 4.000 px de scroll.
 * Por delante iba, entre otras cosas, LA REJILLA COMPLETA DE UN MES: 546 px
 * de calendario que en un mes flojo —agosto, diciembre— no enseña ni un acto.
 *
 * Tres cambios, los tres medidos:
 *
 *   1. La papeleta y el tramo suben del medio al principio.
 *   2. Las cinco secciones de «mis datos» —foto, contacto, SEPA, contraseña,
 *      RGPD— se plegaron en un renglón.
 *   3. El calendario enseña los próximos actos; el mes entero, a un toque.
 *
 * Resultado medido: 4.811 px en escritorio y 6.786 px en móvil, con la
 * papeleta a 1.196 px en vez de a 4.000.
 *
 * ============================================================================
 * POR QUÉ ESTOS GUARDIAS, Y NO UNA FOTO
 * ============================================================================
 *
 * Porque lo que se rompe de esto no se ve en una captura: se rompe el día que
 * alguien añade una sección nueva «al principio, que es lo importante» y
 * vuelve a empujar la papeleta hacia abajo, o el día que alguien saca el
 * calendario del plegable «para que se vea mejor». Lo que se vigila es el
 * ORDEN y el PLEGADO, que es lo que se midió.
 */
export default async function ({ cargar, caso }) {
  const { fuente, sinComentarios } = await import('./fuentes.mjs')
  /*
   * LA FUENTE DEL FICHERO SOLO, NO LA PANTALLA PEGADA.
   *
   * Aquí se comprueba ORDEN, y el orden solo tiene sentido dentro del fichero
   * que lleva el JSX. Si algún día la pantalla se parte y estos bloques se van
   * a otro fichero, el primer `caso` de abajo se pone ROJO y avisa — en vez de
   * quedarse verde vigilando un fichero donde ya no está nada, que es el fallo
   * silencioso que `fuentes.mjs` explica en su cabecera.
   */
  const p = await fuente('src/pages/HermanoPortal.tsx')

  const iPapeleta = p.indexOf('<h2>Mi papeleta de sitio · Campaña')
  const iTramo = p.indexOf('<h2>Mi tramo · día de salida')
  const iCalendario = p.indexOf('<h2>Calendario de la hermandad</h2>')
  const iAjustes = p.indexOf('className="portal__ajustes"')

  caso('los cuatro bloques siguen en HermanoPortal.tsx (si no, este fichero no vigila nada)',
    true, iPapeleta > 0 && iTramo > 0 && iCalendario > 0 && iAjustes > 0)

  /*
   * --- EL ORDEN ---
   *
   * Es el cambio que importa: el hermano entra a ver su papeleta.
   */
  caso('la papeleta de sitio va antes que el calendario', true, iPapeleta < iCalendario)
  caso('la papeleta de sitio va antes que «mis datos y mi cuenta»', true, iPapeleta < iAjustes)
  /*
   * El tramo es la herramienta del DIPUTADO: 1.122 px de lista de asistencia
   * que solo usan unos pocos. Le tocaba ir por detrás de la papeleta, que la
   * tienen todos. Estaba por delante.
   */
  caso('el tramo del diputado va por detrás de la papeleta', true, iTramo > iPapeleta)
  caso('el calendario va por detrás del tramo', true, iCalendario > iTramo)

  /*
   * --- LAS CINCO SECCIONES DE «MIS DATOS», PLEGADAS ---
   */
  /*
   * EL CIERRE, COMPROBADO APARTE. Si alguien cambia el <details> por un <div>,
   * `indexOf('</details>', iAjustes)` devuelve -1 y `slice(iAjustes, -1)` se
   * queda con MEDIA PÁGINA: las cinco secciones siguen «dentro» y los cinco
   * casos de abajo se quedan VERDES sin vigilar nada. Es el fallo silencioso
   * de siempre, y aquí lo tenía escrito yo. Así que primero el cierre.
   */
  const finAjustes = p.indexOf('</details>', iAjustes)
  caso('el plegable de «mis datos» se cierra con su </details>', true, finAjustes > iAjustes)
  const dentroDeAjustes = finAjustes > iAjustes ? p.slice(iAjustes, finAjustes) : ''
  for (const titulo of [
    '<h2>Mi foto</h2>',
    '<h2>Mis datos de contacto</h2>',
    '<h2>Mi domiciliación bancaria (SEPA)</h2>',
    '<h2>Cambiar mi contraseña</h2>',
    '<h2>Mis datos y privacidad (RGPD)</h2>',
  ]) {
    caso(`«${titulo.replace(/<\/?h2>/g, '')}» está dentro del plegable`, true, dentroDeAjustes.includes(titulo))
  }
  caso('el plegable de «mis datos» es un <details>, no un div que se esconde',
    true, /<details className="portal__ajustes">/.test(p))

  /*
   * --- EL MES ENTERO, A UN TOQUE ---
   *
   * `CalendarioMes` es la rejilla. Tiene que quedar DENTRO del plegable del
   * mes: es el bloque de 546 px que no decía nada en un mes flojo.
   */
  const iMes = p.indexOf('className="portal__mes"')
  caso('el calendario del hermano tiene su plegable del mes', true, iMes > 0)
  const finMes = p.indexOf('</details>', iMes)
  caso('el plegable del mes se cierra con su </details>', true, iMes > 0 && finMes > iMes)
  const dentroDelMes = iMes > 0 && finMes > iMes ? p.slice(iMes, finMes) : ''
  caso('la rejilla del mes está dentro del plegable', true, dentroDelMes.includes('<CalendarioMes'))
  /*
   * Y por delante, lo que viene de verdad. Si esto desaparece, el hermano se
   * queda con un renglón que dice «ver el mes completo» y nada más: PEOR que
   * antes del cambio, porque antes al menos veía la rejilla.
   */
  caso('por delante del plegable van los próximos actos', true,
    p.indexOf('className="portal__proximos"') > 0 && p.indexOf('className="portal__proximos"') < iMes)
  caso('los próximos actos salen de calendarioEntre, no de una lista a mano',
    true, /const proximosActos = useMemo\(/.test(p) && /calendarioEntre\(/.test(p))
  /*
   * Cuatro meses hacia delante. Con un mes, una hermandad que no tenga nada
   * hasta la cuaresma vería «no hay actos» todo el verano; con cuatro, el
   * hermano ve lo siguiente que hay aunque sea en octubre.
   */
  caso('los próximos actos miran varios meses hacia delante, no solo el mes de hoy',
    true, /getMonth\(\) \+ 4/.test(p))
  /*
   * LA FECHA DE HOY, EN HORA DE AQUÍ. Con `toISOString()` —que es lo que se
   * escribió primero, y lo cazó el guardia de fechas.prueba.mjs— de madrugada
   * sale el día anterior y un culto de ayer volvía a figurar como «lo que
   * viene». Ver lib/hoy.ts.
   */
  caso('las fechas de los próximos actos salen de hoyIso, no de toISOString',
    true, /const desde = hoyIso\(/.test(p) && /const hasta = hoyIso\(/.test(p))
  caso('los próximos actos se filtran por lo que el hermano puede ver',
    true, /proximosActos[\s\S]{0,600}TIPOS_PARA_HERMANOS\.has/.test(p))
  /*
   * El plegable del mes no enseña los cabildos ni la formación de la junta:
   * el filtro tiene que seguir puesto también en la rejilla.
   */
  caso('la rejilla del mes tampoco enseña los cabildos internos',
    true, /TIPOS_PARA_HERMANOS\.has/.test(dentroDelMes))

  /*
   * --- LOS DOS PLEGABLES SE PUEDEN PULSAR CON EL PULGAR ---
   *
   * 44 px es el mínimo que se pulsa de pie, con el móvil en una mano. Un
   * `summary` sin alto mínimo queda en 20 px y hay que apuntar.
   */
  const css = await fuente('src/styles/global.css')
  for (const clase of ['portal__ajustes', 'portal__mes']) {
    caso(`el renglón de .${clase} se pulsa con el pulgar (44 px)`,
      true, new RegExp(`\\.${clase} > summary \\{[\\s\\S]{0,240}min-height: 44px`).test(css))
    caso(`.${clase} esconde el triangulito del navegador y pone el suyo`,
      true, new RegExp(`\\.${clase} > summary::-webkit-details-marker \\{ display: none`).test(css))
  }
  /*
   * La flecha gira al abrir. Con `prefers-reduced-motion` no gira: hay gente
   * a la que el movimiento le marea, y es una línea.
   */
  caso('la flecha del mes respeta a quien ha pedido menos movimiento',
    true, /@media \(prefers-reduced-motion: reduce\) \{ \.portal__mes > summary::after \{ transition: none/.test(css))

  /*
   * --- EL SALUDO NO REPITE LO QUE YA ESTÁ DEBAJO ---
   *
   * Medido en una captura de 390 px: la barra de arriba ponía el nombre de la
   * hermandad, el saludo lo repetía en tres renglones, y las cuatro pastillas
   * del saludo —número, estado, lo que debe, antigüedad— decían PALABRA POR
   * PALABRA lo mismo que las cuatro cifras de justo debajo. Eso son 190 px de
   * leer dos veces el mismo dato, que es exactamente «no sabe uno dónde
   * mirar».
   */
  const iSaludo = p.indexOf('className="portal__welcome"')
  const saludo = iSaludo > 0 ? p.slice(iSaludo, p.indexOf('</div>\n\n', iSaludo)) : ''
  caso('el saludo del hermano sigue en su sitio (si no, esto no vigila nada)', true, iSaludo > 0 && saludo.length > 100)
  caso('el saludo no repite el nombre de la hermandad, que ya está en la barra',
    false, /Área del hermano · \{nombreHermandadActiva\}/.test(p))
  caso('el saludo no repite la antigüedad, que tiene su cifra debajo',
    false, /Hermano\/a desde \{hermanoPrincipal\.antiguedad\}/.test(saludo))
  caso('el saludo no repite lo que debe, que tiene su cifra debajo',
    false, /Debes \$\{formatCurrency\(miDeuda\)\}/.test(saludo))
  /*
   * PERO EL NÚMERO NO SE PIERDE. Las cifras son de la hermandad principal: un
   * hermano de una hermandad de muestra no las tiene, y al quitar las
   * pastillas se quedaba sin su número EN NINGUNA PARTE de la página.
   */
  caso('quien no tiene cifras debajo sigue viendo su número en el saludo',
    true, /\{!hermanoPrincipal && \(\s*\n\s*<span className="pill pill--info">\s*\n\s*\{numeroActivo > 0/.test(saludo))
  /*
   * Y el hermano civil sigue leyendo, con todas sus palabras, que a él no se
   * le cobra. Estaba en una pastilla del saludo; al quitarla se quedaba con
   * «No procede · Hermano civil», que no contesta a «¿tengo que pagar?».
   */
  /*
   * SIN LOS COMENTARIOS. Esta misma comprobación se quedó VERDE al romperla a
   * propósito, porque la frase que buscaba estaba también en el comentario de
   * al lado que explicaba por qué tenía que estar. Es el quinto caso de esto
   * en el repositorio y por eso `fuentes.mjs` trae `sinComentarios`.
   */
  caso('el hermano civil lee que no se le emiten cuotas',
    true, /No se te emiten cuotas/.test(sinComentarios(p)))

  /*
   * --- LA CABECERA, EN MÓVIL ---
   *
   * Medido: el saludo 260 px y las cinco cifras 380, o sea 640 px de los 844
   * de la pantalla antes de empezar. En escritorio las cifras caben en una
   * fila de 149 px y no había nada que apretar, así que el apretón va dentro
   * de una media query y no toca el escritorio.
   */
  caso('la cabecera del hermano se aprieta solo en móvil',
    true, /@media \(max-width: 560px\) \{[\s\S]{0,700}\.portal__cards \{[^}]*grid-template-columns/.test(css))
  caso('y el apretón no se ha colado en la regla de escritorio',
    false, /\.portal__cards \{\s*\n?\s*display: grid; grid-template-columns: repeat\(auto-fit, minmax\(130px/.test(css))
  /*
   * LA BARRA DEL PORTAL, ACOTADA EN MÓVIL. «Real e Ilustre Hermandad de
   * Nuestro Padre Jesús» se partía en cuatro renglones y la barra —que va
   * pegada arriba— medía 300 px de los 844 de la pantalla. Acotada a dos
   * renglones mide 111. El nombre entero sigue en el escudo y en la página,
   * así que no se pierde.
   */
  caso('el nombre de la hermandad se acota a dos renglones en móvil',
    true, /@media \(max-width: 560px\) \{[\s\S]{0,900}\.portal__brand b \{[\s\S]{0,200}-webkit-line-clamp: 2/.test(css))
  caso('y acotado no se queda sin el overflow que lo corta',
    true, /\.portal__brand b \{[\s\S]{0,220}overflow: hidden/.test(css))
}

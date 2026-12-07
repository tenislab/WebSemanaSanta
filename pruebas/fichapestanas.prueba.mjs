/**
 * LA FICHA DEL HERMANO, EN PESTAÑAS.
 *
 * ============================================================================
 * LO QUE HABÍA, MEDIDO
 * ============================================================================
 *
 * 2.716 px de cajón en una ventana de 851. Tres pantallas y pico de rueda
 * DENTRO de un panel, con el resumen de quién es arriba del todo y el
 * formulario para corregir sus datos a dos mil píxeles de distancia.
 *
 * Y no sobraba nada: hacen falta las cuotas, la participación, el
 * certificado, los datos, la cuenta y la administración. Lo que sobraba era
 * tenerlo TODO a la vez.
 *
 * ============================================================================
 * CUATRO PESTAÑAS, POR LO QUE SE VIENE A HACER
 * ============================================================================
 *
 *   · RESUMEN — quién es y cómo va: sus datos sueltos y su participación en
 *               la estación. Se abre aquí porque es lo que se mira nueve de
 *               cada diez veces.
 *   · DATOS   — corregir lo suyo: identidad, contacto, lo de la hermandad,
 *               la cuenta, las etiquetas y las bajas.
 *   · CUOTAS  — sus recibos.
 *   · MÁS     — el certificado de antigüedad, de pedir una vez al año.
 *
 * Medido después: tres de las cuatro caben en una pantalla sin rueda. La de
 * «Datos» sigue midiendo 2.233 porque es el formulario entero, pero ahora es
 * UNA cosa larga en vez de la cola de otras cinco.
 *
 * ============================================================================
 * DOS DECISIONES QUE NO SE VEN
 * ============================================================================
 *
 * LA CABECERA SE QUEDA FUERA de las pestañas —avatar, nombre, pastillas—:
 * a quién estás mirando no cambia al cambiar de pestaña, y si se fuera con
 * ellas habría que volver atrás para acordarse.
 *
 * Y AL ABRIR OTRA FICHA SE VUELVE A «RESUMEN». Quedarse en «Datos» de la
 * anterior es abrir la de otro hermano directamente en su formulario.
 */
export default async function ({ cargar, caso }) {
  const { fuente, sinComentarios } = await import('./fuentes.mjs')
  const censo = sinComentarios(await fuente('src/pages/app/Hermanos.tsx'))
  const css = sinComentarios(await fuente('src/styles/global.css'))

  caso('la pantalla sigue ahí', true, censo.length > 5000)

  /* ===================== LAS CUATRO PESTAÑAS ===================== */
  caso('hay cuatro y no más', true,
    /\['resumen', 'Resumen', IconoLista\],\n\s*\['datos', 'Datos', IconoHermanos\],\n\s*\['cuotas', 'Cuotas', IconoMonedas\],\n\s*\['mas', 'Más', IconoDocumento\],/.test(censo))
  caso('se abre en el resumen', true, /useState<'resumen' \| 'datos' \| 'cuotas' \| 'mas'>\('resumen'\)/.test(censo))
  /* Al abrir OTRA ficha se vuelve al resumen: quedarse en «Datos» de la
     anterior es abrir la de otro hermano directamente en su formulario. */
  caso('y vuelve al resumen al abrir otra ficha', true,
    /useEffect\(\(\) => \{ if \(selectedId\) setPestanaFicha\('resumen'\) \}, \[selectedId\]\)/.test(censo))

  /* Es una fila de pestañas de verdad, no cuatro botones sueltos. */
  caso('se anuncia como fila de pestañas', true, /className="ficha-tabs" role="tablist"/.test(censo))
  caso('cada una dice si está puesta', true, /aria-selected=\{pestanaFicha === id\}/.test(censo))
  caso('y cada panel dice de qué pestaña es', 4,
    (censo.match(/role="tabpanel" aria-labelledby="ficha-tab-/g) ?? []).length)

  /*
   * ===================== NO SE PIERDE NINGÚN BLOQUE =====================
   * Esto es la mitad de la prueba: partir en pestañas es justo la operación
   * en la que se queda algo fuera sin que nadie lo note, porque lo que falta
   * ya no está en la pantalla que miras.
   */
  caso('sigue el bloque de cuotas', true, /<section className="ficha-bloque ficha-cuotas">/.test(censo))
  caso('sigue la participación', true, /<section className="ficha-bloque ficha-asistencia">/.test(censo))
  caso('sigue el certificado', true, /<FichaCertificado selected=\{selected\}/.test(censo))
  caso('sigue corregir la ficha', true, /<FichaCorregir\n/.test(censo))
  caso('siguen los datos sueltos', true, /<FichaDatosSueltos selected=\{selected\}/.test(censo))
  caso('siguen las etiquetas', true, /<FichaEtiquetas\n/.test(censo))
  caso('sigue la cuenta bancaria', true, /<FichaCobro selected=\{selected\}/.test(censo))
  caso('sigue la administración', true, /<FichaAdmin\n/.test(censo))

  /*
   * LA PARTICIPACIÓN VA EN EL RESUMEN y no en «Más»: «cuántas veces ha
   * salido» es parte de cómo va este hermano, que es lo que se viene a mirar
   * al abrir su ficha. Sin esto, «Resumen» se quedaba en tres datos y dos
   * tercios de cajón en blanco — medido.
   */
  const panelResumen = censo.slice(
    censo.indexOf("pestanaFicha === 'resumen' && ("),
    censo.indexOf("pestanaFicha === 'cuotas' && ("))
  caso('la participación cae en el resumen', true, /ficha-bloque ficha-asistencia/.test(panelResumen))
  caso('y las cuotas no', false, /ficha-bloque ficha-cuotas/.test(panelResumen))

  /* ===================== LA FILA, PEGADA ARRIBA ===================== */
  /* Dentro de «Datos» hay un formulario largo: si las pestañas se van con la
     rueda hay que subir dos pantallas para volver al resumen. */
  caso('las pestañas se quedan pegadas arriba', true,
    /\.ficha-tabs \{\n  position: sticky; top: 0;/.test(css))
  /* Y en un cajón estrecho se deslizan de lado antes que partirse en dos
     renglones, que es lo que las deja de leer como una fila de pestañas. */
  caso('en móvil se deslizan en vez de partirse', true,
    /\.ficha-tabs \{\n    flex-wrap: nowrap; overflow-x: auto;/.test(css))
  /* Reutilizan `.chip`: una fila de pastillas que cambia lo que se mira se
     pinta igual en toda la aplicación, se llame filtro o se llame pestaña. */
  caso('reutilizan la pastilla de siempre', true, /className=\{`chip\$\{pestanaFicha === id \? ' chip--active' : ''\}`\}/.test(censo))
}

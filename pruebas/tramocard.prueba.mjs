/**
 * LAS TARJETAS DE TRAMO: LAS ÚLTIMAS OCHO CAJAS.
 *
 * ============================================================================
 * POR QUÉ SOBRABAN
 * ============================================================================
 *
 * Eran ocho tarjetas con fondo, borde y redondeo, justo debajo del esquema
 * que ya enseña esos mismos ocho tramos dibujados. Dos marcos para el mismo
 * dato, en la última pantalla que quedaba con una pila de cajas después de
 * las siete fases.
 *
 * Ahora cada tramo es una columna con un filete arriba. Lo que las separa es
 * el hueco de la rejilla más su propia estructura —número, nombre, tipo,
 * barra, cuenta, caras—, que basta para leerlas como ocho cosas distintas.
 *
 * Medido: Cortejo pasa de «tramo-card ×8 · banner-inline · interruptor» a
 * «banner-inline · interruptor».
 *
 * ============================================================================
 * LO QUE SE DABA POR HECHO Y ERA FALSO
 * ============================================================================
 *
 * Esta tarea se apuntó diciendo que las tarjetas «se arrastran para reordenar
 * tramos, y hay que medir que el arrastre siga funcionando». NO SE ARRASTRAN:
 * el único `draggable` del proyecto está en el editor del modelo de papeleta.
 * Estas se pulsan y abren su cajón, nada más.
 *
 * Queda el guardia de abajo para que conste: si algún día alguien les pone
 * arrastre, se entera de que el marco que lo haría agarrable ya no está.
 */
export default async function ({ cargar, caso }) {
  const { fuente, sinComentarios } = await import('./fuentes.mjs')
  const css = await fuente('src/styles/global.css')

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

  const card = bloqueDe('.tramo-card {')
  caso('la tarjeta de tramo sigue teniendo su regla', true, !!card && card.length > 60)

  /* --- YA NO ES UNA CAJA --- */
  caso('no lleva fondo', true, /background: none/.test(card ?? ''))
  caso('ni borde alrededor', true, /border: 0/.test(card ?? ''))
  caso('ni redondeo', true, /border-radius: 0/.test(card ?? ''))
  caso('pero sí un filete que la separa de la de arriba', true,
    /border-top: 1px solid var\(--line\)/.test(card ?? ''))
  caso('y se sigue viendo que se pulsa', true, /cursor: pointer/.test(card ?? ''))

  /*
   * --- EL HOVER YA NO LEVANTA LA TARJETA ---
   *
   * Una columna sin marco que se levanta dos píxeles al pasar por encima
   * parece que se despega de la rejilla. El tinte dice lo mismo sin mover
   * nada de sitio.
   */
  caso('el hover no levanta nada', false, /transform: translateY\(-2px\)/.test(bloqueDe('.tramo-card:hover {') ?? ''))
  caso('tiñe el fondo en su lugar', true, /background: var\(--bg-sunken\)/.test(bloqueDe('.tramo-card:hover {') ?? ''))
  /*
   * Y EL FOCO SE VE. Antes lo marcaba el borde entero al cambiar de color;
   * sin borde, hace falta decirlo aparte o quien navega con teclado no sabe
   * en qué tramo está.
   */
  caso('el foco de teclado se ve', true,
    /\.tramo-card:focus-visible \{[\s\S]{0,120}outline: 2px solid/.test(css))

  /*
   * --- «LLENO» SE SIGUE DISTINGUIENDO ---
   *
   * Lo marcaba el borde entero; ahora el filete de arriba. Si se queda sin
   * marcar, un tramo completo se lee igual que uno a medias.
   */
  caso('un tramo lleno se sigue marcando', true,
    /\.tramo-card--full \{ border-top-color: var\(--line-strong\); \}/.test(css))

  /*
   * --- Y SIGUEN SIN ARRASTRARSE ---
   *
   * El guardia del supuesto que resultó falso. Si algún día aparece
   * `draggable` en Cortejo, quien lo ponga se entera de que estas tarjetas ya
   * no tienen marco que agarrar.
   */
  const cortejo = sinComentarios(await fuente('src/pages/app/Cortejo.tsx'))
  caso('las tarjetas de tramo no se arrastran', false, /draggable/.test(cortejo))
  caso('se pulsan, que es lo que hacen', true, /onAbrir=\{\(\) => onAbrir\(t\.id\)\}/.test(cortejo))
}

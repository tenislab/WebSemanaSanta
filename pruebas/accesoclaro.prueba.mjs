/**
 * LAS CUATRO PANTALLAS DE ACCESO, EN CLARO.
 *
 * ============================================================================
 * LA WEB PARECÍA DOS WEBS
 * ============================================================================
 *
 * `/entrar`, `/login`, `/recuperar` y `/registro` comparten `AuthLayout`, y
 * las cuatro eran una escena GRANATE OSCURA. Tenía sentido cuando la portada
 * era oscura; desde que la portada pasó a marfil, el camino era: página clara
 * → pulsas «Entrar» → pantalla negra.
 *
 * ============================================================================
 * POR QUÉ NO ERA CAMBIAR UN FONDO
 * ============================================================================
 *
 * Porque los colores iban ESCRITOS A MANO para fondo negro —`#f3ede2`,
 * `rgba(244, 236, 255, …)`, cremas y rosas pálidos— repartidos por treinta
 * reglas. Al aclarar el fondo, cada uno que se quedase sin cambiar se
 * convierte en texto blanco sobre papel: invisible, y SIN DAR NINGÚN ERROR.
 *
 * Midiendo texto a texto con `scripts/caza/ver-acceso-claro.mjs` salieron 28
 * en `/login` solo: el bloque entero del modo demostración —el aviso, los
 * nombres de los cargos, «Empezar de cero»— desaparecido. Se veían únicamente
 * los correos, que llevan su propio color.
 *
 * Ahora: 93 textos medidos en las cuatro pantallas, ninguno por debajo del
 * mínimo.
 *
 * ============================================================================
 * Y DOS COSAS QUE COSTARON UN RATO
 * ============================================================================
 *
 *   · `.auth-scene` tenía DOS declaraciones de fondo seguidas, la de marfil y
 *     `background: #180a0c` justo debajo. Ganaba la segunda, así que el
 *     cambio «no se aplicaba» — se aplicaba, y lo borraba la línea siguiente.
 *   · La sonda que mide el contraste leía `backgroundColor` e IGNORABA los
 *     degradados. El panel lleva su fondo en un `linear-gradient`, así que
 *     pasaba de largo por el panel y medía todos los textos contra el fondo
 *     de la escena: diez fallos donde no había ninguno.
 */
export default async function ({ cargar, caso }) {
  const { fuente, sinComentarios } = await import('./fuentes.mjs')
  const css = await fuente('src/styles/global.css')
  const layout = await fuente('src/components/AuthLayout.tsx')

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

  const escena = bloqueDe('.auth-scene {')
  caso('la escena de acceso sigue teniendo su regla', true, !!escena && escena.length > 60)
  caso('el fondo del acceso es el marfil de la casa', true, /background: var\(--marfil-100\)/.test(escena ?? ''))
  /*
   * UNA SOLA DECLARACIÓN DE FONDO. Este es el guardia del tropiezo: con dos,
   * gana la última y el cambio se pierde sin que se vea en el código que uno
   * está leyendo.
   */
  caso('y no hay dos fondos peleándose en la misma regla', 1,
    (escena ?? '').split('\n').filter((l) => /^\s*background:/.test(l)).length)
  caso('la tinta de la escena es la de la casa', true, /color: var\(--ink\)/.test(escena ?? ''))

  /*
   * --- NO QUEDA NINGÚN COLOR DE LA ESCENA OSCURA ---
   *
   * Los tres que se repetían por todo el bloque. Si vuelve cualquiera, vuelve
   * un texto invisible: son blancos pensados para fondo negro.
   */
  /*
   * SIN COMENTARIOS, y esta es la TERCERA vez que hace falta en este
   * repositorio: los comentarios que explican por qué se quitó `#f3ede2`
   * CITAN `#f3ede2`, así que buscándolo en la fuente con comentarios estos
   * tres casos salían rojos contra un código que ya estaba bien. El mismo
   * fallo al revés que el del hermano civil —allí se quedaba verde, aquí se
   * pone rojo— y la misma causa: medir el comentario en vez del código.
   */
  const i0 = css.indexOf('.auth-scene {')
  const i1 = css.indexOf('/* =========================================================================', css.indexOf('.entrada-opcion small'))
  const mundo = sinComentarios(css.slice(i0, i1 > i0 ? i1 : i0 + 14000))
  caso('el trozo del acceso se ha acotado bien', true, mundo.length > 2000 && /entrada-opcion/.test(mundo))
  caso('no queda el crema de los títulos', false, /#f3ede2/.test(mundo))
  caso('ni el blanco violáceo de los textos', false, /rgba\(244, 236, 255/.test(mundo))
  caso('ni el crema del panel oscuro', false, /#f5ede6/.test(mundo))

  /*
   * --- EL PANEL ES PAPEL, NO CRISTAL SOBRE NEGRO ---
   *
   * Y sin la sombra de `rgba(0,0,0,0.8)`, que sobre marfil es un cerco negro
   * alrededor de la tarjeta.
   */
  const panel = bloqueDe('.glass-panel {')
  caso('el panel tiene su regla', true, !!panel && panel.length > 60)
  caso('el panel es papel', true, /#fbf6ea/.test(panel ?? ''))
  caso('y ya no lleva la sombra negra del cristal', false, /rgba\(0, 0, 0, 0\.8\)/.test(panel ?? ''))

  /*
   * --- EL LOGO NO VA EN SU VARIANTE DE FONDO OSCURO ---
   *
   * `light` es la marca blanca. Sobre marfil, «Gobergo» quedaba a 1,00:1 —del
   * mismo color exacto que el papel—. Invisible, y sin dar error.
   */
  caso('el logo del acceso no usa la variante de fondo oscuro', false, /<Logo light/.test(layout))
  caso('pero el logo sigue ahí', true, /<Logo size=\{34\}/.test(layout))

  /*
   * --- EL GRANO, AL REVÉS ---
   *
   * Era de puntos BLANCOS en `overlay`: sobre negro añade polvillo de luz,
   * sobre marfil no hace nada. En claro tiene que ser oscuro y en `multiply`.
   */
  const grano = bloqueDe('.auth-grain {')
  caso('el grano es oscuro y en multiply', true,
    /mix-blend-mode: multiply/.test(grano ?? '') && /rgba\(74, 17, 25/.test(grano ?? ''))

  /*
   * --- Y EXISTE LA TINTA FLOJA QUE SE INVENTÓ PARA ESTO ---
   *
   * `--piedra-500`, el candidato obvio, se queda en 3,30:1 sobre el papel del
   * panel: por debajo del 4,5 del texto pequeño. `--ink-soft` da 6,33.
   */
  caso('--ink-soft está definido de verdad', true, /--ink-soft: #5b5450;/.test(css))
  const m = await cargar('src/lib/contraste.ts')
  caso('y se lee sobre el papel del panel', true, m.contraste('#5b5450', '#f6ecd9') >= 4.5)
  caso('y sobre el fondo de la página', true, m.contraste('#5b5450', '#f3ede2') >= 4.5)
  /* El que NO valía, para que conste por qué no se usó el de siempre. */
  caso('mientras que --piedra-500 no llegaba', true, m.contraste('#8b8074', '#f6ecd9') < 4.5)
}

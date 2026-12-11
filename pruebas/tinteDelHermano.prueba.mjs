/**
 * EL COLOR DE LA HERMANDAD EN EL ÁREA DEL HERMANO: CUÁNTO, EXACTAMENTE.
 *
 * ============================================================================
 * LO QUE PASABA
 * ============================================================================
 *
 * La idea es buena y se queda: el hermano entra y ve que es la casa de SU
 * hermandad, no una aplicación gris. Lo que estaba mal era la cantidad.
 *
 * MEDIDO EN EL NAVEGADOR, no opinado. El suelo de la pantalla en claro es
 * `#ece2d3` —crema, (236, 226, 211)—. Con las manchas al 0,5 y al 0,32 y el
 * lavado al 0,16 encima, el fondo REAL en la parte de arriba era
 * (182, 143, 138): un rosa polvoriento. Eso no es «teñido», es otro color —el
 * rojo bajaba 54 puntos, el verde 83 y el azul 73— y la mancha tardaba mil
 * quinientos píxeles en irse. Las tarjetas blancas flotaban sobre rosa y el
 * texto suelto se leía sobre rosa.
 *
 * Llegó dicho así: «revisa los colores de la parte de hermano, están un pelín
 * de más».
 *
 * Con los valores de ahora, el mismo punto mide (218, 199, 187).
 *
 * ============================================================================
 * QUÉ VIGILA ESTA PRUEBA, Y POR QUÉ ASÍ
 * ============================================================================
 *
 * Los topes, no los números exactos. Clavar «0.14» obligaría a tocar la
 * prueba cada vez que alguien afine el tinte medio punto, que es un ajuste
 * legítimo; lo que no es legítimo es volver a medio fondo de color. Así que
 * se comprueba un TECHO, con el porqué escrito al lado.
 *
 * Y se comprueba que `--accent` NO baja: el color de la hermandad tiene que
 * seguir mandando en botones, pastillas y enlaces, que es donde un color de
 * marca hace su trabajo sin pelearse con lo que hay que leer. Bajar el tinte
 * del fondo y de paso apagar la marca sería cambiar un problema por otro.
 */
export default async function ({ cargar, caso }) {
  const m = await cargar('src/lib/color.ts')
  const GRANATE = '#6A1A23'
  const v = m.estiloTema(GRANATE)

  const alfa = (css) => {
    const x = /rgba\([^)]*,\s*([\d.]+)\s*\)/.exec(css ?? '')
    return x ? Number(x[1]) : NaN
  }

  /* ===================== LOS TOPES ===================== */
  /*
   * LA MANCHA GRANDE es la que más manda: cubre el 85 % del ancho y el 70 %
   * del alto desde arriba a la izquierda. Al 0,5 el fondo dejaba de ser
   * fondo.
   */
  caso('la mancha grande no pasa del 0,18', true, alfa(v['--portal-bloom-1']) <= 0.18)
  caso('la segunda, del 0,12', true, alfa(v['--portal-bloom-2']) <= 0.12)
  /* EL LAVADO va de arriba abajo por TODA la página: es el que convertía la
     mitad superior en otro color. */
  caso('el lavado de toda la página no pasa del 0,08', true, alfa(v['--portal-wash']) <= 0.08)
  /* LA CABECERA aguanta algo más que la página: es una franja estrecha, no el
     sitio donde se lee. Pero tampoco es una banda de color. */
  caso('la cabecera no pasa del 0,16', true, alfa(v['--portal-head-bg']) <= 0.16)

  /* Y NINGUNO A CERO: quitarlo del todo deja el área del hermano idéntica a
     la de cualquier otra hermandad, que es lo contrario de lo que se busca. */
  for (const k of ['--portal-bloom-1', '--portal-bloom-2', '--portal-wash', '--portal-head-bg']) {
    caso(`${k} sigue tiñendo algo`, true, alfa(v[k]) > 0)
  }

  /* ===================== Y EL COLOR DE MARCA, INTACTO ===================== */
  /*
   * El tinte del fondo baja; `--accent` NO. Es donde el color de la hermandad
   * trabaja de verdad —botones, pastillas, enlaces— y sin pelearse con el
   * texto. Bajar las dos cosas a la vez sería dejar el área sin marca.
   */
  caso('el color de la hermandad sigue siendo el acento', '#6a1a23', (v['--accent'] ?? '').toLowerCase())
  caso('y el anillo de foco mantiene su fuerza', true, alfa(v['--ring']) >= 0.4)

  /*
   * EL TINTE SALE DEL COLOR DE LA HERMANDAD, no de uno fijo. Con otro color,
   * otro tinte: es toda la gracia del asunto.
   */
  const verde = m.estiloTema('#1F5C3A')
  caso('con otra hermandad, otro tinte', true,
    verde['--portal-bloom-1'] !== v['--portal-bloom-1'])
  caso('y sale del color que le han puesto', true,
    verde['--portal-bloom-1'].startsWith('rgba(31, 92, 58'))

  /* Sin color configurado hay un dorado por defecto, y tampoco se queda en
     blanco: una hermandad que no ha elegido color sigue teniendo casa. */
  const porDefecto = m.estiloTema('')
  caso('sin color elegido, el dorado de la casa', true, alfa(porDefecto['--portal-bloom-1']) > 0)
}

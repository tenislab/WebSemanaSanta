/**
 * LOS DOS ICONOS DE «QUIÉN ERES», EN UN SOLO SITIO.
 *
 * ============================================================================
 * QUÉ CAMBIÓ Y POR QUÉ
 * ============================================================================
 *
 * Eran una PERSONA genérica y un MALETÍN, los dos de librería. Se entendían, y
 * podrían estar en cualquier aplicación del mundo. El maletín además decía lo
 * que no era: una junta de gobierno no es una oficina, no cobra y no ficha.
 *
 * Ahora son una MEDALLA DE HERMANO y un LIBRO DE REGLAS. Dos objetos del mismo
 * mundo, que se leen como pareja —antes eran una persona y un objeto, que no
 * casa— y que no le pisan el sitio a la marca, que en esa misma pantalla ya es
 * un nazareno.
 *
 * ----------------------------------------------------------------------------
 * LO QUE VIGILA ESTA PRUEBA
 * ----------------------------------------------------------------------------
 *
 * Que no se dupliquen. La medalla sale en DOS sitios —la pantalla de entrada y
 * el botón «Mi área de hermano» de la barra de arriba— y significan lo mismo,
 * así que tienen que verse igual. Dibujados a mano en cada fichero, el día que
 * se cambie uno el otro se queda con el viejo y no lo nota nadie: son dos
 * pantallas que no se miran a la vez.
 *
 * Es la misma regla que ya protege a la marca en `logo.prueba.mjs`, aplicada a
 * lo siguiente que se repetía.
 */
export default async function ({ caso }) {
  const { readdir, readFile } = await import('node:fs/promises')
  const { join } = await import('node:path')

  const iconos = await readFile('src/components/Iconos.tsx', 'utf8')

  // --- ESTÁN LOS DOS, Y SE LLAMAN POR LO QUE SON ---
  caso('existe el nazareno', true, /export function IconoNazareno/.test(iconos))
  caso('y la vara con la pluma', true, /export function IconoVaraYPluma/.test(iconos))
  /*
   * Y NO QUEDAN LOS DE ANTES. La medalla y el libro de reglas dejaron de
   * usarse; dejarlos exportados es código muerto que el día de mañana
   * alguien vuelve a enganchar sin saber que ya no son la pareja.
   */
  caso('no quedan la medalla ni el libro', false,
    /IconoMedalla|IconoLibroDeReglas/.test(iconos))

  const nazareno = (iconos.match(/IconoNazareno\(\)[\s\S]*?<\/svg>/) ?? [''])[0]
  const vara = (iconos.match(/IconoVaraYPluma\(\)[\s\S]*?<\/svg>/) ?? [''])[0]

  /*
   * EL CUELLO DEL NAZARENO ES LO QUE LO HACE PERSONA.
   *
   * Sin que la silueta se estreche a la altura de la barbilla y se vuelva a
   * abrir en los hombros, esto es un triángulo — y a 24 px un triángulo es
   * una señal de tráfico. Las tres primeras versiones de este icono eran un
   * triángulo con dos patas y se leían como una letra «A»; no se vio hasta
   * pintarlas pequeñas con `scripts/caza/ver-iconos.mjs`.
   *
   * Se comprueba que el contorno es UNO SOLO y cerrado: en cuanto son dos
   * trazos —capirote por un lado, hombros por otro— vuelve la «A».
   */
  caso('el nazareno es un solo contorno cerrado', 1, (nazareno.match(/Z"/g) ?? []).length)
  caso('y tiene hombros, no es un cono', true, /5\.1-5\.65 5\.1|5\.65 5\.1|4\.3 2\.4|2\.1 1-4\.3 2\.4/.test(nazareno))
  /*
   * LOS OJOS SON DOS PUNTOS. Dos rayas a la misma altura el ojo las une y lee
   * un travesaño, que dentro de una punta es exactamente una «A».
   */
  caso('los ojos son dos puntos, no dos rayas', true, /h\.01M[\d.]+ [\d.]+h\.01/.test(nazareno))

  /*
   * EL PLUMÍN TIENE HOMBROS. Un triángulo a secas con el trazo de 1,7 se
   * rellena y queda una punta de flecha. Lo que distingue un plumín de una
   * flecha a este tamaño no es el hueco —que no sobrevive— es el ensanche
   * donde se monta en la caña.
   */
  caso('la vara lleva su cruz', true, /M6\.7 2\.6v4\.8M4\.2 4\.6h5/.test(vara))
  caso('el plumín es un triángulo cerrado', true, /Z"/.test(vara))
  caso('y lleva su hendidura', true, /M19\.9 2\.6 16\.8 6\.4/.test(vara))
  caso('las dos piezas se cruzan', true,
    /M7\.4 7\.8 16\.6 20\.8/.test(vara) && /M15\.3 9\.1 7 20\.8/.test(vara))

  /*
   * MISMO GROSOR Y MISMA REJILLA QUE EL RESTO DE ICONOS DE LA APLICACIÓN. Si
   * uno se dibuja en otra rejilla o con otro trazo, canta al lado de los del
   * menú — y canta poco, lo justo para que la pantalla parezca descuidada sin
   * que se sepa por qué.
   */
  caso('van en la rejilla de siempre', true, /viewBox: '0 0 24 24'/.test(iconos))
  caso('y con el trazo de siempre', true, /strokeWidth: 1\.7/.test(iconos))
  // El color no se decide aquí: lo pone quien los usa, como con la marca.
  caso('el color lo pone quien los usa', true, /stroke: 'currentColor'/.test(iconos))

  // --- Y NADIE SE LOS DIBUJA POR SU CUENTA ---
  async function* archivos(dir) {
    for (const e of await readdir(dir, { withFileTypes: true })) {
      const ruta = join(dir, e.name)
      if (e.isDirectory()) yield* archivos(ruta)
      else if (/\.tsx?$/.test(e.name)) yield ruta
    }
  }
  const culpables = []
  for await (const ruta of archivos('src')) {
    if (ruta.endsWith('components/Iconos.tsx')) continue
    const src = await readFile(ruta, 'utf8')
    /*
     * La señal es el trazo, no el nombre: quien copie el dibujo se lleva el
     * `d=` entero, y eso es exactamente lo que hay que cazar.
     */
    if (/M12 2\.2 9\.1 13\.9/.test(src)) culpables.push(`${ruta} (se dibuja el nazareno)`)
    if (/M13\.3 8 19\.9 2\.6/.test(src)) culpables.push(`${ruta} (se dibuja el plumín)`)
  }
  caso('nadie se dibuja estos iconos por su cuenta', '', culpables.join(', '))

  // --- Y LOS DOS SITIOS QUE LOS PIDEN LOS PIDEN DE VERDAD ---
  const entrada = await readFile('src/pages/EntradaUnificada.tsx', 'utf8')
  caso('la pantalla de entrada usa el nazareno', true, /<IconoNazareno \/>/.test(entrada))
  caso('y la vara con la pluma', true, /<IconoVaraYPluma \/>/.test(entrada))
  /*
   * Y LA BARRA DE ARRIBA, EL MISMO NAZARENO. «Mi área de hermano» significa lo
   * mismo que «Soy hermano/a»: si llevaran iconos distintos, la aplicación
   * estaría diciendo dos cosas para lo mismo.
   *
   * Esto saltó de verdad: al cambiar la pareja se cambió solo `/entrar`, y la
   * barra se quedó con la medalla. Dos dibujos para un mismo significado, que
   * es justo lo que este fichero existe para impedir.
   */
  const shell = await readFile('src/components/AppShell.tsx', 'utf8')
  caso('y el botón del área del hermano lleva el mismo nazareno', true,
    /<IconoNazareno \/>/.test(shell))

  // Y que no quede ni rastro de los de antes.
  caso('ya no hay maletín', false, /rect x="3" y="7" width="18" height="14"/.test(entrada))
  caso('ni persona genérica', false, /circle cx="12" cy="8" r="4"/.test(entrada + shell))
}

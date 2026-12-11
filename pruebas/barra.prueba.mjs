/**
 * EL REPARTO DE LA BARRA DE ABAJO.
 *
 * ============================================================================
 * QUÉ SE VIGILA, Y POR QUÉ ES ESTO Y NO «QUE SE VEA BONITO»
 * ============================================================================
 *
 * La navegación pasó de diecisiete enlaces en una barra lateral a seis botones
 * abajo. Seis para diecisiete secciones quiere decir que hay un reparto, y un
 * reparto tiene dos formas de salir mal, las dos silenciosas:
 *
 *   1. QUE UNA SECCIÓN DESAPAREZCA. Si al añadir una pantalla nueva nadie se
 *      acuerda de meterla en un grupo, y el reparto no tuviera su `else`, esa
 *      pantalla no estaría en NINGÚN sitio de la barra: existiría, funcionaría
 *      escribiendo la dirección a mano, y no habría forma de llegar a ella.
 *      No daría ningún error.
 *
 *   2. QUE SALGA UNA PESTAÑA VACÍA. Las secciones llegan ya filtradas por
 *      permisos, así que un tesorero no recibe nada de «Secretaría». Si la
 *      pestaña se pintara igual, pulsaría y se le abriría una hoja sin nada
 *      dentro.
 *
 * Las dos se comprueban aquí con listas de secciones de mentira, que es lo que
 * permite probar el caso del tesorero sin inventarse una sesión.
 */
export default async function ({ cargar, caso }) {
  const m = await cargar('src/lib/barra.ts')

  /** Las diecisiete de verdad, en el orden en que las declara `AppShell`. */
  const TODAS = [
    '/app', '/app/notificaciones', '/app/hermanos', '/app/cortejo', '/app/cuotas',
    '/app/papeletas', '/app/tesoreria', '/app/inventario', '/app/tienda',
    '/app/eventos', '/app/campanas', '/app/archivo', '/app/comunicados',
    '/app/web', '/app/informes', '/app/personal', '/app/configuracion', '/app/seguridad',
  ].map((to) => ({ to, label: to }))

  const etiquetas = (rs) => rs.map((r) => (r.tipo === 'sola' ? r.seccion.to : r.label))
  const rutas = (rs) => rs.flatMap((r) => (r.tipo === 'sola' ? [r.seccion.to] : r.secciones.map((s) => s.to)))

  /* --- 1. Con todos los permisos: siete ranuras, en su orden ---
   *
   * SIETE, no seis: la web salió de «Secretaría» y tiene pestaña propia. No
   * es lo mismo que Papeletas, Comunicados, Archivo e Informes —aquello es
   * papeleo de puertas adentro y la web es la cara que ve todo el mundo— y
   * además se toca a menudo, así que esconderla a dos toques le cobraba un
   * peaje a lo que más se abre de ese grupo. */
  const todo = m.ranurasDeLaBarra(TODAS)
  caso('siete ranuras', 7, todo.length)
  caso('y en este orden', ['/app', '/app/hermanos', 'Secretaría', 'Tesorería', '/app/web', '/app/cortejo', 'Más'],
    etiquetas(todo))
  /* Y que no se haya quedado ADEMÁS dentro de Secretaría: dos caminos al
     mismo sitio es justo lo que vigila la comprobación de más abajo, pero
     esto lo dice con nombre y apellidos. */
  const secre = todo.find((r) => r.tipo === 'grupo' && r.clave === 'secretaria')
  caso('y ya no cuelga de Secretaría', false, secre.secciones.some((x) => x.to === '/app/web'))

  /*
   * --- 2. NO SE PIERDE NI UNA, y esta es la importante ---
   *
   * Cada sección que entra tiene que salir en exactamente UNA ranura. Ni
   * desaparecida (inalcanzable) ni repetida (dos caminos al mismo sitio, que
   * es como se descubre que un grupo se solapa con otro).
   */
  const salen = rutas(todo)
  caso('salen todas las que entran', TODAS.length, salen.length)
  caso('ninguna se queda fuera', [], TODAS.map((s) => s.to).filter((to) => !salen.includes(to)))
  caso('y ninguna sale dos veces', [], salen.filter((to, i) => salen.indexOf(to) !== i))

  /*
   * --- 3. EL `else` DE «MÁS»: una pantalla nueva es alcanzable el día que se
   * añade, aunque nadie vuelva a tocar el reparto ---
   */
  const conNueva = m.ranurasDeLaBarra([...TODAS, { to: '/app/lo-que-sea', label: 'Pantalla nueva' }])
  const mas = conNueva.find((r) => r.tipo === 'grupo' && r.clave === 'mas')
  caso('una sección que no está en ningún grupo cae en Más', true,
    mas.secciones.some((s) => s.to === '/app/lo-que-sea'))

  // --- 4. Un tesorero: no ve Secretaría, y la pestaña NO se pinta vacía ---
  const tesorero = TODAS.filter((s) =>
    ['/app', '/app/hermanos', '/app/tesoreria', '/app/cuotas', '/app/inventario', '/app/tienda'].includes(s.to))
  const suya = m.ranurasDeLaBarra(tesorero)
  caso('al tesorero no le sale Secretaría', false, etiquetas(suya).includes('Secretaría'))
  caso('pero sí Tesorería', true, etiquetas(suya).includes('Tesorería'))
  caso('y dentro va lo suyo', ['/app/tesoreria', '/app/cuotas', '/app/inventario', '/app/tienda'],
    suya.find((r) => r.clave === 'tesoreria').secciones.map((s) => s.to))
  /* Sin nada suelto que colocar, «Más» tampoco se pinta. */
  caso('ni Más, que se quedaría sin nada dentro', false, etiquetas(suya).includes('Más'))

  // --- 5. El caso de nadie: ni una sección. No revienta, no pinta nada. ---
  caso('sin ninguna sección, ninguna ranura', 0, m.ranurasDeLaBarra([]).length)

  /*
   * --- 6. Inicio y Hermanos van SUELTOS, no dentro de un grupo ---
   *
   * Son los dos sitios a los que se entra sin pensar. Meterlos en una pestaña
   * de grupo sería cobrar un toque de más por lo más usado del día, y es un
   * cambio que se hace sin querer al reordenar `GRUPOS`.
   */
  for (const ruta of ['/app', '/app/hermanos', '/app/cortejo']) {
    caso(`${ruta} va suelta`, true,
      todo.some((r) => r.tipo === 'sola' && r.seccion.to === ruta))
  }
}

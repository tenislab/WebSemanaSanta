/**
 * LA MIGA DE PAN: EN QUÉ GRUPO Y EN QUÉ PANTALLA ESTÁS.
 *
 * ============================================================================
 * POR QUÉ SALE DE LA MISMA LISTA QUE LA BARRA DE ABAJO
 * ============================================================================
 *
 * Porque dicen lo mismo con otras palabras: «Secretaría / Papeletas de sitio»
 * arriba y la pestaña «Secretaría» encendida abajo. Dos listas separadas
 * acaban discrepando, y el día que discrepan la que miente es la de arriba,
 * porque la de abajo es la que se usa y la que alguien corrige.
 *
 * Por eso `migaDeLaBarra` recorre las MISMAS ranuras que pinta la barra. Lo
 * que vigila este fichero es justamente eso: que para cualquier sección, lo
 * que dice la miga y lo que dice la barra sea el mismo grupo.
 */
export default async function ({ cargar, caso }) {
  const { ranurasDeLaBarra, migaDeLaBarra } = await cargar('src/lib/barra.ts')

  /* El menú tal como lo recibe la barra: ya filtrado por permisos. */
  const TODAS = [
    { to: '/app', label: 'Inicio' },
    { to: '/app/hermanos', label: 'Hermanos' },
    { to: '/app/papeletas', label: 'Papeletas de sitio' },
    { to: '/app/comunicados', label: 'Comunicados' },
    { to: '/app/web', label: 'Web pública' },
    { to: '/app/tesoreria', label: 'Tesorería' },
    { to: '/app/cuotas', label: 'Cuotas' },
    { to: '/app/tienda', label: 'Tienda' },
    { to: '/app/cortejo', label: 'Cortejo' },
    { to: '/app/seguridad', label: 'Seguridad' },
  ]

  caso('una pantalla de grupo dice su grupo', 'Secretaría',
    migaDeLaBarra('/app/papeletas', TODAS)?.grupo)
  caso('y su nombre', 'Papeletas de sitio', migaDeLaBarra('/app/papeletas', TODAS)?.pantalla)
  /* Inicio, Hermanos y Cortejo van solas en la barra: no cuelgan de nada. */
  caso('una pantalla suelta no inventa grupo', null, migaDeLaBarra('/app/hermanos', TODAS)?.grupo)
  caso('Inicio tampoco', null, migaDeLaBarra('/app', TODAS)?.grupo)
  /*
   * LO QUE CAE EN «MÁS» POR EL `else` DE LA BARRA sale aquí sin que nadie lo
   * apunte: ese `else` existe para que una pantalla nueva sea alcanzable el
   * día que se añade, y la miga hereda la misma red.
   */
  caso('lo que cae en «Más» lo dice', 'Más', migaDeLaBarra('/app/seguridad', TODAS)?.grupo)

  /*
   * --- LAS SUBRUTAS ---
   * `/app/tienda/caja` es Tienda. Con prefijos hay dos trampas, y las dos
   * están probadas abajo: que gane el prefijo más largo (si no, `/app` se
   * come todo) y que el prefijo acabe en barra (si no, `/app/tiendaxyz`
   * contaría como Tienda).
   */
  caso('una subruta es su pantalla, no Inicio', 'Tienda', migaDeLaBarra('/app/tienda/caja', TODAS)?.pantalla)
  caso('y de su grupo', 'Tesorería', migaDeLaBarra('/app/tienda/ventas', TODAS)?.grupo)
  caso('una ruta que solo EMPIEZA igual no cuenta', null, migaDeLaBarra('/app/tiendaxyz', TODAS))
  /* `/app` como prefijo encajaría con todo: solo vale exacto. */
  caso('Inicio no se come las demás', 'Papeletas de sitio',
    migaDeLaBarra('/app/papeletas/loquesea', TODAS)?.pantalla)
  caso('una ruta de fuera no tiene miga', null, migaDeLaBarra('/hermano', TODAS))

  /*
   * --- Y LO QUE DE VERDAD IMPORTA: QUE NO PUEDAN DISCREPAR ---
   *
   * Para CADA sección del menú, el grupo que dice la miga tiene que ser el
   * mismo que el de la ranura donde la barra la pinta. Si alguien mueve una
   * pantalla de grupo y solo toca un sitio, esto salta.
   */
  const porRanura = new Map()
  for (const r of ranurasDeLaBarra(TODAS)) {
    if (r.tipo === 'sola') porRanura.set(r.seccion.to, null)
    else for (const s of r.secciones) porRanura.set(s.to, r.label)
  }
  const discrepan = TODAS
    .filter((s) => (migaDeLaBarra(s.to, TODAS)?.grupo ?? null) !== (porRanura.get(s.to) ?? null))
    .map((s) => s.to)
  caso('ninguna sección dice un grupo arriba y otro abajo', [], discrepan)

  /* Un cargo sin permiso para Tesorería no tiene grupo «Tesorería» en la
     barra; la miga tampoco puede inventárselo. */
  const SOLO_SECRETARIA = TODAS.filter((s) => ['/app', '/app/papeletas', '/app/comunicados'].includes(s.to))
  caso('con permisos recortados, la miga va con ellos', 'Secretaría',
    migaDeLaBarra('/app/papeletas', SOLO_SECRETARIA)?.grupo)
  caso('y lo que el cargo no ve, no tiene miga', null,
    migaDeLaBarra('/app/tesoreria', SOLO_SECRETARIA))
}

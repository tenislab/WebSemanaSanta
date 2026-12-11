/**
 * EL REPARTO DE LAS SECCIONES EN LA BARRA DE ABAJO.
 *
 * Vive aquí y no dentro de `components/BarraInferior.tsx` por dos razones, y
 * la segunda es la de peso:
 *
 *   1. Un fichero de componente que además exporta funciones rompe la recarga
 *      en caliente de Vite (`react-refresh/only-export-components`). Ya pasó
 *      una vez en este proyecto, con `cuentaAsistencia`.
 *   2. Esto es la ÚNICA parte con decisiones dentro —qué sección va en qué
 *      pestaña, qué pestaña desaparece si no hay permiso—, y aquí se puede
 *      medir sin montar React ni levantar un navegador.
 *
 * LOS DIBUJOS NO ESTÁN AQUÍ. Las pestañas de grupo los sacan de
 * `BarraInferior.tsx`, por su clave. Así este fichero es TypeScript a secas y
 * la prueba lo puede cargar sin JSX ni React de por medio.
 */

export interface SeccionDeLaBarra {
  to: string
  label: string
  /**
   * El dibujo. Va como `unknown` a propósito: a este módulo no le importa qué
   * es, solo lo lleva de un lado a otro. Tiparlo como `JSX.Element` obligaría a
   * traer React aquí, y entonces esto dejaría de poder probarse sin montar
   * React — que es justo lo que se buscaba al sacarlo del componente.
   */
  icon?: unknown
  modulo?: string
}

/** Qué rutas se agrupan bajo cada pestaña. El orden es el de la barra. */
const GRUPOS: { clave: string; label: string; rutas: string[] }[] = [
  {
    clave: 'secretaria',
    label: 'Secretaría',
    rutas: ['/app/papeletas', '/app/comunicados', '/app/archivo', '/app/informes'],
  },
  {
    clave: 'tesoreria',
    label: 'Tesorería',
    rutas: ['/app/tesoreria', '/app/cuotas', '/app/inventario', '/app/tienda', '/app/campanas'],
  },
]

/** Las que van solas, en su sitio exacto de la barra. */
const SUELTAS = ['/app', '/app/hermanos', '/app/web', '/app/cortejo']

export type RanuraDeLaBarra =
  | { tipo: 'sola'; seccion: SeccionDeLaBarra }
  | { tipo: 'grupo'; clave: string; label: string; secciones: SeccionDeLaBarra[] }

/**
 * Reparte las secciones permitidas en las ranuras de la barra.
 *
 * Está fuera del componente y exportada a propósito: es la única parte con
 * decisiones dentro (qué va en qué pestaña, qué se cae si no hay permiso) y
 * así se puede medir sin montar React ni un navegador.
 */
export function ranurasDeLaBarra(secciones: SeccionDeLaBarra[]): RanuraDeLaBarra[] {
  const porRuta = new Map(secciones.map((s) => [s.to, s]))
  const colocadas = new Set<string>()
  const ranuras: RanuraDeLaBarra[] = []

  // 1. Inicio y Hermanos, en ese orden.
  for (const ruta of ['/app', '/app/hermanos']) {
    const s = porRuta.get(ruta)
    if (s) { ranuras.push({ tipo: 'sola', seccion: s }); colocadas.add(ruta) }
  }

  // 2. Los dos grupos. Uno sin ninguna sección permitida no se pinta.
  for (const g of GRUPOS) {
    const dentro = g.rutas.map((r) => porRuta.get(r)).filter(Boolean) as SeccionDeLaBarra[]
    dentro.forEach((s) => colocadas.add(s.to))
    if (dentro.length > 0) {
      ranuras.push({ tipo: 'grupo', clave: g.clave, label: g.label, secciones: dentro })
    }
  }

  /*
   * 3. LA WEB, SOLA Y CON SU SITIO.
   *
   * Estaba dentro de «Secretaría», con Papeletas, Comunicados, Archivo e
   * Informes. No es lo mismo: aquellas cuatro son papeleo de puertas adentro
   * y la web es la cara que ve todo el mundo. Y se toca a menudo —un culto
   * nuevo, una noticia, el cartel—, así que esconderla a dos toques era
   * cobrarle un peaje a lo que más se abre de ese grupo.
   *
   * Va DESPUÉS de los grupos y ANTES de Cortejo, que es de temporada.
   */
  const web = porRuta.get('/app/web')
  if (web) { ranuras.push({ tipo: 'sola', seccion: web }); colocadas.add('/app/web') }

  // 4. Cortejo, al final: es de temporada, no de todos los días.
  const cortejo = porRuta.get('/app/cortejo')
  if (cortejo) { ranuras.push({ tipo: 'sola', seccion: cortejo }); colocadas.add('/app/cortejo') }

  /*
   * 5. Y «Más» con TODO lo que no haya caído en ningún sitio. Es el `else` que
   * hace que una pantalla nueva sea alcanzable el día que se añade, aunque
   * nadie se acuerde de volver aquí.
   */
  const resto = secciones.filter((s) => !colocadas.has(s.to) && !SUELTAS.includes(s.to))
  if (resto.length > 0) {
    ranuras.push({ tipo: 'grupo', clave: 'mas', label: 'Más', secciones: resto })
  }
  return ranuras
}

/**
 * LA MIGA DE PAN: EN QUÉ GRUPO Y EN QUÉ PANTALLA ESTÁS.
 *
 * ============================================================================
 * POR QUÉ SALE DE AQUÍ Y NO DE UNA LISTA APARTE
 * ============================================================================
 *
 * Porque la miga y la barra de abajo dicen LO MISMO con otras palabras:
 * «Secretaría / Papeletas de sitio» arriba y la pestaña «Secretaría»
 * encendida abajo. Dos listas separadas acaban discrepando —y el día que
 * discrepan, la de arriba miente mientras la de abajo acierta, porque la de
 * abajo es la que se usa y la que se corrige—.
 *
 * Así que esto recorre las MISMAS ranuras que pinta la barra. Una pantalla
 * que cambie de grupo cambia en los dos sitios a la vez, y una pantalla nueva
 * que caiga en «Más» por el `else` aparece aquí como «Más / Lo que sea» sin
 * que nadie venga a apuntarla.
 *
 * ============================================================================
 * LAS SUBRUTAS
 * ============================================================================
 *
 * `/app/tienda/caja` es Tienda, no una pantalla sin miga. Se compara por
 * prefijo, con dos cuidados: el prefijo tiene que acabar en barra —si no,
 * `/app/tiendaxyz` contaría como Tienda— y gana el más largo, que es lo que
 * hace que `/app/tienda/caja` se quede en Tienda y no en Inicio.
 *
 * `/app` es la excepción: como prefijo encaja con TODO, así que solo vale
 * exacto.
 */
export function migaDeLaBarra(
  ruta: string,
  secciones: SeccionDeLaBarra[],
): { grupo: string | null; pantalla: string } | null {
  const encaja = (to: string) => (to === '/app' ? ruta === '/app' : ruta === to || ruta.startsWith(to + '/'))

  /* Se aplana primero y se elige después. Con un acumulador dentro de un
     callback, TypeScript lo estrecha a `never` y no deja leerlo luego. */
  const todas: { grupo: string | null; seccion: SeccionDeLaBarra }[] = []
  for (const r of ranurasDeLaBarra(secciones)) {
    if (r.tipo === 'sola') todas.push({ grupo: null, seccion: r.seccion })
    else for (const s of r.secciones) todas.push({ grupo: r.label, seccion: s })
  }

  const candidatas = todas.filter((c) => encaja(c.seccion.to))
  if (candidatas.length === 0) return null
  /* Gana el prefijo más largo: `/app/tienda/caja` es Tienda, no Inicio. */
  const mejor = candidatas.reduce((a, b) => (b.seccion.to.length > a.seccion.to.length ? b : a))
  return { grupo: mejor.grupo, pantalla: mejor.seccion.label }
}

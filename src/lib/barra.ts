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
    rutas: ['/app/papeletas', '/app/comunicados', '/app/archivo', '/app/informes', '/app/web'],
  },
  {
    clave: 'tesoreria',
    label: 'Tesorería',
    rutas: ['/app/tesoreria', '/app/cuotas', '/app/inventario', '/app/tienda', '/app/campanas'],
  },
]

/** Las que van solas, en su sitio exacto de la barra. */
const SUELTAS = ['/app', '/app/hermanos', '/app/cortejo']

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

  // 3. Cortejo, después de los grupos: es de temporada, no de todos los días.
  const cortejo = porRuta.get('/app/cortejo')
  if (cortejo) { ranuras.push({ tipo: 'sola', seccion: cortejo }); colocadas.add('/app/cortejo') }

  /*
   * 4. Y «Más» con TODO lo que no haya caído en ningún sitio. Es el `else` que
   * hace que una pantalla nueva sea alcanzable el día que se añade, aunque
   * nadie se acuerde de volver aquí.
   */
  const resto = secciones.filter((s) => !colocadas.has(s.to) && !SUELTAS.includes(s.to))
  if (resto.length > 0) {
    ranuras.push({ tipo: 'grupo', clave: 'mas', label: 'Más', secciones: resto })
  }
  return ranuras
}

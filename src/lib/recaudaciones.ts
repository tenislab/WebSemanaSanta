/**
 * CAMPAÑAS DE RECAUDACIÓN: UN OBJETIVO Y UNA BARRA QUE SE LLENA.
 *
 * La hermandad abre una campaña —restaurar el paso, el reparto de Navidad, el
 * tejado de la casa hermandad—, dice cuánto hace falta, y a partir de ahí se
 * ve cuánto lleva recogido y cuánto queda. Pedido por la hermandad piloto:
 * «que las campañas sean recolecciones de dinero con una barra hasta que se
 * llegue al objetivo».
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * POR QUÉ ESTO NO SE LLAMA «CAMPAÑA» EN EL CÓDIGO
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * Porque ya hay una `lib/campana.ts` y NO es esto: esa es la campaña de
 * PAPELETAS DE SITIO, la de la estación de penitencia de cada año, con sus
 * plazos de renovación. Dos cosas distintas con el mismo nombre en el mismo
 * proyecto es cómo se acaba tocando la que no era.
 *
 * En pantalla sí se llaman «Campañas», que es como las llama la hermandad.
 * Aquí se llaman recaudaciones, que es lo que son.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * LA DECISIÓN IMPORTANTE: LO RECAUDADO NO SE GUARDA, SE CUENTA
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * La campaña NO lleva un campo «recaudado» que se vaya sumando. Lo recaudado
 * se calcula cada vez sumando los APUNTES DE TESORERÍA que llevan su marca.
 *
 * Cuesta un poco más y es lo correcto, por tres razones:
 *
 *   1. UN CONTADOR APARTE SE DESCUADRA SIEMPRE. En cuanto alguien corrige un
 *      apunte en Tesorería —una cifra mal tecleada, un donativo que se anula—,
 *      el contador se queda con el número viejo. Y entonces hay dos verdades
 *      sobre el mismo dinero: la que enseña la barra y la que dice el libro.
 *      La que se publica en la web es siempre la equivocada.
 *
 *   2. ES LA MISMA QUEJA DE LAS CUOTAS. «El concepto de cuota no se pasa a
 *      tesorería»: dinero que entra y del que el libro no se entera. Contando
 *      desde el libro, un donativo que no está en Tesorería NO cuenta para la
 *      barra — así que si la barra sube, el tesorero lo tiene. No hay forma de
 *      que se separen.
 *
 *   3. EL TESORERO NO TIENE QUE APUNTAR NADA DOS VECES.
 *
 * La marca va en `origen`, igual que las cuotas y las papeletas: ver
 * `lib/apuntes.ts`.
 */
import { useSupabaseTable } from './supabaseSync'
import { CLAVES_DATOS } from './persistencia'
import { recaudacionToRow, rowToRecaudacion } from './db/recaudaciones'
import type { Movimiento } from '../data/movimientos'
import { RECAUDACIONES_INICIALES } from '../data/objetivos'
import { fechaIsoDelMovimiento } from './perdidasYGanancias'

export type EstadoRecaudacion = 'abierta' | 'cerrada'

export interface Recaudacion {
  id: string
  nombre: string
  descripcion: string
  /**
   * Cuánto se quiere reunir, EN EUROS. Cero significa «sin objetivo»: hay
   * campañas que se abren sin cifra —el cepillo de caridad— y esas no tienen
   * barra, solo total. No se prohíbe: se enseña distinto.
   */
  objetivo: number
  fechaInicio: string
  /** Vacía = sigue abierta sin fecha de cierre. */
  fechaFin?: string
  estado: EstadoRecaudacion
  /** Si sale en la web pública con su barra, para que done gente de fuera. */
  enLaWeb: boolean
  creadaEn: string
  /**
   * PARTIDAS DE TESORERÍA ENLAZADAS. Vacío = ninguna, y la campaña funciona
   * como siempre (solo suma lo que se apunta desde su propia pantalla).
   *
   * Pedido así: «cuando se crea una campaña debe de poder ir asociada una
   * cuenta de gasto o ingreso a ella; entonces cuando se anote un ingreso o
   * gasto con razón a esa partida se rellena parte de la barra
   * automáticamente».
   *
   * Son varias y no una porque una campaña de verdad tiene las dos caras: los
   * donativos que entran y los gastos que genera —la imprenta de las huchas,
   * el transporte—. Con una sola habría que elegir cuál de las dos se cuenta.
   */
  partidas: string[]
}

/** La marca que llevan en Tesorería los ingresos de una campaña. */
export function origenDeRecaudacion(recaudacionId: string, aportacionId: string): string {
  return `campana:${recaudacionId}:${aportacionId}`
}

/** ¿Este apunte lleva la marca de esta campaña? */
export function esDeLaRecaudacion(m: Pick<Movimiento, 'origen'>, recaudacionId: string): boolean {
  return (m.origen ?? '').startsWith(`campana:${recaudacionId}:`)
}

/**
 * ¿CAE ESTE APUNTE DENTRO DE LAS FECHAS DE LA CAMPAÑA?
 *
 * Esto es lo que hace que enlazar una partida sea seguro. Sin la ventana de
 * fechas, abrir hoy una campaña enlazada a «Donativos, Ofrendas y Cepillos»
 * enseñaría de golpe TODOS los donativos de la historia de la hermandad como
 * si fueran de la campaña. La barra saldría llena el primer día.
 *
 * Se comparan textos ISO, que ordenan igual que las fechas. Nada de `Date`:
 * ahí es donde el apunte del día 1 se vuelve del 31 del mes anterior según la
 * zona horaria del ordenador que lo mire.
 */
export function dentroDeLasFechas(fecha: string, r: Pick<Recaudacion, 'fechaInicio' | 'fechaFin'>): boolean {
  const f = fechaIsoDelMovimiento(fecha)
  // Sin fecha legible no se cuenta: más vale una barra corta que una barra
  // que enseña en la web dinero que a lo mejor no es de esta campaña.
  if (!f) return false
  if (r.fechaInicio && f < r.fechaInicio) return false
  if (r.fechaFin && f > r.fechaFin) return false
  return true
}

/**
 * ¿CUENTA ESTE APUNTE PARA ESTA CAMPAÑA? Por marca o por partida enlazada.
 *
 * Tres reglas, y el orden importa:
 *
 *   1. LA MARCA MANDA. Lo que se apuntó desde la propia campaña cuenta
 *      siempre, esté en la partida que esté y sea cual sea su fecha — si
 *      alguien lo apuntó ahí a mano, sabía lo que hacía.
 *
 *   2. UN APUNTE MARCADO PARA OTRA CAMPAÑA NO LO ABSORBE LA PARTIDA DE ESTA.
 *      Si no, un donativo del palio contaría también en la del tejado por
 *      compartir partida, y la hermandad tendría el mismo euro llenando dos
 *      barras. Con dos campañas abiertas a la vez —que es lo normal— eso pasa
 *      el primer día.
 *
 *   3. Y POR PARTIDA, SOLO DENTRO DE LAS FECHAS. Ver `dentroDeLasFechas`.
 */
export function cuentaParaLaRecaudacion(m: Movimiento, r: Recaudacion): boolean {
  if (esDeLaRecaudacion(m, r.id)) return true
  if (!r.partidas?.length || !r.partidas.includes(m.categoria)) return false
  if ((m.origen ?? '').startsWith('campana:')) return false
  return dentroDeLasFechas(m.fecha, r)
}

/**
 * CUÁNTO LLEVA RECOGIDO, en euros.
 *
 * En céntimos por dentro y dividido al final: sumar euros con decimales da
 * 1.999,9999999997 en cuanto hay treinta donativos, y eso sale en pantalla.
 *
 * Los GASTOS con la marca de la campaña se RESTAN. Una campaña tiene gastos
 * —la imprenta de las huchas, el transporte— y enseñar lo bruto como si fuera
 * lo disponible es mentir sobre cuánto falta: se compra el paso con el dinero
 * que queda, no con el que pasó por caja.
 */
export function loRecaudado(movimientos: readonly Movimiento[], r: Recaudacion): number {
  const cent = (n: number) => (Number.isFinite(n) ? Math.round(n * 100) : 0)
  let total = 0
  for (const m of movimientos) {
    if (!cuentaParaLaRecaudacion(m, r)) continue
    total += m.tipo === 'Ingreso' ? cent(m.importe) : -cent(m.importe)
  }
  // `-0` se imprime «-0,00 €», que asusta al que lo ve. Y `-0 === 0`.
  return total === 0 ? 0 : total / 100
}

/** Cuántas aportaciones lleva. Sirve para decir «de 34 personas», que motiva más que el euro. */
export function cuantasAportaciones(movimientos: readonly Movimiento[], r: Recaudacion): number {
  return movimientos.filter((m) => cuentaParaLaRecaudacion(m, r) && m.tipo === 'Ingreso').length
}

/**
 * Los apuntes de la campaña, para poder enseñarlos: de dónde sale la cifra.
 *
 * Con partidas enlazadas la barra se mueve sola, y una barra que se mueve sola
 * y no deja ver qué la movió es exactamente lo que hace desconfiar de un
 * número. Que se pueda abrir y mirar.
 */
export function apuntesDeLaRecaudacion(
  movimientos: readonly Movimiento[],
  r: Recaudacion,
): Movimiento[] {
  return movimientos.filter((m) => cuentaParaLaRecaudacion(m, r))
}

/**
 * CÓMO VA LA BARRA, de 0 a 100.
 *
 * SE PASA DE 100 SIN RECORTARSE POR DENTRO, y quien pinta decide qué hacer con
 * eso. Recortarlo aquí escondería el mejor dato que puede dar una campaña:
 * que ha superado el objetivo. La barra se para en el 100 %, pero el número se
 * enseña entero — «124 % del objetivo» es lo que la hermandad quiere contar.
 *
 * Sin objetivo devuelve 0: no hay barra que llenar.
 */
export function comoVa(recaudado: number, objetivo: number): number {
  if (!(objetivo > 0)) return 0
  return (recaudado / objetivo) * 100
}

/** Lo que falta para el objetivo. Nunca negativo: pasado el objetivo, no falta nada. */
export function loQueFalta(recaudado: number, objetivo: number): number {
  if (!(objetivo > 0)) return 0
  return Math.max(0, Math.round((objetivo - recaudado) * 100) / 100)
}

/**
 * CUÁNTO SE PASA UNA APORTACIÓN DEL OBJETIVO, o `null` si no se pasa.
 *
 * Es solo para AVISAR, no para frenar. Llegó pedido «que no se pueda apuntar
 * más de lo que falta», y se decidió que no: pasarse del objetivo es la mejor
 * noticia que puede dar una campaña (la barra se para en el 100 %, pero el
 * número sigue subiendo a propósito), y a nadie se le rechaza un donativo por
 * generoso. Lo que sí conviene es que quien apunta 500 € en una campaña a la
 * que le faltan 20 € lo vea antes de darle a «Apuntar», por si era una
 * confusión de campaña o de importe.
 *
 * Sin objetivo fijado no hay nada de lo que pasarse. Y con el objetivo ya
 * cumplido (`falta` = 0), TODO lo que entre es «de más», y se dice.
 */
export function loQueSobra(cifra: number, falta: number, objetivo: number): number | null {
  if (!(objetivo > 0)) return null
  if (!(Number.isFinite(cifra) && cifra > 0)) return null
  if (cifra <= falta) return null
  return Math.round((cifra - falta) * 100) / 100
}

/**
 * Cómo se lee el estado de una campaña en una frase.
 *
 * Se separa de la pantalla para poder comprobarlo, y porque la frase cambia
 * según tres cosas a la vez —si hay objetivo, si se llegó, si está cerrada— y
 * eso metido entre el JSX no hay quien lo lea ni quien lo pruebe.
 */
export function comoSeLee(r: Recaudacion, recaudado: number): string {
  if (!(r.objetivo > 0)) {
    return r.estado === 'cerrada' ? 'Cerrada' : 'Abierta, sin objetivo fijado'
  }
  const pct = Math.round(comoVa(recaudado, r.objetivo))
  if (recaudado >= r.objetivo) {
    return r.estado === 'cerrada'
      ? `Objetivo cumplido (${pct} %)`
      : `¡Objetivo alcanzado! Va por el ${pct} %`
  }
  if (r.estado === 'cerrada') return `Cerrada al ${pct} % del objetivo`
  return `${pct} % del objetivo`
}

/**
 * ¿SE LE PUEDE METER DINERO A ESTA CAMPAÑA?
 *
 * Una campaña cerrada no admite aportaciones. Importa porque el donativo que
 * llega tarde —el sobre que aparece dos semanas después— hay que apuntarlo en
 * algún sitio, y si se cuela en una campaña cerrada descuadra un total que ya
 * se dio por bueno y probablemente ya se publicó.
 */
export function admiteAportaciones(r: Recaudacion): boolean {
  return r.estado === 'abierta'
}

/** Las que se enseñan en la web: abiertas y marcadas para salir. */
export function lasQueSalenEnLaWeb(lista: readonly Recaudacion[]): Recaudacion[] {
  return lista.filter((r) => r.enLaWeb && r.estado === 'abierta')
}

export function useRecaudaciones() {
  return useSupabaseTable<Recaudacion>(
    'campanas_recaudacion',
    CLAVES_DATOS.recaudaciones,
    RECAUDACIONES_INICIALES,
    recaudacionToRow,
    rowToRecaudacion,
    'creada_en',
  )
}

/**
 * CÓMO HA IDO ENTRANDO EL DINERO DE UNA CAMPAÑA, MES A MES.
 *
 * ============================================================================
 * POR QUÉ ESTO Y NO LOS DOCE MESES DEL AÑO
 * ============================================================================
 *
 * Una campaña no cabe en el año natural: el besapiés se abre en noviembre y se
 * cierra en marzo. Pintada sobre los doce meses del calendario, el dato sale
 * partido en dos trozos —uno en cada punta de la gráfica— con ocho columnas
 * vacías en medio. Eso no se lee.
 *
 * Así que los periodos son LOS SUYOS: desde el mes de la primera aportación
 * hasta el de la última, o hasta hoy si sigue abierta.
 *
 * ============================================================================
 * LOS MESES SIN NADA SÍ SALEN
 * ============================================================================
 *
 * Dentro del tramo, un mes en blanco es un dato: dice que la campaña estuvo
 * parada, que es justo lo que se mira para saber si hay que empujar. Saltarse
 * los meses vacíos pega noviembre con febrero como si fueran seguidos, y eso
 * no es una gráfica, es un dibujo.
 *
 * ============================================================================
 * LOS GASTOS SE RESTAN DEL MES EN QUE SE PAGARON
 * ============================================================================
 *
 * Igual que en `loRecaudado`: una campaña tiene gastos —la imprenta de las
 * huchas, el transporte— y enseñar lo bruto como si fuera lo disponible es
 * mentir sobre cuánto falta. La suma de todas las columnas da exactamente lo
 * que dice la barra de progreso; si no diera, una de las dos mentiría.
 */
export function porMesesDeLaCampana(
  movimientos: readonly Movimiento[],
  r: Recaudacion,
  hoy: Date = new Date(),
): { etiquetas: string[]; valores: number[] } {
  const MES_CORTO = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']
  const cent = (n: number) => (Number.isFinite(n) ? Math.round(n * 100) : 0)

  /*
   * Clave «aaaa-mm», que ordena sola como texto y no se lía con los años.
   *
   * Y la fecha sale de `fechaIsoDelMovimiento`, que es el ayudante que ya usa
   * este fichero para lo mismo: `movimientos.fecha` es TEXTO y lleva las dos
   * formas —ISO y «05 feb 2026»—. Cortar la cadena a mano habría dejado la
   * gráfica en blanco en media hermandad, que es justo el fallo que cazó el
   * navegador al hacer las de la portada.
   */
  const porClave = new Map<string, number>()
  for (const m of movimientos) {
    if (!cuentaParaLaRecaudacion(m, r)) continue
    const iso = fechaIsoDelMovimiento(m.fecha)
    if (!iso) continue
    const clave = iso.slice(0, 7)
    porClave.set(clave, (porClave.get(clave) ?? 0) + (m.tipo === 'Ingreso' ? cent(m.importe) : -cent(m.importe)))
  }
  if (porClave.size === 0) return { etiquetas: [], valores: [] }

  const claves = [...porClave.keys()].sort()
  const [a1, m1] = claves[0].split('-').map(Number)
  /*
   * HASTA HOY SI SIGUE ABIERTA, y no hasta la última aportación. Una campaña
   * que lleva tres meses sin recibir nada tiene que ENSEÑAR esos tres meses
   * vacíos: cortar la gráfica en la última aportación la deja con buena cara
   * justo cuando hay que preocuparse.
   */
  const ultima = claves[claves.length - 1].split('-').map(Number)
  const cerrada = r.estado === 'cerrada'
  const [a2, m2] = cerrada ? ultima : [hoy.getFullYear(), hoy.getMonth() + 1]
  const finReal = a2 * 12 + m2 >= ultima[0] * 12 + ultima[1] ? [a2, m2] : ultima

  const etiquetas: string[] = []
  const valores: number[] = []
  /* Tope de 24 meses: una campaña de cinco años daría sesenta columnas de
     tres píxeles, que no se leen. Se queda con los dos últimos años. */
  const desde = Math.max(a1 * 12 + (m1 - 1), finReal[0] * 12 + (finReal[1] - 1) - 23)
  for (let t = desde; t <= finReal[0] * 12 + (finReal[1] - 1); t += 1) {
    const anio = Math.floor(t / 12)
    const mes = t % 12
    etiquetas.push(`${MES_CORTO[mes]} ${String(anio).slice(2)}`)
    valores.push((porClave.get(`${anio}-${String(mes + 1).padStart(2, '0')}`) ?? 0) / 100)
  }
  return { etiquetas, valores }
}

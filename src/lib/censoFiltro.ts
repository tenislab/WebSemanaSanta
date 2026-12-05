import { esMiembro } from './hermanoFicha'
import type { EstadoHermano } from '../data/hermanos'
import type { SituacionCuota } from './estadoCuotaHermano'

/**
 * EL FILTRO DEL CENSO: UNA SOLA REGLA PARA CONTAR Y PARA LISTAR.
 *
 * ============================================================================
 * DE DÓNDE SALE ESTO
 * ============================================================================
 *
 * La pantalla del censo enseña cuatro cifras —Total, Activos, Altas nuevas,
 * Cuota pendiente— y una lista. Hasta ahora eran DOS CÁLCULOS DISTINTOS sobre
 * los mismos datos: `stats` contaba por su lado y el filtro de la lista
 * decidía por el suyo.
 *
 * Y se habían separado sin que nadie se enterara: la cifra de «Activos»
 * contaba `esMiembro` (todo el que no está de baja y no es civil, el nuevo
 * incluido, que es lo que se lleva al padrón del cabildo de cuentas) y el
 * filtro pedía `estado === 'Activo'` a secas. Medido en la pantalla de
 * ejemplo: la cabecera decía **46** y la lista enseñaba **44**.
 *
 * Mientras fueron dos franjas separadas —cuatro números arriba, cuatro
 * pastillas debajo— nadie las comparó. Al hacer que la cifra SEA el filtro, la
 * contradicción salió a la primera.
 *
 * ============================================================================
 * POR QUÉ UNA FUNCIÓN Y NO UNA PRUEBA QUE LOS COMPARE
 * ============================================================================
 *
 * Se podría haber dejado los dos cálculos y poner un guardia que avisara si se
 * separan otra vez. Pero entonces la regla sigue escrita dos veces, y dos
 * copias de una regla se separan: es lo que acaba de pasar.
 *
 * Con esto no hay nada que comparar. La cifra es `censo.filter(pasaElFiltro(f))`
 * y la lista es `censo.filter(pasaElFiltro(f))`, con la misma `f`. No pueden
 * discrepar porque son la misma cuenta hecha dos veces.
 */

export type FiltroCenso = 'Todos' | 'Piden la baja' | 'Debe' | EstadoHermano

/** Lo mínimo que hace falta saber de un hermano para filtrarlo. */
export interface HermanoFiltrable {
  id: string
  estado: EstadoHermano
  civil?: boolean
  bajaSolicitada?: boolean
}

/**
 * ¿Pasa este hermano el filtro?
 *
 * `situacionDe` se pasa de fuera porque la situación de cuota NO está en la
 * ficha: sale de cruzar los recibos del ejercicio con el censo, y eso lo tiene
 * la pantalla. Pasarlo como función —y no la situación ya calculada— evita
 * tener que resolverla para los filtros que no la miran, que son casi todos.
 */
export function pasaElFiltro(
  h: HermanoFiltrable,
  filtro: FiltroCenso,
  situacionDe: (id: string) => SituacionCuota,
): boolean {
  switch (filtro) {
    case 'Todos':
      return true
    /*
     * «ACTIVOS» ES `esMiembro` Y NO `estado === 'Activo'`. Un alta nueva es
     * miembro de pleno derecho, así que sale en «Activos» Y en «Altas nuevas»:
     * no es un fallo, es que son dos preguntas distintas sobre la misma
     * persona. El hermano civil no cuenta, que es la otra mitad de `esMiembro`.
     */
    case 'Activo':
      return esMiembro(h)
    case 'Debe':
      return situacionDe(h.id) === 'debe'
    case 'Piden la baja':
      return Boolean(h.bajaSolicitada && h.estado !== 'Baja')
    default:
      return h.estado === filtro
  }
}

/** Cuántos pasan. Es lo que enseña cada cifra de la cabecera. */
export function cuantosPasan(
  censo: HermanoFiltrable[],
  filtro: FiltroCenso,
  situacionDe: (id: string) => SituacionCuota,
): number {
  return censo.reduce((n, h) => n + (pasaElFiltro(h, filtro, situacionDe) ? 1 : 0), 0)
}

/**
 * EL FILTRO DEL CENSO, QUE ES TAMBIÉN EL QUE CUENTA LAS CIFRAS.
 *
 * ============================================================================
 * EL FALLO QUE TAPA, QUE NO SE VIO EN TRES MESES
 * ============================================================================
 *
 * La pantalla del censo tenía cuatro cifras arriba y cuatro pastillas debajo
 * con el mismo recuento. Dos cálculos distintos sobre los mismos datos, y se
 * habían separado: la cifra de «Activos» contaba `esMiembro` —el que no está
 * de baja y no es civil, el nuevo incluido— y el filtro pedía
 * `estado === 'Activo'` a secas.
 *
 * Medido en la pantalla de ejemplo: la cabecera decía **46** y la lista
 * enseñaba **44**, justo los dos de «Altas nuevas».
 *
 * No lo vio nadie porque estaban en franjas distintas y nadie compara un
 * número con una lista que hay que pulsar para ver. Salió a la primera al
 * hacer que la cifra FUESE el filtro.
 *
 * ============================================================================
 * POR QUÉ ESTAS COMPROBACIONES Y NO «QUE LOS DOS NÚMEROS COINCIDAN»
 * ============================================================================
 *
 * Que coincidan ya no se puede romper: son la misma función llamada dos veces
 * (`lib/censoFiltro.ts`). Comparar eso sería comprobar que 2 + 2 sigue dando
 * lo mismo que 2 + 2.
 *
 * Lo que sí se puede romper es la REGLA: que alguien «arregle» Activos para
 * que no incluya a los nuevos, o se deje fuera a los civiles, o cuente a los
 * de baja. Eso es lo que se fija aquí, caso a caso y con el motivo escrito.
 */
export default async function ({ cargar, caso }) {
  const m = await cargar('src/lib/censoFiltro.ts')

  const censo = [
    { id: 'a', estado: 'Activo' },
    { id: 'b', estado: 'Activo' },
    { id: 'c', estado: 'Nuevo' },
    { id: 'd', estado: 'Baja' },
    { id: 'e', estado: 'Activo', civil: true },
    { id: 'f', estado: 'Activo', bajaSolicitada: true },
    { id: 'g', estado: 'Baja', bajaSolicitada: true },
  ]
  /* Quién debe. Se pasa de fuera porque no está en la ficha: sale de cruzar
     los recibos del ejercicio con el censo, y eso lo tiene la pantalla. */
  const deben = new Set(['b', 'c'])
  const situacionDe = (id) => (deben.has(id) ? 'debe' : 'alCorriente')

  const quienes = (f) => censo.filter((h) => m.pasaElFiltro(h, f, situacionDe)).map((h) => h.id)

  caso('«Todos» es el censo entero, civiles y bajas incluidos', 7, quienes('Todos').length)

  /*
   * «ACTIVOS» = `esMiembro`. Las tres mitades de la regla, cada una con su
   * motivo:
   *   · EL NUEVO ENTRA. Un alta nueva es hermano de pleno derecho. Es la que
   *     estaba mal: salía en la cifra y no en la lista.
   *   · EL CIVIL NO. No es hermano de la hermandad aunque tenga ficha y
   *     acceso; el padrón que se lleva al cabildo de cuentas no lo cuenta.
   *   · EL DE BAJA, TAMPOCO.
   */
  caso('«Activos» incluye al alta nueva', true, quienes('Activo').includes('c'))
  caso('«Activos» no cuenta al hermano civil', false, quienes('Activo').includes('e'))
  caso('«Activos» no cuenta al de baja', false, quienes('Activo').includes('d'))
  caso('o sea: a, b, c y f', ['a', 'b', 'c', 'f'], quienes('Activo'))

  /* Y por eso un alta nueva sale en DOS cifras. No es un fallo. */
  caso('«Altas nuevas» es solo el nuevo', ['c'], quienes('Nuevo'))
  caso('el nuevo está en las dos', true,
    quienes('Activo').includes('c') && quienes('Nuevo').includes('c'))

  caso('«Debe» sale de la situación de cuota, no del estado', ['b', 'c'], quienes('Debe'))

  /* Quien ya está de baja no «pide la baja»: ya se la dieron. */
  caso('«Piden la baja» excluye a quien ya está de baja', ['f'], quienes('Piden la baja'))

  caso('«Baja» es el estado, y ahí sí entran los dos', ['d', 'g'], quienes('Baja'))

  /*
   * Y QUE «ACTIVOS» SIGA SALIENDO DE `esMiembro` Y NO DE UNA COPIA. `censo.prueba.mjs`
   * vigila que ninguna pantalla se invente su recuento; desde que el censo cuenta
   * por aquí, el que tiene que llamar a `esMiembro` es este fichero. Si alguien
   * escribiera la regla a mano («estado !== Baja && !civil»), las dos pruebas
   * seguirían en verde y habría otra vez dos copias de la misma regla.
   */
  const fuente = await (await import('./fuentes.mjs')).fuente('src/lib/censoFiltro.ts')
  caso('la regla de «Activos» es esMiembro, no una copia escrita a mano', true,
    /return esMiembro\(h\)/.test(fuente))

  /* `cuantosPasan` es lo que enseña cada cifra de la cabecera. */
  for (const f of ['Todos', 'Activo', 'Nuevo', 'Debe', 'Baja', 'Piden la baja']) {
    caso(`la cifra de «${f}» cuenta lo mismo que su lista`,
      quienes(f).length, m.cuantosPasan(censo, f, situacionDe))
  }
}

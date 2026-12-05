/**
 * CÓMO HA IDO ENTRANDO EL DINERO DE UNA CAMPAÑA, MES A MES.
 *
 * ============================================================================
 * POR QUÉ NO VALEN LOS DOCE MESES DEL CALENDARIO
 * ============================================================================
 *
 * Una campaña no cabe en el año natural: el besapiés se abre en noviembre y se
 * cierra en marzo. Pintada sobre los doce meses, el dato sale partido en dos
 * trozos —uno en cada punta— con ocho columnas vacías en medio.
 *
 * Así que los periodos son los SUYOS: del mes de la primera aportación al de
 * la última, o hasta hoy si sigue abierta.
 *
 * ============================================================================
 * LO QUE SE PRUEBA AQUÍ, Y POR QUÉ CADA COSA
 * ============================================================================
 *
 *   · Que la suma de las columnas dé EXACTAMENTE lo que dice la barra de
 *     progreso. Si no diera, una de las dos miente, y las dos están en la
 *     misma pantalla a dos centímetros una de otra.
 *   · Que los meses vacíos de dentro del tramo SALGAN. Un mes en blanco dice
 *     que la campaña estuvo parada, que es justo lo que se mira para saber si
 *     hay que empujar.
 *   · Que una campaña ABIERTA llegue hasta hoy aunque lleve meses sin recibir
 *     nada. Cortarla en la última aportación la deja con buena cara justo
 *     cuando hay que preocuparse.
 *   · Que las fechas en español cuenten igual que las ISO. `movimientos.fecha`
 *     es texto y lleva las dos; cortar la cadena a mano dejaría la gráfica en
 *     blanco en media hermandad. Es el fallo que cazó el navegador al hacer
 *     las gráficas de la portada.
 */
export default async function ({ cargar, caso }) {
  const m = await cargar('src/lib/recaudaciones.ts')

  const campana = (extra = {}) => ({
    id: 'r1', nombre: 'Paso nuevo', descripcion: '', objetivo: 10000,
    fechaInicio: '2025-11-01', estado: 'abierta', enLaWeb: false,
    creadaEn: '2025-11-01', partidas: [], ...extra,
  })
  let n = 0
  const mov = (fecha, importe, extra = {}) => ({
    id: `m${(n += 1)}`, fecha, importe, tipo: 'Ingreso', concepto: 'Donativo',
    categoria: 'Donativos', origen: 'campana:r1:ap1', ...extra,
  })

  /*
   * --- EL TRAMO ES EL DE LA CAMPAÑA, NO EL DEL CALENDARIO ---
   *
   * Noviembre a enero: tres columnas, no doce.
   */
  const cerrada = campana({ estado: 'cerrada' })
  const tresMeses = m.porMesesDeLaCampana(
    [mov('2025-11-10', 100), mov('2025-12-05', 50), mov('2026-01-20', 25)], cerrada,
  )
  caso('una campaña de tres meses tiene tres columnas', 3, tresMeses.etiquetas.length)
  caso('y están en orden, con el año', ['nov 25', 'dic 25', 'ene 26'], tresMeses.etiquetas)
  caso('con lo de cada mes', [100, 50, 25], tresMeses.valores)

  /*
   * --- LOS MESES VACÍOS DE DENTRO SALEN ---
   *
   * Si noviembre y enero tienen y diciembre no, diciembre sale en cero. Sin
   * esto, noviembre quedaría pegado a enero como si fueran seguidos.
   */
  const conHueco = m.porMesesDeLaCampana(
    [mov('2025-11-10', 100), mov('2026-01-20', 25)], cerrada,
  )
  caso('el mes parado de en medio sale, y sale en cero', ['nov 25', 'dic 25', 'ene 26'], conHueco.etiquetas)
  caso('con su cero', [100, 0, 25], conHueco.valores)

  /*
   * --- LAS DOS FORMAS DE ESCRIBIR LA FECHA CUENTAN IGUAL ---
   */
  const enEspanol = m.porMesesDeLaCampana(
    [mov('10 nov 2025', 100), mov('05 dic 2025', 50), mov('20 ene 2026', 25)], cerrada,
  )
  /*
   * CONTRA EL VALOR ESCRITO, NO CONTRA EL OTRO RESULTADO. La primera versión
   * comparaba `enEspanol.valores` con `tresMeses.valores`, y cuando los dos
   * salieron VACÍOS por otro motivo el caso se puso verde comparando `[]` con
   * `[]`. Una comprobación que se compara consigo misma no comprueba nada.
   */
  caso('una fecha en español cuenta igual que una ISO', [100, 50, 25], enEspanol.valores)
  caso('y cae en el mismo mes', ['nov 25', 'dic 25', 'ene 26'], enEspanol.etiquetas)

  /*
   * --- LOS GASTOS SE RESTAN DE SU MES ---
   *
   * Una campaña tiene gastos —la imprenta de las huchas— y enseñar lo bruto
   * como si fuera lo disponible es mentir sobre cuánto falta.
   */
  const conGasto = m.porMesesDeLaCampana(
    [mov('2025-11-10', 100), mov('2025-11-20', 30, { tipo: 'Gasto', concepto: 'Huchas' })], cerrada,
  )
  caso('un gasto resta en el mes en que se pagó', [70], conGasto.valores)

  /*
   * --- Y LA SUMA CUADRA CON LA BARRA DE PROGRESO ---
   *
   * Las dos están en la misma pantalla a dos centímetros una de otra.
   */
  const lista = [
    mov('2025-11-10', 100), mov('2025-11-20', 30, { tipo: 'Gasto' }),
    mov('2025-12-05', 50.55), mov('2026-01-20', 25.45),
  ]
  const suma = m.porMesesDeLaCampana(lista, cerrada).valores.reduce((a, b) => a + b, 0)
  caso('la suma de las columnas es lo que dice la barra',
    m.loRecaudado(lista, cerrada), Math.round(suma * 100) / 100)

  /*
   * --- UNA CAMPAÑA ABIERTA LLEGA HASTA HOY ---
   *
   * Aunque lleve tres meses sin recibir nada. Esos tres meses en blanco son
   * el dato.
   */
  const parada = m.porMesesDeLaCampana(
    [mov('2026-01-10', 100)], campana({ estado: 'abierta' }), new Date(2026, 3, 15),
  )
  caso('una campaña abierta y parada enseña los meses parados',
    ['ene 26', 'feb 26', 'mar 26', 'abr 26'], parada.etiquetas)
  caso('en blanco', [100, 0, 0, 0], parada.valores)
  /*
   * Y una CERRADA se corta en su última aportación: alargarla hasta hoy le
   * pondría una cola de ceros que no significa nada, porque ya no puede
   * entrar dinero.
   */
  const yaCerrada = m.porMesesDeLaCampana(
    [mov('2026-01-10', 100)], campana({ estado: 'cerrada' }), new Date(2026, 3, 15),
  )
  caso('una cerrada se corta en la última aportación', ['ene 26'], yaCerrada.etiquetas)

  /*
   * --- SIN NADA, NADA ---
   *
   * Una campaña recién abierta no tiene ni un donativo. Devolver doce
   * columnas en cero haría que la pantalla pintase una gráfica vacía, que se
   * lee como «esto no funciona» en vez de como «todavía no hay nada».
   */
  const vacia = m.porMesesDeLaCampana([], campana())
  caso('una campaña sin aportaciones no devuelve columnas', 0, vacia.etiquetas.length)

  /*
   * --- TOPE DE 24 MESES ---
   *
   * Una campaña de cinco años daría sesenta columnas de tres píxeles. Se
   * queda con los dos últimos años, que es lo que se puede leer.
   */
  const larga = m.porMesesDeLaCampana(
    [mov('2020-01-10', 100), mov('2026-01-10', 100)], campana({ estado: 'cerrada' }),
  )
  caso('una campaña muy larga se queda en 24 columnas', 24, larga.etiquetas.length)
  caso('y la última es la del último movimiento', 'ene 26', larga.etiquetas[23])
}

/**
 * INFORMES: los documentos que salen de la hermandad en papel.
 *
 * ----------------------------------------------------------------------------
 * POR QUÉ ESTA PANTALLA ES DELICADA AUNQUE SOLO LEA
 * ----------------------------------------------------------------------------
 *
 * No escribe nada. Pero aquí se imprime la MEMORIA ANUAL y el ESTADO DE
 * CUENTAS, que son los documentos que se llevan al cabildo general y se
 * entregan en la diócesis. Un informe con las cifras mal no es un bug de
 * pantalla: es un papel firmado con cifras que no son.
 *
 * Y el fallo de esa clase no se ve, porque un total mal cuadra consigo mismo.
 * Esta pantalla ya imprimió un estado de cuentas con las cuatro partidas de
 * ingresos y las doce de gastos a 0,00 €, con el saldo a 31 de diciembre en
 * 0,00, sin un aviso — y nada lo delataba hasta comparar con el extracto del
 * banco. La causa: era la ÚNICA página de datos que no montaba
 * `useSupabaseTable`, así que trabajaba con lo que otra pantalla hubiera dejado
 * espejado, o con nada.
 *
 * De ahí las dos reglas de este fichero:
 *
 *   1. TODO SE MONTA CON `useSupabaseTable`. Las cinco tablas que hacen falta
 *      (hermanos, cuotas, papeletas, movimientos, enseres), de solo lectura.
 *   2. `construirInformes()` RECIBE LOS DATOS, no los lee. Es una función pura
 *      con las cinco colecciones por parámetro, y por eso se puede probar.
 *
 * ----------------------------------------------------------------------------
 * UNA SOLA FUENTE POR PREGUNTA
 * ----------------------------------------------------------------------------
 *
 * Los cuatro recuadros de arriba salen de LO MISMO que los informes de abajo, y
 * no era así: los recuadros se leían del navegador con `leerDatos` mientras los
 * informes venían de la base, o sea dos fuentes para la misma pregunta. En un
 * navegador recién estrenado el Balance salía 0 € con los informes de debajo
 * enseñando las cifras de verdad, en la misma pantalla. Y encima la lista de
 * dependencias estaba vacía, así que se calculaban una vez al abrir y se
 * quedaban congelados aunque los datos llegaran un segundo después — que es lo
 * normal, porque llegan por la red.
 *
 * Si añades un número a esta pantalla, sale de los mismos `useSupabaseTable` de
 * arriba. Nunca de `leerDatos`.
 *
 * ----------------------------------------------------------------------------
 * LA CUENTA DE PÉRDIDAS Y GANANCIAS
 * ----------------------------------------------------------------------------
 *
 * `SeccionPyG` + `lib/repartos.ts`. Las reglas porcentuales reparten un gasto
 * entre partidas (la luz de la casa de hermandad entre culto y mantenimiento),
 * y NO escriben apuntes en Tesorería nunca: son una forma de LEER los apuntes
 * que ya hay. Si escribieran, habría dos verdades sobre el mismo dinero.
 *
 * ----------------------------------------------------------------------------
 * IMPRIMIR
 * ----------------------------------------------------------------------------
 *
 * Se monta el documento, se llama a `window.print()` y se recoge con
 * `afterprint`, que dispara se haya aceptado o cancelado — más una red de
 * seguridad a los diez segundos por si un navegador viejo no lo lanza, porque
 * entonces la pantalla se quedaría en modo impresión para siempre. El CSS de
 * impresión vive en `styles/`; ojo con el TEMA OSCURO, que ya dejó un papel en
 * blanco (fondo oscuro que la impresora no pinta, texto claro que sí).
 */
import { IconoHermanos, IconoMonedas, IconoPapeleta, IconoBalanza, IconoDocumento } from '../../components/Iconos'
import { useEffect, useMemo, useState } from 'react'
import InformeImpreso from '../../components/InformeImpreso'
import EstadoCuentas from '../../components/EstadoCuentas'
import CuentaResultados from '../../components/CuentaResultados'
import MemoriaEjercicio from '../../components/MemoriaEjercicio'
import AvisoDeCampo from '../../components/AvisoDeCampo'
import { anioDelMovimiento, cuentaDeResultados } from '../../lib/perdidasYGanancias'
import {
  useRepartos, problemaDeReparto, seRepartenDeMas, comoSeLeeElReparto,
  nombreDelTipo, queLeHaceAlResultado,
  porcentajeDe, type Reparto, type TipoReparto,
} from '../../lib/repartos'
import { CATEGORIAS_INGRESO, CATEGORIAS_GASTO } from '../../data/movimientos'
import { nuevoId } from '../../lib/supabaseSync'
import Drawer from '../../components/Drawer'
import TablaAncha from '../../components/TablaAncha'
import { useAuth } from '../../context/AuthContext'
import { useHermandadSettings } from '../../lib/hermandadSettings'
import { sumaEuros, formatCurrency, formatDate, importeDeTexto } from '../../lib/format'
import { toCsv, descargarArchivo } from '../../lib/csv'
import { descargarExcel, type HojaExcel, type ValorCelda } from '../../lib/escribirExcel'
import { construirMemoria, aniosConMemoria } from '../../lib/memoria'
import { HERMANOS_INICIALES, type Hermano } from '../../data/hermanos'
import { CUOTAS_INICIALES, type Cuota } from '../../data/cuotas'
import { PAPELETAS_INICIALES, type Papeleta } from '../../data/papeletas'
import { MOVIMIENTOS_INICIALES, type Movimiento } from '../../data/movimientos'
import { ENSERES_INICIALES, type Enser } from '../../data/enseres'
import { useSupabaseTable } from '../../lib/supabaseSync'
import { hermanoToRow, rowToHermano } from '../../lib/db/hermanos'
import { cuotaToRow, rowToCuota } from '../../lib/db/cuotas'
import { papeletaToRow, rowToPapeleta } from '../../lib/db/papeletas'
import { movimientoToRow, rowToMovimiento } from '../../lib/db/movimientos'
import { enserToRow, rowToEnser } from '../../lib/db/enseres'
import { useTramos, etiquetaTramo, type Tramo } from '../../lib/tramos'
import { etiquetaDeSituacion, situacionDeTodos } from '../../lib/estadoCuotaHermano'
import { ejercicioDeCuotas } from '../../lib/cuotasEmision'
import { repartoCompleto } from '../../lib/cortejo'
import { CLAVES_DATOS } from '../../lib/persistencia'
import { getCampana } from '../../lib/campana'
import { getCamposPropios, valorLegible } from '../../lib/camposPropios'
import { filaQueAbre } from '../../lib/foco'
import { esMiembro } from '../../lib/hermanoFicha'

interface Informe {
  id: string
  titulo: string
  modulo: string
  descripcion: string
  resumen: { etiqueta: string; valor: string }[]
  columnas: string[]
  filas: (string | number)[][]
}

/**
 * Los informes, calculados sobre los datos QUE SE LE PASAN.
 *
 * Antes los leía él mismo del navegador con `leerDatos`. Y esta es la única
 * página de datos que no montaba `useSupabaseTable`, así que trabajaba con lo
 * que otra pantalla hubiera dejado espejado — o con nada.
 *
 * El destrozo concreto: el ESTADO DE CUENTAS, que es el documento que se lleva
 * al cabildo general y se entrega en la diócesis, se imprimía con las cuatro
 * partidas de ingresos y las doce de gastos a 0,00 €. Total ingresos 0,00,
 * total gastos 0,00, saldo a 31 de diciembre 0,00. Sin un aviso. Y como el
 * total cuadra consigo mismo, nada delata el error hasta que alguien compara
 * con el extracto del banco.
 *
 * La variante silenciosa era aún más probable: imprimir con la foto de hace un
 * mes, sin los movimientos posteriores.
 */
function construirInformes(
  tramos: Tramo[],
  hermanosActuales: Hermano[],
  cuotasActuales: Cuota[],
  papeletasTodas: Papeleta[],
  movimientosActuales: Movimiento[],
  enseresActuales: Enser[],
): Informe[] {
  const anioCampana = getCampana().anio
  const papeletasActuales = papeletasTodas.filter((p) => p.anio === anioCampana)

  const camposPropios = getCamposPropios().filter((c) => c.nombre.trim())
  const hermanoDe = (id: string) => hermanosActuales.find((h) => h.id === id)

  // «Nuevo» también es miembro: ver esMiembro(). Este número se imprime.
  const activos = hermanosActuales.filter(esMiembro).length
  const nuevos = hermanosActuales.filter((h) => h.estado === 'Nuevo').length
  const bajas = hermanosActuales.filter((h) => h.estado === 'Baja').length
  /*
   * QUIÉN ESTÁ AL DÍA, SACADO DE SUS RECIBOS.
   *
   * Antes salía de `h.cuotaAlDia`, un booleano guardado en la ficha que nadie
   * actualizaba nunca al cobrar: se ponía en falso al dar de alta y ahí se
   * quedaba. Así que el padrón que se lleva al cabildo decía que no estaba al
   * día NADIE, con la caja llena.
   *
   * Los civiles siguen sin contar ni arriba ni abajo —su situación es
   * `noAplica`—: no se les emite cuota, así que contarlos como morosos bajaría
   * el número del documento por una deuda que no existe.
   */
  // Sin `useMemo`: esto NO es un componente, es la función que arma los
  // informes con los datos que se le pasan. Un hook aquí dentro se saltaría el
  // orden de llamada de React.
  const situacionesDeCuota = new Map(
    situacionDeTodos(cuotasActuales, hermanosActuales, ejercicioDeCuotas(cuotasActuales))
      .map((x) => [x.hermano.id, x.situacion]),
  )
  const alDia = hermanosActuales.filter((h) => situacionesDeCuota.get(h.id) === 'alDia').length
  const sinIban = hermanosActuales.filter((h) => !h.iban).length

  /*
   * CON `sumaEuros`, Y NO CON UN `reduce` A PELO.
   *
   * Estas cuatro cifras son las que se imprimen y se llevan al cabildo, y eran
   * las únicas del fichero que sumaban a pelo: las de papeletas y las del
   * libro de cuentas ya iban por aquí.
   *
   * Lo que se lleva por delante un `reduce` a pelo es UN SOLO importe malo.
   * Basta con que uno venga vacío para que la suma entera sea NaN y el informe
   * diga «NaN €» en Cobrado; y si viene como TEXTO —que pasa: Postgres
   * devuelve las columnas `numeric` como cadena, y una copia guardada en el
   * navegador por una versión anterior puede traerla así— el `+` concatena y
   * salen «12060,1060 €». Un dato malo entre seiscientos buenos no puede
   * borrar los seiscientos.
   */
  const cobrado = sumaEuros(cuotasActuales.filter((c) => c.estado === 'Pagada').map((c) => c.importe))
  const pendiente = sumaEuros(cuotasActuales.filter((c) => c.estado === 'Pendiente').map((c) => c.importe))
  const devuelto = sumaEuros(cuotasActuales.filter((c) => c.estado === 'Devuelta').map((c) => c.importe))
  /**
   * «En mora» es dinero que se debe, y no salía en ninguna cifra.
   *
   * El informe de recaudación enseñaba Cobrado, Pendiente y Devuelto. Un
   * recibo que la tesorería pasa a «En mora» dejaba de estar en «Pendiente» y
   * no entraba en ningún otro sitio: desaparecía de las cuentas. La deuda que
   * se lleva al cabildo salía más baja de lo que era, justo en los recibos que
   * más preocupan.
   */
  const enMora = sumaEuros(cuotasActuales.filter((c) => c.estado === 'En mora').map((c) => c.importe))
  const porCobrar = sumaEuros([pendiente, enMora])
  const domiciliadas = cuotasActuales.filter((c) => c.domiciliada).length

  const recaudadoPapeletas = sumaEuros(papeletasActuales.filter((p) => p.estado !== 'Anulada').map((p) => p.importe))
  const entregadas = papeletasActuales.filter((p) => p.estado === 'Entregada').length
  const pendientesPapeleta = papeletasActuales.filter((p) => p.estado === 'Solicitada' || p.estado === 'Asignada').length

  const asignaciones = repartoCompleto(tramos, papeletasActuales, hermanoDe, new Set())
  const ocupacionPorTramo = new Map<string, { ocupados: number; excedidos: number }>()
  asignaciones.forEach((a) => {
    if (!a.tramo) return
    const e = ocupacionPorTramo.get(a.tramo.id) ?? { ocupados: 0, excedidos: 0 }
    if (a.estado === 'Excede aforo') e.excedidos += 1
    else e.ocupados += 1
    ocupacionPorTramo.set(a.tramo.id, e)
  })
  const filasCortejo = tramos.map((t) => ({
    tramo: t,
    ocupados: ocupacionPorTramo.get(t.id)?.ocupados ?? 0,
    excedidos: ocupacionPorTramo.get(t.id)?.excedidos ?? 0,
  }))
  const excedenAforoTotal = filasCortejo.reduce((s, f) => s + f.excedidos, 0)
  const aforoTotal = tramos.reduce((s, t) => s + t.capacidad, 0)
  const ocupadosTotal = filasCortejo.reduce((s, f) => s + f.ocupados, 0)

  const ingresos = sumaEuros(movimientosActuales.filter((m) => m.tipo === 'Ingreso').map((m) => m.importe))
  const gastos = sumaEuros(movimientosActuales.filter((m) => m.tipo === 'Gasto').map((m) => m.importe))
  const balanceConciliado = sumaEuros(
    movimientosActuales
      .filter((m) => m.estado === 'Conciliado')
      .map((m) => (m.tipo === 'Ingreso' ? Number(m.importe) : -Number(m.importe))),
  )
  const porConciliar = movimientosActuales.filter((m) => m.estado === 'Pendiente').length

  const valorAsegurado = enseresActuales.filter((e) => e.valorAsegurado !== null).reduce(
    (s, e) => s + (e.valorAsegurado ?? 0),
    0,
  )
  const enPrestamo = enseresActuales.filter((e) => e.prestadoA !== null).length
  const necesitaRestauracion = enseresActuales.filter((e) => e.estadoConservacion === 'Necesita restauración').length

  return [
    {
      id: 'padron',
      titulo: 'Padrón de hermanos',
      modulo: 'Hermanos',
      descripcion: 'Censo completo con estado, antigüedad y contacto.',
      resumen: [
        { etiqueta: 'Total', valor: String(hermanosActuales.length) },
        { etiqueta: 'Activos', valor: String(activos) },
        { etiqueta: 'Nuevos', valor: String(nuevos) },
        { etiqueta: 'Bajas', valor: String(bajas) },
        { etiqueta: 'Con cuota al día', valor: String(alDia) },
        { etiqueta: 'Sin IBAN', valor: String(sinIban) },
      ],
      // Los campos propios de la hermandad se listan también: si se molestan en
      // apuntar la talla de túnica, el padrón tiene que poder sacarla.
      // «Cuota» y no «Cuota al día»: ya no es un sí/no. Un «No» no distinguía
      // al que debe del que no tiene ningún recibo emitido, y en el padrón del
      // cabildo esas dos cosas se arreglan de manera muy distinta.
      columnas: ['Nº', 'Nombre', 'Estado', 'Antigüedad', 'Email', 'Teléfono', 'Cuota', ...camposPropios.map((c) => c.nombre)],
      filas: hermanosActuales.map((h) => [
        // Los de baja tienen numero 0, no un número real: en papel eso se lee
        // como «el hermano cero». Se pinta igual que en el resto de la app.
        h.numero > 0 ? h.numero : '—', h.nombre, h.estado, h.antiguedad, h.email, h.telefono,
        etiquetaDeSituacion(situacionesDeCuota.get(h.id) ?? 'sinEmitir').texto,
        ...camposPropios.map((c) => valorLegible(c, h.campos?.[c.id])),
      ]),
    },
    {
      id: 'cuotas',
      titulo: 'Recaudación de cuotas',
      modulo: 'Cuotas',
      descripcion: 'Recibos emitidos, cobrados, pendientes, en mora y devueltos.',
      resumen: [
        { etiqueta: 'Cobrado', valor: formatCurrency(cobrado) },
        { etiqueta: 'Pendiente', valor: formatCurrency(pendiente) },
        { etiqueta: 'En mora', valor: formatCurrency(enMora) },
        { etiqueta: 'Total por cobrar', valor: formatCurrency(porCobrar) },
        { etiqueta: 'Devuelto', valor: formatCurrency(devuelto) },
        { etiqueta: 'Domiciliadas', valor: `${domiciliadas} de ${cuotasActuales.length}` },
      ],
      columnas: ['Nº recibo', 'Hermano', 'Concepto', 'Importe', 'Estado', 'Emisión', 'Cobro'],
      filas: cuotasActuales.map((c) => [
        c.numero, hermanoDe(c.hermanoId)?.nombre ?? '—', c.concepto, formatCurrency(c.importe), c.estado, c.fechaEmision, c.fechaCobro,
      ]),
    },
    {
      id: 'papeletas',
      titulo: 'Papeletas de sitio',
      modulo: 'Papeletas',
      descripcion: 'Papeletas emitidas por tramo, con su importe y estado.',
      resumen: [
        { etiqueta: 'Emitidas', valor: String(papeletasActuales.length) },
        { etiqueta: 'Recaudado', valor: formatCurrency(recaudadoPapeletas) },
        { etiqueta: 'Entregadas', valor: String(entregadas) },
        { etiqueta: 'Pendientes', valor: String(pendientesPapeleta) },
      ],
      columnas: ['Nº', 'Hermano', 'Tramo', 'Importe', 'Estado', 'Solicitud'],
      filas: papeletasActuales.map((p) => {
        const tramo = tramos.find((t) => t.id === p.tramoId)
        return [
          p.numero, hermanoDe(p.hermanoId)?.nombre ?? '—', tramo ? etiquetaTramo(tramo) : 'Sin tramo',
          formatCurrency(p.importe), p.estado, p.fechaSolicitud,
        ]
      }),
    },
    {
      id: 'cortejo',
      titulo: 'Ocupación del cortejo',
      modulo: 'Cortejo',
      descripcion: 'Aforo y ocupación real de cada tramo, según las papeletas emitidas.',
      resumen: [
        { etiqueta: 'Aforo total', valor: String(aforoTotal) },
        { etiqueta: 'Ocupados', valor: String(ocupadosTotal) },
        { etiqueta: 'Libres', valor: String(Math.max(0, aforoTotal - ocupadosTotal)) },
        { etiqueta: 'Exceden aforo', valor: String(excedenAforoTotal) },
      ],
      columnas: ['Tramo', 'Cuerpo', 'Aforo', 'Ocupados', 'Libres', 'Exceden aforo'],
      filas: filasCortejo.map(({ tramo, ocupados, excedidos }) => [
        tramo.nombre, tramo.cuerpo, tramo.capacidad, ocupados, Math.max(0, tramo.capacidad - ocupados), excedidos,
      ]),
    },
    {
      id: 'tesoreria',
      titulo: 'Tesorería',
      modulo: 'Tesorería',
      descripcion: 'Ingresos y gastos registrados, conciliados o pendientes.',
      resumen: [
        { etiqueta: 'Ingresos', valor: formatCurrency(ingresos) },
        { etiqueta: 'Gastos', valor: formatCurrency(gastos) },
        { etiqueta: 'Saldo conciliado', valor: formatCurrency(balanceConciliado) },
        { etiqueta: 'Por conciliar', valor: String(porConciliar) },
      ],
      columnas: ['Nº', 'Fecha', 'Concepto', 'Categoría', 'Tipo', 'Importe', 'Cuenta', 'Estado'],
      filas: movimientosActuales.map((m) => [
        m.numero, m.fecha, m.concepto, m.categoria, m.tipo,
        `${m.tipo === 'Gasto' ? '−' : '+'}${formatCurrency(m.importe)}`, m.cuenta, m.estado,
      ]),
    },
    {
      id: 'inventario',
      titulo: 'Inventario',
      modulo: 'Inventario',
      descripcion: 'Enseres registrados, su valor asegurado y su estado de conservación.',
      resumen: [
        { etiqueta: 'Total enseres', valor: String(enseresActuales.length) },
        { etiqueta: 'Valor asegurado', valor: formatCurrency(valorAsegurado) },
        { etiqueta: 'En préstamo', valor: String(enPrestamo) },
        { etiqueta: 'Necesitan restauración', valor: String(necesitaRestauracion) },
      ],
      columnas: ['Nº', 'Nombre', 'Categoría', 'Ubicación', 'Conservación', 'Valor asegurado', 'Prestado a'],
      filas: enseresActuales.map((e) => [
        e.numero, e.nombre, e.categoria, e.ubicacion, e.estadoConservacion,
        e.valorAsegurado !== null ? formatCurrency(e.valorAsegurado) : 'Sin asegurar', e.prestadoA ?? '—',
      ]),
    },
  ]
}

export default function Informes() {
  const { user } = useAuth()
  const fallbackNombre = (user?.user_metadata?.hermandad as string | undefined) ?? ''
  const hermandad = useHermandadSettings(fallbackNombre)

  const tramos = useTramos()
  // Las mismas tablas que usan Hermanos, Cuotas, Papeletas y Tesorería. Sin
  // esto, esta pantalla imprimía documentos contables sobre una foto vieja del
  // navegador, o sobre nada.
  const [hermanos] = useSupabaseTable<Hermano>('hermanos', CLAVES_DATOS.hermanos, HERMANOS_INICIALES, hermanoToRow, rowToHermano, 'numero')
  const [cuotas] = useSupabaseTable<Cuota>('cuotas', CLAVES_DATOS.cuotas, CUOTAS_INICIALES, cuotaToRow, rowToCuota)
  const [papeletas] = useSupabaseTable<Papeleta>('papeletas', CLAVES_DATOS.papeletas, PAPELETAS_INICIALES, papeletaToRow, rowToPapeleta)
  const [movimientos] = useSupabaseTable<Movimiento>('movimientos', CLAVES_DATOS.movimientos, MOVIMIENTOS_INICIALES, movimientoToRow, rowToMovimiento)
  const [enseres] = useSupabaseTable<Enser>('enseres', CLAVES_DATOS.enseres, ENSERES_INICIALES, enserToRow, rowToEnser)
  const informes = useMemo(
    () => construirInformes(tramos, hermanos, cuotas, papeletas, movimientos, enseres),
    [tramos, hermanos, cuotas, papeletas, movimientos, enseres],
  )
  const [selected, setSelected] = useState<Informe | null>(null)

  const generadoEl = useMemo(() => formatDate(new Date()), [])

  const movimientosEstado = movimientos
  const aniosDisponibles = useMemo(() => {
    // `anioDelMovimiento`, no un `.slice(-4)` suelto: lee tanto la fecha que
    // escribe a mano la secretaría («05 ene 2026») como la que escriben las
    // funciones del servidor («2026-01-05»), y aquí se coló la segunda con la
    // primera que no. Ver el porqué en `lib/perdidasYGanancias.ts`.
    const anios = new Set(
      movimientosEstado.map((m) => anioDelMovimiento(m.fecha)).filter((a) => a > 0),
    )
    anios.add(new Date().getFullYear())
    return Array.from(anios).sort((a, b) => b - a)
  }, [movimientosEstado])
  const [anioEstado, setAnioEstado] = useState(() => aniosDisponibles[0] ?? new Date().getFullYear())
  const saldoInicialEstado = useMemo(
    () =>
      sumaEuros(movimientosEstado
        // `> 0`: una fecha que no se ha podido leer no es «de antes de este
        // año», es que no se sabe de cuándo es. Meterla igual en el saldo de
        // arrastre lo infla sin que se note.
        .filter((m) => anioDelMovimiento(m.fecha) > 0 && anioDelMovimiento(m.fecha) < anioEstado)
        // Igual que el resto: por `sumaEuros`, para que un apunte con el
        // importe vacío no deje el saldo de arrastre en «NaN €».
        .map((m) => (m.tipo === 'Ingreso' ? Number(m.importe) : -Number(m.importe)))),
    [movimientosEstado, anioEstado],
  )
  const [repartos, setRepartos] = useRepartos()

  /* ══════════════════════════════════════════════════════════════════════
     LA MEMORIA DEL EJERCICIO

     Las cuentas están en `lib/memoria.ts` —función pura, con pruebas—, y
     aquí solo se elige el año y se enseña. Es el mismo reparto que el estado
     de cuentas: lo que se lee en voz alta delante de la hermandad se
     comprueba en el banco de pruebas, no mirando la pantalla.
     ══════════════════════════════════════════════════════════════════════ */
  const datosMemoria = useMemo(
    () => ({ hermanos, cuotas, papeletas, movimientos, tramos, enseres }),
    [hermanos, cuotas, papeletas, movimientos, tramos, enseres],
  )
  const aniosMemoria = useMemo(() => aniosConMemoria(datosMemoria), [datosMemoria])
  const [anioMemoria, setAnioMemoria] = useState(() => new Date().getFullYear())
  const memoria = useMemo(
    () => construirMemoria(anioMemoria, datosMemoria),
    [anioMemoria, datosMemoria],
  )
  const cuentaPyG = useMemo(
    () => cuentaDeResultados(movimientos, anioEstado, repartos),
    [movimientos, anioEstado, repartos],
  )

  /*
   * Solo un documento de impresión a la vez, y ahora son DOS: el Estado de
   * Cuentas y la cuenta de pérdidas y ganancias. Un booleano no vale —los dos
   * `.print-doc` se solaparían en el mismo folio— así que se guarda CUÁL se
   * está imprimiendo. El manejo de `afterprint` de abajo se comparte: escribir
   * esa trampa dos veces es cómo se arregla en una y se queda rota en la otra.
   */
  const [imprimiendo, setImprimiendo] = useState<null | 'estado' | 'pyg' | 'memoria'>(null)
  const imprimiendoEstado = imprimiendo !== null
  const setImprimiendoEstado = (v: boolean) => setImprimiendo(v ? 'estado' : null)
  useEffect(() => {
    if (!imprimiendoEstado) return
    /*
     * Se recoge con `afterprint`, no en la línea de abajo.
     *
     * `window.print()` NO promete devolver el control cuando el papel ya ha
     * salido: en Chrome espera a que se cierre el diálogo, pero en otros
     * navegadores vuelve enseguida y deja la impresión en marcha por detrás.
     * Quitando el documento en la línea siguiente, ahí se estaba tirando el
     * Estado de Cuentas MIENTRAS se imprimía, y lo que salía era un folio en
     * blanco. El estado de cuentas del ejercicio es el papel que se lleva al
     * cabildo de cuentas.
     *
     * `afterprint` dispara cuando la impresión ha terminado de verdad, se
     * haya aceptado o cancelado. Y por si un navegador viejo no lo lanza, hay
     * una red de seguridad a los diez segundos.
     */
    let recogido = false
    const recoger = () => {
      if (recogido) return
      recogido = true
      setImprimiendo(null)
    }
    window.addEventListener('afterprint', recoger, { once: true })
    const red = window.setTimeout(recoger, 10000)
    window.print()
    return () => {
      window.removeEventListener('afterprint', recoger)
      window.clearTimeout(red)
    }
  }, [imprimiendoEstado])

  /**
   * LOS CUATRO NÚMEROS DE ARRIBA SALEN DE LO MISMO QUE LOS INFORMES DE ABAJO.
   *
   * No era así, y en la misma pantalla se contradecían. Los informes ya venían
   * de la base —`useSupabaseTable`, ahí arriba—, pero estos cuatro recuadros
   * seguían leyéndose del navegador con `leerDatos`, que es lo que esta página
   * dejó de hacer hace tiempo (está contado en la cabecera del archivo). Dos
   * fuentes distintas para la misma pregunta.
   *
   * Lo que se veía, con la tesorería en la base diciendo 12.000 €:
   *
   *   · En un navegador recién estrenado —otro ordenador, o después de borrar
   *     los datos— `leerDatos` devuelve VACÍO cuando hay base de datos
   *     conectada (a propósito: ver `lib/persistencia.ts`). Así que el
   *     Balance salía 0 € y el censo 0 hermanos, con los informes de debajo
   *     enseñando las cifras de verdad.
   *   · Y en el ordenador de siempre salía la copia que ese navegador dejó la
   *     última vez, que es de la última visita, no de ahora.
   *
   * Y ENCIMA NO SE ACTUALIZABA NUNCA: la lista de dependencias estaba vacía,
   * así que esto se calculaba una vez al abrir la pantalla y se quedaba
   * congelado aunque los datos de la base llegaran un segundo después —que es
   * lo normal, porque llegan por la red—. Los informes de abajo sí se
   * recalculaban. De ahí que una misma pantalla dijera dos cosas.
   */
  const kpis = useMemo(() => {
    const anio = getCampana().anio
    const totalHermanos = hermanos.length
    const cobrado = sumaEuros(cuotas.filter((c) => c.estado === 'Pagada').map((c) => c.importe))
    const papeletasEmitidas = papeletas
      .filter((p) => p.anio === anio && p.estado !== 'Anulada' && p.estado !== 'Renuncia').length
    const balance = movimientos.filter((m) => m.estado === 'Conciliado').reduce(
      (s, m) => s + (m.tipo === 'Ingreso' ? m.importe : -m.importe),
      0,
    )
    return { totalHermanos, cobrado, papeletasEmitidas, balance }
  }, [hermanos, cuotas, papeletas, movimientos])

  function exportarCsv(informe: Informe) {
    const csv = toCsv(informe.columnas, informe.filas)
    descargarArchivo(`${informe.id}.csv`, csv)
  }

  /*
   * DE UN INFORME A UNA PESTAÑA DE EXCEL.
   *
   * Los informes se arman con los importes YA ESCRITOS —«3.600,50 €»—, porque
   * así se ven en pantalla, así se imprimen y así salen en el CSV. Pero una
   * columna de dinero en TEXTO no se puede sumar, y sumar la columna es lo
   * primero que hace quien abre esto.
   *
   * Así que cada celda pasa por `importeDeTexto`, que es la inversa exacta de
   * `formatCurrency` y devuelve `null` en cuanto lo que hay no tiene esa
   * forma. Lo que no es un importe se queda como texto: prefiero una columna
   * sin sumar a un número inventado dentro de unas cuentas que se presentan.
   *
   * Va aquí y no en `construirInformes` a propósito: cualquier informe que se
   * añada mañana exporta bien sin tocar nada.
   */
  function hojaDeInforme(informe: Informe): HojaExcel {
    return {
      nombre: informe.titulo,
      columnas: informe.columnas,
      filas: informe.filas.map((fila) => fila.map((v): ValorCelda => {
        if (typeof v === 'number') return v
        const euros = importeDeTexto(String(v))
        return euros === null ? v : { euros }
      })),
    }
  }

  /**
   * TODOS LOS INFORMES EN UN SOLO ARCHIVO, con sus pestañas.
   *
   * Antes se bajaban de uno en uno: seis CSV sueltos que quien se lleva las
   * cuentas al cabildo tenía que volver a juntar a mano. Delante va una
   * pestaña de resumen con las cifras de cabecera de cada informe, que es lo
   * que se mira primero y lo que hasta ahora solo estaba en la pantalla.
   */
  function exportarTodoExcel() {
    const resumen: HojaExcel = {
      nombre: 'Resumen',
      columnas: ['Informe', 'Concepto', 'Valor'],
      filas: informes.flatMap((inf) => inf.resumen.map((r): ValorCelda[] => {
        const euros = importeDeTexto(r.valor)
        if (euros !== null) return [inf.titulo, r.etiqueta, { euros }]
        /*
         * Y las cuentas de cosas —«50» hermanos, «10» recibos— también como
         * número. Aquí solo se tiene el texto ya escrito, así que se admite
         * únicamente el entero pelado: en cuanto lleva algo más («9 de 10»,
         * «55 %») es una frase, no una cifra que se pueda sumar.
         */
        const entero = /^-?\d+$/.test(r.valor.trim()) ? Number(r.valor.trim()) : null
        return [inf.titulo, r.etiqueta, entero === null ? r.valor : entero]
      })),
    }
    descargarExcel(
      `informes-${new Date().getFullYear()}.xlsx`,
      [resumen, ...informes.map(hojaDeInforme)],
    )
  }

  /**
   * LA MEMORIA EN EXCEL: las cifras y, detrás, quién entró y quién se fue.
   *
   * Las cifras van en una sola pestaña con su bloque delante —no una pestaña
   * por bloque— porque así se leen seguidas, que es como se leen en el papel.
   * Las advertencias del documento viajan con ellas: si en la hoja impresa se
   * dice que el censo es el de hoy y no el del cierre, en la hoja de cálculo
   * también, o el aviso se pierde justo en la copia que se reenvía por correo.
   */
  function exportarMemoriaExcel() {
    const cifras: HojaExcel = {
      nombre: `Memoria ${memoria.anio}`,
      columnas: ['Apartado', 'Concepto', 'Valor'],
      filas: memoria.bloques.flatMap((b): ValorCelda[][] => [
        ...b.cifras.map((c): ValorCelda[] => [
          b.titulo,
          c.etiqueta,
          /*
           * Cada cifra dice ella misma qué es (ver `CifraMemoria`), así que
           * aquí no hay que adivinar nada mirando el texto: el dinero va con
           * formato de moneda, la cuenta de hermanos va como número pelado, y
           * lo que no es ninguna de las dos —un porcentaje, un «+2», una
           * raya— va tal cual se lee en el papel.
           */
          c.numero === undefined ? c.valor : c.esDinero ? { euros: c.numero } : c.numero,
        ]),
        ...(b.nota ? [[b.titulo, 'Advertencia', b.nota] as ValorCelda[]] : []),
      ]),
    }
    const altas: HojaExcel = {
      nombre: `Altas ${memoria.anio}`,
      columnas: ['Nº', 'Hermano', 'Estado'],
      filas: memoria.altas.map((a) => [a.numero > 0 ? a.numero : '—', a.nombre, a.estado]),
    }
    const bajas: HojaExcel = {
      nombre: `Bajas ${memoria.anio}`,
      columnas: ['Fecha', 'Hermano', 'Motivo'],
      filas: memoria.bajas.map((b) => [b.fecha, b.nombre, b.motivo]),
    }
    descargarExcel(`memoria-${memoria.anio}.xlsx`, [cifras, altas, bajas])
  }

  return (
    <div className="dash">
      <div className="dash-head dash-head--row">
        <div className="dash-head__titulo">
          <span className="dash-head__ic" aria-hidden="true"><IconoDocumento /></span>
          <div>
          <p className="eyebrow">Informes</p>
          <h1>Informes y exportación</h1>
          <p className="dash-head__lead">
            {/* Decía «los datos guardados en este navegador», que era de cuando
                esta pantalla leía del navegador. Trabaja contra la base de la
                hermandad desde hace tiempo, y dejarlo escrito así hacía dudar
                de si lo que se está mirando es lo de todos o lo de este
                ordenador — que es justo la duda que no puede tener quien
                presenta unas cuentas. */}
            {informes.length} informes · calculados en vivo con los datos de la hermandad.
          </p>
        </div>
        </div>
      </div>

      <section className="stat-grid stat-grid--fichas">
        <div className="stat-tile">
          <span className="stat-tile__icono stat-tile__icono--neutral" aria-hidden="true"><IconoHermanos /></span>
          <span className="stat-tile__texto">  <span className="stat-tile__label">Hermanos</span>
            <span className="stat-tile__value">{kpis.totalHermanos}</span>
            <span className="stat-tile__trend stat-tile__trend--neutral">Censo actual</span>
          </span>
        </div>
        <div className="stat-tile">
          <span className="stat-tile__icono stat-tile__icono--ok" aria-hidden="true"><IconoMonedas /></span>
          <span className="stat-tile__texto">  <span className="stat-tile__label">Cuotas cobradas</span>
            <span className="stat-tile__value">{formatCurrency(kpis.cobrado)}</span>
            <span className="stat-tile__trend stat-tile__trend--ok">Este ejercicio</span>
          </span>
        </div>
        <div className="stat-tile">
          <span className="stat-tile__icono stat-tile__icono--neutral" aria-hidden="true"><IconoPapeleta /></span>
          <span className="stat-tile__texto">  <span className="stat-tile__label">Papeletas emitidas</span>
            <span className="stat-tile__value">{kpis.papeletasEmitidas}</span>
            <span className="stat-tile__trend stat-tile__trend--neutral">Estación de penitencia</span>
          </span>
        </div>
        <div className="stat-tile">
          <span className="stat-tile__icono stat-tile__icono--ok" aria-hidden="true"><IconoBalanza /></span>
          <span className="stat-tile__texto">  <span className="stat-tile__label">Saldo conciliado</span>
            <span className="stat-tile__value">{formatCurrency(kpis.balance)}</span>
            <span className="stat-tile__trend stat-tile__trend--neutral">Tesorería</span>
          </span>
        </div>
      </section>

      {/* ------------------------------------------------------------------
          LOS DOCUMENTOS DEL EJERCICIO, EN UNA LISTA Y NO EN DOS BOTONAZOS.

          Eran dos tarjetas seguidas, cada una con su título, su párrafo de dos
          líneas, su desplegable de año y su botón primario grande y oscuro:
          374 px de cabecera para dos acciones. Y más abajo, en la misma
          pantalla, los seis informes ya se ofrecen en una tabla con una fila
          por informe y un icono para verlo. O sea que Informes tenía DOS
          lenguajes para lo mismo —elige un documento y llévatelo— y el de
          arriba era el caro.

          Así que estos dos pasan al lenguaje de abajo: una fila por documento,
          con lo que hace a la izquierda y lo que se pulsa a la derecha. Nada
          desaparece —el año, el Excel de la memoria y el aviso del ejercicio
          cerrado siguen estando—, solo deja de ocupar como si fuera lo único
          de la pantalla.

          La memoria sigue PRIMERA porque es el documento que abre el cabildo
          general: el estado de cuentas es una de sus partes, y quien prepara la
          carpeta empieza por ahí.
          ------------------------------------------------------------------ */}
      <section className="settings-card">
        <h2 className="settings-card__title">Documentos del ejercicio</h2>
        <ul className="documentos">
          <li className="documentos__fila">
            <div className="documentos__que">
              <b>Memoria del ejercicio</b>
              <span className="table-subtle">
                Todo el año en un documento: censo con sus altas y bajas, cuotas, tesorería,
                estación de penitencia y patrimonio. Es el papel del cabildo general.
              </span>
            </div>
            <div className="documentos__acciones">
              <select
                value={anioMemoria}
                onChange={(e) => setAnioMemoria(Number(e.target.value))}
                aria-label="Ejercicio de la memoria"
              >
                {aniosMemoria.map((a) => (
                  <option key={a} value={a}>{a}</option>
                ))}
              </select>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => { setSelected(null); setImprimiendo('memoria') }}
              >
                Imprimir
              </button>
              <button type="button" className="btn btn-ghost btn-sm" onClick={exportarMemoriaExcel}>
                Excel
              </button>
            </div>
          </li>
          {/* Lo mismo que va impreso dentro del documento, dicho también aquí:
              quien elige el año tiene que saber qué está pidiendo ANTES de
              mandarlo a imprimir, no al leer el papel. Va pegado a su fila, que
              es de la memoria y de ningún otro documento. */}
          {!memoria.esElAnioEnCurso && (
            <li className="documentos__aviso">
              <p className="form-hint form-hint--aviso" style={{ margin: 0 }}>
                De {anioMemoria} son exactas las altas, las bajas y la tesorería. Los hermanos que
                figuran en el censo son los de HOY: quien se dio de baja después ya no está en la
                lista. El documento lo advierte también impreso.
              </p>
            </li>
          )}
          <li className="documentos__fila">
            <div className="documentos__que">
              <b>Estado de cuentas anual</b>
              <span className="table-subtle">
                Ingresos y gastos por partida, con el formato clásico que suelen pedir las
                diócesis, a partir de las categorías de tus movimientos de tesorería.
              </span>
            </div>
            <div className="documentos__acciones">
              <select
                value={anioEstado}
                onChange={(e) => setAnioEstado(Number(e.target.value))}
                aria-label="Ejercicio del estado de cuentas"
              >
                {aniosDisponibles.map((a) => (
                  <option key={a} value={a}>{a}</option>
                ))}
              </select>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => { setSelected(null); setImprimiendoEstado(true) }}
              >
                Descargar
              </button>
            </div>
          </li>
        </ul>
      </section>

      <SeccionPyG
        cuenta={cuentaPyG}
        anio={anioEstado}
        repartos={repartos}
        onRepartos={setRepartos}
        onImprimir={() => { setSelected(null); setImprimiendo('pyg') }}
      />

      <p className="form-hint informes-lista__pie-texto">
        Cada informe se abre, se imprime o se exporta por separado. O todos de una vez, cada
        uno en su pestaña y con el resumen delante.
      </p>

      {/* La lista, en su tarjeta: arriba qué lista es y cuántos hay, con el
          botón de bajarlos todos; en medio la tabla; abajo la cuenta. La
          misma pieza que en Hermanos, Tesorería, Cuotas o Inventario. */}
      <div className="tabla-ficha">
        <div className="tabla-ficha__cabeza">
          <h2 className="tabla-ficha__titulo">
            Informes guardados <span className="tabla-ficha__cuenta">({informes.length})</span>
          </h2>
          <button type="button" className="btn btn-ghost btn-sm" style={{ marginLeft: 'auto' }} onClick={exportarTodoExcel}>
            Descargar todo en Excel
          </button>
        </div>
      {/* En un móvil de 390 mide 720 px en un hueco de 355: se esconde la mitad. */}
      <TablaAncha nombre="Informes guardados">
        <table>
          <thead>
            <tr>
              <th>Nº</th>
              <th>Informe</th>
              <th>Módulo</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {informes.map((inf, i) => (
              <tr key={inf.id} {...filaQueAbre(() => setSelected(inf))}>
                <td className="num">{i + 1}</td>
                <td>
                  <span className="row-person__name">{inf.titulo}</span>
                  <br />
                  <span className="table-subtle">{inf.descripcion}</span>
                </td>
                <td>
                  <span className="pill pill--info">{inf.modulo}</span>
                </td>
                <td>
                  <button className="icon-btn" title="Ver informe" onClick={(e) => { e.stopPropagation(); setSelected(inf) }}>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                      <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7Z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </TablaAncha>
        <div className="tabla-ficha__pie">
          <span>{informes.length === 1 ? '1 informe' : `${informes.length} informes`}</span>
        </div>
      </div>

      <Drawer
        open={!!selected}
        /*
          ANCHO, como la ficha del hermano. Dentro va una tabla de cinco o
          seis columnas, y en los 440 px del panel estrecho cada nombre se
          partía en tres renglones y la última columna se quedaba cortada en
          el canto. Un informe se abre para LEERLO.
        */
        ancho="ancho"
        onClose={() => setSelected(null)}
        title={selected?.titulo ?? ''}
        subtitle={selected ? selected.modulo : undefined}
        footer={
          selected && (
            <>
              <button className="btn btn-ghost" onClick={() => exportarCsv(selected)}>
                Exportar CSV
              </button>
              <button
                className="btn btn-ghost"
                onClick={() => descargarExcel(`${selected.id}.xlsx`, [hojaDeInforme(selected)])}
              >
                Exportar Excel
              </button>
              <button className="btn btn-primary" onClick={() => window.print()}>
                Imprimir / PDF
              </button>
            </>
          )
        }
      >
        {selected && (
          <div className="ficha">
            <p className="table-subtle">{selected.descripcion}</p>
            <div className="stat-grid stat-grid--compact">
              {selected.resumen.map((r) => (
                <div className="stat-tile" key={r.etiqueta}>
                  <span className="stat-tile__label">{r.etiqueta}</span>
                  <span className="stat-tile__value">{r.valor}</span>
                </div>
              ))}
            </div>
            {/*
              `TablaAncha` y no un `div` a secas: aun con el panel ancho, un
              informe de ocho columnas sigue sin caber, y lo que había era una
              tabla que se deslizaba SIN DECIRLO —la última columna salía
              cortada en el canto y nada sugería que hubiera más—. Es el mismo
              caso que la tabla de permisos de Personal, y la misma pieza.
            */}
            <TablaAncha nombre={selected.titulo} className="table-card--in-drawer">
              <table>
                <thead>
                  <tr>
                    {selected.columnas.map((c) => (
                      <th key={c}>{c}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {selected.filas.map((fila, i) => (
                    <tr key={i}>
                      {fila.map((v, j) => (
                        <td key={j}>{v}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </TablaAncha>
          </div>
        )}
      </Drawer>

      {selected && (
        <InformeImpreso
          className="screen-hidden"
          hermandad={hermandad}
          titulo={selected.titulo}
          generadoEl={generadoEl}
          resumen={selected.resumen}
          columnas={selected.columnas}
          filas={selected.filas}
        />
      )}

      {imprimiendo === 'estado' && (
        <EstadoCuentas
          className="screen-hidden"
          hermandad={hermandad}
          anio={anioEstado}
          movimientos={movimientosEstado}
          saldoInicial={saldoInicialEstado}
          generadoEl={generadoEl}
        />
      )}

      {imprimiendo === 'memoria' && (
        <MemoriaEjercicio
          className="screen-hidden"
          hermandad={hermandad}
          memoria={memoria}
          generadoEl={generadoEl}
        />
      )}

      {imprimiendo === 'pyg' && (
        <CuentaResultados
          className="screen-hidden"
          hermandad={hermandad}
          cuenta={cuentaPyG}
          generadoEl={generadoEl}
        />
      )}
    </div>
  )
}


/* ══════════════════════════════════════════════════════════════════════════ */
/*  CUENTA DE PÉRDIDAS Y GANANCIAS + LAS REGLAS PORCENTUALES                  */
/* ══════════════════════════════════════════════════════════════════════════ */

/**
 * La tarjeta de pantalla: el resumen, las reglas y el botón de imprimir.
 *
 * El documento entero está en `components/CuentaResultados.tsx`; aquí solo se
 * enseña lo justo para saber si hace falta abrirlo.
 */
function SeccionPyG({ cuenta, anio, repartos, onRepartos, onImprimir }: {
  cuenta: ReturnType<typeof cuentaDeResultados>
  anio: number
  repartos: Reparto[]
  onRepartos: (r: Reparto[]) => void
  onImprimir: () => void
}) {
  const [editando, setEditando] = useState<Reparto | null>(null)
  const [creando, setCreando] = useState(false)
  const avisos = seRepartenDeMas(repartos)

  function guardar(r: Reparto) {
    onRepartos(repartos.some((x) => x.id === r.id)
      ? repartos.map((x) => (x.id === r.id ? r : x))
      : [...repartos, r])
    setEditando(null)
    setCreando(false)
  }

  function quitar(r: Reparto) {
    if (!window.confirm(`¿Quitar la regla «${r.nombre}»? El informe volverá a salir sin ella.`)) return
    onRepartos(repartos.filter((x) => x.id !== r.id))
  }

  return (
    <section className="settings-card">
      <h2 className="settings-card__title">Cuenta de pérdidas y ganancias</h2>
      <p className="form-hint">
        Ingresos y gastos del ejercicio comparados con el año anterior, con el peso de cada partida
        sobre el total. Contesta a si la hermandad se sostiene, que es otra pregunta distinta de la
        del Estado de Cuentas.
      </p>

      <div className="stat-grid stat-grid--3" style={{ marginTop: '1rem' }}>
        <div className="stat-tile">
          <span className="stat-tile__label">Ingresos {anio}</span>
          <span className="stat-tile__value">{formatCurrency(cuenta.totalIngresos)}</span>
          <span className="stat-tile__trend stat-tile__trend--neutral">
            {anio - 1}: {formatCurrency(cuenta.totalIngresosAnterior)}
          </span>
        </div>
        <div className="stat-tile">
          <span className="stat-tile__label">Gastos {anio}</span>
          <span className="stat-tile__value">{formatCurrency(cuenta.totalGastos)}</span>
          <span className="stat-tile__trend stat-tile__trend--neutral">
            {anio - 1}: {formatCurrency(cuenta.totalGastosAnterior)}
          </span>
        </div>
        <div className="stat-tile">
          <span className="stat-tile__label">Resultado</span>
          <span className="stat-tile__value">{formatCurrency(cuenta.resultado)}</span>
          <span className={`stat-tile__trend stat-tile__trend--${cuenta.resultado >= 0 ? 'ok' : 'warn'}`}>
            {anio - 1}: {formatCurrency(cuenta.resultadoAnterior)}
          </span>
        </div>
      </div>

      {/*
        * Lo comprometido se enseña APARTE y nunca mezclado con el resultado.
        * Es dinero que sigue en la cuenta: el saldo del banco cuadra con el
        * resultado del ejercicio, no con este.
        *
        * Y SE DICE CUÁL DE LAS DOS CIFRAS VALE. Antes era «hay X comprometidos,
        * así que quedarían Y»: dos importes y un condicional, sin decir con cuál
        * cuadra el banco, que es justo lo que se viene a saber.
        */}
      {cuenta.comprometido > 0 && (
        <p className="form-hint" style={{ marginTop: '0.8rem' }}>
          Los compromisos de abajo apartan <b>{formatCurrency(cuenta.comprometido)}</b>, así que
          quedan libres <b>{formatCurrency(cuenta.resultadoAjustado)}</b>. Pero{' '}
          <b>el banco cuadra con los {formatCurrency(cuenta.resultado)}</b>: lo comprometido sigue
          en la cuenta y no se ha apuntado ningún gasto en Tesorería.
        </p>
      )}

      {/*
        EL TITULAR DECÍA «GASTOS» PARA ALGO QUE SALE DE UN INGRESO.
        Era «Gastos porcentuales enlazados a una partida», y de las dos clases
        que hay debajo, una se engancha a un INGRESO —el 10 % de los donativos—
        y la otra no es un gasto nuevo, sino el troceo de uno ya pagado. Lo
        primero que se lee desorientaba a quien venía a entender el resto.
      */}
      <h3 className="settings-card__subtitle" style={{ marginTop: '1.4rem' }}>
        Reglas porcentuales sobre una partida
      </h3>
      {/*
        Y LOS EJEMPLOS SON LOS DE LA LISTA DE ABAJO, NO OTROS.
        Decía «la luz» y «la lotería», y en la lista salen «Mantenimiento» y
        «Donativos, Ofrendas y Cepillos»: el lector tenía que traducir los dos
        antes de entender nada. Ahora el ejemplo nombra la partida que va a ver.
      */}
      <p className="form-hint">
        Dos cosas distintas, y ninguna escribe nada en Tesorería.
      </p>
      <ul className="form-hint reglas-ayuda">
        <li>
          Un <b>traslado entre partidas</b> trocea un gasto que <b>ya está pagado</b> —el 40 % de
          «Mantenimiento» pasa a «Gastos varios menores», porque el contador de la luz es único—.
          <b> No cambia ningún total.</b>
        </li>
        <li>
          Un <b>compromiso</b> aparta un porcentaje de lo que <b>entre</b> por una partida —el 10 %
          de «Donativos, Ofrendas y Cepillos» para caridad—. <b>Sí se resta del resultado</b>, y el
          dinero sigue en la cuenta hasta que se gaste.
        </li>
      </ul>

      {avisos.map((a) => <AvisoDeCampo key={a} texto={a} />)}

      {repartos.length > 0 && (
        <ul className="reglas-lista">
          {repartos.map((r) => (
            <li key={r.id} className={r.activo ? '' : 'is-apagada'}>
              <div className="reglas-lista__texto">
                <b>{r.nombre}</b>
                {/*
                  `pill--off` es el gris de «apagado», y se lo llevaba un
                  traslado que está ACTIVO: la fila se leía como desactivada. Y
                  ahora dice de sí misma si se resta o no, que es la pregunta.
                */}
                <span className={`pill pill--${r.tipo === 'reparto' ? 'info' : 'warn'}`}>
                  {nombreDelTipo(r)}
                </span>
                <small>{comoSeLeeElReparto(r)}</small>
                <small className="reglas-lista__efecto">{queLeHaceAlResultado(r)}</small>
                {r.nota && <small className="reglas-lista__nota">{r.nota}</small>}
              </div>
              <div className="reglas-lista__acciones">
                <label className="reglas-lista__switch">
                  <input
                    type="checkbox"
                    checked={r.activo}
                    onChange={() => onRepartos(repartos.map((x) => (x.id === r.id ? { ...x, activo: !x.activo } : x)))}
                  />{' '}
                  Activa
                </label>
                <button type="button" className="btn btn-outline btn-sm" onClick={() => setEditando(r)}>Editar</button>
                <button type="button" className="btn btn-outline btn-sm" onClick={() => quitar(r)}>Quitar</button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <div className="assign-box__row" style={{ marginTop: '1rem' }}>
        <button type="button" className="btn btn-outline" onClick={() => setCreando(true)}>
          + Añadir una regla
        </button>
        <button type="button" className="btn btn-primary" onClick={onImprimir}>
          Descargar pérdidas y ganancias
        </button>
      </div>

      {(creando || editando) && (
        <FormularioReparto
          regla={editando}
          onGuardar={guardar}
          onCerrar={() => { setEditando(null); setCreando(false) }}
        />
      )}
    </section>
  )
}

function FormularioReparto({ regla, onGuardar, onCerrar }: {
  regla: Reparto | null
  onGuardar: (r: Reparto) => void
  onCerrar: () => void
}) {
  const [nombre, setNombre] = useState(regla?.nombre ?? '')
  const [tipo, setTipo] = useState<TipoReparto>(regla?.tipo ?? 'reparto')
  const [categoriaBase, setCategoriaBase] = useState(regla?.categoriaBase ?? '')
  const [categoriaDestino, setCategoriaDestino] = useState(regla?.categoriaDestino ?? '')
  const [porcentaje, setPorcentaje] = useState(regla ? String(porcentajeDe(regla)) : '')
  const [nota, setNota] = useState(regla?.nota ?? '')
  const [error, setError] = useState<string | null>(null)

  /*
   * DE DÓNDE SALE depende del tipo, y no es un detalle de presentación:
   *
   *   · Un REPARTO trocea un GASTO. Repartir un ingreso no significa nada: el
   *     dinero entró una vez y por un importe.
   *   · Un COMPROMISO aparta parte de un INGRESO. Es «de lo que entre por
   *     esto, este trozo va para aquello».
   *
   * A DONDE VA es siempre un gasto, en los dos casos.
   */
  const partidasBase = tipo === 'reparto' ? CATEGORIAS_GASTO : CATEGORIAS_INGRESO

  function enviar(e: React.FormEvent) {
    e.preventDefault()
    const pct = Number((porcentaje || '').replace(',', '.'))
    const candidata: Reparto = {
      id: regla?.id ?? nuevoId(),
      nombre: nombre.trim(),
      tipo,
      categoriaBase,
      // Centésimas de punto y entero, como se guarda: ver `lib/repartos.ts`.
      porcentajeCent: Number.isFinite(pct) ? Math.round(pct * 100) : 0,
      categoriaDestino,
      activo: regla?.activo ?? true,
      nota: nota.trim(),
      creadoEn: regla?.creadoEn ?? new Date().toISOString(),
    }
    const mal = problemaDeReparto(candidata)
    if (mal) { setError(mal); return }
    onGuardar(candidata)
  }

  return (
    <Drawer open onClose={onCerrar} title={regla ? 'Editar la regla' : 'Nueva regla porcentual'}>
      <form className="app-form" onSubmit={enviar}>
        <div className="form-row">
          <label htmlFor="repNombre">Nombre</label>
          <input
            id="repNombre" value={nombre} maxLength={120}
            onChange={(e) => setNombre(e.target.value)}
            placeholder="Luz y agua: la parte del almacén"
            required
          />
          <p className="form-hint">Sale escrito en el informe, para que dentro de dos años se entienda.</p>
        </div>

        <div className="form-row">
          <label htmlFor="repTipo">Qué clase de regla</label>
          <select
            id="repTipo" value={tipo}
            onChange={(e) => {
              setTipo(e.target.value as TipoReparto)
              // La lista de origen cambia entera al cambiar de tipo, así que
              // lo elegido antes ya no está en ella: dejarlo puesto guardaría
              // una regla enganchada a una partida que la pantalla no ofrece.
              setCategoriaBase('')
            }}
          >
            <option value="reparto">Traslado entre partidas — trocear un gasto ya pagado</option>
            <option value="compromiso">Compromiso — apartar parte de un ingreso</option>
          </select>
          <p className="form-hint">
            {tipo === 'reparto'
              ? 'No cambia ningún total: el gasto ya está en el libro por su importe. Solo dice a qué partida corresponde cada trozo.'
              : 'SE RESTA del resultado, y suma un gasto que en el libro no está. El dinero sigue en la cuenta hasta que se gaste de verdad.'}
          </p>
        </div>

        <div className="form-grid-2">
          <div className="form-row">
            <label htmlFor="repBase">De qué partida sale</label>
            <select id="repBase" value={categoriaBase} onChange={(e) => setCategoriaBase(e.target.value)} required>
              <option value="">Elige una…</option>
              {partidasBase.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div className="form-row">
            <label htmlFor="repPct">Qué porcentaje</label>
            <input
              id="repPct" type="number" min="0.01" max="100" step="0.01" inputMode="decimal"
              value={porcentaje} onChange={(e) => setPorcentaje(e.target.value)}
              placeholder="40" required
            />
          </div>
        </div>

        <div className="form-row">
          <label htmlFor="repDestino">A qué partida va</label>
          <select id="repDestino" value={categoriaDestino} onChange={(e) => setCategoriaDestino(e.target.value)} required>
            <option value="">Elige una…</option>
            {CATEGORIAS_GASTO.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>

        <div className="form-row">
          <label htmlFor="repNota">Por qué (opcional)</label>
          <textarea
            id="repNota" rows={2} value={nota} maxLength={400}
            onChange={(e) => setNota(e.target.value)}
            placeholder="El contador es único para la casa hermandad y el almacén. Se acordó en el cabildo de enero."
          />
          <p className="form-hint">Se imprime debajo de la regla. Es lo que evita tener que preguntar.</p>
        </div>

        <AvisoDeCampo texto={error} />
        <div className="assign-box__row">
          <button type="submit" className="btn btn-primary">Guardar</button>
          <button type="button" className="btn btn-outline" onClick={onCerrar}>Cancelar</button>
        </div>
      </form>
    </Drawer>
  )
}

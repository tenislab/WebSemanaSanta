/**
 * INICIO: la primera pantalla del panel. Resumen, avisos y el guiado inicial.
 *
 * ----------------------------------------------------------------------------
 * NO INVENTA NI UN NÚMERO, Y ESO COSTÓ ARREGLARLO
 * ----------------------------------------------------------------------------
 *
 * Es la única pantalla que no tiene datos propios: todo lo que enseña es de
 * otras. Y leía solo del navegador, cayendo en los DATOS DE EJEMPLO cuando no
 * encontraba nada. El resultado: una hermandad recién creada abría el panel y
 * se encontraba «4 cuotas pendientes» y «un hermano pagó su cuota anual»
 * teniendo CERO hermanos. Números inventados en la primera pantalla que ve un
 * cliente, y encima contradiciéndose entre ellos.
 *
 * Por eso monta siete `useSupabaseTable` de solo lectura. Es caro y es a
 * propósito: una cifra falsa en Inicio es peor que ninguna cifra.
 *
 * Si añades un número aquí, sale de uno de esos hooks. Nunca de `leerDatos`,
 * que con base de datos conectada devuelve VACÍO en un navegador recién
 * estrenado (a propósito: ver `lib/persistencia.ts`).
 *
 * ----------------------------------------------------------------------------
 * EL GUIADO DE LA PRIMERA VEZ MIRA EL DATO, NO UNA MARCA
 * ----------------------------------------------------------------------------
 *
 * `estadoPuestaEnMarcha` comprueba el hecho de verdad en cada paso: hay censo,
 * hay tramos, está el correo puesto, hay un IBAN. NO una marca de «este paso ya
 * se hizo» guardada aparte.
 *
 * El motivo: con una marca, quien borra su censo se queda con el paso tachado
 * para siempre, y el guion pasa a decir mentiras justo cuando más falta hace.
 * Ver `lib/primerosPasos.ts`.
 *
 * ----------------------------------------------------------------------------
 * LO QUE SE VE DEPENDE DEL CARGO Y DEL PLAN
 * ----------------------------------------------------------------------------
 *
 * Los recuadros se filtran por el módulo al que llevan (`statsVisibles`): un
 * tesorero no ve un resumen de una pantalla en la que no puede entrar, porque
 * un número que lleva a una puerta cerrada es peor que no estar.
 *
 * Y el cargo se resuelve contra la LISTA REAL DE PERSONAL
 * (`useCargoDeLaSesion()`), no contra el `user_metadata` de la sesión, que lo
 * puede reescribir cualquiera desde la consola del navegador.
 */
import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { HERMANOS_INICIALES, type Hermano } from '../../data/hermanos'
import { CUOTAS_INICIALES, esAvisado, type Cuota } from '../../data/cuotas'
import { getMensajesWeb, sinLeer } from '../../lib/mensajesWeb'
import { contextoActual, requisitosPendientes } from '../../lib/requisitos'
import { useSolicitudes } from '../../lib/solicitudes'
import { PAPELETAS_INICIALES, type Papeleta } from '../../data/papeletas'
import { MOVIMIENTOS_INICIALES, type Movimiento } from '../../data/movimientos'
import { DOCUMENTOS_INICIALES, type Documento } from '../../data/documentos'
import { EVENTOS_INICIALES, type Evento } from '../../data/eventos'
import { CLAVES_DATOS } from '../../lib/persistencia'
import { useSupabaseTable } from '../../lib/supabaseSync'
import { hermanoToRow, rowToHermano } from '../../lib/db/hermanos'
import { cuotaToRow, rowToCuota } from '../../lib/db/cuotas'
import { papeletaToRow, rowToPapeleta } from '../../lib/db/papeletas'
import { movimientoToRow, rowToMovimiento } from '../../lib/db/movimientos'
import { documentoToRow, rowToDocumento } from '../../lib/db/documentos'
import { eventoToRow, rowToEvento } from '../../lib/db/eventos'
import { useCargoDeLaSesion } from '../../lib/permisos'
import { getCampana, renovacionDeHermano, ventanaAbierta, estadoDeLaCampana } from '../../lib/campana'
import { sumaEuros, formatCurrency } from '../../lib/format'
import { puedeVerModulo } from '../../lib/permisos'
import { useSuscripcion, moduloPermitidoPorPack } from '../../lib/suscripcion'
import { esMiembro } from '../../lib/hermanoFicha'
import { hoyIso } from '../../lib/hoy'
import { parseFechaEs } from '../../lib/cuotasEmision'
import GuiaPrimerosPasos from '../../components/GuiaPrimerosPasos'
import { BarrasHorizontales, ColumnasPorMes } from '../../components/Graficas'
import type { EstadoDeLaHermandad } from '../../lib/primerosPasos'
import { useHermandadSettings } from '../../lib/hermandadSettings'
import { useConceptosCuota } from '../../lib/conceptosCuota'
import { useTramos } from '../../lib/tramos'
import { getWebPublica } from '../../lib/webPublica'
import { CLAVE_PERSONAL, cargosEfectivos, getPersonal, type MiembroPersonal } from '../../lib/personal'
import { personalToRow, rowToPersonal } from '../../lib/db/personal'
import { useCuentasSociales } from '../../lib/db/comunicados'
import { correoDisponible, getAjustesCorreo } from '../../lib/correo'

const QUICK_ACTIONS = [
  { to: '/app/hermanos', label: 'Nuevo hermano', icon: 'user' as const, modulo: 'hermanos' },
  { to: '/app/cuotas', label: 'Registrar pago', icon: 'coin' as const, modulo: 'cuotas' },
  { to: '/app/papeletas', label: 'Crear papeleta', icon: 'ticket' as const, modulo: 'papeletas' },
  { to: '/app/comunicados', label: 'Enviar comunicado', icon: 'mail' as const, modulo: 'comunicados' },
]

const ICONS: Record<string, JSX.Element> = {
  user: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><circle cx="12" cy="8" r="3.4" /><path d="M5 20v-1a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v1" /></svg>
  ),
  coin: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5v9M9.3 9.7c0-1.2 1.2-2.2 2.7-2.2s2.7.9 2.7 1.9c0 2.6-5.4 1.2-5.4 3.8 0 1 1.2 1.9 2.7 1.9s2.7-1 2.7-2.2" /></svg>
  ),
  ticket: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M4 8a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-2a2 2 0 0 0 0-4V8z" /><path d="M10 6v12" strokeDasharray="2 2" /></svg>
  ),
  mail: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M4 5h16v11H8l-4 4z" /><path d="M8 9h8M8 12h5" /></svg>
  ),
}

/** «23 AGO» a partir de una fecha ISO, para la agenda del inicio. */
function diaCorto(iso: string): string {
  const d = new Date(`${iso}T00:00:00`)
  if (Number.isNaN(d.getTime())) return iso
  return d
    .toLocaleDateString('es-ES', { day: '2-digit', month: 'short' })
    .replace('.', '')
    .toUpperCase()
}

function toneClass(tone: 'ok' | 'warn' | 'neutral') {
  return tone === 'ok' ? 'dot--ok' : tone === 'warn' ? 'dot--warn' : 'dot--neutral'
}

function diasHasta(iso: string) {
  const hoy = new Date()
  hoy.setHours(0, 0, 0, 0)
  return Math.round((new Date(`${iso}T00:00:00`).getTime() - hoy.getTime()) / 86_400_000)
}

export default function DashboardHome() {
  const { user } = useAuth()
  const nombre = (user?.user_metadata?.nombre as string | undefined)?.split(' ')[0]
  // Contra la lista real de personal, no contra el metadata (que el usuario
  // puede reescribir). Ver lib/permisos.ts.
  const cargo = useCargoDeLaSesion()
  const { suscripcion } = useSuscripcion()

  // El Inicio lee de la BASE DE DATOS, igual que el resto de pantallas.
  //
  // Antes leía solo del navegador, y cuando no encontraba nada usaba los datos
  // de ejemplo que vienen con la aplicación. Con eso, una hermandad recién
  // creada abría el panel y se encontraba «4 cuotas pendientes» y «un hermano
  // pagó su cuota anual» teniendo cero hermanos. Números inventados en la
  // primera pantalla que ve un cliente, y encima contradiciéndose entre sí.
  const [hermanos] = useSupabaseTable<Hermano>('hermanos', CLAVES_DATOS.hermanos, HERMANOS_INICIALES, hermanoToRow, rowToHermano, 'numero')
  const [cuotas] = useSupabaseTable<Cuota>('cuotas', CLAVES_DATOS.cuotas, CUOTAS_INICIALES, cuotaToRow, rowToCuota)

  /* ---------------------------------------------------------------------
     Lo que hace falta para el guiado de la primera vez.

     Se mira el dato de VERDAD en cada caso —hay censo, hay tramos, está el
     correo puesto— y no una marca guardada aparte. Con una marca, quien borra
     su censo se queda con el paso tachado para siempre, y el guion pasa a
     decir mentiras justo cuando más falta hace.
     --------------------------------------------------------------------- */
  const settings = useHermandadSettings()
  const conceptos = useConceptosCuota()
  const tramosCortejo = useTramos()
  const [cuentasSociales] = useCuentasSociales()
  const [personalGuia] = useSupabaseTable<MiembroPersonal>(
    'personal', CLAVE_PERSONAL, getPersonal(), personalToRow, rowToPersonal,
    undefined, { sinEspejo: true },
  )
  const estadoPuestaEnMarcha = useMemo<EstadoDeLaHermandad>(() => ({
    tieneNombre: settings.nombreLegal.trim().length > 0,
    tieneEscudo: !!settings.logoDataUrl,
    hermanos: hermanos.length,
    // El cargo puede estar en la ficha del censo o en la cuenta de acceso.
    conCargo: cargosEfectivos(hermanos, personalGuia).size,
    correoListo: correoDisponible(getAjustesCorreo()),
    hayCuotas: conceptos.some((c) => c.importe > 0),
    tramos: tramosCortejo.length,
    tieneIban: settings.iban.trim().length > 0,
    webPublicada: getWebPublica().publicada,
    redesConectadas: cuentasSociales.filter((c) => c.conectada).length,
    conAcceso: hermanos.filter((h) => h.authUserId).length,
  }), [settings, hermanos, personalGuia, conceptos, tramosCortejo, cuentasSociales])
  const [papeletas] = useSupabaseTable<Papeleta>('papeletas', CLAVES_DATOS.papeletas, PAPELETAS_INICIALES, papeletaToRow, rowToPapeleta)
  const [movimientos] = useSupabaseTable<Movimiento>('movimientos', CLAVES_DATOS.movimientos, MOVIMIENTOS_INICIALES, movimientoToRow, rowToMovimiento)
  const [documentos] = useSupabaseTable<Documento>('documentos', CLAVES_DATOS.documentos, DOCUMENTOS_INICIALES, documentoToRow, rowToDocumento)
  const [eventos] = useSupabaseTable<Evento>('eventos', CLAVES_DATOS.eventos, EVENTOS_INICIALES, eventoToRow, rowToEvento)

  /* De la base: llegan desde la web pública, no de este navegador. */
  const solicitudes = useSolicitudes()

  const { stats, actividad, alertas } = useMemo(() => {
    const campana = getCampana()
    /*
     * ¿HAY CAMPAÑA DE VERDAD? Sin ella `getCampana()` devuelve la de fábrica
     —con fechas de ejemplo que hoy caen dentro de plazo—, y esta pantalla
     * anunciaba «Renovación abierta» de una campaña que nadie había creado.
     */
    const hayCampana = estadoDeLaCampana() === 'creada'
    const papeletasCampana = papeletas.filter((p) => p.anio === campana.anio)

    // Miembros = todos menos los que se han ido. «Nuevo» es miembro: ese
    // estado se pone al ACEPTAR a alguien. Ver esMiembro().
    const activos = hermanos.filter(esMiembro).length
    const nuevos = hermanos.filter((h) => h.estado === 'Nuevo').length
    const cuotasPendientes = cuotas.filter((c) => c.estado === 'Pendiente').length
    const pctPendientes = cuotas.length ? Math.round((cuotasPendientes / cuotas.length) * 100) : 0
    const papeletasEmitidas = papeletasCampana.filter((p) => p.estado !== 'Anulada' && p.estado !== 'Renuncia').length
    const porRenovar = hermanos.filter((h) => renovacionDeHermano(h.id, papeletas, campana).estado === 'Por renovar').length
    const saldo = sumaEuros(
      movimientos
        .filter((m) => m.estado === 'Conciliado')
        .map((m) => (m.tipo === 'Ingreso' ? m.importe : -m.importe)),
    )
    const porConciliar = movimientos.filter((m) => m.estado === 'Pendiente').length

    const stats = [
      { label: 'Hermanos activos', value: String(activos), trend: nuevos > 0 ? `+${nuevos} nuevos` : 'Censo al día', tone: 'ok' as const, modulo: 'hermanos' },
      { label: 'Cuotas pendientes', value: String(cuotasPendientes), trend: `${pctPendientes}% del total`, tone: cuotasPendientes > 0 ? ('warn' as const) : ('ok' as const), modulo: 'cuotas' },
      { label: `Papeletas ${campana.anio}`, value: String(papeletasEmitidas), trend: ventanaAbierta(campana, hayCampana) ? 'Renovación abierta' : 'Renovación cerrada', tone: 'neutral' as const, modulo: 'papeletas' },
      { label: 'Saldo conciliado', value: formatCurrency(saldo), trend: porConciliar > 0 ? `${porConciliar} por conciliar` : 'Todo conciliado', tone: saldo >= 0 ? ('ok' as const) : ('warn' as const), modulo: 'tesoreria' },
    ]

    // Actividad: los últimos registros reales de cada colección.
    const actividad = [
      ...cuotas
        .filter((c) => c.estado === 'Pagada' && c.fechaPago)
        .slice(0, 2)
        .map((c) => ({
          who: hermanos.find((h) => h.id === c.hermanoId)?.nombre ?? 'Un hermano',
          what: `pagó su ${c.concepto.toLowerCase()} (${formatCurrency(c.importe)})`,
          when: c.fechaPago ?? '',
          tone: 'ok' as const,
          modulo: 'cuotas',
        })),
      ...papeletasCampana
        .filter((p) => p.estado !== 'Renuncia')
        .slice(0, 2)
        .map((p) => ({
          who: hermanos.find((h) => h.id === p.hermanoId)?.nombre ?? 'Un hermano',
          what: `tiene la papeleta nº ${String(p.numero).padStart(4, '0')} (${p.estado.toLowerCase()})`,
          when: p.fechaSolicitud,
          tone: 'neutral' as const,
          modulo: 'papeletas',
        })),
      ...movimientos.slice(0, 1).map((m) => ({
        who: 'Tesorería',
        what: `registró ${m.tipo === 'Gasto' ? 'un gasto' : 'un ingreso'}: ${m.concepto} (${formatCurrency(m.importe)})`,
        when: m.fecha,
        tone: 'neutral' as const,
        modulo: 'tesoreria',
      })),
    ].slice(0, 5)

    // Alertas: derivadas de datos reales, con enlace al módulo que las resuelve.
    const contratosPorVencer = documentos.filter(
      (d) => d.categoria === 'Contrato' && d.vigenciaHasta && diasHasta(d.vigenciaHasta) <= 60,
    ).length
    const alertas: { text: string; level: 'warn' | 'ok'; to: string; modulo: string }[] = []
    // Lo que llega por la web: si nadie mira el buzón, la web recoge mensajes
    // que no lee nadie y es peor que no tener formulario.
    const nuevosWeb = sinLeer(getMensajesWeb())
    if (nuevosWeb > 0)
      alertas.push({
        text: `${nuevosWeb} ${nuevosWeb === 1 ? 'mensaje nuevo' : 'mensajes nuevos'} desde la web`,
        level: 'warn',
        to: '/app/web',
        modulo: 'web',
      })
    // Primero lo que se resuelve en un clic: hermanos que ya han pagado por su
    // cuenta y solo esperan a que tesorería lo dé por bueno.
    const avisanPago = cuotas.filter(esAvisado).length
    if (avisanPago > 0)
      alertas.push({
        text: `${avisanPago} ${avisanPago === 1 ? 'hermano avisa' : 'hermanos avisan'} de que ya ${avisanPago === 1 ? 'ha' : 'han'} pagado: confírmalo`,
        level: 'warn',
        to: '/app/cuotas',
        modulo: 'cuotas',
      })
    // Todo lo que una PERSONA pide y espera va antes que cualquier número.
    // Las solicitudes de alta solo se veían en un botón dentro de Hermanos:
    // quien no entrase ahí no se enteraba de que había gente esperando.
    /*
     * DE LA BASE, NO DE LA COPIA DE ESTE NAVEGADOR.
     *
     * Esto era `getSolicitudes()`, que lee lo que hubiera guardado ESTE
     * ordenador. Y una solicitud de alta llega desde la WEB PÚBLICA, o sea
     * desde el móvil de quien la pide: aquí no ha estado nunca.
     *
     * O sea que la portada del panel decía «no hay nada esperando» con gente
     * esperando de verdad. Es el mismo fallo que tenía Notificaciones con las
     * papeletas, en el sitio donde más daño hace: esta pantalla es lo primero
     * que se abre por la mañana, y su trabajo entero es que no haga falta ir
     * módulo por módulo a mirar si hay algo.
     */
    const altasPedidas = solicitudes.filter((s) => s.estado === 'Pendiente').length
    if (altasPedidas > 0)
      alertas.push({
        text: `${altasPedidas} ${altasPedidas === 1 ? 'persona quiere hacerse hermano' : 'personas quieren hacerse hermanas'}`,
        level: 'warn',
        to: '/app/hermanos',
        modulo: 'hermanos',
      })
    // Una baja pedida es una PERSONA esperando respuesta: va antes que
    // cualquier número.
    const bajasPedidas = hermanos.filter((h) => h.bajaSolicitada && h.estado !== 'Baja').length
    if (bajasPedidas > 0)
      alertas.push({
        text: `${bajasPedidas} ${bajasPedidas === 1 ? 'hermano ha pedido la baja' : 'hermanos han pedido la baja'}`,
        level: 'warn',
        to: '/app/hermanos',
        modulo: 'hermanos',
      })
    if (cuotasPendientes > 0)
      alertas.push({ text: `${cuotasPendientes} cuotas siguen pendientes de cobro`, level: 'warn', to: '/app/cuotas', modulo: 'cuotas' })
    if (porRenovar > 0 && ventanaAbierta(campana, hayCampana))
      alertas.push({ text: `${porRenovar} hermanos por renovar su sitio antes de la fecha límite`, level: 'warn', to: '/app/papeletas', modulo: 'papeletas' })
    if (contratosPorVencer > 0)
      alertas.push({ text: `${contratosPorVencer} contratos vencidos o a punto de vencer`, level: 'warn', to: '/app/archivo', modulo: 'archivo' })
    if (porConciliar > 0)
      alertas.push({ text: `${porConciliar} movimientos de tesorería por conciliar`, level: 'warn', to: '/app/tesoreria', modulo: 'tesoreria' })
    // Lo que falta por conectar va AL FINAL: no es una tarea del día a día, es
    // algo que se hace una vez. Arriba estorbaría todos los días a quien ya
    // sabe que le falta y está esperando a contratarlo.
    const porConectar = requisitosPendientes(contextoActual()).length
    if (porConectar > 0)
      alertas.push({
        text: `${porConectar} ${porConectar === 1 ? 'cosa' : 'cosas'} por conectar para que Gobergo funcione del todo`,
        level: 'warn',
        to: '/app/configuracion',
        modulo: 'configuracion',
      })

    return { stats, actividad, alertas }
    // Con las dependencias puestas: los datos llegan de la red DESPUÉS del
    // primer pintado, así que sin esto el Inicio se calcularía una sola vez con
    // las listas vacías y se quedaría en ceros para siempre.
  }, [hermanos, cuotas, papeletas, movimientos, documentos, solicitudes])

  // Se ve un módulo en el Inicio si lo permite el cargo Y lo incluye el pack
  // contratado (si no, una suscripción de solo web vería datos de gestión).
  const visible = (modulo: string) => puedeVerModulo(cargo, modulo) && moduloPermitidoPorPack(suscripcion, modulo)

  const statsVisibles = stats.filter((s) => visible(s.modulo))
  const accionesVisibles = QUICK_ACTIONS.filter((a) => visible(a.modulo))
  const actividadVisible = actividad.filter((a) => visible(a.modulo))
  const alertasVisibles = alertas.filter((a) => visible(a.modulo))
  const cultosVisibles = visible('eventos')

  /*
   * ===========================================================================
   * LAS DOS GRÁFICAS DE LA PORTADA
   * ===========================================================================
   *
   * El Inicio tenía cuatro cifras, cuatro botones y tres listas, y ni una sola
   * gráfica. Las cifras contestan «cuánto hay hoy»; lo que no contestaban es
   * «¿vamos bien?», que es para lo que se mira una portada en enero.
   *
   * SE ELIGIERON DOS, y no seis. Una portada con seis gráficas vuelve a ser lo
   * de «no sabe uno dónde mirar», que es justo de donde venimos.
   *
   *   1. CÓMO VA ENTRANDO EL DINERO, mes a mes. Las dos fuentes de ingreso de
   *      una hermandad —las cuotas y las papeletas— apiladas en la misma
   *      columna, porque lo que se pregunta es el total del mes y de qué se
   *      compone, no dos totales sueltos.
   *   2. EN QUÉ ESTADO ESTÁN LAS PAPELETAS. La cifra de arriba dice «33
   *      papeletas»; eso no distingue 33 pagadas de 33 sin cobrar.
   *
   * LOS DOCE MESES SALEN SIEMPRE, incluidos los vacíos: una gráfica a la que
   * le faltan los meses sin cobro pega enero con mayo como si fueran
   * consecutivos, y eso no es una gráfica, es un dibujo.
   */
  const anioEnCurso = Number(hoyIso().slice(0, 4))

  const dineroPorMes = useMemo(() => {
    const vacio = () => Array.from({ length: 12 }, () => 0)
    const deCuotas = vacio()
    const dePapeletas = vacio()
    /*
     * POR LA FECHA DE PAGO, NO POR LA DE EMISIÓN. Lo que se pregunta es
     * cuándo ENTRÓ el dinero. Una cuota emitida en enero y cobrada en abril
     * es dinero de abril: ponerla en enero hace que la gráfica diga que se
     * cobró y luego el banco diga que no.
     *
     * Y CON `parseFechaEs`, NO CORTANDO LA CADENA.
     *
     * `fecha_pago` es una columna de TEXTO y lleva las fechas de las dos
     * maneras: en ISO («2026-02-05») las que escribe la aplicación, y en
     * español («05 feb 2026») las que vienen de antes. La primera versión de
     * esto hacía `fechaPago.startsWith('2026')` y `slice(5, 7)`, que con una
     * fecha en español da falso y un mes `NaN`.
     *
     * No era solo cosa de los datos de muestra: una hermandad con las fechas
     * escritas así vería la portada diciendo que no ha entrado un euro en
     * todo el año, con el dinero cobrado. Una gráfica en blanco no se lee
     * como un fallo, se lee como un dato.
     */
    const sumarPorMes = (destino: number[], fecha: string | undefined, importe: number) => {
      const d = parseFechaEs(fecha)
      if (!d || d.getFullYear() !== anioEnCurso) return
      destino[d.getMonth()] += importe
    }
    for (const c of cuotas) sumarPorMes(deCuotas, c.fechaPago, c.importe)
    for (const p of papeletas) sumarPorMes(dePapeletas, p.fechaPago, p.importe)
    return [
      { nombre: 'Cuotas', color: 'var(--grafica-mostrador)', valores: deCuotas },
      { nombre: 'Papeletas', color: 'var(--grafica-internet)', valores: dePapeletas },
    ]
  }, [cuotas, papeletas, anioEnCurso])

  const papeletasPorEstado = useMemo(() => {
    /* `getCampana()` y no una `campana` de fuera: el `useMemo` de arriba la
       declara dentro de su propio ámbito y aquí no llega. */
    const campana = getCampana()
    /*
     * EN EL ORDEN DEL CAMINO QUE RECORRE UNA PAPELETA, no de mayor a menor.
     * Ordenar por tamaño hace que las barras bailen de sitio cada vez que
     * alguien cobra una, y entonces hay que leer las etiquetas en vez de
     * mirar. Aquí el orden es el del proceso y no se mueve nunca.
     */
    const ORDEN = ['Solicitada', 'Asignada', 'Pagada', 'Entregada', 'Anulada', 'Renuncia'] as const
    const cuenta = new Map<string, number>()
    for (const p of papeletas) {
      if (p.anio !== campana.anio) continue
      cuenta.set(p.estado, (cuenta.get(p.estado) ?? 0) + 1)
    }
    /* Un estado con cero no se pinta: una barra vacía con su etiqueta ocupa
       lo mismo que una llena y no dice nada. */
    return {
      anio: campana.anio,
      filas: ORDEN.filter((e) => (cuenta.get(e) ?? 0) > 0).map((e) => ({ etiqueta: e, valor: cuenta.get(e) ?? 0 })),
    }
  }, [papeletas])


  /* Si no ha entrado un euro en todo el año no se pinta nada: dos recuadros
     vacíos en la portada del primer día dicen «esto no funciona». */
  const hayDineroQueEnsenar = dineroPorMes.some((serie) => serie.valores.some((v) => v > 0))

  // Próximos eventos reales del módulo de Eventos (los 3 más cercanos desde hoy).
  const agendaProxima = useMemo(() => {
    /*
     * En hora LOCAL: con `toISOString`, de madrugada en España «hoy» era ayer
     * y la agenda enseñaba eventos ya pasados.
     *
     * Esto eran cuatro líneas escritas a mano que hacían exactamente lo que
     * `hoyIso()` de `lib/hoy.ts`, que ya existía para esto mismo. Ahora que la
     * portada lo necesita también para las gráficas, se usa el ayudante en los
     * dos sitios: dos copias de la misma cuenta es que una se arregle y la
     * otra no.
     */
    const hoy = hoyIso()
    return [...eventos]
      .filter((e) => e.fecha >= hoy)
      .sort((a, b) => (a.fecha === b.fecha ? (a.hora ?? '').localeCompare(b.hora ?? '') : a.fecha.localeCompare(b.fecha)))
      .slice(0, 3)
  }, [eventos])

  return (
    <div className="dash">
      <div className="dash-head">
        <div>
          <p className="eyebrow">Inicio</p>
          <h1>{nombre ? `Hola, ${nombre}` : 'Bienvenido a tu hermandad'}</h1>
          <p className="dash-head__lead">
            Esto es lo más relevante hoy, calculado en vivo con los datos de tu hermandad.
          </p>
        </div>
      </div>

      {/*
        EL GUIADO DE LA PRIMERA VEZ, arriba del todo y antes que las cifras.
        Una hermandad recién creada tiene todas las cifras a cero, así que lo
        primero que veía era un panel de ceros que no dice qué hacer. Se quita
        solo en cuanto la puesta en marcha está terminada.
      */}
      <GuiaPrimerosPasos estado={estadoPuestaEnMarcha} />

      {statsVisibles.length > 0 && (
        <section className="stat-grid stat-grid--fichas">
          {statsVisibles.map((s) => (
            <div className="stat-tile" key={s.label}>
              <span className="stat-tile__label">{s.label}</span>
              <span className="stat-tile__value">{s.value}</span>
              <span className={`stat-tile__trend stat-tile__trend--${s.tone}`}>{s.trend}</span>
            </div>
          ))}
        </section>
      )}

      {accionesVisibles.length > 0 && (
        <section className="quick-actions">
          {accionesVisibles.map((a) => (
            <Link className="quick-action" to={a.to} key={a.label}>
              <span className="quick-action__ic">{ICONS[a.icon]}</span>
              {a.label}
            </Link>
          ))}
        </section>
      )}

      {/*
        LAS GRÁFICAS, DETRÁS DE LOS ATAJOS Y DELANTE DE LAS LISTAS.

        Arriba van las cifras y los cuatro botones, que es lo que se usa; las
        listas de abajo son para leer. Las gráficas se miran, así que van en
        medio: se ven al bajar sin tapar lo que se pulsa todos los días.

        Y solo si hay algo que enseñar. Una hermandad recién creada no tiene
        ni un cobro: dos recuadros vacíos en la portada del primer día son dos
        recuadros que dicen «esto no funciona».
      */}
      {visible('tesoreria') && hayDineroQueEnsenar && (
        <section className="dash-graficas">
          <ColumnasPorMes
            titulo={`Cómo ha ido entrando el dinero en ${anioEnCurso}`}
            series={dineroPorMes}
          />
          {visible('papeletas') && papeletasPorEstado.filas.length > 0 && (
            <BarrasHorizontales
              titulo={`En qué estado están las papeletas de ${papeletasPorEstado.anio}`}
              color="var(--grafica-mostrador)"
              filas={papeletasPorEstado.filas}
              /*
               * CONTANDO PAPELETAS, NO EUROS. Sin esto la gráfica escribía
               * «33,00 €» donde hay treinta y tres papeletas: un número con la
               * unidad equivocada no es un detalle de formato, es un dato
               * falso en la portada.
               */
              formato={(n) => `${n} ${n === 1 ? 'papeleta' : 'papeletas'}`}
              pie="Cuentan solo las de la campaña en curso."
            />
          )}
        </section>
      )}

      <div className="dash-grid">
        <section className="panel">
          <div className="panel__head">
            <h2>Actividad reciente</h2>
          </div>
          <ul className="activity-list">
            {actividadVisible.map((a, i) => (
              <li key={i}>
                <span className={`dot ${toneClass(a.tone)}`} />
                <span className="activity-text">
                  <b>{a.who}</b> {a.what}
                </span>
                <span className="activity-when">{a.when}</span>
              </li>
            ))}
            {actividadVisible.length === 0 && <li className="table-empty">Sin actividad reciente en tus módulos.</li>}
          </ul>
        </section>

        <div className="dash-side">
          <section className="panel">
            <div className="panel__head">
              <h2>Alertas y tareas</h2>
            </div>
            <ul className="alert-list">
              {alertasVisibles.map((a, i) => (
                <li key={i} className={`alert-item alert-item--${a.level}`}>
                  <Link to={a.to} className="alert-item__link">
                    {a.text}
                  </Link>
                </li>
              ))}
              {alertasVisibles.length === 0 && (
                <li className="alert-item alert-item--ok">Todo en orden: sin tareas pendientes</li>
              )}
            </ul>
          </section>

          {cultosVisibles && (
            <section className="panel">
              <div className="panel__head">
                <h2>Próximos eventos</h2>
                <Link to="/app/eventos" className="panel__link">
                  Ver agenda
                </Link>
              </div>
              <ul className="agenda-mini">
                {agendaProxima.map((e) => (
                  <li key={e.id}>
                    <span className="agenda-mini__day">{diaCorto(e.fecha)}</span>
                    <span className="agenda-mini__title">{e.titulo}</span>
                    <span className="agenda-mini__time">{e.hora ?? ''}</span>
                  </li>
                ))}
                {agendaProxima.length === 0 && (
                  <li>
                    <span className="agenda-mini__title">
                      Sin eventos en agenda. <Link to="/app/eventos" className="panel__link">Crea el primero</Link>.
                    </span>
                  </li>
                )}
              </ul>
            </section>
          )}
        </div>
      </div>
    </div>
  )
}

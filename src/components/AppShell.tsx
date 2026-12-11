/**
 * EL MARCO DEL PANEL DE GESTIÓN: el menú de la izquierda y todo lo que avisa.
 *
 * ----------------------------------------------------------------------------
 * QUÉ ES Y DÓNDE ENCAJA
 * ----------------------------------------------------------------------------
 *
 * Es el `element` de la ruta `/app` en `App.tsx`, así que envuelve las veinte
 * pantallas del panel y NO se desmonta al cambiar de pestaña: las pantallas
 * entran y salen por el `<Outlet />`, el marco se queda. Por eso vive aquí
 * todo lo que tiene que estar encendido mientras alguien trabaja, y no en cada
 * pantalla.
 *
 * Son cuatro trabajos distintos, y conviene no mezclarlos al leer:
 *
 *   1. EL MENÚ (`NAV`), recortado por el cargo de quien ha entrado y por el
 *      plan contratado. Ver `lib/permisos.ts` y `moduloPermitidoPorPack`.
 *   2. EL GUARDIÁN DE LA RUTA: si el cargo no puede ver ese módulo, devuelve a
 *      Inicio.
 *   3. LAS BANDAS DE AVISO, que son seis y cada una dice una cosa distinta
 *      (abajo).
 *   4. LOS ARRANQUES: la copia de seguridad semanal
 *      (`lib/copiaAutomatica.ts`), la hidratación de plantillas
 *      (`lib/hidratar.ts`) y la comprobación de la versión del esquema.
 *
 * ----------------------------------------------------------------------------
 * LAS BANDAS, Y POR QUÉ SON VARIAS Y NO UNA
 * ----------------------------------------------------------------------------
 *
 * Juntarlas fue la primera idea y es un error, porque dicen cosas que piden
 * reacciones opuestas:
 *
 *   · «NO SE HA PODIDO GUARDAR» → hay que hacer algo. Lleva el motivo de
 *     Postgres plegado dentro, para poder copiarlo y mandarlo: el texto exacto
 *     de la base es inútil para quien lleva la hermandad e imprescindible para
 *     quien lo arregla. Antes se iba a la consola, donde no mira nadie.
 *   · «ESTÁ APUNTADO Y SE MANDA SOLO» (la cola de escritura) → NO hay que
 *     hacer nada, solo no cerrar. Meterlo en el aviso de error haría que quien
 *     pasa lista en la calle el Viernes Santo creyera que ha perdido la noche
 *     justo cuando no la ha perdido. Ver `lib/colaEscritura.ts`.
 *   · «LA BASE ESTÁ EN UNA VERSIÓN ANTERIOR» → hay que ejecutar
 *     `ACTUALIZAR.sql`. Ver `lib/versionDelEsquema.ts`.
 *   · «ESTÁS VIENDO LA HERMANDAD DE OTROS» (suplantación de soporte), que no
 *     puede pasar desapercibida ni un segundo. Ver `lib/soporte.ts`.
 *   · El alta de hermandad a medias, y el contador de avisos pendientes.
 *
 * ----------------------------------------------------------------------------
 * DOS COSAS QUE SE ROMPIERON Y ESTÁN ATADAS CON UN COMENTARIO ABAJO
 * ----------------------------------------------------------------------------
 *
 * · EL GUARDIÁN SOLO BLOQUEA CUANDO SABE. Sin esperar a `cargoResuelto`, la
 *   redirección a Inicio saltaba en el primer pintado —cuando el cargo todavía
 *   es «no lo sé»—, o sea que pulsar cualquier sección devolvía a Inicio.
 *   Todas, siempre, para todo el mundo.
 * · EL ÚLTIMO ERROR DE LA BASE NO SE BORRA al cerrar el aviso: cuando alguien
 *   se decide a contar el fallo, el aviso lo cerró hace rato y ese texto es
 *   justo el dato que hacía falta.
 */
import type { ErrorTraducido } from '../lib/errorDeBaseDeDatos'
import { useEffect, useMemo, useState, useRef, type CSSProperties } from 'react'
import { copiaSemanalSiTocaba } from '../lib/copiaAutomatica'
import { hidratarPlantillas } from '../lib/hidratar'
import { Outlet, Navigate, Link, useLocation, useNavigate } from 'react-router-dom'
import BarraInferior from './BarraInferior'
import { migaDeLaBarra } from '../lib/barra'
import BarraDeshacer from './BarraDeshacer'
import { papelesDeLaCuenta, type PapelesDeLaCuenta } from '../lib/multiHermandad'
import Logo from './Logo'
import AltaHermandad from './AltaHermandad'
import { altaPendiente } from '../lib/altaHermandad'
import { useHermandadSettingsConEstado } from '../lib/hermandadSettings'
import MenuAcciones from './MenuAcciones'
import { useTema } from '../lib/tema'
import { initials } from '../data/hermanos'
import { tonoDe } from '../lib/hermanoFicha'
import PaletaComandos, { type DestinoPaleta } from './PaletaComandos'
import { useAuth } from '../context/AuthContext'
import { useCargoDeLaSesionConEstado, puedeVerModulo, usePermisosSincronizados, cargoEnCristiano } from '../lib/permisos'
import { apuntarCargo } from '../lib/vigilancia'
import { traerNovedades } from '../lib/novedades'
import { contarAvisosQueEsperan } from '../lib/notificaciones'
import { avisoDelEsquema, mirarElEsquema, type EstadoDelEsquema } from '../lib/versionEsquema'
import { dondeEstoyDeSoporte, salirDeSoporte, soySoporte } from '../lib/soporte'
import { IconoNazareno } from './Iconos'
import { useSuscripcion, moduloPermitidoPorPack, avisoDePagoFallido } from '../lib/suscripcion'
import { leerCola, resumen as resumenDeLaCola } from '../lib/colaEscritura'
import { intentarLaCola, montarLaCola } from '../lib/montarLaCola'
import PantallaSuscripcion from './PantallaSuscripcion'
import ReportarFallo from './ReportarFallo'

interface NavItem {
  to: string
  label: string
  icon: JSX.Element
  /** Módulo de lib/permisos.ts que gobierna este enlace; sin él, siempre visible (p. ej. Inicio). */
  modulo?: string
}
interface NavGroup {
  label?: string
  items: NavItem[]
}

/** De la ruta actual al módulo que la gobierna, para bloquear el acceso directo por URL. null = sin restricción (Inicio). */
function moduloIdDeRuta(pathname: string): string | null {
  const rutas: { prefix: string; modulo: string }[] = [
    { prefix: '/app/hermanos', modulo: 'hermanos' },
    { prefix: '/app/cortejo', modulo: 'cortejo' },
    { prefix: '/app/cuotas', modulo: 'cuotas' },
    { prefix: '/app/papeletas', modulo: 'papeletas' },
    { prefix: '/app/tesoreria', modulo: 'tesoreria' },
    { prefix: '/app/inventario', modulo: 'inventario' },
    // La tienda va con el módulo de inventario: quien lleva el almacén de
    // la hermandad lleva también el género. Sin abrir un módulo nuevo, que
    // obligaría a cada hermandad a repartir permisos otra vez.
    { prefix: '/app/tienda', modulo: 'inventario' },
    { prefix: '/app/archivo', modulo: 'archivo' },
    { prefix: '/app/eventos', modulo: 'eventos' },
    { prefix: '/app/campanas', modulo: 'campanas' },
    { prefix: '/app/comunicados', modulo: 'comunicados' },
    { prefix: '/app/web', modulo: 'web' },
    { prefix: '/app/informes', modulo: 'informes' },
    { prefix: '/app/personal', modulo: 'personal' },
    { prefix: '/app/configuracion', modulo: 'configuracion' },
  ]
  return rutas.find((r) => pathname.startsWith(r.prefix))?.modulo ?? null
}

const ic = {
  inicio: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M4 11.5 12 4l8 7.5" /><path d="M6 10v9.5h12V10" /></svg>
  ),
  hermanos: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><circle cx="9" cy="8" r="3" /><path d="M15 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2M16 8a3 3 0 0 1 0 6M21 21v-2a4 4 0 0 0-3-3.8" /></svg>
  ),
  cortejo: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M12 3v18M6 8v13M18 8v13M4 21h16" /><circle cx="12" cy="3" r="1.4" /></svg>
  ),
  cuotas: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><rect x="3" y="6" width="18" height="12" rx="2" /><circle cx="12" cy="12" r="2.5" /></svg>
  ),
  papeletas: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M4 8a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-2a2 2 0 0 0 0-4V8z" /><path d="M10 6v12" strokeDasharray="2 2" /></svg>
  ),
  tesoreria: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M3 6h18v12H3z" /><path d="M3 10h18M7 15h4" /></svg>
  ),
  inventario: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M21 8 12 3 3 8l9 5 9-5Z" /><path d="M3 8v8l9 5 9-5V8M12 13v8" /></svg>
  ),
  // La tienda: una bolsa. Se distingue de la caja del inventario de un
  // vistazo, que es lo que hace falta en un menú con trece entradas.
  tienda: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M6 8h12l-1 12H7L6 8Z" /><path d="M9 8V6a3 3 0 0 1 6 0v2" /></svg>
  ),
  archivo: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M4 4h10l6 6v10H4Z" /><path d="M14 4v6h6" /></svg>
  ),
  eventos: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M8 3v4M16 3v4M3 10h18M8 15l2.2 2.2L15 12.5" /></svg>
  ),
  comunicados: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M4 5h16v11H8l-4 4z" /><path d="M8 9h8M8 12h5" /></svg>
  ),
  campanas: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="3.2" /><path d="M12 4V2M12 22v-2M4 12H2M22 12h-2" /></svg>
  ),
  /* «Web pública» llevaba el mismo bocadillo que «Comunicados»: en el menú
     lateral salían dos entradas seguidas con el mismo dibujo, y de un vistazo
     parecían la misma cosa. Un globo terráqueo dice de qué va. */
  web: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c2.5 2.6 2.5 15.4 0 18M12 3c-2.5 2.6-2.5 15.4 0 18" /></svg>
  ),
  informes: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M5 21V9M12 21V4M19 21v-6" /></svg>
  ),
  personal: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M3 10h18M8 14h.01M12 14h4" /></svg>
  ),
  configuracion: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><circle cx="12" cy="12" r="3" /><path d="M19.4 13a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.87-.34 1.7 1.7 0 0 0-1 1.55V19a2 2 0 1 1-4 0v-.09a1.7 1.7 0 0 0-1-1.55 1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.7 1.7 0 0 0 .34-1.87 1.7 1.7 0 0 0-1.55-1H4a2 2 0 1 1 0-4h.09a1.7 1.7 0 0 0 1.55-1 1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.7 1.7 0 0 0 1.87.34H10a1.7 1.7 0 0 0 1-1.55V4a2 2 0 1 1 4 0v.09a1.7 1.7 0 0 0 1 1.55 1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.7 1.7 0 0 0-.34 1.87V10c.14.42.42.78 1.55 1H20a2 2 0 1 1 0 4h-.09a1.7 1.7 0 0 0-1.55 1Z" /></svg>
  ),
  seguridad: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M12 3l8 3.5v5c0 5-3.4 8.4-8 9.5-4.6-1.1-8-4.5-8-9.5v-5L12 3Z" /><path d="M9 12l2 2 4-4" /></svg>
  ),
}

const NAV: NavGroup[] = [
  {
    items: [
      { to: '/app', label: 'Inicio', icon: ic.inicio },
      { to: '/app/notificaciones', label: 'Notificaciones', icon: ic.comunicados },
      { to: '/app/hermanos', label: 'Hermanos', icon: ic.hermanos, modulo: 'hermanos' },
      { to: '/app/cortejo', label: 'Cortejo', icon: ic.cortejo, modulo: 'cortejo' },
      { to: '/app/cuotas', label: 'Cuotas', icon: ic.cuotas, modulo: 'cuotas' },
      { to: '/app/papeletas', label: 'Papeletas de sitio', icon: ic.papeletas, modulo: 'papeletas' },
    ],
  },
  {
    label: 'Economía',
    items: [
      { to: '/app/tesoreria', label: 'Tesorería', icon: ic.tesoreria, modulo: 'tesoreria' },
      { to: '/app/inventario', label: 'Inventario', icon: ic.inventario, modulo: 'inventario' },
      /*
       * UNA ENTRADA Y NO CINCO. La tienda ocupaba cinco de las quince líneas
       * del menú —Tienda, Almacén y artículos, Reservas de la web, Facturas de
       * la tienda, Datos de la tienda— para un módulo que se usa dos veces al
       * año. Y las cinco eran caras del mismo mostrador: lo que se aparta por
       * la web sale del mismo estante que lo que se cobra a mano.
       *
       * Ahora son pestañas dentro de la pantalla, y las cinco direcciones de
       * siempre siguen abriendo su pestaña.
       */
      { to: '/app/tienda', label: 'Tienda', icon: ic.tienda, modulo: 'inventario' },
    ],
  },
  {
    label: 'Vida de hermandad',
    items: [
      { to: '/app/eventos', label: 'Eventos y tareas', icon: ic.eventos, modulo: 'eventos' },
      { to: '/app/campanas', label: 'Campañas y proyectos', icon: ic.campanas, modulo: 'campanas' },
      { to: '/app/archivo', label: 'Archivo documental', icon: ic.archivo, modulo: 'archivo' },
      { to: '/app/comunicados', label: 'Comunicados', icon: ic.comunicados, modulo: 'comunicados' },
      /* «Web», a secas: es una pestaña de la barra de abajo, donde el sitio
         se mide en píxeles, y «pública» no distingue de nada —no hay otra—. */
      { to: '/app/web', label: 'Web', icon: ic.web, modulo: 'web' },
      { to: '/app/informes', label: 'Informes', icon: ic.informes, modulo: 'informes' },
    ],
  },
  {
    label: 'Sistema',
    items: [
      { to: '/app/personal', label: 'Personal y permisos', icon: ic.personal, modulo: 'personal' },
      { to: '/app/configuracion', label: 'Configuración', icon: ic.configuracion, modulo: 'configuracion' },
      // Sin `modulo`: es la seguridad de la propia cuenta, no un módulo de gestión de la
      // hermandad, así que se ve pase lo que pase tenga el cargo que tenga permitido.
      { to: '/app/seguridad', label: 'Seguridad', icon: ic.seguridad },
    ],
  },
]

/** Fecha de hoy en ISO con la hora local (toISOString daría el día anterior de madrugada). */
function fechaHoyLocal(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function initialsOf(input: string | undefined): string {
  if (!input) return '?'
  const parts = input.trim().split(/\s+/)
  const letters = parts.slice(0, 2).map((p) => p[0]?.toUpperCase() ?? '')
  return letters.join('') || input[0]?.toUpperCase() || '?'
}

export default function AppShell() {
  const { user, signOut } = useAuth()
  const [tema, ponerTema] = useTema()
  // Aviso cuando un guardado no llega a la base de datos (ver supabaseSync).
  const [errorSync, setErrorSync] = useState<string | null>(null)
  /* El mismo fallo, dicho en cristiano y con el siguiente paso. Ver
     `src/lib/errorDeBaseDeDatos.ts`: el texto de Postgres es exacto e inútil. */
  const [explicacion, setExplicacion] = useState<ErrorTraducido | null>(null)
  /*
   * EL MOTIVO, no solo la tabla.
   *
   * Esto costó tres rondas de idas y venidas. El aviso decía «no se ha podido
   * guardar (papeletas)» y se quedaba ahí; el mensaje de Postgres —que decía
   * exactamente qué columna faltaba o qué referencia no existía— se iba a la
   * consola, donde nadie mira. Sin él hay que adivinar, y adivinar sobre una
   * base de datos que no se puede abrir es perder el día.
   *
   * Va plegado: quien lleva la hermandad no tiene por qué leer esto, pero
   * puede abrirlo y copiarlo tal cual para mandarlo, que es lo que hace falta.
   */
  const [detalleSync, setDetalleSync] = useState<string>('')
  /** El último error de la base en toda la sesión, para adjuntarlo a un reporte. */
  const [ultimoErrorBd, setUltimoErrorBd] = useState<string | null>(null)
  const [reporteAbierto, setReporteAbierto] = useState(false)
  // Si esta cuenta tiene además ficha en el censo, se le ofrece su área.
  const [papeles, setPapeles] = useState<PapelesDeLaCuenta>({ esHermano: false, gestiona: true, seguro: false })
  useEffect(() => {
    void papelesDeLaCuenta().then(setPapeles)
  }, [])
  useEffect(() => {
    function alFallar(e: Event) {
      const detalle = (e as CustomEvent<{ tabla: string; fallos?: string[]; traducidos?: ErrorTraducido[] }>).detail
      setErrorSync(detalle?.tabla ?? '')
      // El primero traducido: si hay varios fallos suelen ser el mismo motivo
      // repetido por fila, y tres párrafos iguales no informan más que uno.
      setExplicacion(detalle?.traducidos?.[0] ?? null)
      const texto = (detalle?.fallos ?? []).join('\n')
      setDetalleSync(texto)
      // Se guarda aparte y NO se borra al dar a «Entendido»: cuando alguien se
      // decide a contar el fallo, el aviso ya lo cerró hace rato, y ese texto
      // es justo el dato que hace falta.
      if (texto) setUltimoErrorBd(`${detalle?.tabla ?? ''} · ${texto}`)
    }
    window.addEventListener('cabildo-sync-error', alFallar)
    return () => window.removeEventListener('cabildo-sync-error', alFallar)
  }, [])

  /*
   * LO QUE ESPERA A QUE VUELVA LA CONEXIÓN.
   *
   * Banda aparte de la de los fallos, y no por capricho: no es lo mismo «no se
   * ha podido guardar» —que pide hacer algo— que «está apuntado y se manda
   * solo», que pide no cerrar la aplicación y ya está. Meterlo en el aviso de
   * error haría que quien pasa lista en la calle creyera que ha perdido la
   * noche justo cuando NO la ha perdido.
   *
   * El caso es el Viernes Santo y está contado entero en `colaEscritura.ts`.
   */
  const [cola, setCola] = useState<{ cuantas: number; texto: string }>({ cuantas: 0, texto: '' })
  useEffect(() => {
    // Lo que hubiera de una sesión anterior: al abrir ya hay que decirlo.
    setCola({ cuantas: leerCola().length, texto: resumenDeLaCola(leerCola()) })
    function alCambiarLaCola(e: Event) {
      const d = (e as CustomEvent<{ cuantas: number; texto: string }>).detail
      setCola({ cuantas: d?.cuantas ?? 0, texto: d?.texto ?? '' })
    }
    window.addEventListener('cabildo-cola', alCambiarLaCola)
    // Y los tres momentos en que se intenta soltarla.
    const desmontar = montarLaCola()
    return () => {
      window.removeEventListener('cabildo-cola', alCambiarLaCola)
      desmontar()
    }
  }, [])

  /*
   * LA COPIA DE SEGURIDAD DE LA SEMANA.
   *
   * Se lanza al entrar en el panel, y solo hace algo si la última tiene más de
   * una semana. No hay servidor que la programe —no hay `pg_cron` en el plan
   * gratuito de Supabase— así que la lanza quien entre, que en una hermandad es
   * alguien casi todas las semanas. Y si nadie entra en un mes, tampoco hay
   * datos nuevos que perder.
   *
   * En segundo plano y sin decir nada: quien acaba de entrar viene a hacer algo,
   * no a esperar. Si falla, no se le interrumpe — el aviso de «lleva un mes sin
   * copia» está en Configuración y salta solo.
   */
  useEffect(() => {
    void copiaSemanalSiTocaba()
  }, [])
  /*
   * LO DE LA HERMANDAD QUE VIVE EN EL NAVEGADOR, TRAÍDO DE LA BASE AL ARRANCAR.
   *
   * Eran cinco cosas y solo se traía UNA: la campaña. Las otras cuatro —la
   * asistencia, los campos propios, las etiquetas y los ajustes de cuotas— se
   * guardaban en la base correctamente y no las iba a buscar nadie. El detalle
   * de qué se rompía con cada una está en `lib/hidratar.ts`; el resumen es que
   * el dato subía y no volvía, así que desde un segundo dispositivo no existía.
   *
   * Todas se leen con funciones SÍNCRONAS que miran `localStorage`, y las leen
   * quince pantallas. Traerlas aquí una vez deja la copia de este navegador al
   * día para todas ellas antes de que ninguna se pinte.
   */
  useEffect(() => {
    void hidratarPlantillas()
  }, [])

  /*
   * LAS TRES PREGUNTAS DEL ARRANQUE, todas opcionales y ninguna bloqueante.
   *
   * Las tres contestan «no pasa nada» en el caso normal, que es el 99,9 % de
   * las veces, y ninguna puede impedir entrar: si fallan, se quedan como
   * estaban y la aplicación sigue igual. Ver cada módulo para el detalle.
   *
   *   · `traerNovedades`  — qué funciones nuevas están encendidas para esta
   *     hermandad (`lib/novedades.ts`).
   *   · `mirarElEsquema`  — si su base de datos va por detrás de la aplicación
   *     (`lib/versionEsquema.ts`). Es el aviso que convierte «se guarda y al
   *     recargar está en blanco» en una frase que se puede leer.
   *   · `dondeEstoyDeSoporte` — si esta sesión está viendo la hermandad de otro
   *     (`lib/soporte.ts`). Devuelve `null` para todo el mundo menos para la
   *     cuenta de soporte.
   */
  const [esquema, setEsquema] = useState<EstadoDelEsquema>({ estado: 'sin_saber' })
  const [suplantando, setSuplantando] = useState<string | null>(null)
  /*
   * Y SI ESTA CUENTA ES DE SOPORTE, para enseñarle los errores de producción.
   *
   * Es OTRA pregunta que `dondeEstoyDeSoporte`: esa contesta `null` mientras no
   * se esté suplantando a nadie —casi siempre— y una cuenta de soporte sentada
   * en su propia hermandad sigue siendo de soporte. Para todo el mundo son dos
   * llamadas que contestan «no» y ya está.
   */
  const [esSoporte, setEsSoporte] = useState(false)
  useEffect(() => {
    void traerNovedades()
    void mirarElEsquema().then(setEsquema)
    void dondeEstoyDeSoporte().then(setSuplantando)
    void soySoporte().then(setEsSoporte)
  }, [])
  const navigate = useNavigate()
  const location = useLocation()

  /*
   * EL NUMERITO DEL MENÚ.
   *
   * CUÁNDO SE PREGUNTA, que es lo único delicado de esto:
   *
   *   · Al entrar en el panel.
   *   · Y cada vez que se ENTRA O SE SALE de Notificaciones, porque es ahí
   *     donde se resuelven y donde el número tiene que bajar.
   *
   * No en cada cambio de pantalla: sería una consulta cada vez que alguien
   * pincha en el menú, cincuenta veces por sesión, para un adorno. Y tampoco
   * con un temporizador: una hermandad no necesita enterarse de una baja al
   * segundo, y un temporizador es una consulta cada X para siempre, en todas
   * las hermandades a la vez, también de madrugada.
   *
   * El precio de esto es que si alguien deja el panel abierto toda la mañana,
   * el número es el de cuando entró. Se acepta: es un aviso, no un reloj.
   */
  const [avisosEsperando, setAvisosEsperando] = useState(0)
  const enNotificaciones = location.pathname.startsWith('/app/notificaciones')
  useEffect(() => {
    void contarAvisosQueEsperan().then(setAvisosEsperando)
  }, [enNotificaciones])

  const { settings: ajustesHermandad, resuelto: ajustesResueltos } = useHermandadSettingsConEstado()
  const [mostrarAlta, setMostrarAlta] = useState(() => false)
  /*
   * Cuándo sale el asistente de «vamos a dejarlo listo».
   *
   * Se decide UNA vez, y no antes de saber la respuesta. Las dos partes
   * importan, y cada una arregla un fallo distinto:
   *
   *   · Una vez: si se recalculara en cada pintado, al guardar el primer dato
   *     del asistente dejaría de cumplirse la condición y el asistente se
   *     cerraría solo a mitad de rellenarlo.
   *
   *   · No antes de saber: antes se miraba lo que hubiera en ESTE navegador,
   *     al montar el panel. Y en un navegador nuevo —el ordenador de la casa
   *     de hermandad, el móvil, una ventana de incógnito— todavía no hay nada,
   *     porque la fila de la base tarda unas décimas en llegar. Así que al
   *     Hermano Mayor que ya había rellenado el CIF, la dirección y la cuenta
   *     se los volvía a pedir DESDE EL PRINCIPIO cada vez que entraba desde
   *     otro sitio, con sus datos guardados por debajo.
   */
  const yaSeDecidio = useRef(false)
  useEffect(() => {
    if (!ajustesResueltos || yaSeDecidio.current) return
    yaSeDecidio.current = true
    if (altaPendiente(ajustesHermandad)) setMostrarAlta(true)
  }, [ajustesResueltos, ajustesHermandad])
  /*
   * QUÉ GRUPO DE LA BARRA ESTÁ DESPLEGADO, o null. El estado vive AQUÍ y no
   * dentro de `BarraInferior` por una razón concreta: hay que poder cerrarlo
   * desde fuera. Se cierra al cambiar de ruta (abajo), y si viviera dentro de
   * la barra, volver atrás con el navegador dejaba la hoja abierta encima de
   * una pantalla que ya no era la suya.
   */
  const [grupoAbierto, setGrupoAbierto] = useState<string | null>(null)
  const { suscripcion, activar, error: errorSuscripcion } = useSuscripcion()

  const hermandad = (user?.user_metadata?.hermandad as string | undefined) ?? 'Tu hermandad'
  const nombre = (user?.user_metadata?.nombre as string | undefined) ?? user?.email ?? 'Hermano/a'
  /**
   * El cargo se resuelve contra la lista REAL de personal, no contra el
   * metadata de la sesión: ese valor lo puede reescribir el propio usuario
   * (`auth.updateUser({ data: { cargo: null } })`) y borrarlo abría el panel
   * entero. El metadata solo se usa para saber QUÉ cuenta de personal es.
   */
  const { cargo, resuelto: cargoResuelto } = useCargoDeLaSesionConEstado()
  /*
   * El cargo, apuntado para que viaje con los fallos que se guarden.
   * Nunca el nombre ni el correo: solo «Tesorero/a». Ver `lib/vigilancia.ts`.
   */
  useEffect(() => {
    if (cargoResuelto) apuntarCargo(cargo)
  }, [cargo, cargoResuelto])
  // Trae los permisos reales de Supabase en cuanto cargan (no solo los que hubiera en este navegador).
  const permisosVersion = usePermisosSincronizados()

  const navFiltrado = useMemo(
    () =>
      NAV.map((group) => ({
        ...group,
        // Un enlace se ve si el cargo tiene permiso Y el pack contratado incluye
        // ese módulo (p. ej. la Web pública solo con un pack que traiga la web).
        items: group.items.filter(
          (item) =>
            (!item.modulo || puedeVerModulo(cargo, item.modulo)) &&
            moduloPermitidoPorPack(suscripcion, item.modulo),
        ),
      }))
        /*
         * Y EL DE SOPORTE, que no está en `NAV` porque no es de la hermandad.
         *
         * Se añade al grupo de Sistema solo si la cuenta es de soporte. Esconder
         * el enlace NO es lo que protege la pantalla —el candado está en la base,
         * `where es_soporte()` dentro de la función— pero un enlace que la
         * secretaria no puede usar no tiene por qué estar en su menú.
         */
        .map((group) => (group.label === 'Sistema' && esSoporte
          ? { ...group, items: [...group.items, { to: '/app/errores', label: 'Errores (soporte)', icon: ic.seguridad }] }
          : group))
        .filter((group) => group.items.length > 0),
    // `permisosVersion` no se usa dentro a propósito: es un contador que sube
    // cuando llegan los permisos reales desde la base de datos, y está aquí
    // justamente para recalcular el menú en ese momento.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [cargo, permisosVersion, suscripcion, esSoporte],
  )

  /*
   * DÓNDE ESTÁS, para la miga de pan de la barra.
   *
   * Las MISMAS secciones que recibe la barra de abajo —ya filtradas por
   * permisos y por pack— y la misma función que las reparte en ranuras, para
   * que la miga y la pestaña encendida no puedan decir cosas distintas.
   */
  const miga = useMemo(
    () => migaDeLaBarra(location.pathname, navFiltrado.flatMap((g) => g.items)),
    [location.pathname, navFiltrado],
  )

  /** Los destinos que ve este cargo, para la paleta de comandos (Ctrl+K). */
  const destinosPaleta = useMemo<DestinoPaleta[]>(
    () =>
      navFiltrado.flatMap((g) =>
        g.items.map((i) => ({ to: i.to, label: i.label, grupo: g.label ?? 'Ir a', icon: i.icon })),
      ),
    [navFiltrado],
  )

  // Al navegar, la hoja desplegada se cierra. También al volver atrás con el
  // navegador, que es el caso que se olvida.
  useEffect(() => { setGrupoAbierto(null) }, [location.pathname])

  const moduloActual = moduloIdDeRuta(location.pathname)

  useEffect(() => {
    // Con varias pestañas abiertas, todas ponían «Gobergo» y no se distinguían.
    // Se busca el enlace más largo que encaje: así «/app/hermanos/lo-que-sea»
    // sigue diciendo «Hermanos», y «/app» a secas cae en «Inicio».
    const enlace = NAV.flatMap((g) => g.items)
      .filter((i) => location.pathname === i.to || location.pathname.startsWith(`${i.to}/`))
      .sort((a, b) => b.to.length - a.to.length)[0]
    const nombre = enlace?.label ?? 'Inicio'
    document.title = `${nombre} · ${hermandad} · Gobergo`
  }, [location.pathname, hermandad])
  /**
   * Solo se bloquea CUANDO SE SABE que no puede.
   *
   * Sin `cargoResuelto`, la redirección a Inicio saltaba en el primer pintado
   * —cuando el cargo aún es «no lo sé»— así que pulsar cualquier sección
   * devolvía a Inicio. Todas, siempre, para todo el mundo.
   */
  const accesoBloqueado =
    cargoResuelto &&
    moduloActual !== null &&
    (!puedeVerModulo(cargo, moduloActual) || !moduloPermitidoPorPack(suscripcion, moduloActual))

  async function handleSignOut() {
    await signOut()
    navigate('/', { replace: true })
  }

  // Muro de suscripción: sin suscripción activa, el panel queda bloqueado.
  if (!suscripcion.activa) {
    return (
      /* `avisoGuardado`: si la activación no llegó a la base, se dice. Si no,
         la hermandad se queda creyendo que está dada de alta y desde el
         ordenador de al lado le vuelve a salir este mismo muro. */
      <PantallaSuscripcion
        nombreHermandad={hermandad}
        onActivar={(pack, periodo) => { void activar(pack, periodo, fechaHoyLocal()) }}
        onSalir={handleSignOut}
        avisoGuardado={errorSuscripcion}
      />
    )
  }

  // El alta de la hermandad: sale una vez, al entrar por primera vez con la
  // hermandad recién creada y sin ninguno de los datos que hacen falta.
  if (mostrarAlta) {
    return (
      <AltaHermandad
        settings={ajustesHermandad}
        onTerminar={() => setMostrarAlta(false)}
      />
    )
  }

  return (
    <div className="app-shell">
      {/* Con teclado había que pasar por los quince enlaces del menú en cada
          página antes de llegar al contenido. */}
      <a className="saltar-al-contenido" href="#contenido">Saltar al contenido</a>

      <PaletaComandos destinos={destinosPaleta} onCerrarSesion={handleSignOut} />

      <div className="app-main">
        <header className="app-topbar">
          {/*
            LA MARCA Y DE QUÉ HERMANDAD ES ESTO, ARRIBA A LA IZQUIERDA.

            Antes esto se escondía en escritorio, y con razón: la barra lateral
            ya llevaba la marca y el nombre de la hermandad en su cabecera, así
            que repetirlo dejaba un nazareno de 26 píxeles huérfano al lado.

            Al irse la navegación abajo, la barra lateral desapareció — y con
            ella el nombre de la hermandad, que no estaba en ningún otro sitio.
            Se quedó la esquina vacía y la aplicación sin decir en qué casa
            estabas, que para quien lleva dos hermandades es justo el dato que
            hace falta antes de tocar nada.
          */}
          <span className="app-topbar__marca">
            <Logo size={22} withText />
            {/*
              EL NOMBRE DE LA HERMANDAD SE QUEDA, y «Panel de gestión» se va.
              Lo segundo lo dice ya todo lo demás de la pantalla; lo primero no
              lo dice nada más, y para quien lleva dos hermandades es el dato
              que hace falta antes de tocar nada.

              Y NO LLEVA FLECHA de desplegable aunque la propuesta la dibuje:
              hoy no se puede cambiar de hermandad desde aquí —una cuenta, una
              casa—, y una flecha que no abre nada es peor que no tenerla.
            */}
            {/*
              LA MIGA DE PAN, Y EL NOMBRE DE LA HERMANDAD DEBAJO.
              -----------------------------------------------------------------
              Las dos cosas hacen falta y dicen cosas distintas: la miga dice
              EN QUÉ PANTALLA estás y el nombre dice EN QUÉ CASA. Con la
              navegación abajo y media aplicación dentro de «Más», a algunas
              pantallas se llega sin saber de qué grupo son.

              Sale de `migaDeLaBarra`, que recorre las MISMAS ranuras que
              pinta la barra de abajo: dos listas separadas acaban
              discrepando, y el día que discrepan miente la de arriba.
            */}
            <span className="app-topbar__donde">
              {miga && (
                <span className="app-topbar__miga">
                  {miga.grupo && <><span className="app-topbar__grupo">{miga.grupo}</span>{' / '}</>}
                  <b>{miga.pantalla}</b>
                </span>
              )}
              <span className="app-topbar__casa">{hermandad}</span>
            </span>
          </span>
          {/* Ir a cualquier módulo sin buscar el menú: el atajo se enseña aquí
              porque si no, nadie descubre que existe. */}
          <button
            type="button"
            className="app-buscar"
            onClick={() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true }))}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" strokeLinecap="round" /></svg>
            {/* «Buscar…», como en la propuesta y como el marcador de la
                propia paleta: «Ir a…» se quedaba corto desde que ahí dentro
                también se hacen cosas (dar de alta, emitir papeleta). */}
            <span>Buscar…</span>
            <kbd>Ctrl</kbd><kbd>K</kbd>
          </button>
          <div className="app-topbar__right">
            {/*
              DE TRES BOTONES DE TEXTO A DOS COSAS.
              -----------------------------------------------------------------
              La barra llevaba «Mi área de hermano», «Contar un fallo», la luna
              y «Cerrar sesión», cuatro botones anchos que en el móvil se
              quedaban en cuatro iconos sueltos sin nombre a la vista.

              Ahora: la campana, que es lo único que puede estar esperándote, y
              el avatar, que es donde todo el mundo busca su cuenta. Lo demás
              no se pierde: está dentro del avatar, con su nombre escrito, que
              es MÁS legible que cuatro iconos en fila.
            */}
            {/*
              LA CAMPANA VA A NOTIFICACIONES, que hasta ahora no tenía ninguna
              puerta en la barra: se llegaba por «Más» o por la paleta.

              Sin número encima, y es a propósito: saber cuántos avisos hay
              pendientes obliga a cargar hermanos, cuotas, papeletas,
              solicitudes y mensajes —lo que arma `lib/notificaciones.ts`— y
              eso pasaría en TODAS las pantallas, no solo en esta. Un número
              que cuesta cinco consultas en cada pantalla no vale lo que
              cuesta; la puerta sí.
            */}
            <Link
              to="/app/notificaciones"
              className="icon-btn app-topbar__campana"
              title="Avisos pendientes"
              aria-label="Avisos pendientes"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M18 8.6a6 6 0 1 0-12 0c0 6-2.4 7.4-2.4 7.4h16.8S18 14.6 18 8.6Z" />
                <path d="M13.7 20a2 2 0 0 1-3.4 0" />
              </svg>
            </Link>
            <MenuAcciones
              titulo="Tu cuenta"
              etiqueta={
                <span
                  className="app-topbar__avatar"
                  style={{ '--tono': tonoDe(nombre).fondo } as CSSProperties}
                  aria-hidden="true"
                >
                  {initials(nombre)}
                </span>
              }
            >
              <span className="menu-acciones__quien">
                <b>{nombre}</b>
                {user?.email && nombre !== user.email && <small>{user.email}</small>}
              </span>
              {/* Quien además es hermano —el Hermano Mayor, la secretaria, el
                  tesorero: casi todos— tiene que poder ver SU papeleta y SUS
                  cuotas sin cerrar sesión ni tener una segunda cuenta. */}
              {papeles.esHermano && (
                <Link to="/hermano">
                  <IconoNazareno />
                  Mi área de hermano
                </Link>
              )}
              {/* Contar un fallo, desde cualquier pantalla. Si hay que buscarlo
                  en un menú... bueno, ahora hay que buscarlo en un menú, pero
                  en EL menú: el de la cuenta, que es el primero que se abre. */}
              <button type="button" onClick={() => setReporteAbierto(true)}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
                  <path d="M12 9v4" strokeLinecap="round" />
                  <path d="M12 17h.01" strokeLinecap="round" />
                  <path d="M10.3 3.9 2.6 17.3A1.6 1.6 0 0 0 4 19.7h16a1.6 1.6 0 0 0 1.4-2.4L13.7 3.9a1.6 1.6 0 0 0-2.8 0Z" strokeLinejoin="round" />
                </svg>
                Contar un fallo
              </button>
              {/* El tema, con su nombre escrito. Antes era una luna sola, y una
                  luna sola no dice si la pulsas para encenderla o apagarla. */}
              <button type="button" onClick={() => ponerTema(tema === 'dark' ? 'light' : 'dark')}>
                {tema === 'dark' ? (
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <circle cx="12" cy="12" r="4" />
                    <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
                  </svg>
                ) : (
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z" />
                  </svg>
                )}
                {tema === 'dark' ? 'Modo claro' : 'Modo oscuro'}
              </button>
              <button type="button" onClick={handleSignOut}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
                  <path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3" strokeLinecap="round" />
                  <path d="M10 17 5 12l5-5M5 12h11" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                Cerrar sesión
              </button>
            </MenuAcciones>
          </div>
        </header>

        {/*
          LA BANDA DE SOPORTE. Va la PRIMERA de todas y no se puede cerrar.

          Mientras se está viendo la hermandad de otro, la aplicación es
          indistinguible de la propia: mismo censo, mismos botones de borrar.
          Sin este aviso permanente lo que pasa —y pasa— es que se deja una
          pestaña abierta y al día siguiente se toca algo creyendo que es la
          casa de uno. No hay botón de «entendido» a propósito: la única forma
          de que desaparezca es salir de verdad.
        */}
        {suplantando && (
          <div className="banner-inline banner-inline--alerta app-sync-error" role="alert">
            <span>
              <b>Estás dentro de «{suplantando}» como soporte.</b> Todo lo que hagas aquí lo hace esa
              hermandad, y queda escrito en su registro de actividad.
            </span>
            <button
              className="btn btn-ghost btn-sm"
              onClick={() => { void salirDeSoporte().then(() => window.location.reload()) }}
            >
              Salir de esta hermandad
            </button>
          </div>
        )}

        {/*
          SU BASE DE DATOS VA POR DETRÁS DE LA APLICACIÓN.

          Es el aviso que convierte el peor fallo mudo que tiene Gobergo —se
          rellena, se guarda, dice que se ha guardado, y al recargar está en
          blanco— en una frase que se puede leer y una instrucción que se puede
          seguir. El porqué entero está en `lib/versionEsquema.ts`.

          No se puede cerrar mientras el problema exista, porque el problema no
          se va solo: se va pegando `ACTUALIZAR.sql`. Y no bloquea nada: la
          hermandad sigue trabajando, avisada.
        */}
        {(() => {
          const aviso = avisoDelEsquema(esquema)
          return aviso ? (
            <div className="banner-inline banner-inline--warn app-sync-error" role="alert">
              <span><b>{aviso.titulo}.</b> {aviso.texto}</span>
            </div>
          ) : null
        })()}

        {/*
          LA TARJETA DE LA SUSCRIPCIÓN HA FALLADO.

          Este aviso es TODO lo que se ganó al atender `invoice.payment_failed`,
          y conviene tenerlo claro: el agujero nunca fue el acceso —Stripe
          reintenta unas semanas y, si no cobra, cancela, y esa cancelación ya
          se atendía—. El agujero era que NADIE SE LO DECÍA A LA HERMANDAD.

          Por eso no bloquea nada. Cortar el panel el primer día que una tarjeta
          caduca sería dejar sin papeletas a cuatrocientas personas por un
          trámite de dos minutos, y trataría como morosa a una hermandad que
          lleva dos años pagando. Se avisa mientras hay tiempo, y el cierre —si
          llega— lo sigue trayendo Stripe por su cuenta.

          Tampoco se puede cerrar, por lo mismo que el aviso de la base: el
          problema no se va solo. Se va cuando entra el cobro, y entonces el
          banner desaparece él solo porque `renovar_suscripcion_por_stripe`
          limpia la fecha. Un aviso que hay que quitar a mano se queda puesto
          para siempre.

          Lo ve toda la junta y no solo quien contrató, a propósito: quien está
          delante de la pantalla un martes cualquiera no suele ser el tesorero,
          pero sí es quien puede avisarle.
        */}
        {(() => {
          const aviso = avisoDePagoFallido(suscripcion)
          return aviso ? (
            <div
              className={`banner-inline ${aviso.urgente ? 'banner-inline--alerta' : 'banner-inline--warn'} app-sync-error`}
              role="alert"
            >
              <span><b>{aviso.titulo}.</b> {aviso.texto}</span>
            </div>
          ) : null
        })()}

        {errorSync !== null && (
          <div className="banner-inline banner-inline--warn app-sync-error" role="alert">
            <span>
              <b>No se ha podido guardar en la base de datos</b>
              {errorSync ? ` (${errorSync})` : ''}.{' '}
              {explicacion
                ? <>{explicacion.mensaje}<br />{explicacion.queHacer}</>
                : 'Lo que ves en pantalla puede no estar guardado: revisa tu conexión y vuelve a intentarlo.'}
            </span>
            <button className="btn btn-ghost btn-sm" onClick={() => setErrorSync(null)}>
              Entendido
            </button>
            {detalleSync && (
              <details className="sync-error-detalle">
                <summary>Ver el motivo exacto</summary>
                <p>Si tienes que pedir ayuda, copia esto tal cual:</p>
                <pre>{detalleSync}</pre>
              </details>
            )}
          </div>
        )}

        {cola.cuantas > 0 && (
          <div className="banner-inline banner-inline--warn app-sync-error" role="status">
            <span>
              <b>Sin conexión con la base de datos.</b>{' '}
              {cola.texto}{' '}
              Está apuntado en este dispositivo y se manda solo en cuanto vuelva la conexión.
              <b> No cierres la aplicación ni cierres sesión</b> hasta que este aviso desaparezca.
            </span>
            {/*
              El botón no es «entendido»: es intentarlo ahora. Este aviso no se
              puede cerrar a mano a propósito — se va cuando la cola se vacía, y
              que se pueda tapar es justo lo que haría que alguien cerrara
              sesión con la madrugada del Viernes Santo dentro.
            */}
            <button className="btn btn-ghost btn-sm" onClick={() => { void intentarLaCola() }}>
              Intentar ahora
            </button>
          </div>
        )}

        <main className="app-content" id="contenido" tabIndex={-1}>
          {/* Sin acceso a este módulo por cargo: no se muestra "bloqueado", sino que
              se redirige a Inicio, de modo que la sección simplemente no aparece. */}
          {accesoBloqueado ? <Navigate to="/app" replace /> : <Outlet />}
        </main>

        {/* Una sola para toda la aplicación: la usan todas las pantallas que
            borran algo. Va fuera de <main> porque no es contenido de la
            página, es un aviso sobre lo que se acaba de hacer. */}
        <BarraDeshacer />

        <ReportarFallo
          abierto={reporteAbierto}
          onCerrar={() => setReporteAbierto(false)}
          contexto={{
            ruta: location.pathname,
            hermandad: ajustesHermandad.nombreLegal || undefined,
            cargo: cargoResuelto ? (cargo ?? null) : null,
            ultimoErrorBd,
            navegador: typeof navigator !== 'undefined' ? navigator.userAgent : undefined,
            tamanoPantalla:
              typeof window !== 'undefined' ? `${window.innerWidth}×${window.innerHeight}` : undefined,
          }}
        />
      </div>

      {/* La navegación. Recibe las secciones YA filtradas por permisos: ver
          la cabecera de `BarraInferior`. */}
      <BarraInferior
        secciones={navFiltrado.flatMap((g) => g.items)}
        rutaActual={location.pathname}
        abierto={grupoAbierto}
        onAbrir={setGrupoAbierto}
        avisos={avisosEsperando}
        pie={(
        <div className="barra-hoja__quien">
            <span className="barra-hoja__avatar">{initialsOf(nombre)}</span>
            <span className="barra-hoja__quien-txt">
              <b>{nombre}</b>
              <small>{cargoEnCristiano(cargo, user?.email)}</small>
              {/* Solo si no lo está diciendo ya la línea de arriba: a quien no se
                  le reconoce el cargo, `cargoEnCristiano` ya devuelve el correo. */}
              {user?.email && cargoEnCristiano(cargo, user.email) !== user.email && (
                <small className="barra-hoja__correo" title={user.email}>{user.email}</small>
              )}
            </span>
          </div>
        )}
      />
    </div>
  )
}

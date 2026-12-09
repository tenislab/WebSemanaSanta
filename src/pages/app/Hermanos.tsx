/**
 * EL CENSO: la lista de hermanos, su ficha y los cajones que salen de ella.
 *
 * ----------------------------------------------------------------------------
 * QUÉ SE HA SACADO DE AQUÍ Y QUÉ NO, CON LOS NÚMEROS DELANTE
 * ----------------------------------------------------------------------------
 *
 * Es el tercer fichero gordo que se parte, y el que menos se deja partir. Como
 * el área del hermano, es UN componente —ciento cincuenta bindings— así que lo
 * que decide no es el tamaño de cada trozo sino cuántos props costaría sacarlo.
 * Medido antes de tocar nada:
 *
 *   · LA FICHA DEL HERMANO ENTERA (780 líneas) → 31 props, aun mudando con
 *     ella todo su estado. SE QUEDA ENTERA, pero se parte POR DENTRO: los
 *     bloques de la ficha salen uno a uno, y cada uno se lleva su estado.
 *   · LA LISTA con sus filtros (345 líneas) → 33 props. SE QUEDA.
 *   · Las solicitudes de alta → su estado, sus manejadores y su cajón son un
 *     asunto completo y salen con pocos props.
 *   · El cajón de dar de alta → seis props.
 *   · Las columnas y las clases de estado → cero: son datos y funciones puras.
 *   · El cuerpo de la tabla ya estaba separado.
 *
 * Treinta y un props es peor que el fichero gordo: un componente así no se lee,
 * se descifra. Es el mismo listón que se aplicó al área del hermano.
 *
 * LO QUE SÍ SALIÓ, MEDIDO UNO A UNO. El truco no fue mover pantalla: fue mirar
 * cuántos props costaba cada bloque CONTANDO con llevarse dentro su estado, que
 * es lo que convierte nueve props en cuatro:
 *
 *   · `FichaCorregir`    identidad y contacto · 9 props → 4, con 6 variables
 *                        de estado, dos manejadores y el efecto que siembra
 *                        los campos.
 *   · `FichaCertificado` el certificado de antigüedad · 5 variables de estado.
 *   · `FichaCobro`       la cuenta bancaria · 7 props → 3.
 *   · `FichaAdmin`       dar de baja, acceso, RGPD · 6 props, sin estado.
 *   · `FichaEtiquetas`   8 props → 5, con `crearEtiqueta` y el toggle dentro.
 *   · `FichaDatosSueltos` foto, bautismo, talla · DOS props y nada de estado:
 *                        el más barato de todos.
 *   · `AltaDeHermano`, `CajonDeBajas`, `CajonSolicitudes`, `FilasDelCenso`.
 *
 * Y se nota en algo que no es el número de líneas: nueve variables de estado
 * que estaban AQUÍ ARRIBA —el borrador del IBAN, el del nombre, el del
 * contacto— repintaban la tabla entera del censo cada vez que alguien tecleaba
 * una letra. Mil filas por letra.
 *
 * ----------------------------------------------------------------------------
 * LO QUE HAY QUE SABER SI SE TOCA
 * ----------------------------------------------------------------------------
 *
 * VEINTITRÉS ficheros de prueba vigilan esta pantalla LEYENDO SU FUENTE —es la
 * más mirada del proyecto, porque aquí están los datos personales de todos los
 * hermanos— y no leen este fichero: piden el censo entero con `fuenteDelCenso()`
 * (ver `pruebas/fuentes.mjs`), que pega esto con todo lo de `censo/`.
 */
import CamposPropiosForm from '../../components/CamposPropios'
import Drawer from '../../components/Drawer'
import EditorSegmento from '../../components/EditorSegmento'
import ImportarCenso from '../../components/ImportarCenso'
import InformeImpreso from '../../components/InformeImpreso'
import MenuAcciones from '../../components/MenuAcciones'
import { useAuth } from '../../context/AuthContext'
import { CUOTAS_INICIALES, type Cuota } from '../../data/cuotas'
import { HERMANOS_INICIALES, initials, type Hermano } from '../../data/hermanos'
import { pasaElFiltro, cuantosPasan, type FiltroCenso } from '../../lib/censoFiltro'
import { PAPELETAS_INICIALES } from '../../data/papeletas'
import { asistenciaEnUnaFrase, getAsistencias, historialDeAsistencia } from '../../lib/asistencia'
import { avisarPorCorreo, prepararAvisos } from '../../lib/avisosCorreo'
import { agregarAvisoHermano } from '../../lib/avisosHermano'
import { llano } from '../../lib/buscar'
import { getCampana } from '../../lib/campana'
import { useCamposPropios, valorLegible } from '../../lib/camposPropios'
import { darDeBajaEnCenso, reactivarEnCenso } from '../../lib/censo'
import { repartoCompleto } from '../../lib/cortejo'
import { descargarArchivo, toCsv } from '../../lib/csv'
import { ejercicioDeCuotas } from '../../lib/cuotasEmision'
import { cuotaToRow, rowToCuota } from '../../lib/db/cuotas'
import { hermanoToRow, rowToHermano } from '../../lib/db/hermanos'
import { personalToRow, rowToPersonal } from '../../lib/db/personal'
import { hayDatosDeEjemplo } from '../../lib/demo'
import { contarLaTanda, enviarAcceso, enviarAccesoEnTanda, porQueNoSePuede } from '../../lib/enviarAcceso'
import {
  situacionDeHermano,
  situacionDeTodos,
  situacionEnUnaFrase,
  type SituacionCuota,
} from '../../lib/estadoCuotaHermano'
import { useEtiquetas } from '../../lib/etiquetas'
import { formatCurrency } from '../../lib/format'
import { useHermandadSettings } from '../../lib/hermandadSettings'
import {
  cumpleEsteMes,
  diaYMes,
  edadDe,
  esSuCumpleHoy,
  fraseAntiguedad,
  mesEnCurso,
  tonoDe,
} from '../../lib/hermanoFicha'
import { CLAVES_DATOS, leerDatos } from '../../lib/persistencia'
import { CLAVE_PERSONAL, cargosEfectivos, getPersonal, type MiembroPersonal } from '../../lib/personal'
import { apuntar } from '../../lib/registroActividad'
import { borrarDatosHermano, exportarDatosHermano, recopilarDatosHermano } from '../../lib/rgpd'
import { etiquetasDe, etiquetasQueSonAutomaticas, indiceRoles } from '../../lib/rolesPapeleta'
import {
  etiquetaSegmento,
  filtrarSegmento,
  limpiarCriterios,
  mismosCriterios,
  type CriteriosSegmento,
} from '../../lib/segmentacion'
import { isSupabaseConfigured, supabase } from '../../lib/supabase'
import { useSupabaseTable } from '../../lib/supabaseSync'
import { etiquetaTramo, useTramos } from '../../lib/tramos'
import {
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { FilasDelCenso } from './censo/FilasDelCenso'
import { Paginador } from '../../components/Paginador'
import { IconoHermanos, IconoAltaNueva, IconoHecho, IconoAviso, IconoEmbudo, IconoLista, IconoMonedas, IconoDocumento } from '../../components/Iconos'
import { usePaginado } from '../../lib/paginar'
import { useImprimiendo } from '../../lib/imprimir'
import { CajonSolicitudes } from './censo/CajonSolicitudes'
import { useSolicitudesDeAlta } from './censo/solicitudesDeAlta'
import {
  COLUMNAS,
  SIN_SESGO,
  cuotaClass,
  cuotaEnPalabras,
  estadoClass,
  type OrdenCampo,
} from './censo/columnas'
import AltaDeHermano from './censo/AltaDeHermano'
import CajonDeBajas from './censo/CajonDeBajas'
import FichaAdmin from './censo/FichaAdmin'
import FichaCobro from './censo/FichaCobro'
import FichaCertificado from './censo/FichaCertificado'
import FichaCorregir from './censo/FichaCorregir'
import FichaDatosSueltos from './censo/FichaDatosSueltos'
import FichaEtiquetas from './censo/FichaEtiquetas'

export default function Hermanos() {
  // Antes de mandar nada, traer de la base la configuración de correo de
  // la hermandad y lo que cada hermano tenga apagado. Sin esto, quien
  // entra desde otro ordenador trabaja con la de fábrica: no sale ningún
  // aviso, o se le escribe a quien pidió que no. Los dos en silencio.
  useEffect(() => {
    void prepararAvisos()
  }, [])

  const { user } = useAuth()
  const fallbackNombre = (user?.user_metadata?.hermandad as string | undefined) ?? ''
  // Quién está haciendo los cambios, para el registro de actividad. Se copia
  // el nombre tal como es AHORA: si esta persona deja la junta y se borra su
  // ficha, el registro tiene que seguir diciendo quién fue.
  const quienSoy =
    (user?.user_metadata?.nombre as string | undefined) ?? user?.email ?? 'Alguien de la junta'
  const [hermanos, setHermanos] = useSupabaseTable<Hermano>(
    'hermanos',
    CLAVES_DATOS.hermanos,
    HERMANOS_INICIALES,
    hermanoToRow,
    rowToHermano,
    'numero',
  )
  // La paleta de comandos (Ctrl+K) manda aquí con ?q=…, para buscar un hermano
  // desde cualquier pantalla sin pasar por el menú.
  const [params, setParams] = useSearchParams()
  const [query, setQuery] = useState(() => params.get('q') ?? '')
  /*
   * LA LETRA SE PINTA ANTES QUE LA TABLA.
   *
   * Con un censo de hermandad de verdad —800 fichas—, cada letra tecleada en
   * el buscador disparaba el filtrado y el repintado de la tabla entera en la
   * misma pulsación. `useDeferredValue` lo parte en dos: la letra entra con
   * prioridad urgente y la tabla corre justo detrás, interrumpible — si se
   * teclea rápido, React descarta los repintados intermedios en vez de
   * encolarlos.
   */
  const busqueda = useDeferredValue(query)

  useEffect(() => {
    const q = params.get('q')
    const nuevo = params.get('nuevo')
    const ficha = params.get('ficha')
    if (q === null && nuevo === null && ficha === null) return
    if (q !== null) setQuery(q)
    if (nuevo !== null) setFormOpen(true)
    if (ficha !== null) setSelectedId(ficha)
    // Se limpia la URL: si no, al recargar vuelve a filtrar y desconcierta.
    setParams({}, { replace: true })
  }, [params, setParams])
  // «Piden la baja» no es un estado del hermano: es que lo ha pedido y sigue
  // esperando a que la secretaría lo tramite.
  /*
   * `Debe` no es un estado del hermano: es su situación de cuota, que se
   * calcula aparte (`situacionDe`). Va en la misma variable que los estados
   * porque para quien usa la pantalla es un filtro más de la misma fila, y
   * tenerlo en un interruptor suyo obligaba a pensar si se suman o se pisan.
   */
  const [filter, setFilter] = useState<FiltroCenso>('Todos')
  /** Cumpleaños del mes: las hermandades felicitan, y es un dato que estaba
   *  guardado y no se usaba para nada. */
  const [soloCumples, setSoloCumples] = useState(false)
  const [filtroEtiqueta, setFiltroEtiqueta] = useState<string>('')
  /**
   * La ficha abierta se DERIVA del censo, no se copia. Guardar una copia en
   * estado obligaba a acordarse de actualizarla en cada mutador; el que se
   * olvidaba (los campos propios) dejaba el formulario escribiendo sobre un
   * valor viejo: se veía revertir cada tecla y solo se guardaba la última.
   */
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const selected = useMemo(() => hermanos.find((h) => h.id === selectedId) ?? null, [hermanos, selectedId])
  /*
   * LA FAMILIA, LOS DOS LADOS DEL MISMO VÍNCULO.
   *
   * `tutor_id` es una sola columna, pero se mira de dos maneras: hacia arriba
   * («¿de quién depende este?») y hacia abajo («¿a quién lleva?»). Aquí están
   * las dos, porque en la ficha hacen falta las dos: con un menor delante lo
   * primero que se pregunta es de quién es hijo, y con un padre delante, a
   * quién lleva.
   *
   * Van como funciones y no como `useMemo` porque solo se llaman al pintar la
   * ficha abierta —una de cuatrocientas— y memorizar dos búsquedas en una lista
   * costaría más que hacerlas.
   */
  const tutorDe = (h: Hermano | null) =>
    (h?.tutorId ? hermanos.find((x) => x.id === h.tutorId) ?? null : null)
  const losQueLleva = (h: Hermano | null) =>
    (h ? hermanos.filter((x) => x.tutorId === h.id) : [])
  /* Su historial de asistencia, dicho en una frase. Se lee del mapa completo
     —va por `año:hermano`, así que lo de cada edición sigue ahí— y se recalcula
     solo al cambiar de ficha. */
  const historialAsistencia = useMemo(
    () => (selected ? historialDeAsistencia(getAsistencias(), selected.id) : []),
    [selected],
  )
  const fraseAsistencia = useMemo(() => asistenciaEnUnaFrase(historialAsistencia), [historialAsistencia])
  const [etiquetas, setEtiquetas] = useEtiquetas()
  const [camposPropios] = useCamposPropios()
  // Con el nombre de la cuenta de reserva, igual que Cuotas, Tesorería,
  // Papeletas, Cortejo e Informes. Sin él, el censo impreso salía encabezado
  // «Tu hermandad» mientras el recibo de la misma hermandad, impreso cinco
  // minutos antes, llevaba su nombre de verdad: dos papeles del mismo día,
  // firmados por dos entidades distintas.
  const hermandad = useHermandadSettings(fallbackNombre)
  // Sesgo aplicado al censo. Arranca en «no sesga nada»: el censo se ve entero,
  // bajas incluidas, hasta que alguien pide lo contrario.
  const [sesgando, setSesgando] = useState(false)
  // Ordenación de la tabla. Por número y ascendente, que es lo de siempre.
  const [orden, setOrden] = useState<{ campo: OrdenCampo; asc: boolean }>({ campo: 'numero', asc: true })
  function ordenarPor(campo: OrdenCampo) {
    setOrden((o) => (o.campo === campo ? { campo, asc: !o.asc } : { campo, asc: true }))
  }
  // Los tramos y las opciones, que son de donde salen los roles automáticos.
  const tramosRoles = useTramos()
  /**
   * Las etiquetas que salen SOLAS de la papeleta de cada uno (costalero,
   * acólito, mantilla). Se calculan una vez y se reparten por índice: en un
   * censo de mil, recalcularlas por fila sería una barbaridad.
   */
  const roles = useMemo(() => {
    const anio = getCampana().anio
    const papeletas = leerDatos(CLAVES_DATOS.papeletas, PAPELETAS_INICIALES)
    return indiceRoles(papeletas, tramosRoles, anio)
  }, [tramosRoles])
  const rolesAutomaticos = useMemo(
    () => etiquetasQueSonAutomaticas(tramosRoles),
    [tramosRoles],
  )

  /** Todo lo que se puede elegir para filtrar: las de la hermandad y las de la papeleta. */
  const etiquetasParaFiltrar = useMemo(
    () => [...new Set([...etiquetas, ...rolesAutomaticos])].sort((a, b) => a.localeCompare(b, 'es')),
    [etiquetas, rolesAutomaticos],
  )

  const [criterios, setCriterios] = useState<CriteriosSegmento>(SIN_SESGO)
  const sesgoActivo = !mismosCriterios(criterios, SIN_SESGO)
  /* Cuántos filtros del panel están puestos, para escribirlo en el botón. Las
     cifras de arriba NO cuentan: esas se ven puestas por sí mismas. */
  const filtrosPuestos =
    (filter === 'Baja' || filter === 'Piden la baja' ? 1 : 0)
    + (soloCumples ? 1 : 0)
    + (sesgoActivo ? 1 : 0)
    + (filtroEtiqueta ? 1 : 0)
  /*
   * El cargo que lleva cada uno de verdad, mirando también su fila de personal.
   * Va aquí por lo mismo que en Comunicados: el cargo puede estar en la ficha
   * del censo o en la cuenta con la que entra al panel, y si cada pantalla mira
   * un sitio distinto, el mismo sesgo guardado devuelve gente distinta según
   * dónde se abra.
   */
  const [personal] = useSupabaseTable<MiembroPersonal>(
    'personal',
    CLAVE_PERSONAL,
    getPersonal(),
    personalToRow,
    rowToPersonal,
    undefined,
    // Solo se LEE: esta pantalla no da ni quita cargos, eso es cosa de Personal
    // y permisos. `sinEspejo` evita que una consulta que vuelva vacía —por lo
    // que sea— machaque la copia de personal que hay en el navegador.
    { sinEspejo: true },
  )
  const cargosPorHermano = useMemo(() => cargosEfectivos(hermanos, personal), [hermanos, personal])
  /*
   * LOS RECIBOS DE VERDAD, para poder decir quién está al corriente.
   *
   * Se traen aquí porque la respuesta no está en la ficha del hermano: está en
   * sus cuotas. `cuotaAlDia` seguía existiendo en la ficha y nadie lo tocaba al
   * cobrar, así que decía «pendiente» de todo el mundo para siempre.
   */
  const [cuotasDelCenso] = useSupabaseTable<Cuota>(
    'cuotas', CLAVES_DATOS.cuotas, CUOTAS_INICIALES, cuotaToRow, rowToCuota,
  )
  /* El MISMO año que miran Cuotas, Informes y el área del hermano. Cada uno
     lo elegía por su cuenta y en enero se contradecían: ver lib/cuotasEmision. */
  const ejercicioMirado = ejercicioDeCuotas(cuotasDelCenso)
  const situacionesDeCuota = useMemo(
    () => new Map(
      situacionDeTodos(cuotasDelCenso, hermanos, ejercicioMirado).map((s) => [s.hermano.id, s.situacion]),
    ),
    [cuotasDelCenso, hermanos, ejercicioMirado],
  )
  /** La situación de uno, con «sin emitir» de respaldo mientras cargan los recibos. */
  const situacionDe = (id: string): SituacionCuota => situacionesDeCuota.get(id) ?? 'sinEmitir'
  /**
   * La situación del hermano ABIERTO en la ficha, con sus importes.
   *
   * Va aparte del mapa de arriba —que solo lleva la situación, para pintar la
   * columna del listado— porque en la ficha hace falta más: cuánto debe,
   * cuánto viene atrasado de otros años y cuántos recibos tiene este.
   */
  const suSituacionDeCuota = useMemo(
    () => (selected ? situacionDeHermano(cuotasDelCenso, selected, ejercicioMirado) : null),
    [cuotasDelCenso, selected, ejercicioMirado],
  )
  const sesgados = useMemo(
    () => (sesgoActivo
      ? filtrarSegmento(hermanos, limpiarCriterios(criterios), roles, cargosPorHermano, situacionesDeCuota)
      : hermanos),
    [hermanos, criterios, sesgoActivo, roles, cargosPorHermano, situacionesDeCuota],
  )
  const camposDeAlta = camposPropios.filter((c) => c.enAlta && c.nombre.trim())
  // Los campos propios del alta no van en el <form> (no son inputs con name):
  // se llevan aparte y se vuelcan al crear.
  // Mientras se crea la cuenta en Supabase el botón se bloquea: si no, dos
  // clics seguidos daban de alta dos veces al mismo hermano.
  /**
   * Selección múltiple. Con mil doscientos hermanos, poner «Costalero» de uno
   * en uno abriendo la ficha era media tarde de trabajo.
   */
  const [marcados, setMarcados] = useState<Set<string>>(() => new Set())
  const [avisoMasivo, setAvisoMasivo] = useState<string | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [justAddedId, setJustAddedId] = useState<string | null>(null)
  /**
   * El del FORMULARIO DE ALTA, aparte del de la ficha (`ibanError`): son dos
   * paneles distintos y el de la ficha ni siquiera está abierto mientras se da
   * de alta a alguien, así que el aviso no se vería.
   */
  /**
   * «La ficha se ha guardado, pero NO se ha creado su acceso».
   *
   * Va aquí arriba y no dentro del panel del alta porque el panel se cierra al
   * guardar: si el aviso viviera dentro, se cerraría con él y nadie lo vería.
   */
  const [avisoAcceso, setAvisoAcceso] = useState<string | null>(null)
  /** Id del hermano al que se le está mandando el acceso ahora mismo. */
  const [enviandoAcceso, setEnviandoAcceso] = useState<string | null>(null)
  /** Por dónde va una tanda: «120 de 800». Sin esto parece colgada. */
  const [tandaAcceso, setTandaAcceso] = useState<{ hechos: number; total: number } | null>(null)

  /**
   * Le crea la cuenta a un hermano del censo y le manda su clave.
   *
   * Se anota `authUserId` en su ficha en cuanto se crea: es lo que hace que el
   * botón se apague solo y que no se le mande una segunda clave que, además, no
   * funcionaría —la cuenta ya existe—.
   */
  async function mandarAcceso(h: Hermano) {
    setEnviandoAcceso(h.id)
    setAvisoAcceso(null)
    const r = await enviarAcceso(
      {
        id: h.id, nombre: h.nombre, email: h.email, dni: h.dni,
        numero: h.numero, estado: h.estado, authUserId: h.authUserId,
      },
      hermandad.nombreLegal,
    )
    setEnviandoAcceso(null)
    if (r.ok) {
      setHermanos((prev) => prev.map((x) => (x.id === h.id
        ? { ...x, authUserId: r.authUserId ?? null, correoAcceso: r.correoAcceso ?? null } : x)))
      setAvisoAcceso(`Acceso enviado a ${h.nombre}. Le llega una clave de un solo uso a ${h.email}.`)
      return
    }
    setAvisoAcceso(r.error ?? 'No se ha podido enviar el acceso.')
  }

  /** A todos los seleccionados. Los que no pueden se cuentan y se dicen. */
  async function mandarAccesoATodos(seleccionados: Hermano[]) {
    setTandaAcceso({ hechos: 0, total: seleccionados.length })
    setAvisoAcceso(null)
    const r = await enviarAccesoEnTanda(
      seleccionados.map((h) => ({
        id: h.id, nombre: h.nombre, email: h.email, dni: h.dni,
        numero: h.numero, estado: h.estado, authUserId: h.authUserId,
      })),
      hermandad.nombreLegal,
      (hechos, total) => setTandaAcceso({ hechos, total }),
    )
    setTandaAcceso(null)
    if (r.cuentas.length > 0) {
      const porId = new Map(r.cuentas.map((c) => [c.id, c]))
      setHermanos((prev) => prev.map((x) => {
        const c = porId.get(x.id)
        return c ? { ...x, authUserId: c.authUserId, correoAcceso: c.correoAcceso } : x
      }))
    }
    // Los fallos van con nombre: en una tanda de 800, «3 han fallado» sin decir
    // cuáles no sirve para nada.
    const detalle = r.fallos.length > 0 ? ` Han fallado: ${r.fallos.map((f) => f.nombre).join(', ')}.` : ''
    setAvisoAcceso(contarLaTanda(r) + detalle)
  }

  /*
   * EL CERTIFICADO DE ANTIGÜEDAD que se está expidiendo, o el que se acaba de
   * expedir para poder imprimirlo. `null` = no hay ninguno abierto.
   */
  /* Expedir un certificado se pide poco, y su formulario —con el aviso de los
     firmantes y el «para qué lo pide»— ocupaba media ficha siempre. Se abre
     al decir que se va a expedir. */

  /*
   * Los cargos que firman el certificado y están vacantes. Se mira sobre el
   * censo, que es de donde los saca la base al expedirlo.
   */


  /*
   * LAS SOLICITUDES DE ALTA, en `censo/solicitudesDeAlta.tsx`.
   *
   * Sale entero —el estado, el aprobar de ciento cuarenta líneas, el rechazo
   * con su motivo y el cajón— porque de todo lo que toca solo estas cinco
   * cosas vienen de fuera. Se queda aquí `solicitudesOpen`, que es de esta
   * pantalla: el botón que lo abre está en la barra de arriba.
   */
  const alta = useSolicitudesDeAlta({
    hermanos,
    setHermanos,
    hermandad,
    onAvisoDeAcceso: setAvisoAcceso,
    onReciénDadoDeAlta: setJustAddedId,
  })
  const { pendientes } = alta
  const [solicitudesOpen, setSolicitudesOpen] = useState(false)
  const [importarOpen, setImportarOpen] = useState(false)
  const [bajasOpen, setBajasOpen] = useState(false)




  /**
   * Quien ha pedido la baja desde su área y sigue esperando. Antes esto solo se
   * veía abriendo la ficha de ESE hermano y desplegando «Administración», así
   * que la solicitud llegaba y no se enteraba nadie.
   */
  const bajasPedidas = useMemo(
    () => hermanos.filter((h) => h.bajaSolicitada && h.estado !== 'Baja'),
    [hermanos],
  )

  const filtered = useMemo(() => {
    // El sesgo va ANTES que los filtros de la barra: los de la barra afinan lo
    // que el sesgo ya ha dejado.
    return sesgados
      .filter((h) =>
        pasaElFiltro(h, filter, situacionDe),
      )
      .filter((h) => (soloCumples ? cumpleEsteMes(h.fechaNacimiento) : true))
      // Los roles que salen de la papeleta cuentan igual que los puestos a
      // mano: si no, filtrar por «Costalero» no encuentra a los costaleros.
      .filter((h) => (filtroEtiqueta ? etiquetasDe(h, roles.get(h.id) ?? []).includes(filtroEtiqueta) : true))
      .filter((h) => {
        const q = llano(busqueda)
        if (!q) return true
        /*
         * Y POR DNI. Faltaba, y es por lo que se busca cuando alguien llama
         * por teléfono: el hermano no se sabe su número y el nombre lo
         * comparten tres. Papeletas ya buscaba por DNI; aquí no, y es la
         * pantalla donde más se busca.
         *
         * Sin puntos ni guiones y sin distinguir mayúsculas, que es como lo
         * dicta la gente: `llano` ya quita los acentos y baja a minúsculas.
         */
        const dni = llano(h.dni ?? '').replace(/[^a-z0-9]/g, '')
        const qDni = q.replace(/[^a-z0-9]/g, '')
        return llano(h.nombre).includes(q)
          || String(h.numero).includes(q)
          || (qDni.length > 0 && dni.includes(qDni))
      })
      // Los de baja (sin número activo) van al final, nunca delante del nº 1.
      .sort((a, b) => {
        const signo = orden.asc ? 1 : -1
        if (orden.campo === 'nombre') return signo * a.nombre.localeCompare(b.nombre, 'es')
        if (orden.campo === 'estado') return signo * a.estado.localeCompare(b.estado, 'es')
        if (orden.campo === 'cuota') {
          // Por gravedad: primero quien debe, luego el que no tiene recibo,
          // después el que está al día y al final el que no paga cuota.
          const peso = { debe: 0, sinEmitir: 1, alDia: 2, noAplica: 3 }
          // Se lee del mapa, no del ayudante `situacionDe`: así el orden se
          // recalcula cuando cambian los recibos (es la dependencia de abajo).
          const de = (id: string) => peso[situacionesDeCuota.get(id) ?? 'sinEmitir']
          return signo * (de(a.id) - de(b.id))
        }
        if (orden.campo === 'antiguedad') return signo * (a.antiguedad - b.antiguedad)
        return signo * ((a.numero || Infinity) - (b.numero || Infinity))
      })
    /*
     * `situacionDe` NO va en las dependencias a propósito. Es una función
     * suelta que se vuelve a crear en cada pintado, así que ponerla aquí
     * anularía el memo entero: se recalcularían el filtro y la ordenación del
     * censo completo cada vez que se teclea una letra en cualquier sitio.
     *
     * Lo que de verdad lee está en la lista: `situacionesDeCuota`, que es el
     * mapa del que sale. Si cambia, esto se recalcula.
     */
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sesgados, busqueda, filter, filtroEtiqueta, orden, soloCumples, roles, situacionesDeCuota])

  /*
   * PARTIDA EN PÁGINAS PARA LA TABLA, Y SOLO PARA LA TABLA.
   *
   * `filtered` se queda ENTERA, y eso es lo importante: es la que cuentan los
   * recuadros, la que se descarga en CSV, la que sale por la impresora y la
   * que marca «todos». A la tabla va solo `paginado.pagina`. Paginar esas
   * cuatro sería un fallo peor que el lento que se viene a arreglar: un padrón
   * de ochocientos que imprime cien y no lo dice.
   *
   * Con menos de cien filas no aparece el paginador y no cambia nada: ver
   * `POR_PAGINA` en `lib/paginar.ts`.
   */
  const paginado = usePaginado(filtered)
  /*
   * LOS FILTROS, DETRÁS DE UN BOTÓN.
   * -------------------------------------------------------------------------
   * Eran cuatro controles sueltos sobre el fondo de la página —el chip «Baja»,
   * el de los cumpleaños, «Sesgar» y el desplegable de etiquetas— ocupando un
   * renglón entero de 1.400 px por encima de la tabla, siempre, los usara
   * alguien o no.
   *
   * Ahora están dentro de «Filtros», en la cabecera de la tabla. Y el botón
   * DICE CUÁNTOS HAY PUESTOS: un filtro escondido que no avisa de que está
   * puesto es un filtro que se queda puesto para siempre y nadie entiende por
   * qué falta gente en la lista.
   */
  const [filtrosAbiertos, setFiltrosAbiertos] = useState(false)
  /*
   * QUÉ PESTAÑA DE LA FICHA ESTÁ ABIERTA.
   * -------------------------------------------------------------------------
   * Medido antes de tocar nada: 2.716 px de cajón en una ventana de 851. Tres
   * pantallas y pico de rueda DENTRO de un panel, con el resumen de quién es
   * arriba del todo y el formulario para corregir sus datos a dos mil píxeles.
   *
   * Y no sobraba nada: hacen falta las cuotas, la participación, el
   * certificado, los datos, la cuenta y la administración. Lo que sobraba era
   * tenerlo TODO a la vez.
   *
   * Se abre en «Resumen» porque es lo que se mira nueve de cada diez veces, y
   * vuelve a «Resumen» al abrir otra ficha: quedarse en «Datos» de la anterior
   * es abrir la de otro hermano directamente en su formulario.
   */
  const [pestanaFicha, setPestanaFicha] = useState<'resumen' | 'datos' | 'cuotas' | 'mas'>('resumen')
  useEffect(() => { if (selectedId) setPestanaFicha('resumen') }, [selectedId])

  const cumplenEsteMes = useMemo(
    () => hermanos.filter((h) => h.estado !== 'Baja' && cumpleEsteMes(h.fechaNacimiento)).length,
    [hermanos],
  )

  /** Cambia unos cuantos campos de un hermano. Se guarda al escribir, como el resto. */
  function aplicarHermano(hermanoId: string, cambios: Partial<Hermano>) {
    setHermanos((prev) => prev.map((h) => (h.id === hermanoId ? { ...h, ...cambios } : h)))
  }

  const stats = useMemo(() => {
    /*
     * LAS CIFRAS SALEN DE LA MISMA REGLA QUE LA LISTA (`lib/censoFiltro.ts`), y
     * eso no es un adorno: antes cada una contaba por su lado y se habían
     * separado sin que nadie se enterara — la cabecera decía 46 «Activos» y al
     * pulsarla salían 44. Al ser la cifra el propio filtro, un número del que
     * no te puedes fiar no sirve para nada.
     *
     * `cuantosPasan` y el filtro de abajo son la misma cuenta hecha dos veces:
     * no pueden discrepar.
     */
    const total = hermanos.length
    const activos = cuantosPasan(hermanos, 'Activo', situacionDe)
    const nuevos = cuantosPasan(hermanos, 'Nuevo', situacionDe)
    /*
     * Los que DEBEN de verdad, con recibos sin cobrar detrás. Antes era «los
     * que no tienen el booleano puesto», o sea el censo entero menos los
     * civiles: la cifra de la cabecera decía siempre que debía todo el mundo.
     */
    const pendientes = cuantosPasan(hermanos, 'Debe', situacionDe)
    /* Y a cuántos no se les ha emitido nada, que es lo que hay que arreglar
       antes de poder hablar de morosos. */
    const sinEmitir = hermanos.filter((h) => situacionDe(h.id) === 'sinEmitir').length
    return { total, activos, nuevos, pendientes, sinEmitir }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hermanos, situacionesDeCuota])

  // El tramo de cada hermano no se guarda: se calcula solo a partir de su
  // número de hermano y del aforo de los tramos configurados (ver Cortejo).
  const tramos = tramosRoles
  const hermanoDe = useMemo(() => {
    const map = new Map(hermanos.map((h) => [h.id, h]))
    return (id: string) => map.get(id)
  }, [hermanos])
  const tramoPorHermano = useMemo(() => {
    const anio = getCampana().anio
    const papeletas = leerDatos(CLAVES_DATOS.papeletas, PAPELETAS_INICIALES).filter((p) => p.anio === anio)
    const map = new Map<string, string>()
    repartoCompleto(tramos, papeletas, hermanoDe, new Set()).forEach((a) => {
      if (!a.tramo) return
      map.set(a.hermano.id, a.estado === 'Excede aforo' ? `${etiquetaTramo(a.tramo)} (excede aforo)` : etiquetaTramo(a.tramo))
    })
    return map
  }, [tramos, hermanoDe])

  /** Campos a medida: se escriben sobre el estado más reciente, no sobre el del render. */
  /** El listado que se ve, tal cual, en un CSV que abre Excel. */
  // Si hay un alta a medias, el navegador pregunta antes de cerrar o recargar.
  useEffect(() => {
    if (!formOpen) return
    function avisar(e: BeforeUnloadEvent) { e.preventDefault() }
    window.addEventListener('beforeunload', avisar)
    return () => window.removeEventListener('beforeunload', avisar)
  }, [formOpen])

  // 17. La barra «/» enfoca el buscador, como en las aplicaciones de siempre.
  const buscador = useRef<HTMLInputElement>(null)
  useEffect(() => {
    function tecla(e: KeyboardEvent) {
      if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return
      const dentro = document.activeElement
      if (dentro instanceof HTMLInputElement || dentro instanceof HTMLTextAreaElement || dentro instanceof HTMLSelectElement) return
      e.preventDefault()
      buscador.current?.focus()
    }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [])

  const fechaLarga = new Date().toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' })

  function exportarCsv(lista: Hermano[] = filtered) {
    // «Cuota» y no «Cuota al día»: ya no es un sí/no. Se exporta la situación
    // en palabras porque «No» no distinguía al que debe del que no tiene
    // ningún recibo emitido, y son dos cosas distintas de arreglar.
    const columnas = ['Nº', 'Nombre', 'Estado', 'Antigüedad', 'Email', 'Teléfono', 'Cuota',
      ...camposPropios.filter((c) => c.nombre.trim()).map((c) => c.nombre)]
    const filas = lista.map((h) => [
      h.numero > 0 ? h.numero : '—', h.nombre, h.estado, h.antiguedad, h.email, h.telefono,
      cuotaEnPalabras(situacionDe(h.id)),
      ...camposPropios.filter((c) => c.nombre.trim()).map((c) => valorLegible(c, h.campos?.[c.id])),
    ])
    const hoy = new Date()
    const fecha = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}-${String(hoy.getDate()).padStart(2, '0')}`
    descargarArchivo(`censo-${fecha}.csv`, toCsv(columnas, filas))
  }

  /* ------------------------- Selección múltiple ------------------------- */
  const marcadosVisibles = useMemo(() => filtered.filter((h) => marcados.has(h.id)), [filtered, marcados])
  const todosMarcados = filtered.length > 0 && marcadosVisibles.length === filtered.length

  /* `useCallback` y no una función suelta: es una prop de `FilasDelCenso`, y
     si cambiara de identidad en cada render, el `memo` de las filas no
     pasaría de largo nunca y el límite no serviría de nada. */
  const alternarMarca = useCallback((id: string) => {
    setMarcados((prev) => {
      const siguiente = new Set(prev)
      if (siguiente.has(id)) siguiente.delete(id)
      else siguiente.add(id)
      return siguiente
    })
  }, [])
  /** Marca o desmarca TODO lo que se está viendo (con los filtros puestos). */
  function alternarTodos() {
    setMarcados((prev) => {
      const siguiente = new Set(prev)
      if (todosMarcados) filtered.forEach((h) => siguiente.delete(h.id))
      else filtered.forEach((h) => siguiente.add(h.id))
      return siguiente
    })
  }
  function ponerEtiquetaMasiva(etiqueta: string) {
    if (!etiqueta) return
    setHermanos((prev) =>
      prev.map((h) =>
        marcados.has(h.id) && !(h.etiquetas ?? []).includes(etiqueta)
          ? { ...h, etiquetas: [...(h.etiquetas ?? []), etiqueta] }
          : h,
      ),
    )
    setAvisoMasivo(`Etiqueta «${etiqueta}» puesta a ${marcados.size} hermano${marcados.size === 1 ? '' : 's'}.`)
  }
  function quitarEtiquetaMasiva(etiqueta: string) {
    if (!etiqueta) return
    setHermanos((prev) =>
      prev.map((h) =>
        marcados.has(h.id) ? { ...h, etiquetas: (h.etiquetas ?? []).filter((x) => x !== etiqueta) } : h,
      ),
    )
    setAvisoMasivo(`Etiqueta «${etiqueta}» quitada a ${marcados.size} hermano${marcados.size === 1 ? '' : 's'}.`)
  }

  function guardarCampos(id: string, campos: Record<string, string>) {
    setHermanos((prev) => prev.map((h) => (h.id === id ? { ...h, campos } : h)))
  }



  /**
   * Da de baja a un hermano y renumera el censo: su número queda libre y todos
   * los hermanos con número mayor descienden uno (los números «suben» en el
   * escalafón de antigüedad). El hermano de baja sale de la numeración activa
   * (número 0, se muestra como «—»); su historial se conserva.
   */
  /*
   * DAR DE BAJA NO ES TOCAR UNA FICHA: ES TOCAR EL ESCALAFÓN ENTERO.
   *
   * El que se va sale de la numeración y todos los de detrás suben un puesto.
   * En una hermandad de mil, dar de baja al nº 8 son novecientas noventa y dos
   * fichas cambiadas.
   *
   * Eso se mandaba ficha a ficha, de seis en seis y EN PARALELO, y el índice
   * único `(hermandad_id, numero)` lo rechazaba casi todo: el nº 9 intentaba
   * ponerse el 8 mientras el 8 todavía era el 8. Salían veinte errores de
   * «duplicate key» y LA BAJA NO SE GUARDABA — en la pantalla sí, en la base
   * no. Los dos lados diciendo cosas distintas sobre el censo.
   *
   * Ahora lo hace la base de una vez, en una transacción: o se hace entero o
   * no se hace nada. Ver `supabase/baja-de-hermano.sql`.
   *
   * Y VA ANTES DE TOCAR LA PANTALLA a propósito. Si falla, no se pinta una
   * baja que no ha ocurrido; y si sale bien, lo que la sincronización mande
   * después ya coincide con lo que hay guardado, así que no choca con nada.
   */
  async function darDeBaja(hermanoId: string) {
    const objetivo = hermanos.find((h) => h.id === hermanoId)
    if (!objetivo || objetivo.estado === 'Baja') return
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.rpc('dar_de_baja_hermano', { p_hermano: hermanoId })
      if (error) {
        window.alert(
          `No se ha podido tramitar la baja de ${objetivo.nombre}: ${error.message}\n\n`
          + 'No se ha cambiado nada. Si esto se repite, puede que a la base le falte la última '
          + 'actualización: ejecuta ACTUALIZAR.sql.',
        )
        return
      }
    }
    // Se recoloca dentro del updater: la lista pudo cambiar (otra pestaña, una
    // recarga desde la base) entre el clic y este momento.
    setHermanos((prev) => darDeBajaEnCenso(prev, hermanoId))
    const texto = 'La secretaría ha tramitado tu baja en la hermandad.'
    agregarAvisoHermano(hermanoId, texto)
    apuntar({
      autorNombre: quienSoy, accion: 'baja', sobreTipo: 'hermano',
      sobreId: objetivo.id, sobreNombre: objetivo.nombre,
      detalle: `Tramitó la baja de ${objetivo.nombre} (nº ${objetivo.numero})`,
    })
    // Por correo también: a partir de aquí deja de tener acceso a su área, así
    // que el aviso de dentro no lo va a leer. Es el único caso en el que el
    // correo no es un extra, es la única forma de enterarse.
    avisarPorCorreo(
      [{ id: objetivo.id, nombre: objetivo.nombre, email: objetivo.email }],
      // «importante»: desde este momento no puede entrar en su área, así que
      // el aviso de dentro no lo va a leer. Iba por el interruptor de ficha,
      // apagado de fábrica, y no salía.
      'importante',
      'Tu baja en la hermandad',
      [texto, 'Si crees que es un error, ponte en contacto con la secretaría.'],
    )
  }

  /**
   * Retira la solicitud sin dar de baja a nadie. Hace falta: mucha se pide en
   * caliente por algo que se arregla hablando, y sin esto la marca se quedaba
   * puesta para siempre y el contador no bajaba nunca.
   */
  function descartarBaja(hermanoId: string) {
    setHermanos((prev) =>
      prev.map((h) =>
        h.id === hermanoId ? { ...h, bajaSolicitada: false, bajaSolicitadaEl: undefined, motivoBaja: undefined } : h,
      ),
    )
    agregarAvisoHermano(
      hermanoId,
      'Hemos retirado tu solicitud de baja tras hablarlo contigo. Sigues siendo hermano/a con tu número y tu antigüedad.',
    )
  }

  /**
   * Reactiva a un hermano de baja. Hay dos formas, y no da igual cuál:
   *
   * - **Al final**: entra con el último número, como uno nuevo. Vale para quien
   *   se fue hace veinte años y vuelve.
   * - **Recuperando su antigüedad**: vuelve al puesto que le corresponde por su
   *   año de entrada, y los que están por debajo bajan uno. Es lo normal en una
   *   hermandad cuando alguien se reincorpora, y hasta ahora no se podía: se le
   *   mandaba al final siempre, perdiendo todo su escalafón.
   */
  function reactivar(hermanoId: string, recuperarAntiguedad: boolean) {
    const objetivo = hermanos.find((h) => h.id === hermanoId)
    if (!objetivo || objetivo.estado !== 'Baja') return
    setHermanos((prev) => reactivarEnCenso(prev, hermanoId, recuperarAntiguedad))
  }

  async function descargarDatosRgpd(hermano: Hermano) {
    const datos = await recopilarDatosHermano(hermano.id)
    if (!datos) return
    const slug = hermano.nombre.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
    descargarArchivo(`datos-${slug}.json`, exportarDatosHermano(datos), 'application/json;charset=utf-8;')
  }

  async function borrarHermanoRgpd(hermano: Hermano) {
    const ok = window.confirm(
      `Vas a borrar a ${hermano.nombre} y todos sus datos (cuotas, papeletas e incidencias). ` +
        'Esta acción ejerce el derecho de supresión (RGPD) y no se puede deshacer. ¿Continuar?',
    )
    if (!ok) return
    const r = await borrarDatosHermano(hermano.id)
    /*
     * SI LA BASE NO LO HA BORRADO, SE DICE. Antes no se miraba: el borrado se
     * daba por hecho, se releía el censo —con el hermano todavía dentro— y se
     * repintaba la lista. La persona quedaba «suprimida» en la pantalla de
     * confirmación y seguía en el censo, que sobre el artículo 17 del RGPD es
     * lo peor que puede pasar aquí.
     */
    if (!r.ok) {
      setAvisoAcceso(
        `NO se han borrado los datos de ${hermano.nombre}. ${r.motivo} ${r.queHacer}`,
      )
      return
    }
    if (r.censo === null) {
      // El borrado SÍ se hizo, pero no se pudo releer el censo: se quita solo a
      // ese hermano de la lista en vez de dejarla vacía por un fallo de red.
      setHermanos((prev) => prev.filter((h) => h.id !== hermano.id))
      window.alert('Los datos se han borrado, pero no se pudo actualizar el listado. Recarga la página para verlo al día.')
    } else {
      setHermanos(r.censo)
    }
    setSelectedId(null)
  }

  const aImprimir = useImprimiendo()

  /*
   * EL CENSO IMPRIMIBLE, Y AHORA SÍ SOLO CUANDO SE IMPRIME.
   *
   * Este listado pinta OTRA VEZ todo el censo filtrado, escondido con
   * `screen-hidden` y visible solo en el papel. El comentario que había aquí
   * decía «solo existe al imprimir» y NO ERA VERDAD: existía siempre. Con
   * ochocientos hermanos son 4.836 nodos —el 20 % del DOM de esta pantalla—
   * que nadie mira hasta que se pulsa Imprimir.
   *
   * Ahora se monta al empezar a imprimir y se desmonta al acabar, enganchado a
   * `beforeprint` para cubrir también el Ctrl+P del navegador, que no pasa por
   * el botón. Ver `lib/imprimir.ts`, que explica por qué ahí y no en el botón.
   *
   * EL `useMemo` SE QUEDA, y no es redundante: sin él, cada letra del buscador
   * reconstruía el elemento entero en el camino urgente aunque la lista no
   * hubiera cambiado. Ahora además el elemento no llega a montarse, pero
   * construirlo seguiría costando lo mismo.
   */
  const informeImpreso = useMemo(() => (
      <InformeImpreso
      className="screen-hidden"
      hermandad={hermandad}
      titulo="Censo de hermanos"
      generadoEl={fechaLarga}
      resumen={[
        { etiqueta: 'En este listado', valor: String(filtered.length) },
        { etiqueta: 'Censo completo', valor: String(hermanos.length) },
        ...(sesgoActivo ? [{ etiqueta: 'Sesgo', valor: etiquetaSegmento(criterios, camposPropios) }] : []),
      ]}
      columnas={['Nº', 'Hermano', 'Estado', 'Antigüedad', 'Cuota']}
      filas={filtered.map((h) => [
        h.numero > 0 ? h.numero : '—', h.nombre, h.estado, h.antiguedad,
        cuotaEnPalabras(situacionesDeCuota.get(h.id) ?? 'sinEmitir'),
      ])}
    />
  ), [hermandad, filtered, hermanos.length, sesgoActivo, criterios, camposPropios, fechaLarga, situacionesDeCuota])

  return (
    <div className="dash">
      {avisoAcceso && (
        <div className="banner-inline banner-inline--warn" role="alert">
          <span>{avisoAcceso}</span>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setAvisoAcceso(null)}>
            Entendido
          </button>
        </div>
      )}
      <div className="dash-head dash-head--row">
        {/*
          LA CABECERA, A DOS RENGLONES.
          -----------------------------------------------------------------
          Eran cuatro: un antetítulo «HERMANOS» encima de un título «Censo de
          la hermandad» —la misma palabra dos veces, una en versalitas— y un
          lede de dos renglones que empezaba por la cuenta de hermanos.

          Ahora el título es la palabra que está en el menú de abajo, así que
          al llegar se sabe dónde se ha llegado, y el subtítulo dice en una
          línea qué es esto. La cuenta no se pierde: baja al pie de la tabla,
          que es donde está lo que cuenta.
        */}
        <div className="dash-head__titulo">
          <span className="dash-head__ic" aria-hidden="true"><IconoHermanos /></span>
          <div>
          <h1>Hermanos</h1>
          <p className="dash-head__lead">
            Censo general de tu hermandad.{hayDatosDeEjemplo() ? ' Datos de ejemplo mientras conectamos la base de datos.' : ''}
          </p>
          </div>
        </div>
        <div className="dash-head__actions">
          {pendientes.length > 0 && (
            <button className="btn btn-outline" onClick={() => setSolicitudesOpen(true)}>
              Solicitudes de alta ({pendientes.length})
            </button>
          )}
          {bajasPedidas.length > 0 && (
            <button className="btn btn-outline" onClick={() => setBajasOpen(true)}>
              Bajas pedidas ({bajasPedidas.length})
            </button>
          )}
          <button className="btn btn-primary" onClick={() => setFormOpen(true)}>
            + Nuevo hermano
          </button>
        </div>
      </div>

      {pendientes.length > 0 && (
        <div className="banner-inline banner-inline--accent">
          {pendientes.length} persona{pendientes.length > 1 ? 's' : ''} {pendientes.length > 1 ? 'han' : 'ha'} pedido el
          alta como hermano/a desde el área del hermano.{' '}
          <button type="button" className="portal__link-btn" onClick={() => setSolicitudesOpen(true)}>
            Revisar solicitudes
          </button>
        </div>
      )}

      {/*
        LAS CUATRO CIFRAS SON EL FILTRO, y antes eran dos bandas distintas que
        decían lo mismo.

        Arriba iban cuatro números —Total, Activos, Altas nuevas, Cuota
        pendiente— y justo debajo cuatro pastillas —Todos, Activos, Nuevos,
        Baja—. Tres de las cuatro eran EXACTAMENTE el mismo recuento: el número
        decía cuántos hay y la pastilla de al lado los enseñaba. Dos franjas de
        pantalla, el mismo dato, y ninguna de las dos hacía lo que uno espera al
        ver un número: poder pulsarlo para ver quiénes son.

        Ahora el número ES el filtro. Se gana la franja entera y se gana la
        pregunta del tesorero, que no se podía contestar: «¿quiénes son los
        cinco que deben?» — pulsando la cifra.

        «Baja» no sube aquí: no tiene número de cabecera propio y es un caso
        raro. Se queda abajo con los demás filtros.
      */}
      {/*
        LAS CUATRO CIFRAS, EN UNA SOLA TARJETA.
        ---------------------------------------------------------------------
        Antes eran cuatro celdas sueltas sobre el fondo de la página, con la
        etiqueta arriba en versalitas, el número, y un tercer renglón de color
        («Censo completo», «De pleno derecho», «Por regularizar»).

        Ahora: una tarjeta, el número primero y la etiqueta debajo en letra
        normal. El tercer renglón se va porque no decía nada que no dijera ya
        la etiqueta —«Cuota pendiente / 5 / Por regularizar»— y era el que
        hacía que la franja pareciera un cuadro de mandos en vez de cuatro
        cifras.

        Siguen siendo BOTONES: eso es lo que no se puede perder.
      */}
      <section className="stat-grid stat-grid--fichas">
        {([
          { f: 'Todos', label: 'Registrados', valor: stats.total, Icono: IconoHermanos, tinte: 'neutral' },
          { f: 'Activo', label: 'Activos', valor: stats.activos, Icono: IconoHecho, tinte: 'ok' },
          { f: 'Nuevo', label: 'Nuevas altas', valor: stats.nuevos, Icono: IconoAltaNueva, tinte: 'neutral' },
          { f: 'Debe', label: 'Cuotas pendientes', valor: stats.pendientes, Icono: IconoAviso, tinte: 'warn' },
        ] as const).map(({ f, label, valor, Icono, tinte }) => (
          <button
            key={f}
            type="button"
            className={`stat-tile stat-tile--accion${filter === f ? ' is-active' : ''}`}
            aria-pressed={filter === f}
            onClick={() => setFilter(f)}
          >
            <span className={`stat-tile__icono stat-tile__icono--${tinte}`} aria-hidden="true"><Icono /></span>
            <span className="stat-tile__texto">
              <span className="stat-tile__label">{label}</span>
              <span className="stat-tile__value">{valor}</span>
            </span>
          </button>
        ))}
      </section>

      <div className="tabla-ficha">
      <div className="tabla-ficha__cabeza">
        <h2 className="tabla-ficha__titulo">
          Todos los hermanos <span className="tabla-ficha__cuenta">{filtered.length}</span>
        </h2>
        <input
          ref={buscador}
          className="tabla-ficha__buscar"
          placeholder="Buscar por nombre o número"
          aria-label="Buscar por nombre, número o DNI del hermano"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <button
          type="button"
          className={`btn btn-outline btn-sm${filtrosPuestos > 0 ? ' is-active' : ''}`}
          onClick={() => setFiltrosAbiertos((v) => !v)}
          aria-expanded={filtrosAbiertos}
        >
          Filtros{filtrosPuestos > 0 ? ` (${filtrosPuestos})` : ''}
        </button>
        {/* Exportar e importar bajan aquí, al icono de descarga que pide el
            diseño. Se exporta EXACTAMENTE lo que hay en pantalla. */}
        <MenuAcciones
          titulo="Descargar, traer o imprimir el censo"
          etiqueta={
            <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 3v12" /><path d="m7.5 10.5 4.5 4.5 4.5-4.5" /><path d="M4 20h16" />
            </svg>
          }
        >
          <button type="button" onClick={() => exportarCsv()} disabled={filtered.length === 0}>
            Descargar en Excel (CSV) <small>{filtered.length}</small>
          </button>
          <button type="button" onClick={() => setImportarOpen(true)}>
            Traer vuestro censo (Excel o CSV)
          </button>
          <button type="button" className="no-print" onClick={() => window.print()} disabled={filtered.length === 0}>
            Imprimir el listado <small>{filtered.length}</small>
          </button>
        </MenuAcciones>
      </div>

      {filtrosAbiertos && (
      <div className="tabla-ficha__filtros">
        <div className="filters">
          {/* El filtro de bajas pedidas solo aparece cuando hay alguna: si no,
              sería una pestaña siempre vacía. */}
          {/* Solo lo que NO está ya arriba en las cifras: ver el comentario de
              `.stat-grid`. «Todos», «Activos» y «Nuevos» se pulsan en su número. */}
          {([
            'Baja',
            ...(bajasPedidas.length > 0 ? (['Piden la baja'] as const) : []),
          ] as const).map((f) => (
            <button
              key={f}
              className={`chip${filter === f ? ' chip--active' : ''}`}
              onClick={() => setFilter(f)}
              type="button"
              aria-pressed={filter === f}
            >
              {f === 'Baja' ? 'Baja' : `Piden la baja (${bajasPedidas.length})`}
            </button>
          ))}
          {cumplenEsteMes > 0 && (
            <button
              type="button"
              className={`chip chip--cumples${soloCumples ? ' chip--active' : ''}`}
              onClick={() => setSoloCumples((v) => !v)}
              title={`Hermanos que cumplen años en ${mesEnCurso()}`}
              aria-pressed={soloCumples}
            >
              🎂 Cumplen en {mesEnCurso()} ({cumplenEsteMes})
            </button>
          )}
        </div>
        <button
          type="button"
          className={`chip${sesgando ? ' chip--active' : ''}`}
          onClick={() => setSesgando((v) => !v)}
          aria-expanded={sesgando}
          aria-pressed={sesgando}
        >
          {sesgoActivo ? '✓ Sesgado' : 'Sesgar'}
        </button>
        {/* En la lista van las de la hermandad Y las que salen de la papeleta:
            si no, «Costalero» no aparecería para elegirlo aunque haya
            trescientos costaleros este año. */}
        {etiquetasParaFiltrar.length > 0 && (
          <select
            className="search-box"
            style={{ maxWidth: '15rem' }}
            value={filtroEtiqueta}
            onChange={(e) => setFiltroEtiqueta(e.target.value)}
            aria-label="Filtrar por etiqueta"
          >
            <option value="">Todas las etiquetas</option>
            {etiquetasParaFiltrar.map((et) => (
              <option key={et} value={et}>
                {et}{rolesAutomaticos.includes(et) && !etiquetas.includes(et) ? ' (por papeleta)' : ''}
              </option>
            ))}
          </select>
        )}
      </div>
      )}

      {sesgando && (
        <EditorSegmento
          etiquetasExtra={rolesAutomaticos}
          criterios={criterios}
          onChange={setCriterios}
          cuantos={sesgados.length}
          conFiltroEmail={false}
          onLimpiar={sesgoActivo ? () => setCriterios(SIN_SESGO) : undefined}
        />
      )}

      {marcados.size > 0 && (
        <div className="masiva" role="region" aria-label="Acciones sobre los seleccionados">
          <b>{marcados.size} seleccionado{marcados.size === 1 ? '' : 's'}</b>
          {etiquetas.length > 0 && (
            <>
              <select
                value=""
                onChange={(e) => { ponerEtiquetaMasiva(e.target.value); e.currentTarget.value = '' }}
                aria-label="Poner una etiqueta a los seleccionados"
              >
                <option value="">Poner etiqueta…</option>
                {etiquetas.map((et) => <option key={et} value={et}>{et}</option>)}
              </select>
              <select
                value=""
                onChange={(e) => { quitarEtiquetaMasiva(e.target.value); e.currentTarget.value = '' }}
                aria-label="Quitar una etiqueta de los seleccionados"
              >
                <option value="">Quitar etiqueta…</option>
                {etiquetas.map((et) => <option key={et} value={et}>{et}</option>)}
              </select>
            </>
          )}
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => exportarCsv(hermanos.filter((h) => marcados.has(h.id)))}
          >
            Exportar los {marcados.size}
          </button>
          {/*
            * El acceso, en tanda. Es la forma en que se usa de verdad: una
            * hermandad importa su censo y quiere que entren todos, no ir ficha
            * por ficha ochocientas veces.
            *
            * Se dice CUÁNTOS van a recibirlo antes de pulsar. De los
            * seleccionados, muchos pueden estar ya con acceso o sin correo, y
            * pulsar a ciegas para que luego diga «enviados: 0» es la peor
            * versión de esto.
            */}
          {(() => {
            const puedenRecibir = hermanos.filter(
              (h) => marcados.has(h.id) && porQueNoSePuede({
                id: h.id, nombre: h.nombre, email: h.email, dni: h.dni,
                numero: h.numero, estado: h.estado, authUserId: h.authUserId,
              }) === null,
            )
            if (puedenRecibir.length === 0) {
              return (
                <span className="masiva__nota">
                  Ninguno de los seleccionados necesita acceso: o ya lo tienen, o no tienen correo.
                </span>
              )
            }
            return (
              <button
                type="button"
                className="btn btn-outline btn-sm"
                disabled={tandaAcceso !== null}
                onClick={() => {
                  const cuantos = puedenRecibir.length
                  if (window.confirm(
                    `Se va a crear la cuenta de ${cuantos} hermano${cuantos === 1 ? '' : 's'} y a `
                    + 'enviarles su clave por correo. ¿Seguimos?',
                  )) {
                    void mandarAccesoATodos(puedenRecibir)
                  }
                }}
              >
                {tandaAcceso
                  ? `Enviando… ${tandaAcceso.hechos} de ${tandaAcceso.total}`
                  : `Enviar acceso a ${puedenRecibir.length}`}
              </button>
            )
          })()}
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => { setMarcados(new Set()); setAvisoMasivo(null) }}>
            Quitar selección
          </button>
          {avisoMasivo && <span className="masiva__hecho">✓ {avisoMasivo}</span>}
        </div>
      )}

      <div className="table-card">
        <table>
          <thead>
            <tr>
              <th className="col-marca">
                <input
                  type="checkbox"
                  checked={todosMarcados}
                  onChange={alternarTodos}
                  disabled={filtered.length === 0}
                  aria-label={todosMarcados ? 'Quitar la marca a todos' : 'Marcar todos los que se ven'}
                  title={todosMarcados ? 'Quitar la marca a todos' : `Marcar los ${filtered.length} que se ven`}
                />
              </th>
              {COLUMNAS.map((c) => (
                <th key={c.id} className={`${c.orden ? 'th-ordenable' : ''}${c.opcional ? ' col-opcional' : ''}`.trim() || undefined}>
                  {c.orden ? (
                    <button type="button" onClick={() => ordenarPor(c.id as OrdenCampo)} aria-label={`Ordenar por ${c.label}`}>
                      {c.label}
                      {/*
                        LA FLECHA, SOLO EN LA COLUMNA POR LA QUE SE ORDENA.
                        El `⇅` gris en las otras tres no decía nada que no
                        diga ya el puntero al pasar por encima, y cuatro
                        símbolos en una cabecera de seis columnas es lo que
                        hacía que la tabla pareciera un formulario. Ordenar
                        sigue estando: se pulsa la cabecera, y el `:hover` de
                        `.th-ordenable` la sigue enseñando.
                      */}
                      {orden.campo === c.id && (
                        <span aria-hidden="true" className="th-flecha th-flecha--puesta">
                          {orden.asc ? '▲' : '▼'}
                        </span>
                      )}
                    </button>
                  ) : c.label}
                </th>
              ))}
              <th className="col-opcional"></th>
            </tr>
          </thead>
          <tbody>
            {/*
              LAS FILAS VIVEN EN UN COMPONENTE MEMORIZADO, y no es manía.

              Cada letra del buscador re-renderiza esta página. Sin el límite
              de `memo`, React volvía a recorrer las 800 filas EN EL RENDER
              URGENTE —el de la letra—, aunque la lista filtrada aún no hubiera
              cambiado: la primera pulsación en un censo de 800 costaba medio
              segundo, medido en el build de producción. Con el límite, el
              render urgente compara las props del cuerpo entero (misma lista,
              gracias a `useDeferredValue`), pasa de largo, y la tabla se
              actualiza en el render diferido, fuera del camino del dedo.
            */}
            <FilasDelCenso
              lista={paginado.pagina}
              justAddedId={justAddedId}
              marcados={marcados}
              situaciones={situacionesDeCuota}
              tramos={tramoPorHermano}
              onAbrir={setSelectedId}
              onMarcar={alternarMarca}
            />
            {filtered.length === 0 && (
              <tr>
                <td colSpan={8} className="table-empty">
                  {/* Decir POR QUÉ está vacío y ofrecer la salida, en vez de
                      dejar al usuario mirando un «no hay resultados». */}
                  {/* El icono cambia con el motivo: sin censo, gente; con
                      filtros que no dejan pasar a nadie, el embudo. Dos
                      estados distintos no se dibujan igual. */}
                  <span className="vacio__ic" aria-hidden="true">
                    {hermanos.length === 0 ? <IconoHermanos /> : <IconoEmbudo />}
                  </span>
                  <p className="vacio__titulo">
                    {hermanos.length === 0 ? 'Todavía no hay nadie en el censo' : 'Ningún hermano coincide'}
                  </p>
                  <p className="vacio__texto">
                    {hermanos.length === 0
                      ? 'Da de alta al primero, o restaura una copia de seguridad desde Configuración.'
                      : [
                          query.trim() && `la búsqueda «${query.trim()}»`,
                          filter !== 'Todos' && `el filtro «${filter}»`,
                          filtroEtiqueta && `la etiqueta «${filtroEtiqueta}»`,
                          sesgoActivo && 'el sesgo aplicado',
                        ].filter(Boolean).join(', ').replace(/,([^,]*)$/, ' y$1') || 'los filtros'}
                    {hermanos.length > 0 && ' no deja pasar a nadie del censo.'}
                  </p>
                  <div className="vacio__acciones">
                    {hermanos.length === 0 ? (
                      <button type="button" className="btn btn-primary btn-sm" onClick={() => setFormOpen(true)}>
                        + Dar de alta al primero
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => { setQuery(''); setFilter('Todos'); setFiltroEtiqueta(''); setCriterios(SIN_SESGO) }}
                      >
                        Quitar todos los filtros
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {/*
        EL PIE DE LA TARJETA. La cuenta de hermanos estaba arriba, en el lede
        de la pantalla, y el paginador colgando debajo de la tabla sin nada
        que lo sujetara. Aquí van los dos juntos: cuántos hay y por dónde vas.
      */}
      <div className="tabla-ficha__pie">
        <span className="tabla-ficha__cuantos">
          {stats.total} hermano{stats.total === 1 ? '' : 's'} registrado{stats.total === 1 ? '' : 's'}
          {filtered.length !== stats.total ? ` · ${filtered.length} con los filtros puestos` : ''}
        </span>
        <Paginador p={paginado} que="hermanos" />
      </div>
      </div>

      {/* Ficha individual */}
      <ImportarCenso
        abierto={importarOpen}
        onCerrar={() => setImportarOpen(false)}
        censo={hermanos}
        onImportar={(censo) => setHermanos(censo)}
      />

      <Drawer
        open={!!selected}
        ancho="ancho"
        onClose={() => setSelectedId(null)}
        title={selected?.nombre ?? ''}
        subtitle={
          selected
            ? selected.numero > 0
              ? `Hermano nº ${selected.numero}`
              : selected.civil
                ? 'Hermano civil · no ocupa número ni paga cuota'
                : 'De baja · sin número activo'
            : undefined
        }
      >
        {selected && (
          <div className="ficha">
            {/* Cabecera de la ficha: quién es, de un vistazo. Antes se entraba
                directamente a una lista de campos y no se sabía ni a quién se
                estaba mirando más allá del título del panel. */}
            {/*
              Solo `--tono`, ya no `--tono-tinta`. La cabecera dejó de ser un
              bloque de color —ver el porqué en `.ficha-hero` del CSS— y el
              tono se queda únicamente en el avatar, con la misma cuenta que
              en la fila de la lista de la que se viene.
            */}
            <header className="ficha-hero" style={{ '--tono': tonoDe(selected.nombre).fondo } as CSSProperties}>
              {selected.fotoDataUrl ? (
                <img className="ficha-hero__avatar ficha-hero__avatar--foto" src={selected.fotoDataUrl} alt={`Foto de ${selected.nombre}`} />
              ) : (
                <span className="ficha-hero__avatar" aria-hidden="true">{initials(selected.nombre)}</span>
              )}
              {/* Sin repetir el nombre ni el número: los tiene justo encima, en
                  la cabecera del panel. Aquí va lo que los completa. */}
              <div className="ficha-hero__quien">
                <b>{fraseAntiguedad(selected)}</b>
                <small>
                  {tramoPorHermano.get(selected.id)
                    ? `En el cortejo: ${tramoPorHermano.get(selected.id)}`
                    : 'Sin papeleta este año'}
                </small>
                {/*
                  EL HISTORIAL DE ASISTENCIA, en una línea.

                  Se marca la madrugada del Viernes Santo, tramo por tramo, y
                  ahí moría: al año siguiente, repartiendo el cortejo, nadie
                  sabía quién faltó ni por qué. Y ese es justo el dato que hace
                  falta en ese momento — quien lleva dos años sin salir no
                  debería llevarse un sitio por delante de quien no ha faltado
                  nunca, y eso hoy se decide de memoria.

                  Si no consta nada NO se pinta: poner «0 salidas» junto a
                  quien lleva veinte años saliendo —y entró antes de que esto
                  existiera— parece un dato y es una laguna.
                */}
                {fraseAsistencia && <small className="ficha-hero__asistencia">{fraseAsistencia}</small>}
                <div className="ficha-hero__pills">
                  <span className={`pill ${estadoClass(selected.estado)}`}>{selected.estado}</span>
                  <span className={`pill ${cuotaClass(situacionDe(selected.id))}`}>
                    {situacionDe(selected.id) === 'alDia'
                      ? 'Cuota al día'
                      : cuotaEnPalabras(situacionDe(selected.id))}
                  </span>
                  {/* El cargo se VE aquí pero no se toca aquí: se pone y se
                      quita en Personal y permisos, que es la pantalla que
                      además lleva la tabla de qué ve cada cargo. Tenerlo en
                      dos sitios sería tener dos verdades. */}
                  {selected.cargo && (
                    <Link className="pill pill--info" to="/app/personal" title="Se cambia en Personal y permisos">
                      {selected.cargo}
                    </Link>
                  )}
                  {isSupabaseConfigured && !selected.authUserId && (
                    <span className="pill pill--alerta" title="No tiene cuenta: no puede entrar en su área">
                      Sin acceso
                    </span>
                  )}
                  {etiquetasDe(selected, roles.get(selected.id) ?? []).slice(0, 4).map((et) => (
                    <span key={et} className="pill pill--info">{et}</span>
                  ))}
                </div>
              </div>
            </header>

            {/*
              CUATRO PESTAÑAS, por lo que se viene a hacer:
                · RESUMEN — quién es y cómo va.
                · DATOS   — corregir lo suyo: identidad, contacto, lo de la
                            hermandad, la cuenta, las etiquetas y las bajas.
                · CUOTAS  — sus recibos.
                · MÁS     — el certificado y la participación, de mirar una
                            vez al año.

              La cabecera —avatar, nombre, pastillas— se queda FUERA: a quién
              estás mirando no cambia al cambiar de pestaña, y si se fuera con
              ellas habría que volver atrás para acordarse.
            */}
            <div className="ficha-tabs" role="tablist" aria-label="Qué parte de la ficha">
              {([
                ['resumen', 'Resumen', IconoLista],
                ['datos', 'Datos', IconoHermanos],
                ['cuotas', 'Cuotas', IconoMonedas],
                ['mas', 'Más', IconoDocumento],
              ] as const).map(([id, texto, Icono]) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  id={`ficha-tab-${id}`}
                  aria-selected={pestanaFicha === id}
                  className={`chip${pestanaFicha === id ? ' chip--active' : ''}`}
                  onClick={() => setPestanaFicha(id)}
                >
                  <Icono />
                  {texto}
                </button>
              ))}
            </div>

            {esSuCumpleHoy(selected.fechaNacimiento) && (
              <p className="ficha-cumple">🎂 Hoy es su cumpleaños.</p>
            )}

            {/*
              SU HISTORIAL DE PARTICIPACIÓN, año a año.

              Estaba solo como una línea en la cabecera y desaparecía cuando no
              constaba nada — que es el caso de casi todo el censo el primer
              año—. Llegó dicho como «no hay el historial de participación del
              hermano al meterse en el perfil»: y tenía razón, porque una
              sección que a veces no está no se puede consultar.

              Ahora la sección está SIEMPRE. Cuando no consta nada lo dice, que
              es información distinta de «no ha salido nunca» y hay que
              distinguirla: casi todos los hermanos entraron antes de que esto
              existiera.
            */}
            {/*
              LOS DATOS, ARRIBA Y DE UN VISTAZO.

              Llegó dicho así: «el apartado de hermano se puede mejorar, tanto
              texto al principio». Y era verdad: para ver el DNI o el
              cumpleaños había que pasar por delante de las cuotas, del
              historial de la estación y de los dos párrafos del certificado.
              La ficha hacía dos trabajos a la vez —ser ficha y ser manual— y
              ganaba el manual.

              Los datos que se consultan de un vistazo van primero; lo que se
              lee —las explicaciones— se queda debajo o plegado.
            */}
            {pestanaFicha === 'resumen' && (
            <div role="tabpanel" aria-labelledby="ficha-tab-resumen">
            <dl className="ficha__list ficha__list--dos">
              <div><dt>DNI / NIE</dt><dd>{selected.dni}</dd></div>
              {selected.fechaNacimiento && (
                <div>
                  <dt>Cumpleaños</dt>
                  <dd>
                    {diaYMes(selected.fechaNacimiento)}
                    {edadDe(selected.fechaNacimiento) !== null && ` · ${edadDe(selected.fechaNacimiento)} años`}
                  </dd>
                </div>
              )}
              <div>
                <dt>Entra a su área con</dt>
                <dd>
                  {/*
                    LA CONTRASEÑA YA NO SE ENSEÑA, y era lo peor de todo: se
                    imprimía en claro en la ficha, así que bastaba con abrirla
                    para poder entrar como esa persona.
                    Ahora ni se guarda ni se sabe: se le manda de un solo uso
                    al darle de alta y él la cambia. Si la pierde, se le manda
                    una nueva a su correo desde la propia pantalla de acceso.

                    El «qué hacer si la ha perdido» se pliega: hace falta el día
                    que llama por eso, no cada vez que se abre una ficha.
                  */}
                  su DNI y su contraseña.{' '}
                  <details className="ficha-ayuda">
                    <summary>¿Y si no la recuerda?</summary>
                    Puede pedir una nueva él mismo desde <code>/hermano</code>, con «He olvidado
                    mi contraseña». La contraseña no se guarda en ningún sitio, así que aquí no
                    se puede consultar.
                  </details>
                </dd>
              </div>
              {/*
                LA FAMILIA, POR LOS DOS LADOS.

                No estaba en la ficha, ni en un sentido ni en el otro, y es lo
                primero que se pregunta al tener delante a un menor: «¿este de
                quién es?». Había que salir a buscarlo.

                Se pintan los dos lados porque el vínculo es uno solo mirado
                desde sitios distintos: `tutorId` dice de quién depende, y los
                que lo tienen a él en su `tutorId` son los que lleva.
              */}
              {tutorDe(selected) && (
                <div>
                  <dt>A cargo de</dt>
                  <dd>
                    <Link to={`/app/hermanos?ficha=${tutorDe(selected)!.id}`}>
                      {tutorDe(selected)!.nombre}
                    </Link>
                    {tutorDe(selected)!.numero > 0 ? ` · nº ${tutorDe(selected)!.numero}` : ''}
                  </dd>
                </div>
              )}
              {losQueLleva(selected).length > 0 && (
                <div>
                  <dt>Lleva a</dt>
                  <dd>
                    {losQueLleva(selected).map((h, i) => (
                      <span key={h.id}>
                        {i > 0 && ', '}
                        <Link to={`/app/hermanos?ficha=${h.id}`}>{h.nombre}</Link>
                      </span>
                    ))}
                  </dd>
                </div>
              )}
            </dl>

            {/* La participación va en el resumen y no en «Más»: «cuántas
                veces ha salido» es parte de cómo va este hermano, que es lo
                que se viene a mirar al abrir su ficha. */}
            <section className="ficha-bloque ficha-asistencia">
              <h4>Participación en la estación de penitencia</h4>
              {historialAsistencia.length === 0 ? (
                <p className="table-subtle">
                  Todavía no consta ninguna edición. Se va llenando solo: lo que se marque el día
                  de la salida, en Cortejo, queda aquí para los años siguientes.
                </p>
              ) : (
                <>
                  <p className="table-subtle">{fraseAsistencia}</p>
                  <ul className="ficha-bloque__filas">
                    {historialAsistencia.map((a) => (
                      <li key={a.anio}>
                        <b>{a.anio}</b>
                        <span className={`pill ${a.estado === 'asiste' ? 'pill--ok' : a.estado === 'no_asiste' ? 'pill--warn' : 'pill--off'}`}>
                          {a.estado === 'asiste' ? 'Salió' : a.estado === 'no_asiste' ? 'No salió' : 'Sin cerrar'}
                        </span>
                        {a.motivo && <span className="table-subtle">{a.motivo}</span>}
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </section>
            </div>
            )}

            {/*
              SUS CUOTAS, QUE ES LO PRIMERO QUE SE MIRA.

              Llegó dicho como «no puedes ver si alguien tiene la cuota en
              orden», y la ficha no lo decía en ningún sitio: solo estaba la
              píldora de arriba, que salía de un booleano guardado que nadie
              actualizaba al cobrar. Aquí va lo que hace falta para decidir en
              el mostrador: en qué situación está, cuánto debe, desde cuándo y
              cuántos recibos tiene este año — con el enlace a Cuotas para
              verlos uno a uno.
            */}
            {pestanaFicha === 'cuotas' && (
            <div role="tabpanel" aria-labelledby="ficha-tab-cuotas">
            {suSituacionDeCuota && (
            <section className="ficha-bloque ficha-cuotas">
              <h4>Cuotas</h4>
              <p className="table-subtle">{situacionEnUnaFrase(suSituacionDeCuota, ejercicioMirado)}</p>
              <ul className="ficha-bloque__filas">
                <li>
                  <b>{ejercicioMirado}</b>
                  <span className={`pill ${cuotaClass(suSituacionDeCuota.situacion)}`}>
                    {cuotaEnPalabras(suSituacionDeCuota.situacion)}
                  </span>
                  <span className="table-subtle">
                    {suSituacionDeCuota.recibosDelEjercicio === 0
                      ? 'sin recibos emitidos'
                      : `${suSituacionDeCuota.recibosDelEjercicio} recibo${suSituacionDeCuota.recibosDelEjercicio === 1 ? '' : 's'}`}
                  </span>
                </li>
                {/* Lo atrasado va aparte: no es lo mismo deber el recibo de
                    este mes que arrastrar dos ejercicios, y con lo segundo
                    algunas hermandades ni dan papeleta de sitio. */}
                {suSituacionDeCuota.deudaAtrasada > 0 && (
                  <li>
                    <b>Atrasado</b>
                    <span className="pill pill--err">{formatCurrency(suSituacionDeCuota.deudaAtrasada)}</span>
                    <span className="table-subtle">de ejercicios anteriores</span>
                  </li>
                )}
                {suSituacionDeCuota.avisa && (
                  <li>
                    <b>Avisa</b>
                    <span className="pill pill--info">Dice que ha pagado</span>
                    <span className="table-subtle">falta confirmarlo en el banco</span>
                  </li>
                )}
              </ul>
              <Link className="btn btn-ghost btn-sm" to="/app/cuotas">Ver sus recibos</Link>
            </section>
            )}
            </div>
            )}


            {/*
            </div>
            )}
              EL CERTIFICADO DE ANTIGÜEDAD.

              Lo prometía la portada —dos veces— y no existía en ninguna parte.
              Es el papel que pide un hermano cuando tiene que acreditar ANTE
              ALGUIEN que lo es y desde cuándo: para entrar en otra hermandad,
              para el consejo, para una bolsa de caridad, para el varal que va
              por antigüedad.

              Va aquí, en su ficha, y no en una pantalla aparte: se pide de uno
              en uno, mirando a la persona que lo está pidiendo.
            */}
            {pestanaFicha === 'mas' && (
            <div role="tabpanel" aria-labelledby="ficha-tab-mas">
            <FichaCertificado selected={selected} hermandad={hermandad} hermanos={hermanos} />
            </div>
            )}


            {/*
              CORREGIR LA FICHA: identidad y contacto, en `censo/FichaCorregir.tsx`.

              Se lleva dentro sus seis variables de estado, sus dos manejadores
              y el efecto que siembra los campos al cambiar de hermano. Estando
              aquí arriba, teclear una letra del nombre repintaba la tabla
              entera del censo.
            */}
            {pestanaFicha === 'datos' && (
            <div role="tabpanel" aria-labelledby="ficha-tab-datos">
            <FichaCorregir
              selected={selected}
              hermanos={hermanos}
              setHermanos={setHermanos}
              quienSoy={quienSoy}
            />
            <FichaDatosSueltos selected={selected} aplicarHermano={aplicarHermano} />

            <FichaEtiquetas
              selected={selected}
              roles={roles}
              etiquetas={etiquetas}
              setEtiquetas={setEtiquetas}
              setHermanos={setHermanos}
            />

            {camposPropios.length > 0 && (
              <div className="assign-box">
                <label>Datos propios de la hermandad</label>
                <p className="form-hint">
                  Los campos que habéis definido en <Link to="/app/configuracion">Configuración</Link>.
                  Se guardan al escribir.
                </p>
                <CamposPropiosForm
                  campos={camposPropios}
                  valores={selected.campos ?? {}}
                  onChange={(valores) => guardarCampos(selected.id, valores)}
                  idPrefijo="ficha"
                />
              </div>
            )}

            <FichaCobro selected={selected} setHermanos={setHermanos} quienSoy={quienSoy} />

            <FichaAdmin
              selected={selected}
              enviandoAcceso={enviandoAcceso}
              mandarAcceso={mandarAcceso}
              darDeBaja={darDeBaja}
              reactivar={reactivar}
              descargarDatosRgpd={descargarDatosRgpd}
              borrarHermanoRgpd={borrarHermanoRgpd}
            />
            </div>
            )}
          </div>
        )}
      </Drawer>

      {/* Alta de hermano */}
      <AltaDeHermano
        abierto={formOpen}
        onCerrar={() => setFormOpen(false)}
        hermanos={hermanos}
        setHermanos={setHermanos}
        hermandad={hermandad}
        camposDeAlta={camposDeAlta}
        onCreado={(id) => {
          // Lo que pasa DESPUÉS del alta es cosa de esta pantalla: resaltar su
          // fila un rato y quitar los filtros, para que el recién dado de alta
          // se vea aunque estuviera filtrando por otra cosa.
          setJustAddedId(id)
          setFilter('Todos')
          setQuery('')
          setTimeout(() => setJustAddedId(null), 3000)
        }}
        onAviso={setAvisoAcceso}
      />

      {/* Solicitudes de alta pedidas desde el área del hermano */}
      {/*
        Documento imprimible: aparece SOLO mientras se imprime, por los dos
        caminos —el botón y el Ctrl+P—. Ver `lib/imprimir.ts`.
      */}
      {aImprimir && informeImpreso}

      {/*
        EL CERTIFICADO, para verlo antes de imprimirlo.

        Se enseña ENTERO en pantalla y no se manda directo a la impresora: es un
        papel que sale de la hermandad con dos firmas, y quien lo expide tiene
        que poder leerlo antes de dárselo a nadie. Ancho, porque es un A4.
      */}

      <CajonDeBajas
        abierto={bajasOpen}
        onCerrar={() => setBajasOpen(false)}
        bajasPedidas={bajasPedidas}
        situacionDe={situacionDe}
        onTramitar={darDeBaja}
        onDescartar={descartarBaja}
        onVerFicha={(id) => { setBajasOpen(false); setSelectedId(id) }}
      />

      <CajonSolicitudes
        alta={alta}
        hermanos={hermanos}
        abierto={solicitudesOpen}
        onCerrar={() => setSolicitudesOpen(false)}
      />
    </div>
  )
}

/**
 * CAMPAÑAS Y PROYECTOS.
 *
 * Dos cosas que se piden juntas y son distintas:
 *
 *   · UNA CAMPAÑA es dinero con un objetivo: restaurar el paso, el reparto de
 *     Navidad, el tejado. Tiene una barra que se llena.
 *   · UN PROYECTO es trabajo a largo plazo: lo que dura dos años y no cabe en
 *     la agenda de eventos, con sus tareas y su responsable.
 *
 * Van en la misma pantalla porque casi siempre van juntos —el proyecto de
 * restaurar el manto tiene su campaña para pagarlo— y separarlos obligaría a
 * saltar de una pantalla a otra para ver las dos mitades de lo mismo.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * LO RECAUDADO SALE DE TESORERÍA, NO DE UN CONTADOR
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * La barra se calcula sumando los apuntes del libro que llevan la marca de la
 * campaña. Por eso apuntar un donativo desde aquí ESCRIBE EN TESORERÍA: no es
 * un efecto secundario, es el único sitio donde se guarda.
 *
 * Es la respuesta directa a «el concepto de cuota no se pasa a tesorería».
 * Aquí no puede pasar: si la barra sube, el tesorero lo tiene, porque son el
 * mismo dato. El porqué, entero, en `lib/recaudaciones.ts`.
 */
import { useMemo, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import Drawer from '../../components/Drawer'
import AvisoDeCampo from '../../components/AvisoDeCampo'
import HermanoPicker from '../../components/HermanoPicker'
import type { PersonaAsignable } from '../../lib/asignables'
import { useSupabaseTable, nuevoId } from '../../lib/supabaseSync'
import { CLAVES_DATOS } from '../../lib/persistencia'
import { movimientoToRow, rowToMovimiento } from '../../lib/db/movimientos'
import {
  MOVIMIENTOS_INICIALES, CATEGORIAS_INGRESO, CATEGORIAS_GASTO, type Movimiento,
} from '../../data/movimientos'
import { conApunteDeCobro } from '../../lib/apuntes'
import { formatCurrency } from '../../lib/format'
import { hoyIso } from '../../lib/hoy'
import { fechaEs } from '../../lib/leerTabla'
import {
  useRecaudaciones, loRecaudado, cuantasAportaciones, comoVa, loQueFalta,
  loQueSobra, comoSeLee, admiteAportaciones, origenDeRecaudacion,
  porMesesDeLaCampana,
  type Recaudacion,
} from '../../lib/recaudaciones'
import { BarrasHorizontales, ColumnasPorMes } from '../../components/Graficas'
import { IconoPorcentaje, IconoMonedas, IconoTarea } from '../../components/Iconos'
import {
  useProyectos, useTareasProyecto, ordenDeProyectos, tareasDelProyecto,
  comoVaElProyecto, vaTarde, tareaVaTarde, ESTADOS_PROYECTO,
  type Proyecto, type TareaProyecto,
} from '../../lib/proyectos'
import { HERMANOS_INICIALES, type Hermano } from '../../data/hermanos'
import { hermanoToRow, rowToHermano } from '../../lib/db/hermanos'

type Pestana = 'campanas' | 'proyectos'

/*
 * Las partidas del libro, las de entrada y las de salida, para poder
 * enlazarlas a una campaña. En una sola lista y con el sentido aparte: en la
 * pantalla se eligen juntas, y lo que distingue a una de otra es la flecha.
 */
const TODAS_LAS_PARTIDAS: readonly string[] = [...CATEGORIAS_INGRESO, ...CATEGORIAS_GASTO]
const esIngreso = (c: string) => (CATEGORIAS_INGRESO as readonly string[]).includes(c)

/** La categoría del libro a la que van los donativos de una campaña. */
const CATEGORIA_CAMPANA = 'Donativos, Ofrendas y Cepillos'

const FORMAS = ['Efectivo', 'Transferencia', 'Bizum', 'Tarjeta'] as const

export default function Campanas() {
  const [pestana, setPestana] = useState<Pestana>('campanas')
  /*
   * EL BOTÓN DE CREAR VA ARRIBA A LA DERECHA, como en todas las demás
   * pantallas. Estaba dentro del panel, o sea en una TERCERA fila por debajo de
   * los chips y pegado a la izquierda: la única pantalla de la aplicación donde
   * la acción principal no estaba donde uno la busca. Archivo y Comunicados
   * usan estos mismos chips y su botón sí va arriba.
   *
   * Por eso el «estoy creando» vive aquí y no dentro de cada panel: el botón
   * está fuera de los dos, y tiene que poder abrirle el cajón al que toque.
   */
  const [creando, setCreando] = useState(false)
  return (
    <div className="dash">
      <div className="dash-head dash-head--row">
        {/* Sin el «CAMPAÑAS» de encima: el dibujo dice lo mismo y no repite la
            palabra que ya está en el título. Igual que en las demás. */}
        <div className="dash-head__titulo">
          <span className="dash-head__ic" aria-hidden="true"><IconoPorcentaje /></span>
          <div>
          <h1>Campañas y proyectos</h1>
          <p className="dash-head__lead">
            Las campañas recogen dinero para algo concreto y enseñan cuánto falta. Los proyectos
            son el trabajo largo: lo que dura meses y no cabe en la agenda de{' '}
            <Link to="/app/eventos" className="dash-head__link">Eventos</Link>.
          </p>
          </div>
        </div>
        <div className="dash-head__actions">
          <button type="button" className="btn btn-primary" onClick={() => setCreando(true)}>
            {pestana === 'campanas' ? '+ Nueva campaña' : '+ Nuevo proyecto'}
          </button>
        </div>
      </div>

      {/*
        * Los mismos «chips» que filtran en Archivo y en Comunicados, no unas
        * pestañas nuevas: quien ya usa la aplicación reconoce el gesto, y una
        * pestaña que solo existe en una pantalla se lee como otra cosa.
        */}
      <div className="chips" role="tablist" aria-label="Campañas o proyectos">
        <button
          type="button" role="tab" id="tab-campanas" aria-controls="panel-campanas"
          aria-selected={pestana === 'campanas'}
          className={`chip${pestana === 'campanas' ? ' chip--active' : ''}`}
          onClick={() => setPestana('campanas')}
          aria-pressed={pestana === 'campanas'}
        >
          <IconoMonedas />
          Campañas
        </button>
        <button
          type="button" role="tab" id="tab-proyectos" aria-controls="panel-proyectos"
          aria-selected={pestana === 'proyectos'}
          className={`chip${pestana === 'proyectos' ? ' chip--active' : ''}`}
          onClick={() => setPestana('proyectos')}
          aria-pressed={pestana === 'proyectos'}
        >
          <IconoTarea />
          Proyectos
        </button>
      </div>

      {pestana === 'campanas'
        ? (
          <div id="panel-campanas" role="tabpanel" aria-labelledby="tab-campanas">
            <PanelCampanas creando={creando} setCreando={setCreando} />
          </div>
        )
        : (
          <div id="panel-proyectos" role="tabpanel" aria-labelledby="tab-proyectos">
            <PanelProyectos creando={creando} setCreando={setCreando} />
          </div>
        )}
    </div>
  )
}


/* ══════════════════════════════════════════════════════════════════════════ */
/*  CAMPAÑAS                                                                  */
/* ══════════════════════════════════════════════════════════════════════════ */

/** El botón de crear está en la cabecera, fuera de los dos paneles, así que
 *  cada panel recibe el estado en vez de tenerlo suyo. */
type PropsDePanel = { creando: boolean; setCreando: (v: boolean) => void }

function PanelCampanas({ creando, setCreando }: PropsDePanel) {
  const [campanas, setCampanas] = useRecaudaciones()
  const [movimientos, setMovimientos] = useSupabaseTable<Movimiento>(
    'movimientos', CLAVES_DATOS.movimientos, MOVIMIENTOS_INICIALES,
    movimientoToRow, rowToMovimiento,
  )
  // Para buscar al hermano que aporta por nombre o número, sin escribirlo a mano.
  const [hermanos] = useSupabaseTable<Hermano>(
    'hermanos', CLAVES_DATOS.hermanos, HERMANOS_INICIALES,
    hermanoToRow, rowToHermano, 'numero',
  )
  const asignables = useMemo<PersonaAsignable[]>(() => hermanos
    .filter((h) => h.estado !== 'Baja')
    .map((h) => ({ id: h.id, nombre: h.nombre, marca: `Nº ${h.numero}` })), [hermanos])
  const [editando, setEditando] = useState<Recaudacion | null>(null)
  const [aportandoA, setAportandoA] = useState<Recaudacion | null>(null)

  // Las abiertas primero: son las que se miran. Las cerradas quedan de consulta.
  const ordenadas = useMemo(() => [...campanas].sort((a, b) => {
    if (a.estado !== b.estado) return a.estado === 'abierta' ? -1 : 1
    return b.fechaInicio.localeCompare(a.fechaInicio)
  }), [campanas])

  function guardar(r: Recaudacion) {
    setCampanas((prev) => prev.some((c) => c.id === r.id)
      ? campanas.map((c) => (c.id === r.id ? r : c))
      : [r, ...campanas])
    setEditando(null)
    setCreando(false)
  }

  /*
   * Solo las que llevan algo: una campaña a cero no compara nada y ocupa el
   * mismo renglón que una que lleva tres mil euros.
   */
  const comparativa = useMemo(
    () => ordenadas
      .map((c) => ({ etiqueta: c.nombre, nota: c.estado === 'cerrada' ? 'cerrada' : undefined, valor: loRecaudado(movimientos, c) }))
      .filter((f) => f.valor > 0),
    [ordenadas, movimientos],
  )

  return (
    <>

      {ordenadas.length === 0 && (
        <p className="objetivos__vacio">
          Todavía no hay ninguna campaña. Una campaña es dinero para algo concreto —el paso, el
          reparto de Navidad, el tejado— con una cifra a la que llegar.
        </p>
      )}

      {/*
        CUÁL VA POR DELANTE, CUANDO HAY VARIAS.

        Con una campaña abierta esto sobra: la tarjeta ya lo dice todo. Con
        tres o cuatro —el paso, el reparto de Navidad, el tejado— lo que se
        pregunta al abrir la pantalla es en cuál hay que apretar, y eso son
        tres barras juntas, no tres tarjetas que hay que ir sumando de cabeza.

        A PARTIR DE DOS, y solo si alguna lleva algo recogido: cuatro barras a
        cero el día que se abren las campañas no comparan nada.
      */}
      {comparativa.length > 1 && (
        <BarrasHorizontales
          titulo="Lo recogido en cada campaña"
          color="var(--grafica-mostrador)"
          filas={comparativa}
          pie="Los gastos de cada campaña ya están descontados."
        />
      )}

      <div className="objetivos">
        {ordenadas.map((c) => (
          <TarjetaCampana
            key={c.id}
            campana={c}
            movimientos={movimientos}
            onEditar={() => setEditando(c)}
            onAportar={() => setAportandoA(c)}
          />
        ))}
      </div>

      {(creando || editando) && (
        <FormularioCampana
          campana={editando}
          onGuardar={guardar}
          onCerrar={() => { setEditando(null); setCreando(false) }}
        />
      )}

      {aportandoA && (
        <FormularioAportacion
          campana={aportandoA}
          hermanos={asignables}
          falta={loQueFalta(loRecaudado(movimientos, aportandoA), aportandoA.objetivo)}
          onCerrar={() => setAportandoA(null)}
          onApuntar={(datos) => {
            /*
             * DENTRO DEL ACTUALIZADOR, que esto es el libro de cuentas.
             *
             * Estaba `setMovimientos(conApunteDeCobro(movimientos, datos))`, con
             * `movimientos` sacado del cierre del pintado. Es la trampa que
             * `COMO-TRABAJAR.md` nombra con estas palabras: «calcular con la
             * lista del render y guardar después pierde cambios». Aquí lo que se
             * perdería es un apunte de dinero.
             *
             * No lo he conseguido reproducir —el formulario se cierra en la misma
             * pulsación, así que para apuntar dos veces hay que volver a abrirlo y
             * entonces el estado ya está fresco—, y se arregla igual: es una línea,
             * es dinero, y el día que alguien añada un segundo camino que apunte
             * sin cerrar el formulario, este ya no es el fallo.
             */
            setMovimientos((prev) => conApunteDeCobro(prev, datos))
            setAportandoA(null)
          }}
        />
      )}
    </>
  )
}

function TarjetaCampana({ campana, movimientos, onEditar, onAportar }: {
  campana: Recaudacion
  movimientos: Movimiento[]
  onEditar: () => void
  onAportar: () => void
}) {
  const recaudado = loRecaudado(movimientos, campana)
  const cuantas = cuantasAportaciones(movimientos, campana)
  const pct = comoVa(recaudado, campana.objetivo)
  const falta = loQueFalta(recaudado, campana.objetivo)
  /* Los periodos son los de la campaña, no los doce del calendario: ver el
     porqué en `porMesesDeLaCampana`. */
  const porMeses = useMemo(() => porMesesDeLaCampana(movimientos, campana), [movimientos, campana])

  return (
    <article className={`panel campana ${campana.estado === 'cerrada' ? 'campana--cerrada' : ''}`}>
      <header className="campana__cabecera">
        <div>
          <h2 className="campana__titulo">{campana.nombre}</h2>
          <p className="campana__estado">{comoSeLee(campana, recaudado)}</p>
        </div>
        <div className="campana__pills">
          {campana.enLaWeb && <span className="pill pill--ok">En la web</span>}
          {campana.estado === 'cerrada' && <span className="pill pill--off">Cerrada</span>}
        </div>
      </header>

      {campana.descripcion && <p className="campana__texto">{campana.descripcion}</p>}

      {campana.objetivo > 0 ? (
        <>
          {/*
            * La barra se para en el 100 %, pero el número de arriba no: una
            * campaña que ha pasado del objetivo es la mejor noticia que puede
            * dar esta pantalla y recortarla la escondería.
            */}
          <div
            className="campana__barra"
            role="progressbar"
            aria-valuenow={Math.round(Math.min(100, pct))}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`${campana.nombre}: ${Math.round(pct)} % del objetivo`}
          >
            <span style={{ width: `${Math.min(100, Math.max(0, pct))}%` }} />
          </div>
          <p className="campana__cifras">
            <b>{formatCurrency(recaudado)}</b>
            <span className="campana__de"> de {formatCurrency(campana.objetivo)}</span>
            {falta > 0 && <span className="campana__falta">Faltan {formatCurrency(falta)}</span>}
          </p>
        </>
      ) : (
        <p className="campana__cifras">
          <b>{formatCurrency(recaudado)}</b>
          <span className="campana__de"> recogidos (sin objetivo fijado)</span>
        </p>
      )}

      <p className="campana__gente">
        {cuantas === 0
          ? 'Todavía no ha aportado nadie.'
          : cuantas === 1 ? 'Una aportación.' : `${cuantas} aportaciones.`}
        {campana.fechaFin && ` Hasta el ${fechaEs(campana.fechaFin)}.`}
      </p>

      {/*
        CÓMO HA IDO ENTRANDO, MES A MES.

        La barra de arriba dice CUÁNTO llevas; no dice si la campaña va rápida
        o está parada, que es lo que decide si hay que empujar. Dos campañas
        con la misma barra al 60 % no son lo mismo: una lleva tres meses
        subiendo y la otra lleva tres meses quieta.

        Plegada, porque es el segundo dato y no el primero: quien abre esta
        pantalla mira la barra. Y sin tarjeta propia, que ya está dentro de la
        de la campaña.

        No sale si no hay ni una aportación: una gráfica en blanco en una
        campaña recién abierta se lee como «esto no funciona» en vez de como
        «todavía no hay nada», que es lo que dice la línea de arriba con todas
        sus palabras.
      */}
      {porMeses.etiquetas.length > 1 && (
        <details className="campana__evolucion">
          <summary>
            <span className="campana__evolucion-titulo">Cómo ha ido entrando</span>
            <span className="campana__evolucion-que">Mes a mes, desde que se abrió</span>
          </summary>
          <ColumnasPorMes
            titulo={`Lo recogido mes a mes en «${campana.nombre}»`}
            series={[{ nombre: 'Recogido', color: 'var(--grafica-mostrador)', valores: porMeses.valores }]}
            etiquetas={porMeses.etiquetas}
            columna="Mes"
            vacio="Todavía no ha entrado nada."
          />
        </details>
      )}

      <footer className="campana__acciones">
        <button
          type="button" className="btn btn-primary btn-sm"
          onClick={onAportar}
          disabled={!admiteAportaciones(campana)}
          title={admiteAportaciones(campana)
            ? undefined
            : 'La campaña está cerrada. Ábrela otra vez si todavía llega dinero.'}
        >
          Apuntar una aportación
        </button>
        <button type="button" className="btn btn-outline btn-sm" onClick={onEditar}>Editar</button>
      </footer>
    </article>
  )
}

function FormularioCampana({ campana, onGuardar, onCerrar }: {
  campana: Recaudacion | null
  onGuardar: (r: Recaudacion) => void
  onCerrar: () => void
}) {
  const [nombre, setNombre] = useState(campana?.nombre ?? '')
  const [descripcion, setDescripcion] = useState(campana?.descripcion ?? '')
  const [objetivo, setObjetivo] = useState(String(campana?.objetivo ?? ''))
  const [fechaInicio, setFechaInicio] = useState(campana?.fechaInicio || hoyIso())
  const [fechaFin, setFechaFin] = useState(campana?.fechaFin ?? '')
  const [estado, setEstado] = useState(campana?.estado ?? 'abierta')
  const [enLaWeb, setEnLaWeb] = useState(campana?.enLaWeb ?? false)
  const [partidas, setPartidas] = useState<string[]>(campana?.partidas ?? [])
  const [error, setError] = useState<string | null>(null)

  const alternarPartida = (p: string) =>
    setPartidas((ps) => (ps.includes(p) ? ps.filter((x) => x !== p) : [...ps, p]))

  /*
   * Una campaña que acaba antes de empezar es una errata, y la base la
   * rechazaría con un mensaje de Postgres que no dice nada. Se caza aquí, con
   * las fechas comparadas COMO TEXTO —en ISO el orden alfabético es el
   * cronológico y no entra en juego ninguna zona horaria—.
   */
  const fechasAlReves = fechaFin !== '' && fechaFin < fechaInicio

  function enviar(e: FormEvent) {
    e.preventDefault()
    if (!nombre.trim()) { setError('Ponle un nombre: es lo que va a ver la gente.'); return }
    if (fechasAlReves) { setError('La fecha de cierre es anterior a la de apertura.'); return }
    const cifra = Number(objetivo.replace(',', '.'))
    if (objetivo.trim() !== '' && !(Number.isFinite(cifra) && cifra >= 0)) {
      setError('El objetivo tiene que ser una cantidad en euros, o quedarse vacío.')
      return
    }
    onGuardar({
      id: campana?.id ?? nuevoId(),
      nombre: nombre.trim(),
      descripcion: descripcion.trim(),
      objetivo: objetivo.trim() === '' ? 0 : cifra,
      fechaInicio,
      fechaFin: fechaFin || undefined,
      estado,
      enLaWeb,
      creadaEn: campana?.creadaEn ?? new Date().toISOString(),
      partidas,
    })
  }

  return (
    <Drawer open onClose={onCerrar} title={campana ? 'Editar la campaña' : 'Nueva campaña'}
        /*
          LAS ACCIONES, EN EL PIE DEL PANEL. Estaban al final del formulario,
          dentro de lo que se desliza: en el de la campaña hay nueve campos y
          el botón de guardar se iba de la pantalla en cuanto se empezaba a
          escribir. El pie no se mueve, que es su gracia, y además es donde ya
          están en «Nuevo evento» y en la ficha del artículo.

          El `form=` del botón es lo que permite que siga enviando el
          formulario desde fuera de él. Es HTML de siempre y es el mismo truco
          que usa `Eventos`.
        */
        footer={
          <>
            <button type="button" className="btn btn-outline" onClick={onCerrar}>Cancelar</button>
            <button type="submit" form="campana-form" className="btn btn-primary">Guardar</button>
          </>
        }
      >
      <form id="campana-form" className="app-form" onSubmit={enviar}>
        <div className="form-row">
          <label htmlFor="campNombre">Nombre</label>
          <input
            id="campNombre" value={nombre} maxLength={120}
            onChange={(e) => setNombre(e.target.value)}
            placeholder="Restauración del paso de palio"
            required
          />
        </div>
        <div className="form-row">
          <label htmlFor="campDesc">Para qué es</label>
          <textarea
            id="campDesc" rows={3} value={descripcion} maxLength={600}
            onChange={(e) => setDescripcion(e.target.value)}
            placeholder="Lo que se le cuenta a quien va a dar dinero: qué se va a hacer y por qué hace falta."
          />
        </div>
        <div className="form-grid-2">
          <div className="form-row">
            <label htmlFor="campObjetivo">Objetivo (€)</label>
            <input
              id="campObjetivo" type="number" min="0" step="0.01" inputMode="decimal"
              value={objetivo} onChange={(e) => setObjetivo(e.target.value)}
              placeholder="Déjalo vacío si no hay cifra"
            />
            <p className="form-hint">Sin objetivo no hay barra, solo el total recogido.</p>
          </div>
          <div className="form-row">
            <label htmlFor="campEstado">Estado</label>
            <select id="campEstado" value={estado} onChange={(e) => setEstado(e.target.value as Recaudacion['estado'])}>
              <option value="abierta">Abierta</option>
              <option value="cerrada">Cerrada</option>
            </select>
            <p className="form-hint">Una campaña cerrada no admite más aportaciones.</p>
          </div>
        </div>
        <div className="form-grid-2">
          <div className="form-row">
            <label htmlFor="campInicio">Desde</label>
            <input id="campInicio" type="date" value={fechaInicio} onChange={(e) => setFechaInicio(e.target.value)} />
          </div>
          <div className="form-row">
            <label htmlFor="campFin">Hasta (opcional)</label>
            <input id="campFin" type="date" value={fechaFin} onChange={(e) => setFechaFin(e.target.value)} />
            <AvisoDeCampo texto={fechasAlReves ? 'Esta fecha es anterior a la de apertura.' : null} />
          </div>
        </div>
        <div className="form-row">
          <label>Partidas de Tesorería que cuentan para esta campaña</label>
          <p className="form-hint">
            Lo que se apunte en Tesorería en estas partidas llena la barra <b>solo</b>, sin
            tener que anotarlo aquí. Los ingresos suman y los gastos restan. Puedes no marcar
            ninguna: entonces la campaña solo cuenta lo que se apunte desde esta pantalla.
          </p>
          <div className="etiquetas-chips">
            {TODAS_LAS_PARTIDAS.map((c) => (
              <button
                key={c}
                type="button"
                className={`chip chip--toggle${partidas.includes(c) ? ' chip--active' : ''}`}
                aria-pressed={partidas.includes(c)}
                onClick={() => alternarPartida(c)}
              >
                {esIngreso(c) ? '▲' : '▼'} {c}
              </button>
            ))}
          </div>
          {/*
            * La ventana de fechas no es un detalle: es lo que hace que enlazar
            * una partida general —«Donativos, Ofrendas y Cepillos»— no llene la
            * barra de golpe con todos los donativos de la historia. Quien marca
            * la casilla tiene que saberlo ANTES de guardar, no descubrirlo al
            * ver la barra rara.
            */}
          {partidas.length > 0 && (
            <p className="form-hint">
              Solo cuentan los apuntes con fecha desde el {fechaEs(fechaInicio)}
              {fechaFin ? ` hasta el ${fechaEs(fechaFin)}` : ' en adelante'}. Lo anterior se
              queda fuera, aunque sea de la misma partida.
            </p>
          )}
        </div>
        <div className="form-row form-row--check">
          <label htmlFor="campWeb">
            <input
              id="campWeb" type="checkbox" checked={enLaWeb}
              onChange={(e) => setEnLaWeb(e.target.checked)}
            />
            {' '}Enseñarla en la web pública, con su barra
          </label>
          <p className="form-hint">
            Sale el nombre, para qué es y cuánto lleva. Quién ha dado y cuánto NO sale nunca.
          </p>
        </div>
        <AvisoDeCampo texto={error} />
      </form>
    </Drawer>
  )
}

/**
 * APUNTAR UNA APORTACIÓN.
 *
 * Esto NO guarda nada en la campaña: escribe un apunte en Tesorería con la
 * marca de la campaña, y la barra lo cuenta de ahí. Un donativo apuntado aquí
 * está en el libro desde el primer segundo, y el tesorero se lo encuentra al
 * conciliar como cualquier otro ingreso.
 */
function FormularioAportacion({ campana, hermanos, falta, onApuntar, onCerrar }: {
  campana: Recaudacion
  /** Hermanos activos, para buscar al que aporta por nombre o número. */
  hermanos: PersonaAsignable[]
  /** Lo que le queda a la campaña para llegar a su objetivo (0 si ya llegó). */
  falta: number
  onApuntar: (datos: Parameters<typeof conApunteDeCobro>[1]) => void
  onCerrar: () => void
}) {
  const [importe, setImporte] = useState('')
  const [hermanoElegido, setHermanoElegido] = useState<PersonaAsignable | null>(null)
  const [deQuien, setDeQuien] = useState('')
  const [forma, setForma] = useState<string>(FORMAS[0])
  const [fecha, setFecha] = useState(hoyIso())
  const [error, setError] = useState<string | null>(null)

  // Quién aporta: el hermano buscado, o lo que se escriba si es alguien de fuera.
  const quien = hermanoElegido ? hermanoElegido.nombre : deQuien.trim()

  // Si con esta cifra la campaña se pasa de su objetivo, se avisa según se
  // escribe. Solo avisa: el dinero entra igual y lo que sobre queda para lo
  // siguiente. Rechazarlo sería dejar sin apuntar un donativo real.
  const cifraViva = Number(importe.replace(',', '.'))
  const sobra = loQueSobra(cifraViva, falta, campana.objetivo)

  function enviar(e: FormEvent) {
    e.preventDefault()
    const cifra = Number(importe.replace(',', '.'))
    if (!(Number.isFinite(cifra) && cifra > 0)) {
      setError('Pon cuánto ha entrado. Un donativo de cero no se apunta.')
      return
    }
    onApuntar({
      // Una marca por aportación: la campaña se identifica por el trozo de en
      // medio, así que se pueden apuntar veinte donativos sin que se pisen.
      origen: origenDeRecaudacion(campana.id, nuevoId()),
      concepto: quien
        ? `${campana.nombre} — ${quien}`
        : `${campana.nombre} — donativo`,
      categoria: CATEGORIA_CAMPANA,
      importe: cifra,
      fecha,
      metodo: forma,
    })
  }

  return (
    <Drawer open onClose={onCerrar} title={`Aportación a «${campana.nombre}»`}
        /*
          LAS ACCIONES, EN EL PIE DEL PANEL. Estaban al final del formulario,
          dentro de lo que se desliza: en el de la campaña hay nueve campos y
          el botón de guardar se iba de la pantalla en cuanto se empezaba a
          escribir. El pie no se mueve, que es su gracia, y además es donde ya
          están en «Nuevo evento» y en la ficha del artículo.

          El `form=` del botón es lo que permite que siga enviando el
          formulario desde fuera de él. Es HTML de siempre y es el mismo truco
          que usa `Eventos`.
        */
        footer={
          <>
            <button type="button" className="btn btn-outline" onClick={onCerrar}>Cancelar</button>
            <button type="submit" form="aportacion-form" className="btn btn-primary">Apuntar</button>
          </>
        }
      >
      <form id="aportacion-form" className="app-form" onSubmit={enviar}>
        <p className="form-hint">
          Esto se apunta en Tesorería como un ingreso más, con la marca de la campaña. La barra
          cuenta desde ahí: no hay dos sitios donde mirar.
        </p>
        <div className="form-grid-2">
          <div className="form-row">
            <label htmlFor="apImporte">Cuánto (€)</label>
            <input
              id="apImporte" type="number" min="0.01" step="0.01" inputMode="decimal"
              value={importe} onChange={(e) => setImporte(e.target.value)} required
            />
          </div>
          <div className="form-row">
            <label htmlFor="apFecha">Cuándo</label>
            <input id="apFecha" type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} />
          </div>
        </div>
        {sobra !== null && (
          <p className="form-hint" role="status">
            {falta > 0
              ? <>A la campaña le faltan {formatCurrency(falta)}: con esto se pasa en {formatCurrency(sobra)}.</>
              : <>La campaña ya llegó a su objetivo.</>}
            {' '}Se apunta igual; lo que sobre queda para otros proyectos.
          </p>
        )}
        <div className="form-row">
          <label htmlFor="apHermano">Hermano que aporta (opcional)</label>
          <HermanoPicker
            id="apHermano"
            hermanos={hermanos}
            placeholder="Busca por nombre o número"
            onSelect={setHermanoElegido}
          />
        </div>
        {!hermanoElegido && (
          <div className="form-row">
            <label htmlFor="apQuien">O alguien de fuera (opcional)</label>
            <input
              id="apQuien" value={deQuien} maxLength={120}
              onChange={(e) => setDeQuien(e.target.value)}
              placeholder="Un vecino, una empresa, una peña…"
            />
          </div>
        )}
        <p className="form-hint">
          {quien
            ? <>El apunte dirá «{campana.nombre} — {quien}».</>
            : <>Si no pones a nadie, el apunte dice solo «donativo».</>}
        </p>
        <div className="form-row">
          <label htmlFor="apForma">Cómo ha entrado</label>
          <select id="apForma" value={forma} onChange={(e) => setForma(e.target.value)}>
            {FORMAS.map((f) => <option key={f} value={f}>{f}</option>)}
          </select>
          <p className="form-hint">
            El efectivo va a Caja y lo demás al banco. Importa para conciliar: buscar en el
            extracto un pago que fue en mano es tiempo perdido.
          </p>
        </div>
        <AvisoDeCampo texto={error} />
      </form>
    </Drawer>
  )
}


/* ══════════════════════════════════════════════════════════════════════════ */
/*  PROYECTOS                                                                 */
/* ══════════════════════════════════════════════════════════════════════════ */

function PanelProyectos({ creando, setCreando }: PropsDePanel) {
  const [proyectos, setProyectos] = useProyectos()
  const [tareas, setTareas] = useTareasProyecto()
  const [campanas] = useRecaudaciones()
  const [movimientos] = useSupabaseTable<Movimiento>(
    'movimientos', CLAVES_DATOS.movimientos, MOVIMIENTOS_INICIALES,
    movimientoToRow, rowToMovimiento,
  )
  const [editando, setEditando] = useState<Proyecto | null>(null)

  const hoy = hoyIso()
  const ordenados = useMemo(() => ordenDeProyectos(proyectos, hoy), [proyectos, hoy])

  function guardar(p: Proyecto) {
    setProyectos((prev) => prev.some((x) => x.id === p.id)
      ? proyectos.map((x) => (x.id === p.id ? p : x))
      : [p, ...proyectos])
    setEditando(null)
    setCreando(false)
  }

  const avanceProyectos = useMemo(
    () => ordenados
      .map((p) => {
        const t = tareasDelProyecto(tareas, p.id)
        const v = comoVaElProyecto(t)
        return { etiqueta: p.nombre, nota: `${v.hechas} de ${v.total}`, valor: v.pct, total: v.total }
      })
      .filter((f) => f.total > 0)
      .map(({ etiqueta, nota, valor }) => ({ etiqueta, nota, valor })),
    [ordenados, tareas],
  )

  return (
    <>

      {ordenados.length === 0 && (
        <p className="objetivos__vacio">
          Todavía no hay ningún proyecto. Sirven para lo que dura meses: restaurar el manto,
          arreglar la casa de hermandad, sacar el libro del centenario. También para lo que
          todavía es solo una idea de un cabildo — así no se pierde.
        </p>
      )}

      {/*
        CUÁL VA MÁS RETRASADO.

        Un proyecto es trabajo de meses y suele haber varios a la vez. Las
        tarjetas los enseñan uno a uno; lo que no se ve en ninguna tarjeta es
        cuál se ha quedado atrás, que es la pregunta del cabildo.

        En TANTO POR CIENTO de tareas hechas, que es lo que miden los
        proyectos —no llevan dinero, llevan tareas—. Y en el orden en que ya
        están, que `ordenDeProyectos` pone delante lo que corre prisa:
        reordenarlos por avance movería de sitio lo urgente.

        Los que no tienen ni una tarea se quedan fuera: una barra al 0 % de
        cero tareas dice «va retrasado» y lo que pasa es que todavía no se ha
        escrito qué hay que hacer.
      */}
      {avanceProyectos.length > 1 && (
        <BarrasHorizontales
          titulo="Cómo va cada proyecto"
          color="var(--grafica-internet)"
          filas={avanceProyectos}
          formato={(n) => `${n} %`}
          /*
           * EL TECHO ES 100, NO EL MAYOR DE LA LISTA. Con dos proyectos al
           * 50 % los dos salían con la barra llena de punta a punta, y una
           * barra llena se lee como «terminado».
           */
          techoFijo={100}
          pie="Tareas hechas de las apuntadas en cada proyecto."
        />
      )}

      <div className="objetivos">
        {ordenados.map((p) => (
          <TarjetaProyecto
            key={p.id}
            proyecto={p}
            tareas={tareasDelProyecto(tareas, p.id)}
            campana={campanas.find((c) => c.id === p.recaudacionId) ?? null}
            movimientos={movimientos}
            hoy={hoy}
            onEditar={() => setEditando(p)}
            onCambiarTareas={setTareas}
            todasLasTareas={tareas}
          />
        ))}
      </div>

      {(creando || editando) && (
        <FormularioProyecto
          proyecto={editando}
          campanas={campanas}
          onGuardar={guardar}
          onCerrar={() => { setEditando(null); setCreando(false) }}
        />
      )}
    </>
  )
}

function TarjetaProyecto({ proyecto, tareas, campana, movimientos, hoy, onEditar, onCambiarTareas, todasLasTareas }: {
  proyecto: Proyecto
  tareas: TareaProyecto[]
  campana: Recaudacion | null
  movimientos: Movimiento[]
  hoy: string
  onEditar: () => void
  onCambiarTareas: (t: TareaProyecto[]) => void
  todasLasTareas: TareaProyecto[]
}) {
  const [nueva, setNueva] = useState('')
  const avance = comoVaElProyecto(tareas)
  const tarde = vaTarde(proyecto, hoy)

  function marcar(t: TareaProyecto) {
    onCambiarTareas(todasLasTareas.map((x) => (x.id === t.id ? { ...x, hecha: !x.hecha } : x)))
  }

  function anadir(e: FormEvent) {
    e.preventDefault()
    const titulo = nueva.trim()
    if (!titulo) return
    onCambiarTareas([...todasLasTareas, {
      id: nuevoId(),
      proyectoId: proyecto.id,
      titulo,
      hecha: false,
      creadaEn: new Date().toISOString(),
    }])
    setNueva('')
  }

  return (
    <article className={`panel proyecto ${tarde ? 'proyecto--tarde' : ''}`}>
      <header className="proyecto__cabecera">
        <div>
          <h2 className="proyecto__titulo">{proyecto.nombre}</h2>
          <p className="proyecto__meta">
            <span className={`pill pill--${proyecto.estado === 'hecho' ? 'ok' : proyecto.estado === 'parado' ? 'warn' : 'off'}`}>
              {proyecto.estado}
            </span>
            {proyecto.responsableNombre && <> · {proyecto.responsableNombre}</>}
            {proyecto.fechaObjetivo && (
              <> · {tarde ? 'tenía que estar el' : 'para el'} {fechaEs(proyecto.fechaObjetivo)}</>
            )}
          </p>
        </div>
        <button type="button" className="btn btn-outline btn-sm" onClick={onEditar}>Editar</button>
      </header>

      {proyecto.descripcion && <p className="proyecto__texto">{proyecto.descripcion}</p>}

      {proyecto.presupuesto > 0 && (
        <p className="proyecto__dinero">
          Presupuesto: <b>{formatCurrency(proyecto.presupuesto)}</b>
          {campana && (
            <> · lleva recogido <b>{formatCurrency(loRecaudado(movimientos, campana))}</b> en «{campana.nombre}»</>
          )}
        </p>
      )}

      {tareas.length > 0 && (
        <>
          <div
            className="proyecto__barra"
            role="progressbar"
            aria-valuenow={avance.pct} aria-valuemin={0} aria-valuemax={100}
            aria-label={`${proyecto.nombre}: ${avance.hechas} de ${avance.total} tareas`}
          >
            <span style={{ width: `${avance.pct}%` }} />
          </div>
          <p className="proyecto__avance">{avance.hechas} de {avance.total} hechas</p>
        </>
      )}

      <ul className="proyecto__tareas">
        {tareas.map((t) => (
          <li key={t.id} className={tareaVaTarde(t, hoy) ? 'is-tarde' : ''}>
            <label>
              <input type="checkbox" checked={t.hecha} onChange={() => marcar(t)} />
              {' '}
              <span className={t.hecha ? 'is-hecha' : ''}>{t.titulo}</span>
            </label>
            {t.fechaLimite && <small> · {fechaEs(t.fechaLimite)}</small>}
            {t.hermanoNombre && <small> · {t.hermanoNombre}</small>}
          </li>
        ))}
      </ul>

      <form className="proyecto__nueva" onSubmit={anadir}>
        <label className="sr-only" htmlFor={`tarea-${proyecto.id}`}>Nueva tarea</label>
        <input
          id={`tarea-${proyecto.id}`} value={nueva} maxLength={200}
          onChange={(e) => setNueva(e.target.value)}
          placeholder="Añadir una tarea…"
        />
        <button type="submit" className="btn btn-outline btn-sm" disabled={!nueva.trim()}>Añadir</button>
      </form>
    </article>
  )
}

function FormularioProyecto({ proyecto, campanas, onGuardar, onCerrar }: {
  proyecto: Proyecto | null
  campanas: Recaudacion[]
  onGuardar: (p: Proyecto) => void
  onCerrar: () => void
}) {
  const [hermanos] = useSupabaseTable<Hermano>(
    'hermanos', CLAVES_DATOS.hermanos, HERMANOS_INICIALES,
    hermanoToRow, rowToHermano, 'numero',
  )
  const [nombre, setNombre] = useState(proyecto?.nombre ?? '')
  const [descripcion, setDescripcion] = useState(proyecto?.descripcion ?? '')
  const [estado, setEstado] = useState(proyecto?.estado ?? 'idea')
  const [responsableId, setResponsableId] = useState(proyecto?.responsableId ?? '')
  const [fechaObjetivo, setFechaObjetivo] = useState(proyecto?.fechaObjetivo ?? '')
  const [presupuesto, setPresupuesto] = useState(String(proyecto?.presupuesto ?? ''))
  const [recaudacionId, setRecaudacionId] = useState(proyecto?.recaudacionId ?? '')
  const [error, setError] = useState<string | null>(null)

  function enviar(e: FormEvent) {
    e.preventDefault()
    if (!nombre.trim()) { setError('Ponle un nombre.'); return }
    const cifra = Number(presupuesto.replace(',', '.'))
    if (presupuesto.trim() !== '' && !(Number.isFinite(cifra) && cifra >= 0)) {
      setError('El presupuesto tiene que ser una cantidad en euros, o quedarse vacío.')
      return
    }
    // El nombre se guarda ADEMÁS del identificador: si ese hermano se da de
    // baja dentro de dos años, el proyecto no se queda sin responsable en el
    // papel. Ver `lib/db/proyectos.ts`.
    const elegido = hermanos.find((h) => h.id === responsableId)
    onGuardar({
      id: proyecto?.id ?? nuevoId(),
      nombre: nombre.trim(),
      descripcion: descripcion.trim(),
      estado,
      responsableId: responsableId || undefined,
      responsableNombre: elegido?.nombre ?? proyecto?.responsableNombre,
      fechaObjetivo: fechaObjetivo || undefined,
      presupuesto: presupuesto.trim() === '' ? 0 : cifra,
      recaudacionId: recaudacionId || undefined,
      creadoEn: proyecto?.creadoEn ?? new Date().toISOString(),
    })
  }

  return (
    <Drawer open onClose={onCerrar} title={proyecto ? 'Editar el proyecto' : 'Nuevo proyecto'}
        /*
          LAS ACCIONES, EN EL PIE DEL PANEL. Estaban al final del formulario,
          dentro de lo que se desliza: en el de la campaña hay nueve campos y
          el botón de guardar se iba de la pantalla en cuanto se empezaba a
          escribir. El pie no se mueve, que es su gracia, y además es donde ya
          están en «Nuevo evento» y en la ficha del artículo.

          El `form=` del botón es lo que permite que siga enviando el
          formulario desde fuera de él. Es HTML de siempre y es el mismo truco
          que usa `Eventos`.
        */
        footer={
          <>
            <button type="button" className="btn btn-outline" onClick={onCerrar}>Cancelar</button>
            <button type="submit" form="proyecto-form" className="btn btn-primary">Guardar</button>
          </>
        }
      >
      <form id="proyecto-form" className="app-form" onSubmit={enviar}>
        <div className="form-row">
          <label htmlFor="proNombre">Nombre</label>
          <input
            id="proNombre" value={nombre} maxLength={120}
            onChange={(e) => setNombre(e.target.value)}
            placeholder="Restaurar el manto de salida"
            required
          />
        </div>
        <div className="form-row">
          <label htmlFor="proDesc">En qué consiste</label>
          <textarea
            id="proDesc" rows={3} value={descripcion} maxLength={1000}
            onChange={(e) => setDescripcion(e.target.value)}
          />
        </div>
        <div className="form-grid-2">
          <div className="form-row">
            <label htmlFor="proEstado">Estado</label>
            <select id="proEstado" value={estado} onChange={(e) => setEstado(e.target.value as Proyecto['estado'])}>
              {ESTADOS_PROYECTO.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <p className="form-hint">
              «Idea» es para lo que se habló en un cabildo y no se ha empezado. Sin un sitio donde
              ponerlo se pierde entre un acta y la siguiente.
            </p>
          </div>
          <div className="form-row">
            <label htmlFor="proResp">Responsable</label>
            <select id="proResp" value={responsableId} onChange={(e) => setResponsableId(e.target.value)}>
              <option value="">Sin responsable</option>
              {hermanos.map((h) => <option key={h.id} value={h.id}>{h.nombre}</option>)}
            </select>
            <p className="form-hint">Lo que dura dos años y no es de nadie, se muere.</p>
          </div>
        </div>
        <div className="form-grid-2">
          <div className="form-row">
            <label htmlFor="proFecha">Para cuándo (opcional)</label>
            <input id="proFecha" type="date" value={fechaObjetivo} onChange={(e) => setFechaObjetivo(e.target.value)} />
            <p className="form-hint">Es un objetivo, no una cita. Puede quedarse vacío.</p>
          </div>
          <div className="form-row">
            <label htmlFor="proPresu">Presupuesto (€)</label>
            <input
              id="proPresu" type="number" min="0" step="0.01" inputMode="decimal"
              value={presupuesto} onChange={(e) => setPresupuesto(e.target.value)}
              placeholder="Déjalo vacío si aún no se ha cifrado"
            />
          </div>
        </div>
        <div className="form-row">
          <label htmlFor="proCampana">Campaña que lo paga</label>
          <select id="proCampana" value={recaudacionId} onChange={(e) => setRecaudacionId(e.target.value)}>
            <option value="">Ninguna</option>
            {campanas.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
          </select>
          <p className="form-hint">
            Enlazarla enseña aquí cuánto lleva recogido. Lo recaudado se cuenta desde Tesorería,
            no se copia: un dato, un sitio.
          </p>
        </div>
        <AvisoDeCampo texto={error} />
      </form>
    </Drawer>
  )
}

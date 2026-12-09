/**
 * INVENTARIO: el patrimonio de la hermandad, pieza por pieza.
 *
 * ----------------------------------------------------------------------------
 * PARA QUÉ SIRVE DE VERDAD: EL PARTE AL SEGURO
 * ----------------------------------------------------------------------------
 *
 * Un manto bordado son sesenta y cinco mil euros y un palio cuarenta y dos mil.
 * Esta pantalla es de donde sale la relación valorada que se le da a la
 * compañía de seguros, así que `valorAsegurado` (`null` = no está asegurado) es
 * el campo delicado de todo el módulo.
 *
 * Y de ahí la regla de este fichero: EL FORMULARIO NO SE PUEDE CALLAR. Había un
 * `if (!nombre || !categoria) return`: se pulsaba «Guardar pieza», no pasaba
 * nada, y no se decía por qué. Peor: un valor asegurado mal escrito —una coma
 * de más, una letra— se tiraba en silencio y la pieza se guardaba como si no
 * estuviera asegurada. Eso es peor que no guardarla, porque el día del parte al
 * seguro la pieza aparece a cero y nadie se enteró.
 *
 * ----------------------------------------------------------------------------
 * LOS OTROS DOS CAMPOS QUE IMPORTAN
 * ----------------------------------------------------------------------------
 *
 * · `prestadoA` — una pieza cedida a una exposición o a otra hermandad sigue
 *   siendo de la casa, pero no está en la casa. Es lo que se mira antes de la
 *   salida para no buscar un estandarte que está prestado.
 * · `estadoConservacion` — «Necesita restauración» es lo que se lleva al
 *   cabildo para pedir el presupuesto.
 *
 * Las CATEGORÍAS son un catálogo que edita la hermandad (`lib/catalogos.ts`),
 * no una lista cerrada: orfebrería, textil y túnicas son de todas, pero cada
 * hermandad tiene lo suyo, y una lista cerrada obligaría a meterlo en «Otro».
 */
import { IconoCaja, IconoPincel, IconoPrestamo, IconoAsegurado, IconoCaliz, IconoTextil, IconoCirio, IconoTunica, IconoMueble, IconoEtiqueta } from '../../components/Iconos'
import { llano } from '../../lib/buscar'
import { useMemo, useState, type FormEvent } from 'react'
import Drawer from '../../components/Drawer'
import { CLAVES_CATALOGOS, useLista } from '../../lib/catalogos'
import {
  CATEGORIAS_ENSER,
  ENSERES_INICIALES,
  type CategoriaEnser,
  type Enser,
  type EstadoConservacion,
} from '../../data/enseres'
import { sumaEuros, formatCurrency } from '../../lib/format'
import { CLAVES_DATOS } from '../../lib/persistencia'
import { nuevoId, useSupabaseTable } from '../../lib/supabaseSync'
import { enserToRow, rowToEnser } from '../../lib/db/enseres'
import { hayDatosDeEjemplo } from '../../lib/demo'
import { filaQueAbre } from '../../lib/foco'
import ImportarTabla from '../../components/ImportarTabla'
import AvisoDeCampo from '../../components/AvisoDeCampo'
import { useContextoDeImportacion } from '../../lib/contextoImportacion'
import { TABLA_ENSERES } from '../../lib/tablasImportables'

function hoy() {
  return new Date().toLocaleDateString('es-ES', { year: 'numeric' })
}

function estadoClass(estado: EstadoConservacion) {
  if (estado === 'Bueno') return 'pill--ok'
  if (estado === 'Regular') return 'pill--warn'
  return 'pill--err'
}

const ESTADOS_CONSERVACION: EstadoConservacion[] = ['Bueno', 'Regular', 'Necesita restauración']

/*
  EL DIBUJO DE CADA CATEGORÍA DE ENSER.
  ---------------------------------------------------------------------------
  Las categorías las edita cada hermandad —salen de un catálogo con estos
  valores de fábrica—, así que lo que no reconocemos lleva la etiqueta
  genérica y no un hueco: una fila con cinco dibujos y un vacío se lee como
  un fallo, no como «esta categoría es tuya».
*/
function iconoDeCategoria(c: string) {
  switch (c) {
    case 'Orfebrería': return <IconoCaliz />
    case 'Textil': return <IconoTextil />
    case 'Enser de culto': return <IconoCirio />
    case 'Túnica': return <IconoTunica />
    case 'Mobiliario': return <IconoMueble />
    case 'Otro': return <IconoCaja />
    default: return <IconoEtiqueta />
  }
}

export default function Inventario() {
  const [enseres, setEnseres] = useSupabaseTable<Enser>(
    'enseres',
    CLAVES_DATOS.enseres,
    ENSERES_INICIALES,
    enserToRow,
    rowToEnser,
  )
  const [query, setQuery] = useState('')
  const categorias = useLista(CLAVES_CATALOGOS.categoriasEnser, CATEGORIAS_ENSER)
  const [filter, setFilter] = useState<'Todos' | CategoriaEnser>('Todos')
  const [selected, setSelected] = useState<Enser | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  /*
   * EL FORMULARIO NO SE PUEDE CALLAR CUANDO ALGO ESTÁ MAL.
   *
   * Aquí había un `if (!nombre || !categoria) return`: se pulsaba «Guardar
   * pieza», no pasaba nada, y no se decía por qué. Y el valor asegurado mal
   * escrito —una coma de más, una letra— se tiraba en silencio y la pieza se
   * guardaba como si no estuviera asegurada. Eso es peor que no guardarla: el
   * día del parte al seguro, la pieza aparece a cero.
   */
  const [formError, setFormError] = useState<string | null>(null)
  const [justAddedId, setJustAddedId] = useState<string | null>(null)
  const [importarOpen, setImportarOpen] = useState(false)
  const ctxImportacion = useContextoDeImportacion()

  const [prestadoDraft, setPrestadoDraft] = useState('')

  function openDetail(e: Enser) {
    setSelected(e)
    setPrestadoDraft(e.prestadoA ?? '')
  }

  const filtered = useMemo(() => {
    return enseres
      .filter((e) => (filter === 'Todos' ? true : e.categoria === filter))
      .filter((e) => {
        const q = llano(query)
        if (!q) return true
        return (
          llano(e.nombre).includes(q) ||
          llano(e.ubicacion).includes(q) ||
          String(e.numero).includes(q)
        )
      })
      .sort((a, b) => a.numero - b.numero)
  }, [enseres, query, filter])

  const stats = useMemo(() => {
    const total = enseres.length
    const restaurar = enseres.filter((e) => e.estadoConservacion === 'Necesita restauración').length
    const prestados = enseres.filter((e) => e.prestadoA).length
    const valorAsegurado = sumaEuros(enseres.map((e) => e.valorAsegurado))
    return { total, restaurar, prestados, valorAsegurado }
  }, [enseres])

  function guardarPrestamo() {
    if (!selected) return
    const valor = prestadoDraft.trim() || null
    setEnseres((prev) => prev.map((e) => (e.id === selected.id ? { ...e, prestadoA: valor } : e)))
    setSelected((prev) => (prev ? { ...prev, prestadoA: valor } : prev))
  }

  function actualizarConservacion(estado: EstadoConservacion) {
    if (!selected) return
    setEnseres((prev) => prev.map((e) => (e.id === selected.id ? { ...e, estadoConservacion: estado } : e)))
    setSelected((prev) => (prev ? { ...prev, estadoConservacion: estado } : prev))
  }

  function handleCreate(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const data = new FormData(form)
    const nombre = String(data.get('nombre') ?? '').trim()
    const categoria = String(data.get('categoria') ?? '') as CategoriaEnser
    const ubicacion = String(data.get('ubicacion') ?? '').trim()
    const estadoConservacion = String(data.get('estadoConservacion') ?? 'Bueno') as EstadoConservacion
    const valorRaw = String(data.get('valorAsegurado') ?? '').trim()
    const valorAsegurado = valorRaw ? Number(valorRaw.replace(',', '.')) : null
    const notas = String(data.get('notas') ?? '').trim()
    setFormError(null)
    if (!nombre) { setFormError('Ponle un nombre a la pieza: es por lo que se busca.'); return }
    if (!categoria) { setFormError('Elige una categoría.'); return }
    // Escrito pero ilegible: se dice, no se descarta. Vacío sí vale — hay
    // piezas sin asegurar, y es un caso normal.
    if (valorRaw && !(Number.isFinite(valorAsegurado) && (valorAsegurado ?? 0) >= 0)) {
      setFormError('El valor asegurado tiene que ser una cantidad en euros, o quedarse vacío.')
      return
    }

    const nuevo: Enser = {
      id: nuevoId(),
      // Se numera DENTRO del setEnseres de abajo, con la lista más reciente.
      // Calcularlo aquí usaba la copia del render: dos personas dando de alta a
      // la vez —o una sola con la tabla aún cargando— sacaban el mismo número
      // de inventario para dos enseres distintos. Y el número de inventario es
      // lo que se pega en la etiqueta del enser.
      numero: 0,
      nombre,
      categoria,
      ubicacion: ubicacion || 'Sin ubicar',
      estadoConservacion,
      valorAsegurado: valorRaw ? valorAsegurado : null,
      prestadoA: null,
      fechaAlta: hoy(),
      notas,
    }
    setEnseres((prev) => [{ ...nuevo, numero: Math.max(0, ...prev.map((x) => x.numero)) + 1 }, ...prev])
    setJustAddedId(nuevo.id)
    setFormOpen(false)
    setFormError(null)
    setFilter('Todos')
    setQuery('')
    form.reset()
    setTimeout(() => setJustAddedId(null), 3000)
  }

  return (
    <div className="dash">
      <div className="dash-head dash-head--row">
        <div className="dash-head__titulo">
          <span className="dash-head__ic dash-head__ic--redondo" aria-hidden="true"><IconoCaja /></span>
          <div>
          <p className="eyebrow">Inventario</p>
          <h1>Enseres y patrimonio</h1>
          <p className="dash-head__lead">
            {stats.total} piezas registradas{hayDatosDeEjemplo() ? ' · datos de ejemplo mientras conectamos la base de datos' : ''}
          </p>
        </div>
        </div>
        <div className="dash-head__actions">
          {/* Traer el inventario vive junto a «nueva pieza»: es la misma idea
              —meter piezas— pero de golpe, y es lo primero que hace una
              hermandad que ya tenía el inventario en un Excel. */}
          <button className="btn btn-outline" onClick={() => setImportarOpen(true)}>
            Traer vuestro inventario (Excel o CSV)
          </button>
          <button className="btn btn-primary" onClick={() => setFormOpen(true)}>
            + Nueva pieza
          </button>
        </div>
      </div>

      <section className="stat-grid stat-grid--fichas">
        <div className="stat-tile">
          <span className="stat-tile__icono stat-tile__icono--neutral" aria-hidden="true"><IconoCaja /></span>
          <span className="stat-tile__texto">  <span className="stat-tile__label">Piezas registradas</span>
            <span className="stat-tile__value">{stats.total}</span>
            <span className="stat-tile__trend stat-tile__trend--neutral">Inventario completo</span>
          </span>
        </div>
        <div className="stat-tile">
          <span className="stat-tile__icono stat-tile__icono--warn" aria-hidden="true"><IconoPincel /></span>
          <span className="stat-tile__texto">  <span className="stat-tile__label">Necesitan restauración</span>
            <span className="stat-tile__value">{stats.restaurar}</span>
            <span className={`stat-tile__trend stat-tile__trend--${stats.restaurar > 0 ? 'warn' : 'ok'}`}>
              {stats.restaurar > 0 ? 'Revisar' : 'Todo en orden'}
            </span>
          </span>
        </div>
        <div className="stat-tile">
          <span className="stat-tile__icono stat-tile__icono--neutral" aria-hidden="true"><IconoPrestamo /></span>
          <span className="stat-tile__texto">  <span className="stat-tile__label">En préstamo</span>
            <span className="stat-tile__value">{stats.prestados}</span>
            <span className="stat-tile__trend stat-tile__trend--neutral">Fuera de la casa hermandad</span>
          </span>
        </div>
        <div className="stat-tile">
          <span className="stat-tile__icono stat-tile__icono--ok" aria-hidden="true"><IconoAsegurado /></span>
          <span className="stat-tile__texto">  <span className="stat-tile__label">Valor asegurado</span>
            <span className="stat-tile__value">{formatCurrency(stats.valorAsegurado)}</span>
            <span className="stat-tile__trend stat-tile__trend--neutral">Suma de pólizas</span>
          </span>
        </div>
      </section>

      <div className="toolbar">
        <input
          className="search-box"
          placeholder="Buscar por nombre, ubicación o nº"
          aria-label="Buscar enseres por nombre, ubicación o número"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <div className="filters">
          {['Todos', ...categorias].map((f) => (
            <button
              key={f}
              className={`chip${filter === f ? ' chip--active' : ''}`}
              onClick={() => setFilter(f)}
              type="button"
              aria-pressed={filter === f}
            >
              {f === 'Todos' ? null : iconoDeCategoria(f)}
              {f}
            </button>
          ))}
        </div>
      </div>


      <div className="tabla-ficha">
        <div className="tabla-ficha__cabeza">
          <h2 className="tabla-ficha__titulo">Piezas <span className="tabla-ficha__cuenta">{filtered.length}</span></h2>
        </div>
      <div className="table-card">
          <table>
            <thead>
              <tr>
                <th className="col-opcional">Nº</th>
                <th>Pieza</th>
                <th className="col-opcional">Ubicación</th>
                <th>Conservación</th>
                <th className="col-opcional">Valor asegurado</th>
                <th className="col-opcional"></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((e) => (
                <tr
                  key={e.id}
                  className={e.id === justAddedId ? 'row--flash' : undefined}
                  {...filaQueAbre(() => openDetail(e))}
                >
                  <td className="num col-opcional">{e.numero}</td>
                  <td>
                    <span className="row-person__name">{e.nombre}</span>
                    <br />
                    <span className="table-subtle">
                      {e.categoria}
                      {e.prestadoA && ' · en préstamo'}
                    </span>
                    {/* En el móvil se oculta la columna de ubicación. */}
                    <span className="row-person__sub solo-movil">
                      {e.ubicacion} · {e.valorAsegurado != null ? formatCurrency(e.valorAsegurado) : 'sin asegurar'}
                    </span>
                  </td>
                  <td className="col-opcional">{e.ubicacion}</td>
                  <td>
                    <span className={`pill pill--llano ${estadoClass(e.estadoConservacion)}`}>{e.estadoConservacion}</span>
                  </td>
                  <td className="num col-opcional">{e.valorAsegurado != null ? formatCurrency(e.valorAsegurado) : <span className="table-muted">Sin asegurar</span>}</td>
                  <td className="col-opcional">
                    <button
                      className="icon-btn"
                      title="Ver ficha"
                      onClick={(ev) => {
                        ev.stopPropagation()
                        openDetail(e)
                      }}
                    >
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7Z" /><circle cx="12" cy="12" r="3" /></svg>
                    </button>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="table-empty">
                    No hay piezas que coincidan con la búsqueda.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="tabla-ficha__pie">
          <span className="tabla-ficha__cuantos">{filtered.length} pieza{filtered.length === 1 ? '' : 's'} con los filtros puestos</span>
        </div>
      </div>

      {/* Ficha de la pieza */}
      <Drawer
        open={!!selected}
        onClose={() => setSelected(null)}
        title={selected?.nombre ?? ''}
        subtitle={selected ? `Pieza nº ${selected.numero}` : undefined}
      >
        {selected && (
          <div className="ficha">
            <div className="ficha__row">
              <span className={`pill ${estadoClass(selected.estadoConservacion)}`}>{selected.estadoConservacion}</span>
              {selected.prestadoA && <span className="pill pill--warn">En préstamo</span>}
            </div>

            <dl className="ficha__list">
              <div><dt>Categoría</dt><dd>{selected.categoria}</dd></div>
              <div><dt>Ubicación</dt><dd>{selected.ubicacion}</dd></div>
              <div><dt>Dado de alta</dt><dd>{selected.fechaAlta}</dd></div>
              <div><dt>Valor asegurado</dt><dd>{selected.valorAsegurado != null ? formatCurrency(selected.valorAsegurado) : 'Sin asegurar'}</dd></div>
              {selected.notas && <div><dt>Notas</dt><dd>{selected.notas}</dd></div>}
            </dl>

            <div className="assign-box">
              <label htmlFor="conservacionSelect">Estado de conservación</label>
              <div className="assign-box__row">
                <select
                  id="conservacionSelect"
                  value={selected.estadoConservacion}
                  onChange={(e) => actualizarConservacion(e.target.value as EstadoConservacion)}
                >
                  {ESTADOS_CONSERVACION.map((estado) => (
                    <option key={estado} value={estado}>
                      {estado}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="assign-box">
              <label htmlFor="prestadoInput">Préstamo o cesión</label>
              <div className="assign-box__row">
                <input
                  id="prestadoInput"
                  type="text"
                  placeholder="Ej. Museo de Bellas Artes (exposición)"
                  value={prestadoDraft}
                  onChange={(e) => setPrestadoDraft(e.target.value)}
                />
                <button type="button" className="btn btn-primary btn-sm" onClick={guardarPrestamo}>
                  Guardar
                </button>
              </div>
              <p className="form-hint">
                {selected.prestadoA
                  ? 'Deja el campo vacío y guarda para registrar la devolución.'
                  : 'Sin préstamo activo: la pieza está en la casa hermandad.'}
              </p>
            </div>
          </div>
        )}
      </Drawer>

      {/* Nueva pieza */}
      <Drawer
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title="Nueva pieza"
        subtitle="Alta en el inventario"
        footer={
          <>
            <button className="btn btn-ghost" onClick={() => setFormOpen(false)}>
              Cancelar
            </button>
            <button className="btn btn-primary" form="enser-form" type="submit">
              Guardar pieza
            </button>
          </>
        }
      >
        <form id="enser-form" className="app-form" onSubmit={handleCreate}>
          <AvisoDeCampo texto={formError} />
          <div className="form-row">
            <label htmlFor="nombre">Nombre de la pieza</label>
            <input id="nombre" name="nombre" type="text" placeholder="Ej. Ciriales de plata" />
          </div>
          <div className="form-grid-2">
            <div className="form-row">
              <label htmlFor="categoria">Categoría</label>
              <select id="categoria" name="categoria" defaultValue={categorias[0]}>
                {categorias.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-row">
              <label htmlFor="estadoConservacion">Conservación</label>
              <select id="estadoConservacion" name="estadoConservacion" defaultValue="Bueno">
                {ESTADOS_CONSERVACION.map((estado) => (
                  <option key={estado} value={estado}>
                    {estado}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="form-row">
            <label htmlFor="ubicacion">Ubicación</label>
            <input id="ubicacion" name="ubicacion" type="text" placeholder="Ej. Casa hermandad — Almacén" />
          </div>
          <div className="form-row">
            <label htmlFor="valorAsegurado">Valor asegurado (€, opcional)</label>
            <input id="valorAsegurado" name="valorAsegurado" type="number" min="0" step="0.01" placeholder="Déjalo en blanco si no está asegurada" />
          </div>
          <div className="form-row">
            <label htmlFor="notas">Notas</label>
            <textarea id="notas" name="notas" rows={3} placeholder="Estado, procedencia, restauraciones…" />
          </div>
        </form>
      </Drawer>

      <ImportarTabla
        abierto={importarOpen}
        onCerrar={() => setImportarOpen(false)}
        tabla={TABLA_ENSERES}
        existentes={enseres}
        ctx={ctxImportacion}
        onImportar={(lista) => setEnseres(lista)}
      />
    </div>
  )
}

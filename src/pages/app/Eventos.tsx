/**
 * EVENTOS Y TAREAS: la agenda de la hermandad y el reparto del trabajo.
 *
 * ----------------------------------------------------------------------------
 * SON DOS COSAS EN UNA PANTALLA, Y VAN JUNTAS A PROPÓSITO
 * ----------------------------------------------------------------------------
 *
 *   · LOS EVENTOS — cultos, cabildos, la salida. Van en un calendario mensual.
 *   · LAS TAREAS DE CADA EVENTO — montar el altar, pedir las flores, avisar a
 *     la banda. Cuelgan del evento porque es ahí donde tienen sentido: «pedir
 *     las flores» sin saber para qué culto no es una tarea, es una nota.
 *
 * ----------------------------------------------------------------------------
 * A QUIÉN SE LE PUEDE ASIGNAR UNA TAREA: TRES LISTAS, Y EN ESE ORDEN
 * ----------------------------------------------------------------------------
 *
 * Primero los CARGOS y los GRUPOS (`rolesAsignables`), después el PERSONAL con
 * acceso al panel (`personalAsignable`) y por último los HERMANOS del censo
 * (`hermanosAsignables`). El orden es el que es porque muchas tareas son «de
 * secretaría» o «de los costaleros», y para eso buscar un nombre concreto
 * sobra — y además una tarea asignada a un cargo sobrevive al cambio de junta.
 *
 * Ojo al leer `nombreDeTrabajador`: un asignado puede estar en cualquiera de
 * las tres listas, y el personal NO tiene número de hermano.
 *
 * ----------------------------------------------------------------------------
 * DOS COSAS QUE HAN ROTO ESTA PANTALLA
 * ----------------------------------------------------------------------------
 *
 * · `conDefectosEvento` SE APLICA AL LEER, no al pintar. `e.tareas` se recorre
 *   en cinco sitios de este fichero, y basta que uno reciba un evento sin la
 *   lista para que se caiga la pantalla entera. Al leer es un sitio; al pintar
 *   son cinco y el sexto que alguien añada.
 * · LA REPETICIÓN. Un quinario se repite cinco días y un cabildo es anual: la
 *   repetición se guarda en el evento (`repeticion`) y las ocurrencias se
 *   calculan, no se duplican filas. Ver `supabase/eventos-repeticion.sql` — se
 *   escribió porque un culto que se repetía dejaba de repetirse al guardar.
 *
 * Y los cultos de esta agenda son los que salen en la web pública: ver
 * `lib/cultosDelCalendario.ts`.
 */
import { IconoCalendario, IconoTarea, IconoAltaNueva, IconoLugar } from '../../components/Iconos'
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import CalendarioMes from '../../components/CalendarioMes'
import Drawer from '../../components/Drawer'
import HermanoPicker from '../../components/HermanoPicker'
import { esRol, hermanosAsignables, personalAsignable, rolesAsignables, type PersonaAsignable } from '../../lib/asignables'
import { useEtiquetas } from '../../lib/etiquetas'
import { CARGOS } from '../../data/documentos'
import { getPersonal } from '../../lib/personal'
import { useAuth } from '../../context/AuthContext'
import {
  EVENTOS_INICIALES,
  REPETICIONES,
  conDefectosEvento,
  SIN_REPETICION,
  TIPOS_EVENTO,
  textoRepeticion,
  type Aparicion,
  type Evento,
  type Repeticion,
  type TareaEvento,
  type TipoEvento,
} from '../../data/eventos'
import { HERMANOS_INICIALES } from '../../data/hermanos'
import { CLAVES_DATOS, leerDatos } from '../../lib/persistencia'
import { nuevoId, useSupabaseTable } from '../../lib/supabaseSync'
import { eventoToRow, rowToEvento } from '../../lib/db/eventos'
import { claseTipo, fechaLarga, iso } from '../../lib/calendario'
import { ofrecerDeshacer, reinsertar } from '../../lib/deshacer'
import { agregarAvisoHermano } from '../../lib/avisosHermano'
import CampoImagen from '../../components/CampoImagen'

export default function Eventos() {
  const [eventosGuardados, setEventos] = useSupabaseTable<Evento>(
    'eventos',
    CLAVES_DATOS.eventos,
    EVENTOS_INICIALES,
    eventoToRow,
    rowToEvento,
  )
  /*
   * Se completan al leerlos, no al pintar cada sitio: `e.tareas` se recorre en
   * cinco lugares de esta pantalla y basta que uno llegue sin la lista para
   * que se caiga entera. El por qué de que pueda faltar está en
   * `conDefectosEvento`.
   */
  const eventos = useMemo(() => eventosGuardados.map(conDefectosEvento), [eventosGuardados])
  const { user } = useAuth()
  const hermanos = useMemo(() => leerDatos(CLAVES_DATOS.hermanos, HERMANOS_INICIALES), [])
  const hermanosActivos = useMemo(() => hermanos.filter((h) => h.estado !== 'Baja'), [hermanos])
  const hermanoDe = useMemo(() => {
    const map = new Map(hermanos.map((h) => [h.id, h]))
    return (id: string | null) => (id ? map.get(id) : undefined)
  }, [hermanos])
  // Una tarea puede recaer en un hermano del censo o en alguien del personal
  // con acceso al panel (secretaría, tesorería…), que no tiene número.
  const personal = useMemo(() => getPersonal(), [])
  const [etiquetas] = useEtiquetas()
  // Primero los cargos y los grupos: muchas tareas son «de secretaría» o «de
  // los costaleros», y buscar un nombre concreto para eso sobra.
  const asignables = useMemo(
    () => [
      ...rolesAsignables(CARGOS, etiquetas),
      ...personalAsignable(personal),
      ...hermanosAsignables(hermanosActivos),
    ],
    [personal, hermanosActivos, etiquetas],
  )
  /** Cómo se llama el asignado de una tarea, esté donde esté. */
  const nombreDeTrabajador = useCallback(
    (t: TareaEvento) =>
      hermanoDe(t.trabajadorId)?.nombre
      ?? personal.find((m) => m.id === t.trabajadorId)?.nombre
      ?? t.trabajadorNombre,
    [hermanoDe, personal],
  )

  const ahora = new Date()
  const [seleccionado, setSeleccionado] = useState<Evento | null>(null)
  /** Día abierto en el calendario, cuando tiene más de un evento. */
  const [diaAbierto, setDiaAbierto] = useState<{ fecha: string; lista: Aparicion[] } | null>(null)
  /** Mes al que salta el calendario tras crear un evento. */
  const [saltarA, setSaltarA] = useState<string | undefined>(undefined)
  const [formOpen, setFormOpen] = useState(false)
  // La paleta de comandos (Ctrl+K) manda aquí con ?nuevo=1 para crear un
  // evento sin tener que buscar el botón.
  const [params, setParams] = useSearchParams()
  useEffect(() => {
    if (params.get('nuevo') === null) return
    setFormOpen(true)
    setParams({}, { replace: true })
  }, [params, setParams])
  const [nuevaTarea, setNuevaTarea] = useState('')
  const [repNueva, setRepNueva] = useState<Repeticion>(SIN_REPETICION)
  /* El cartel del acto que se está dando de alta. No va por `FormData` porque
     se sube antes del `submit`: el fichero pasa por el almacén y lo que queda
     es su dirección. */
  const [imagenNueva, setImagenNueva] = useState<string | undefined>(undefined)

  const hoyIso = iso(ahora.getFullYear(), ahora.getMonth(), ahora.getDate())

  const proximos = useMemo(
    () =>
      [...eventos]
        .filter((e) => e.fecha >= hoyIso)
        .sort((a, b) => (a.fecha === b.fecha ? (a.hora ?? '').localeCompare(b.hora ?? '') : a.fecha.localeCompare(b.fecha)))
        .slice(0, 8),
    [eventos, hoyIso],
  )

  const stats = useMemo(() => {
    const proximosN = eventos.filter((e) => e.fecha >= hoyIso).length
    const tareas = eventos.flatMap((e) => e.tareas)
    const pendientes = tareas.filter((t) => !t.hecha).length
    const sinAsignar = tareas.filter((t) => !t.hecha && !t.trabajadorId).length
    return { proximosN, pendientes, sinAsignar }
  }, [eventos, hoyIso])

  /**
   * Las tareas de quien está usando la aplicación. Se busca por su cuenta de
   * personal y, si además es hermano, por su correo en el censo: el mismo
   * secretario puede tener tareas asignadas de las dos formas.
   */
  const misTareas = useMemo(() => {
    const personalId = String(user?.user_metadata?.personalId ?? '')
    const correo = (user?.email ?? '').trim().toLowerCase()
    const yoHermano = correo ? hermanos.find((h) => h.email.trim().toLowerCase() === correo) : undefined
    // También lo que le toca por su CARGO o por sus grupos: una tarea «de
    // secretaría» es de quien sea secretario, sin poner su nombre.
    const miCargo = personal.find((m) => m.id === personalId)?.cargo
    const misEtiquetas = yoHermano?.etiquetas ?? []
    const mios = new Set([
      personalId,
      yoHermano?.id,
      miCargo && `rol:cargo:${miCargo}`,
      ...misEtiquetas.map((e) => `rol:etiqueta:${e}`),
    ].filter(Boolean) as string[])
    if (mios.size === 0) return []
    return [...eventos]
      .sort((a, b) => a.fecha.localeCompare(b.fecha))
      .flatMap((e) => e.tareas.filter((t) => !t.hecha && t.trabajadorId && mios.has(t.trabajadorId)).map((t) => ({ evento: e, tarea: t })))
  }, [eventos, hermanos, personal, user])
  const nombreUsuario = String(user?.user_metadata?.nombre ?? '').split(' ')[0] || 'compañero'

  /** Tareas pendientes agrupadas por trabajador (los sin asignar, al final). */
  const tareasPorTrabajador = useMemo(() => {
    const grupos = new Map<string, { id: string; nombre: string; tareas: { evento: Evento; tarea: TareaEvento }[] }>()
    const sinAsignar: { evento: Evento; tarea: TareaEvento }[] = []
    // (el tipo explícito de arriba hace falta: sin él TS lo infiere como never[])
    const ordenados = [...eventos].sort((a, b) => a.fecha.localeCompare(b.fecha))
    ordenados.forEach((e) => {
      e.tareas.forEach((t) => {
        if (t.hecha) return
        if (!t.trabajadorId) {
          sinAsignar.push({ evento: e, tarea: t })
          return
        }
        const nombre = nombreDeTrabajador(t) ?? 'Trabajador'
        const g = grupos.get(t.trabajadorId) ?? { id: t.trabajadorId, nombre, tareas: [] }
        g.tareas.push({ evento: e, tarea: t })
        grupos.set(t.trabajadorId, g)
      })
    })
    return { grupos: [...grupos.values()].sort((a, b) => b.tareas.length - a.tareas.length), sinAsignar }
  }, [eventos, nombreDeTrabajador])

  function aplicarEvento(id: string, cambios: Partial<Evento>) {
    setEventos((prev) => prev.map((e) => (e.id === id ? { ...e, ...cambios } : e)))
    setSeleccionado((prev) => (prev && prev.id === id ? { ...prev, ...cambios } : prev))
  }

  function toggleTarea(eventoId: string, tareaId: string) {
    const evento = eventos.find((e) => e.id === eventoId)
    if (!evento) return
    aplicarEvento(eventoId, {
      tareas: evento.tareas.map((t) => (t.id === tareaId ? { ...t, hecha: !t.hecha } : t)),
    })
  }

  function asignarTarea(eventoId: string, tareaId: string, trabajador: PersonaAsignable | null) {
    const evento = eventos.find((e) => e.id === eventoId)
    if (!evento) return
    const tareaAntes = evento.tareas.find((t) => t.id === tareaId)

    /*
     * Y SE LE AVISA. Esto no estaba y llegó reportado como «asigno tarea a
     * hermano y no llega notificación a hermano».
     *
     * La tarea se guardaba con su nombre al lado y ahí se quedaba: la única
     * forma de enterarse era que alguien se lo dijera por WhatsApp, o entrar en
     * el panel a mirar — y quien no gestiona no entra al panel. O sea que el
     * reparto de tareas de un culto no llegaba a la persona que lo tenía que
     * hacer, que es todo lo que hace esta pantalla.
     *
     * Solo a los HERMANOS: el personal de la junta y los roles no tienen área
     * de hermano donde recibirlo. Y solo cuando cambia de persona, para que
     * corregir el título de una tarea no vuelva a avisar a quien ya lo sabía.
     */
    const esHermano = trabajador
      && !esRol(trabajador.id)
      && !personal.some((m) => m.id === trabajador.id)
    if (esHermano && trabajador && trabajador.id !== tareaAntes?.trabajadorId) {
      const cuando = evento.fecha ? ` (${fechaLarga(evento.fecha)})` : ''
      agregarAvisoHermano(
        trabajador.id,
        `Te han encargado «${tareaAntes?.titulo ?? 'una tarea'}» para ${evento.titulo}${cuando}.`,
        'encargo',
        'Tienes una tarea',
      )
    }

    aplicarEvento(eventoId, {
      tareas: evento.tareas.map((t) =>
        t.id === tareaId
          ? {
              ...t,
              trabajadorId: trabajador?.id ?? null,
              trabajadorNombre: trabajador?.nombre,
              // Se guarda el nombre y el tipo porque el asignado puede no estar
              // en el censo: el secretario o el tesorero entran con su cuenta
              // del panel y no tienen número de hermano.
              trabajadorTipo: !trabajador
                ? undefined
                : esRol(trabajador.id) ? 'rol'
                  : personal.some((m) => m.id === trabajador.id) ? 'personal' : 'hermano',
            }
          : t,
      ),
    })
  }

  /** Abre la ficha de un evento dejando limpio el campo de tarea nueva. */
  function abrirEvento(e: Evento | null) {
    setSeleccionado(e)
    // Si no, lo escrito y no añadido en un evento aparecía en el siguiente y se
    // creaba la tarea donde no era.
    setNuevaTarea('')
  }

  function anadirTarea(eventoId: string) {
    const titulo = nuevaTarea.trim()
    if (!titulo) return
    const evento = eventos.find((e) => e.id === eventoId)
    if (!evento) return
    const tarea: TareaEvento = { id: nuevoId(), titulo, hecha: false, trabajadorId: null }
    aplicarEvento(eventoId, { tareas: [...evento.tareas, tarea] })
    setNuevaTarea('')
  }

  function borrarTarea(eventoId: string, tareaId: string) {
    const evento = eventos.find((e) => e.id === eventoId)
    if (!evento) return
    const posicion = evento.tareas.findIndex((t) => t.id === tareaId)
    const tarea = evento.tareas[posicion]
    aplicarEvento(eventoId, { tareas: evento.tareas.filter((t) => t.id !== tareaId) })
    // Sin confirmación a propósito: preguntar por cada tarea de una lista de
    // veinte cansa hasta que se pulsa «sí» sin leer. Lo que hace falta no es
    // un obstáculo delante, es poder volver atrás después.
    if (tarea) {
      ofrecerDeshacer(`Tarea «${tarea.titulo}» eliminada`, () => {
        const ahora = eventos.find((e) => e.id === eventoId)
        if (!ahora) return
        aplicarEvento(eventoId, { tareas: reinsertar(ahora.tareas, tarea, posicion) })
      })
    }
  }

  function borrarEvento(id: string) {
    if (!window.confirm('¿Borrar este evento y sus tareas?')) return
    const posicion = eventos.findIndex((e) => e.id === id)
    const evento = eventos[posicion]
    setEventos((prev) => prev.filter((e) => e.id !== id))
    setSeleccionado(null)
    // Un evento se lleva por delante sus tareas y a quién estaba asignada cada
    // una. La confirmación de arriba avisa; esto es lo que lo arregla cuando
    // aun así se ha pulsado.
    if (evento) {
      ofrecerDeshacer(`Evento «${evento.titulo}» eliminado`, () => {
        setEventos((prev) => reinsertar(prev, evento, posicion))
      })
    }
  }

  function handleCreate(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    const titulo = String(data.get('titulo') ?? '').trim()
    const tipo = String(data.get('tipo') ?? 'Otro') as TipoEvento
    const fecha = String(data.get('fecha') ?? '')
    const hora = String(data.get('hora') ?? '')
    const lugar = String(data.get('lugar') ?? '').trim()
    const descripcion = String(data.get('descripcion') ?? '').trim()
    if (!titulo || !fecha) return
    const nuevo: Evento = {
      repeticion: repNueva.tipo === 'no' ? undefined : repNueva,
      id: nuevoId(),
      titulo,
      tipo,
      fecha,
      hora: hora || undefined,
      lugar: lugar || undefined,
      descripcion: descripcion || undefined,
      imagen: imagenNueva,
      tareas: [],
    }
    setEventos((prev) => [...prev, nuevo])
    // El alta se vacía: si no, el cartel del acto anterior saldría puesto en el
    // siguiente y se publicaría el cartel equivocado sin que nada lo diga.
    setImagenNueva(undefined)
    setFormOpen(false)
    // Abrimos el mes del evento recién creado y su ficha, para seguir con las tareas.
    setSaltarA(fecha)
    abrirEvento(nuevo)
  }

  return (
    <div className="dash">
      <div className="dash-head dash-head--row">
        <div className="dash-head__titulo">
          <span className="dash-head__ic" aria-hidden="true"><IconoCalendario /></span>
          <div>
          <p className="eyebrow">Eventos</p>
          <h1>Eventos y tareas</h1>
          <p className="dash-head__lead">
            Agenda de cultos, cabildos y salidas, con las tareas repartidas entre los que echan una
            mano. La asistencia del día de salida se gestiona en{' '}
            <Link to="/app/cortejo" className="dash-head__link">Cortejo</Link>.
          </p>
        </div>
        </div>
        <div className="dash-head__actions">
          <button className="btn btn-primary" onClick={() => setFormOpen(true)}>
            + Nuevo evento
          </button>
        </div>
      </div>

      <section className="stat-grid stat-grid--fichas stat-grid--3">
        <div className="stat-tile">
          <span className="stat-tile__icono stat-tile__icono--neutral" aria-hidden="true"><IconoCalendario /></span>
          <span className="stat-tile__texto">
            <span className="stat-tile__label">Próximos eventos</span>
            <span className="stat-tile__value">{stats.proximosN}</span>
            <span className="stat-tile__trend stat-tile__trend--neutral">En agenda</span>
          </span>
        </div>
        <div className="stat-tile">
          <span className="stat-tile__icono stat-tile__icono--warn" aria-hidden="true"><IconoTarea /></span>
          <span className="stat-tile__texto">
            <span className="stat-tile__label">Tareas pendientes</span>
            <span className="stat-tile__value">{stats.pendientes}</span>
            <span className={`stat-tile__trend ${stats.pendientes > 0 ? 'stat-tile__trend--warn' : 'stat-tile__trend--ok'}`}>
              {stats.pendientes > 0 ? 'Por hacer' : 'Todo al día'}
            </span>
          </span>
        </div>
        <div className="stat-tile">
          <span className="stat-tile__icono stat-tile__icono--neutral" aria-hidden="true"><IconoAltaNueva /></span>
          <span className="stat-tile__texto">
            <span className="stat-tile__label">Sin asignar</span>
            <span className="stat-tile__value">{stats.sinAsignar}</span>
            <span className={`stat-tile__trend ${stats.sinAsignar > 0 ? 'stat-tile__trend--warn' : 'stat-tile__trend--ok'}`}>
              {stats.sinAsignar > 0 ? 'Buscan voluntario' : 'Todas repartidas'}
            </span>
          </span>
        </div>
      </section>

      <div className="eventos-layout">
        {/*
          DOS COLUMNAS DE VERDAD, cada una con lo suyo dentro.
          ---------------------------------------------------------------
          Antes los tres paneles eran hijos sueltos de la rejilla y se
          colocaban solos. Eso traía dos problemas:

          · «Próximos eventos» colgaba DEBAJO de la rejilla entera, y la
            rejilla es tan alta como su columna más alta —la de tareas
            pendientes, que con quince tareas mide el triple que el
            calendario—. Medido en la foto: el calendario acababa a los
            930 px y lo siguiente empezaba a los 1.660, con setecientos
            píxeles de nada en medio.

          · Y «Mis tareas» solo existe cuando a uno le toca algo, así que
            con ella puesta los paneles se recolocaban y «Tareas
            pendientes» se iba a la columna del calendario. La pantalla
            cambiaba de forma según quién la mirara.

          Con una columna explícita cada una, el hueco se llena con lo que
          ya había y la pantalla no depende de cuántos paneles salgan.
        */}
        <div className="eventos-layout__col">
          {/* -------- Calendario mensual -------- */}
          <div className="panel">
            <CalendarioMes
              eventos={eventos}
              titulos
              leyenda
              saltarA={saltarA}
              onAbrirDia={(fecha, delDia) => {
                if (delDia.length === 1) abrirEvento(delDia[0].evento)
                else setDiaAbierto({ fecha, lista: delDia })
              }}
            />
          </div>

        {/* -------- Próximos eventos -------- */}
        <div className="panel">
          <div className="panel__head">
            <h2>Próximos eventos</h2>
          </div>
          {proximos.length === 0 ? (
            <p className="form-hint">No hay eventos en el futuro. Crea el primero con «+ Nuevo evento».</p>
          ) : (
            <ul className="eventos-lista">
              {proximos.map((e) => {
                const pendientes = e.tareas.filter((t) => !t.hecha).length
                return (
                  <li key={e.id}>
                    <button type="button" className="eventos-item" onClick={() => abrirEvento(e)}>
                      {/* EL CARTEL SE VE AQUÍ, en la lista, y no solo dentro de la
                          ficha. Es lo que hace que ponerlo sirva para algo: en el
                          calendario no cabe —la casilla de un día da para «20:30
                          T…»— y una imagen que solo se ve abriendo el acto no se
                          la mira nadie. Quien no tiene cartel no ve ningún hueco:
                          la miniatura simplemente no está. */}
                      {e.imagen && <img className="eventos-item__cartel" src={e.imagen} alt="" loading="lazy" />}
                      <span className={`eventos-item__tipo ${claseTipo(e.tipo)}`}>{e.tipo}</span>
                      <span className="eventos-item__cuerpo">
                        <b>{e.titulo}</b>
                        <small>
                          {fechaLarga(e.fecha)}
                          {e.hora ? ` · ${e.hora}` : ''}
                          {e.lugar ? ` · ${e.lugar}` : ''}
                        </small>
                      </span>
                      {pendientes > 0 ? (
                        <span className="pill pill--warn">{pendientes} tarea{pendientes === 1 ? '' : 's'}</span>
                      ) : (
                        <span className="pill pill--ok">Listo</span>
                      )}
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </div>

        </div>

        <div className="eventos-layout__col">
          {/* -------- Mis tareas -------- */}
          {misTareas.length > 0 && (
            <div className="panel panel--mias">
              <div className="panel__head">
                <h2>Mis tareas</h2>
                <span className="pill pill--warn">{misTareas.length}</span>
              </div>
              <p className="form-hint">
                Lo que te toca a ti, {nombreUsuario}. Marca la casilla cuando esté hecho.
              </p>
              <ul className="eventos-mias">
                {misTareas.map(({ evento, tarea }) => (
                  <li key={tarea.id}>
                    <label className="checkbox">
                      <input type="checkbox" checked={tarea.hecha} onChange={() => toggleTarea(evento.id, tarea.id)} />
                      <span>{tarea.titulo}</span>
                    </label>
                    <button type="button" className="eventos-tarea-link" onClick={() => abrirEvento(evento)}>
                      {evento.titulo} · {fechaLarga(evento.fecha)}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* -------- Tareas pendientes por trabajador -------- */}
          <div className="panel">
            <div className="panel__head">
              <h2>Tareas pendientes</h2>
            </div>
            {tareasPorTrabajador.grupos.length === 0 && tareasPorTrabajador.sinAsignar.length === 0 ? (
              <p className="form-hint">No hay tareas pendientes. Crea tareas dentro de cada evento.</p>
            ) : (
              <div className="eventos-trabajadores">
                {tareasPorTrabajador.grupos.map((g) => (
                  <div className="eventos-trabajador" key={g.id}>
                    <p className="eventos-trabajador__nombre">
                      {g.nombre} <span className="pill pill--info">{g.tareas.length}</span>
                    </p>
                    <ul>
                      {g.tareas.map(({ evento, tarea }) => (
                        <li key={tarea.id}>
                          <button type="button" className="eventos-tarea-link" onClick={() => abrirEvento(evento)}>
                            {tarea.titulo}
                          </button>
                          <small>{evento.titulo} · {fechaLarga(evento.fecha)}</small>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
                {tareasPorTrabajador.sinAsignar.length > 0 && (
                  <div className="eventos-trabajador eventos-trabajador--libre">
                    <p className="eventos-trabajador__nombre">
                      Sin asignar <span className="pill pill--warn">{tareasPorTrabajador.sinAsignar.length}</span>
                    </p>
                    <ul>
                      {tareasPorTrabajador.sinAsignar.map(({ evento, tarea }) => (
                        <li key={tarea.id}>
                          <button type="button" className="eventos-tarea-link" onClick={() => abrirEvento(evento)}>
                            {tarea.titulo}
                          </button>
                          <small>{evento.titulo} · {fechaLarga(evento.fecha)}</small>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
      {/* -------- Varios eventos el mismo día: elegir cuál abrir -------- */}
      <Drawer
        open={!!diaAbierto}
        onClose={() => setDiaAbierto(null)}
        title={diaAbierto ? fechaLarga(diaAbierto.fecha) : ''}
        subtitle={`${diaAbierto?.lista.length ?? 0} eventos ese día`}
      >
        <ul className="eventos-lista">
          {(diaAbierto?.lista ?? []).map(({ evento: e, vuelta }) => {
            const pend = e.tareas.filter((t) => !t.hecha).length
            return (
              <li key={`${e.id}-${vuelta}`}>
                <button
                  type="button"
                  className="eventos-item"
                  onClick={() => {
                    setDiaAbierto(null)
                    abrirEvento(e)
                  }}
                >
                  <span className={`eventos-item__tipo ${claseTipo(e.tipo)}`}>{e.tipo}</span>
                  <span className="eventos-item__cuerpo">
                    <b>{e.titulo}</b>
                    <small>
                      {e.hora ?? ''}{e.lugar ? ` · ${e.lugar}` : ''}
                      {vuelta > 0 && ' · se repite'}
                    </small>
                  </span>
                  {pend > 0 ? <span className="pill pill--warn">{pend}</span> : <span className="pill pill--ok">Listo</span>}
                </button>
              </li>
            )
          })}
        </ul>
      </Drawer>

      {/* -------- Ficha del evento -------- */}
      <Drawer
        open={!!seleccionado}
        onClose={() => abrirEvento(null)}
        title={seleccionado?.titulo ?? ''}
        /*
          EL RÓTULO DE ARRIBA SE QUEDA SOLO CON EL TIPO. Llevaba además la
          fecha larga y la hora —«SALIDA · DOMINGO, 24 DE ENERO DE 2027 ·
          12:00»— y en el panel de 440 px se partía en dos renglones de
          mayúsculas con letra espaciada, que es de lo que peor se lee. La
          fecha baja a la cabecera de la ficha, en minúsculas y con su dibujo.
        */
        subtitle={seleccionado?.tipo}
        /*
          BORRAR, EN EL PIE Y NO SUELTO AL FINAL DEL CUERPO. Estaba al fondo
          de la ficha, centrado, detrás de la lista de tareas: lo que más se
          ve de un panel que se desliza es lo que no se desliza, y lo único
          que no se deslizaba aquí era nada.
        */
        footer={seleccionado && (
          <button type="button" className="ticket-cancel" onClick={() => borrarEvento(seleccionado.id)}>
            Borrar evento
          </button>
        )}
      >
        {seleccionado && (
          <div className="ficha">
            {/*
              LA CABECERA DE LA FICHA, la misma pieza que en Hermanos, Archivo
              y Papeletas. El panel se abría con el lugar y la descripción
              flotando sobre el primer campo del formulario.

              El cuadradito lleva el dibujo del calendario y el COLOR DE SU
              TIPO: el tipo ya se distingue por color en la pastilla y en el
              punto del calendario, así que no hace falta inventar un dibujo
              por tipo —serían cuatro dibujos nuevos que no significan nada
              fuera de esta pantalla—.
            */}
            <header className="ficha-hero">
              <span
                className={`ficha-hero__avatar ficha-hero__avatar--icono ficha-hero__avatar--tipo ${claseTipo(seleccionado.tipo)}`}
                aria-hidden="true"
              >
                <IconoCalendario />
              </span>
              <div className="ficha-hero__quien">
                <b>
                  {fechaLarga(seleccionado.fecha)}
                  {seleccionado.hora ? ` · ${seleccionado.hora}` : ''}
                </b>
                {seleccionado.lugar && (
                  <small className="ficha-hero__lugar">
                    <IconoLugar /> {seleccionado.lugar}
                  </small>
                )}
                <div className="ficha-hero__pills">
                  <span className={`eventos-item__tipo ${claseTipo(seleccionado.tipo)}`}>{seleccionado.tipo}</span>
                  {(() => {
                    const faltan = seleccionado.tareas.filter((t) => !t.hecha).length
                    return faltan > 0
                      ? <span className="pill pill--warn">{faltan} tarea{faltan === 1 ? '' : 's'}</span>
                      : <span className="pill pill--ok">Listo</span>
                  })()}
                </div>
              </div>
            </header>
            {seleccionado.descripcion && <p className="portal__lead">{seleccionado.descripcion}</p>}

            {/* El cartel, aquí también: la mayoría de los actos se dan de alta
                deprisa y se completan después, así que si solo se pudiera poner
                en el alta no se pondría casi nunca. La `key` hace que al
                cambiar de acto el campo arranque con el cartel de ese. */}
            <div className="form-row">
              <CampoImagen
                key={seleccionado.id}
                rotulo="Cartel o foto"
                carpeta="eventos"
                valor={seleccionado.imagen}
                onCambiar={(v) => aplicarEvento(seleccionado.id, { imagen: v })}
                ayuda="Se ve en la lista de próximos eventos. Apaisada, 1.200 × 630 px, queda bien."
              />
            </div>

            {/* Repetición: se ve y se cambia desde la propia ficha. */}
            <div className="assign-box">
              <label htmlFor="repFicha">Repetición</label>
              <select
                id="repFicha"
                value={(seleccionado.repeticion ?? SIN_REPETICION).tipo}
                onChange={(e) => {
                  const tipo = e.target.value as Repeticion['tipo']
                  const base = seleccionado.repeticion ?? SIN_REPETICION
                  aplicarEvento(seleccionado.id, { repeticion: tipo === 'no' ? undefined : { ...base, tipo } })
                }}
              >
                {REPETICIONES.map((r) => <option key={r.id} value={r.id}>{r.nombre}</option>)}
              </select>
              {seleccionado.repeticion && seleccionado.repeticion.tipo !== 'no' && (
                <>
                  <div className="form-grid-2" style={{ marginTop: '0.6rem' }}>
                    <div className="form-row">
                      <label htmlFor="repFichaCada">Cada</label>
                      <input
                        id="repFichaCada"
                        type="number"
                        min={1}
                        max={99}
                        value={seleccionado.repeticion.cada}
                        onChange={(e) => aplicarEvento(seleccionado.id, {
                          repeticion: { ...seleccionado.repeticion!, cada: Math.max(1, Number(e.target.value) || 1) },
                        })}
                      />
                    </div>
                    <div className="form-row">
                      <label htmlFor="repFichaHasta">Hasta (vacío = siempre)</label>
                      <input
                        id="repFichaHasta"
                        type="date"
                        value={seleccionado.repeticion.hasta}
                        onChange={(e) => aplicarEvento(seleccionado.id, {
                          repeticion: { ...seleccionado.repeticion!, hasta: e.target.value },
                        })}
                      />
                    </div>
                  </div>
                  <p className="form-hint">{textoRepeticion(seleccionado.repeticion)}.</p>
                </>
              )}
            </div>

            <div className="assign-box">
              <label>Tareas del evento</label>
              <p className="form-hint">
                Marca lo hecho y asigna cada tarea a quien la lleve: un hermano del censo, alguien
                del personal con acceso al panel, o un cargo entero.
              </p>
              {seleccionado.tareas.length === 0 && (
                <p className="form-hint">Sin tareas todavía. Añade la primera abajo.</p>
              )}
              <ul className="eventos-tareas">
                {seleccionado.tareas.map((t) => (
                  <li key={t.id} className={t.hecha ? 'eventos-tarea--hecha' : ''}>
                    <label className="eventos-tarea__check">
                      <input
                        type="checkbox"
                        checked={t.hecha}
                        onChange={() => toggleTarea(seleccionado.id, t.id)}
                      />
                      <span>{t.titulo}</span>
                    </label>
                    <div className="eventos-tarea__meta">
                      {/* Buscador, no lista: con un censo de verdad son cientos de
                          nombres y un desplegable no hay quien lo use. */}
                      <HermanoPicker
                        hermanos={asignables}
                        valorId={t.trabajadorId}
                        onSelect={(h) => asignarTarea(seleccionado.id, t.id, h)}
                        placeholder="Buscar persona…"
                        textoVacio="Sin asignar"
                        nombreFueraDeLista={nombreDeTrabajador(t)}
                      />
                      <button
                        type="button"
                        className="icon-btn"
                        title="Quitar tarea"
                        onClick={() => borrarTarea(seleccionado.id, t.id)}
                      >
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M6 6l12 12M18 6 6 18" /></svg>
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
              <div className="assign-box__row" style={{ marginTop: '0.6rem' }}>
                <input
                  type="text"
                  placeholder="Nueva tarea (p. ej. montar el altar)…"
                  value={nuevaTarea}
                  onChange={(e) => setNuevaTarea(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      anadirTarea(seleccionado.id)
                    }
                  }}
                />
                <button type="button" className="btn btn-outline btn-sm" onClick={() => anadirTarea(seleccionado.id)}>
                  Añadir
                </button>
              </div>
            </div>
          </div>
        )}
      </Drawer>

      {/* -------- Nuevo evento -------- */}
      <Drawer
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title="Nuevo evento"
        subtitle="Agenda de la hermandad"
        footer={
          <>
            <button className="btn btn-ghost" onClick={() => setFormOpen(false)}>
              Cancelar
            </button>
            <button className="btn btn-primary" form="evento-form" type="submit">
              Guardar evento
            </button>
          </>
        }
      >
        <form id="evento-form" className="app-form" onSubmit={handleCreate}>
          <div className="form-row">
            <label htmlFor="tituloEvento">Título</label>
            <input id="tituloEvento" name="titulo" type="text" required placeholder="Función principal, cabildo, ensayo…" />
          </div>
          <div className="form-grid-2">
            <div className="form-row">
              <label htmlFor="tipoEvento">Tipo</label>
              <select id="tipoEvento" name="tipo" defaultValue="Culto">
                {TIPOS_EVENTO.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
            <div className="form-row">
              <label htmlFor="fechaEvento">Fecha</label>
              <input id="fechaEvento" name="fecha" type="date" required />
            </div>
          </div>
          <div className="form-grid-2">
            <div className="form-row">
              <label htmlFor="horaEvento">Hora (opcional)</label>
              <input id="horaEvento" name="hora" type="time" />
            </div>
            <div className="form-row">
              <label htmlFor="lugarEvento">Lugar (opcional)</label>
              <input id="lugarEvento" name="lugar" type="text" placeholder="Parroquia, casa de hermandad…" />
            </div>
          </div>
          <div className="form-row">
            <label htmlFor="descEvento">Descripción (opcional)</label>
            <textarea id="descEvento" name="descripcion" rows={3} placeholder="Detalles, horarios, avisos…" />
          </div>
          {/*
            EL CARTEL. Un acto tenía título, fecha, lugar y descripción, y
            ninguna imagen: para anunciar un triduo en la web solo se podía
            poner texto, y el cartel —que es lo que la gente mira— no tenía
            dónde guardarse. Es opcional y se puede poner después desde la
            ficha, que es donde se acaban de preparar los actos.
          */}
          <div className="form-row">
            <CampoImagen
              rotulo="Cartel o foto (opcional)"
              carpeta="eventos"
              valor={imagenNueva}
              onCambiar={setImagenNueva}
              ayuda="Se ve en la lista de próximos eventos y en la ficha del acto. Apaisada, 1.200 × 630 px, queda bien; se guarda a 1.600 px de lado como máximo."
            />
          </div>

          {/* Repetición: la mayoría de los actos de una hermandad vuelven. */}
          <div className="assign-box">
            <label htmlFor="repEvento">¿Se repite?</label>
            <select
              id="repEvento"
              value={repNueva.tipo}
              onChange={(e) => setRepNueva((r) => ({ ...r, tipo: e.target.value as Repeticion['tipo'] }))}
            >
              {REPETICIONES.map((r) => <option key={r.id} value={r.id}>{r.nombre}</option>)}
            </select>
            <p className="form-hint">{REPETICIONES.find((r) => r.id === repNueva.tipo)?.nota}</p>
            {repNueva.tipo !== 'no' && (
              <div className="form-grid-2" style={{ marginTop: '0.6rem' }}>
                <div className="form-row">
                  <label htmlFor="repCada">Cada</label>
                  <div className="assign-box__row">
                    <input
                      id="repCada"
                      type="number"
                      min={1}
                      max={99}
                      value={repNueva.cada}
                      onChange={(e) => setRepNueva((r) => ({ ...r, cada: Math.max(1, Number(e.target.value) || 1) }))}
                      style={{ maxWidth: '5rem' }}
                    />
                    <span className="table-subtle">
                      {{ diaria: 'días', semanal: 'semanas', mensual: 'meses', anual: 'años' }[repNueva.tipo]}
                    </span>
                  </div>
                </div>
                <div className="form-row">
                  <label htmlFor="repHasta">Hasta (vacío = siempre)</label>
                  <input
                    id="repHasta"
                    type="date"
                    value={repNueva.hasta}
                    onChange={(e) => setRepNueva((r) => ({ ...r, hasta: e.target.value }))}
                  />
                </div>
              </div>
            )}
          </div>

          <p className="form-hint">Las tareas se añaden después, desde la ficha del evento.</p>
        </form>
      </Drawer>
    </div>
  )
}

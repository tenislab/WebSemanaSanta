import { useEffect, useRef, useState } from 'react'
import { NavLink } from 'react-router-dom'
import type { JSX, ReactNode } from 'react'
import { ranurasDeLaBarra, type SeccionDeLaBarra } from '../lib/barra'

/**
 * LA BARRA DE ABAJO: la navegación de la aplicación.
 *
 * ============================================================================
 * POR QUÉ ABAJO Y NO AL LADO
 * ============================================================================
 *
 * Antes era una barra lateral con las diecisiete secciones puestas en vertical,
 * agrupadas en cuatro epígrafes. Enseñaba todo, que suena bien, y tenía el
 * problema de enseñar todo: diecisiete palabras seguidas no se leen, se barren
 * con la vista y se acaba buscando siempre por el mismo sitio. Además se comía
 * una columna entera de pantalla en un portátil, que es donde se usa esto.
 *
 * Abajo caben SEIS, y seis sí se leen. Las cinco primeras son lo que una
 * secretaría abre todos los días; lo demás está a un toque, en «Más».
 *
 * ============================================================================
 * LOS PERMISOS NO SE DECIDEN AQUÍ, Y ES A PROPÓSITO
 * ============================================================================
 *
 * Esta pieza NO sabe quién eres. Recibe `secciones` ya filtrada por
 * `AppShell`, que es quien conoce el cargo y los módulos permitidos, y de ahí
 * saca lo que pinta. La consecuencia es la que importa: una pestaña cuyo grupo
 * se queda sin ninguna sección permitida NO SE PINTA, sin que haya que
 * acordarse de nada. Un tesorero no ve «Secretaría» vacía y pulsable.
 *
 * Si esto decidiera los permisos por su cuenta habría dos sitios donde
 * equivocarse, y el día que cambie un cargo solo se tocaría uno.
 *
 * ============================================================================
 * CÓMO SE REPARTEN LAS DIECISIETE
 * ============================================================================
 *
 * Por oficio, no por parecido técnico: quien abre la aplicación piensa en «lo
 * mío es la secretaría», no en «esto es el módulo de papeletas».
 *
 *   · Inicio y Hermanos van solos: son los dos sitios a los que se entra sin
 *     pensar, y meterlos en un grupo sería cobrar un toque por lo más usado.
 *   · Cortejo va solo porque en marzo es la pantalla del día, todo el día.
 *   · Secretaría: lo que se firma, se manda o se publica.
 *   · Tesorería: lo que entra y lo que sale, la tienda incluida.
 *   · Más: lo que se toca una vez y se deja hecho (configuración, permisos,
 *     seguridad), más el buzón y los eventos.
 *
 * Una sección que no esté en ningún grupo cae en «Más» sola, por el `else` del
 * reparto: así, añadir una pantalla nueva no la deja inalcanzable mientras
 * nadie se acuerda de tocar este fichero.
 */

/**
 * LOS DIBUJOS DE LAS PESTAÑAS DE GRUPO, por su clave.
 *
 * Están aquí y no en `lib/barra.ts` porque son JSX: con ellos dentro, aquel
 * fichero necesitaría React y dejaría de poderse probar suelto. El reparto
 * decide QUÉ pestañas hay; esto solo dice cómo se dibuja cada una.
 *
 * Una clave sin dibujo no rompe nada: la pestaña sale con su palabra y sin
 * icono, que es feo pero se puede pulsar.
 */
/**
 * CUÁNTO AGUANTA DESPIERTA SIN QUE NADIE HAGA NADA.
 *
 * Dos segundos y medio. Menos se apaga mientras lees una fila y parpadea; más
 * y, para cuando se apaga, ya has dejado de mirar.
 */
const LO_QUE_TARDA_EN_DORMIRSE = 2500

/**
 * LA BARRA SE APAGA SOLA CUANDO NO SE USA.
 *
 * Flota sobre el contenido, así que siempre tapa algo: en una tabla larga, la
 * fila que queda debajo. Quitarla del medio no vale —entonces no se navega— y
 * dejarla opaca tampoco, porque esa fila no se lee nunca.
 *
 * Dormida baja a un 38 % Y PIERDE EL DESENFOQUE, que es la mitad que de verdad
 * importa: con el desenfoque puesto, bajar la opacidad deja ver una mancha
 * borrosa donde había texto. Sin él se lee lo de debajo.
 *
 * SE DESPIERTA CON CUALQUIER COSA: mover el ratón, tocar, teclear o rodar la
 * página. Y no se duerme nunca mientras haya un grupo desplegado ni mientras
 * el foco esté dentro, que es como la usa quien navega con teclado.
 *
 * Lo que NO hace: desaparecer. Una barra que se va del todo hay que ir a
 * buscarla, y el que no sepa que estaba ahí no la encuentra.
 */
function useSeDuermeSola(hayAlgoAbierto: boolean): boolean {
  const [dormida, setDormida] = useState(false)
  const reloj = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    if (hayAlgoAbierto) { setDormida(false); return }
    const despertar = () => {
      setDormida(false)
      if (reloj.current) clearTimeout(reloj.current)
      reloj.current = setTimeout(() => setDormida(true), LO_QUE_TARDA_EN_DORMIRSE)
    }
    despertar()
    /*
     * `passive` en todos: son avisos, no se cancela ninguno, y sin eso el
     * navegador no puede adelantar el desplazamiento mientras decide si el
     * manejador lo va a frenar. En una tabla larga se nota.
     */
    const eventos = ['pointermove', 'pointerdown', 'keydown', 'wheel', 'touchstart', 'scroll'] as const
    for (const e of eventos) window.addEventListener(e, despertar, { passive: true })
    return () => {
      for (const e of eventos) window.removeEventListener(e, despertar)
      if (reloj.current) clearTimeout(reloj.current)
    }
  }, [hayAlgoAbierto])

  return dormida
}

const ICONOS_DE_GRUPO: Record<string, JSX.Element> = {
  secretaria: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 4.5A1.5 1.5 0 0 1 5.5 3H14l6 6v11.5a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 20.5Z" />
      <path d="M14 3v6h6M8.5 13h7M8.5 17h5" />
    </svg>
  ),
  tesoreria: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="6" width="18" height="12" rx="2" />
      <circle cx="12" cy="12" r="2.5" /><path d="M6.5 12h.01M17.5 12h.01" />
    </svg>
  ),
  mas: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
      <circle cx="5" cy="12" r="1.4" /><circle cx="12" cy="12" r="1.4" /><circle cx="19" cy="12" r="1.4" />
    </svg>
  ),
}

export default function BarraInferior({ secciones, rutaActual, abierto, onAbrir, avisos, pie }: {
  secciones: SeccionDeLaBarra[]
  /** `location.pathname`, para saber qué pestaña va encendida. */
  rutaActual: string
  /** Clave del grupo desplegado, o null. Lo lleva `AppShell` para poder cerrarlo al navegar. */
  abierto: string | null
  onAbrir: (clave: string | null) => void
  /** Cuántas cosas esperan respuesta, para el punto del buzón. */
  avisos: number
  /** Con qué cuenta se está dentro. Se enseña al abrir «Más». */
  pie: ReactNode
}) {
  const ranuras = ranurasDeLaBarra(secciones)
  const dormida = useSeDuermeSola(abierto !== null)

  /*
   * QUÉ PESTAÑA VA ENCENDIDA. Se mira por prefijo y no por igualdad porque las
   * pantallas tienen rutas hijas (`/app/tienda/reservas`), y con igualdad la
   * pestaña se apagaba al entrar en una pestaña interna: parecía que te habías
   * salido de la sección.
   *
   * `/app` es la excepción: como prefijo valdría para todas, así que va exacta.
   */
  const estaEn = (ruta: string) => (ruta === '/app' ? rutaActual === '/app' : rutaActual.startsWith(ruta))

  return (
    <>
      {abierto && (
        <button className="barra-velo" aria-label="Cerrar el menú" onClick={() => onAbrir(null)} />
      )}

      {ranuras.map((r) => r.tipo === 'grupo' && abierto === r.clave && (
        <div className="barra-hoja" key={r.clave} role="dialog" aria-label={r.label}>
          <p className="barra-hoja__titulo">{r.label}</p>
          <div className="barra-hoja__rejilla">
            {r.secciones.map((s) => (
              <NavLink
                key={s.to}
                to={s.to}
                className={({ isActive }) => `barra-hoja__enlace${isActive ? ' is-active' : ''}`}
                onClick={() => onAbrir(null)}
              >
                <span className="barra-hoja__ic">{s.icon as JSX.Element}</span>
                {s.label}
                {s.to === '/app/notificaciones' && avisos > 0 && (
                  <span
                    className="barra__cuantos"
                    aria-label={`${avisos} ${avisos === 1 ? 'cosa espera' : 'cosas esperan'} respuesta`}
                  >
                    {avisos > 99 ? '99+' : avisos}
                  </span>
                )}
              </NavLink>
            ))}
          </div>
          {/* Con qué cuenta se está dentro. Vivía en el pie de la barra lateral
              y no se puede perder: es la respuesta a «¿quién soy aquí?». */}
          {r.clave === 'mas' && <div className="barra-hoja__pie">{pie}</div>}
        </div>
      ))}

      <nav className={`barra${dormida ? ' esta-dormida' : ''}`} aria-label="Secciones">
        {ranuras.map((r) => {
          if (r.tipo === 'sola') {
            return (
              <NavLink
                key={r.seccion.to}
                to={r.seccion.to}
                end={r.seccion.to === '/app'}
                className={({ isActive }) => `barra__boton${isActive ? ' is-active' : ''}`}
                onClick={() => onAbrir(null)}
              >
                <span className="barra__ic">{r.seccion.icon as JSX.Element}</span>
                <span className="barra__texto">{r.seccion.label}</span>
              </NavLink>
            )
          }
          /*
           * DOS ESTADOS DISTINTOS, Y SE VEN DISTINTO.
           *
           *   · `is-active` = AQUÍ ESTÁS. Pastilla rellena de granate.
           *   · `is-abierto` = esto lo acabas de desplegar. Solo un fondo tenue.
           *
           * Mezclarlos se veía mal de verdad: estando en Inicio y abriendo
           * «Más» salían DOS pastillas granates encendidas a la vez, y dos
           * sitios encendidos se leen como que no sabes en cuál estás.
           */
          const dentro = r.secciones.some((s) => estaEn(s.to))
          // El punto del buzón sube a la pestaña que lo contenga: si está
          // dentro de «Más», sin esto no se ve hasta abrirlo.
          const llevaAvisos = avisos > 0 && r.secciones.some((s) => s.to === '/app/notificaciones')
          return (
            <button
              key={r.clave}
              type="button"
              className={`barra__boton${dentro ? ' is-active' : ''}${abierto === r.clave ? ' is-abierto' : ''}`}
              aria-expanded={abierto === r.clave}
              onClick={() => onAbrir(abierto === r.clave ? null : r.clave)}
            >
              <span className="barra__ic">
                {ICONOS_DE_GRUPO[r.clave]}
                {llevaAvisos && <span className="barra__punto" aria-hidden="true" />}
              </span>
              <span className="barra__texto">{r.label}</span>
            </button>
          )
        })}
      </nav>
    </>
  )
}

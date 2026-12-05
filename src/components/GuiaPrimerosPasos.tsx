import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { guardarConAviso, leerPersistido } from '../lib/persistencia'
import {
  estaTodoHecho,
  pasosPuestaEnMarcha,
  resumirPasos,
  type EstadoDeLaHermandad,
} from '../lib/primerosPasos'

/**
 * EL GUIADO DE LA PRIMERA VEZ.
 *
 * Quien acaba de crear su hermandad se encuentra un panel con trece secciones
 * y todas vacías. El problema no es que falte información: es que hay
 * demasiada y ninguna dice por dónde se empieza. Se abre Cuotas antes de tener
 * censo, no sale nada, y se cierra la pestaña.
 *
 * Esto es lo que sale en su lugar la primera vez: el camino, en orden, con el
 * paso que toca ahora señalado y un botón que lleva justo ahí.
 *
 * TRES DECISIONES, y las tres son a propósito:
 *
 *   · **Se tacha solo.** No hay nada que marcar a mano. Una lista que hay que
 *     ir marcando se queda a medias el primer día, y a partir de ahí miente:
 *     dice que falta el censo cuando ya están los ochocientos metidos.
 *
 *   · **Se va cuando ya no hace falta.** Con todos los pasos hechos
 *     desaparece. Un guion de primeros pasos que se queda ahí para siempre se
 *     convierte en parte del decorado, y entonces ya no lo lee nadie el día
 *     que vuelve a hacer falta.
 *
 *   · **Se puede apartar, pero vuelve si queda algo.** «Seguir luego» lo
 *     esconde hasta la próxima vez que se entre. Lo que NO hace es esconderlo
 *     para siempre a la primera: la puesta en marcha se hace en varios días y
 *     entre medias se cierra la sesión.
 */

const CLAVE_APARTADO = 'cabildo-guia-apartada'
/*
 * Plegar NO es lo mismo que apartar, y por eso son dos cosas distintas:
 *
 *   · «Seguir luego» la esconde entera y vuelve mañana. Es para el día que no
 *     se va a tocar la puesta en marcha.
 *   · «Retraer» deja el resumen y la barra, y esconde los diez pasos. Es para
 *     el día que sí se está trabajando, pero la lista estorba en medio del
 *     panel — que es como llegó dicho: «que no esté en medio todo esto».
 *
 * Y plegar SÍ se recuerda entre sesiones: quien la ha plegado ya sabe lo que
 * hay dentro, y volver a encontrársela abierta cada mañana es exactamente lo
 * que se quería quitar. Lo que no se pierde es el resumen, así que sigue
 * viéndose cuánto queda sin tener que abrir nada.
 */
const CLAVE_PLEGADA = 'cabildo-guia-plegada'

export default function GuiaPrimerosPasos({ estado }: { estado: EstadoDeLaHermandad }) {
  // Apartar es para esta sesión, no para siempre: la puesta en marcha se hace
  // en varios días, y quien lo aparta un martes agradece verlo el miércoles.
  const [apartada, setApartada] = useState(
    () => leerPersistido<string>(CLAVE_APARTADO, '') === new Date().toDateString(),
  )

  const [plegada, setPlegada] = useState(() => leerPersistido<boolean>(CLAVE_PLEGADA, false))

  const pasos = useMemo(() => pasosPuestaEnMarcha(estado), [estado])
  const resumen = useMemo(() => resumirPasos(pasos), [pasos])

  // Terminado = fuera. Y apartado hoy, tampoco.
  if (estaTodoHecho(pasos) || apartada) return null

  function apartar() {
    setApartada(true)
    try {
      localStorage.setItem(CLAVE_APARTADO, JSON.stringify(new Date().toDateString()))
    } catch {
      // Sin espacio o sin localStorage: se aparta solo en esta pantalla.
    }
  }

  function plegar(valor: boolean) {
    setPlegada(valor)
    guardarConAviso(CLAVE_PLEGADA, valor)
  }

  const empezando = resumen.hechos === 0

  /*
   * Los dos botones son los mismos abierta y plegada: retraer/abrir y apartar.
   *
   * CON DOS ETIQUETAS, LARGA Y CORTA. Medido en un móvil de 390: la franja
   * tiene 326 px de ancho, la cuenta se lleva 154 y «Ver los pasos» más
   * «Seguir luego» otros 172 — se pasa por NUEVE píxeles, y por nueve píxeles
   * los dos enlaces se caían a un renglón suyo y la franja medía tres.
   *
   * Así que en el móvil se lee «Pasos» y «Luego», y la frase entera va en el
   * `aria-label`: quien usa lector de pantalla sigue oyendo lo que hace cada
   * uno. Lo que NO se hace es quitar «Seguir luego» en el móvil, que era la
   * otra salida: es la única forma de apartar esto hasta mañana, y quitarla
   * en el sitio donde más estorba la banda sería al revés de lo pedido.
   */
  const dosEtiquetas = (largo: string, corto: string) => (
    <>
      <span className="guia__eti-larga">{largo}</span>
      <span className="guia__eti-corta" aria-hidden="true">{corto}</span>
    </>
  )
  const botones = (
    <div className="guia__acciones">
      <button
        type="button"
        className="btn btn-ghost btn-sm"
        onClick={() => plegar(!plegada)}
        aria-expanded={!plegada}
        aria-controls="guia-pasos"
        aria-label={plegada ? 'Ver los pasos' : 'Retraer los pasos'}
      >
        {plegada ? dosEtiquetas('Ver los pasos', 'Pasos') : 'Retraer'}
      </button>
      <button
        type="button"
        className="btn btn-ghost btn-sm"
        onClick={apartar}
        aria-label="Seguir luego: apartar esto hasta mañana"
      >
        {dosEtiquetas('Seguir luego', 'Luego')}
      </button>
    </div>
  )

  // La barra dice cuánto queda de un vistazo, que es lo que se mira al volver.
  const barra = (
    <div className="guia__barra" role="img" aria-label={`${resumen.hechos} de ${resumen.total} pasos hechos`}>
      <span style={{ width: `${resumen.porcentaje}%` }} />
    </div>
  )

  if (plegada) {
    /*
     * PLEGADA ES UNA FRANJA, no una tarjeta pequeña. La primera versión
     * plegada seguía enseñando epígrafe, título grande, frase, barra y
     * botones: medio palmo de pantalla para decir «5 de 10», y encima
     * empujaba las cifras del día por debajo del pliegue. Aquí cabe en una
     * línea (dos en móvil): cuánto lleváis, qué toca ahora y los botones.
     *
     * Sigue diciendo qué toca AHORA. Esconderlo del todo dejaría un cajón
     * cerrado que no dice nada, y un cajón que no dice nada no se vuelve a
     * abrir: sería apartar con otro nombre.
     */
    return (
      <section className="guia guia--plegada" aria-label="Primeros pasos">
        <div className="guia__franja">
          {/* Los imprescindibles que quedan no caben en la línea y ya se ven
              al abrir: aquí va solo la cuenta. */}
          <span className="guia__cuenta">
            <b>Primeros pasos</b> · {resumen.hechos} de {resumen.total}
          </span>
          {/*
            LA BARRA, DENTRO DE LA FRANJA. Estaba fuera, a sangre de lado a
            lado y de 4 px: cuatro píxeles de oro de punta a punta de la
            pantalla gritan más que el dato que acompañan. Dentro, corta y al
            lado de la cuenta, se lee igual que la de la web pública — que era
            justo lo pedido: que las dos franjas sean la misma.
          */}
          {barra}
          {resumen.siguiente && (
            <span className="guia__siguiente">
              {/* La etiqueta, en su propio `span` para poder quitarla en el
                  móvil: a 390 px «Lo siguiente:» empujaba el nombre del paso a
                  un renglón suyo y la franja se iba a cuatro líneas. */}
              <span className="guia__siguiente-eti">Lo siguiente: </span>
              <b>{resumen.siguiente.titulo}</b>
              <Link className="btn btn-sm btn-primary" to={resumen.siguiente.donde}>
                Empezar aquí
                <span className="sr-only"> — {resumen.siguiente.comoLlegar}</span>
              </Link>
            </span>
          )}
          {botones}
        </div>
      </section>
    )
  }

  return (
    <section className="guia" aria-labelledby="guia-titulo">
      <div className="guia__cabecera">
        <div>
          <p className="eyebrow">Primeros pasos</p>
          <h2 id="guia-titulo">
            {empezando ? 'Vamos a poner en marcha vuestra hermandad' : '¿Por dónde ibais?'}
          </h2>
          <p className="guia__lead">
            {/* La explicación larga solo la primera vez; después, cuánto queda. */}
            {empezando
              ? 'Son diez pasos y se hacen en cualquier orden, aunque este es el que menos vueltas da. '
                + 'No hace falta terminarlo hoy: cada paso se tacha solo en cuanto está hecho.'
              : `Lleváis ${resumen.hechos} de ${resumen.total}.`}
            {resumen.faltanImprescindibles > 0 && (
              <>
                {' '}
                <b>
                  {resumen.faltanImprescindibles === 1
                    ? 'Queda 1 imprescindible'
                    : `Quedan ${resumen.faltanImprescindibles} imprescindibles`}
                </b>{' '}
                para poder trabajar de verdad.
              </>
            )}
          </p>
        </div>
        {botones}
      </div>

      {barra}

      <ol className="guia__pasos" id="guia-pasos">
        {pasos.map((p, i) => {
          const esElQueToca = !p.hecho && resumen.siguiente?.id === p.id
          return (
            <li
              key={p.id}
              className={`guia__paso${p.hecho ? ' guia__paso--hecho' : ''}${esElQueToca ? ' guia__paso--toca' : ''}`}
            >
              <span className="guia__marca" aria-hidden="true">{p.hecho ? '✓' : i + 1}</span>
              <div className="guia__texto">
                <h3>
                  {p.titulo}
                  {p.imprescindible && !p.hecho && <span className="pill pill--warn">Imprescindible</span>}
                  {p.hecho && <span className="sr-only"> (hecho)</span>}
                </h3>
                {/* Lo hecho no necesita explicación: ya lo saben, lo han hecho ellos. */}
                {!p.hecho && <p>{p.porQue}</p>}
              </div>
              {!p.hecho && (
                <Link className={`btn btn-sm ${esElQueToca ? 'btn-primary' : 'btn-ghost'}`} to={p.donde}>
                  {esElQueToca ? 'Empezar aquí' : 'Ir'}
                  <span className="sr-only"> — {p.comoLlegar}</span>
                </Link>
              )}
            </li>
          )
        })}
      </ol>
    </section>
  )
}

import { type Asignacion } from '../lib/cortejo'
import { aforoDeCuerpo, cuerposPresentes, tramosDeCuerpo, type Tramo } from '../lib/tramos'

/**
 * EL CORTEJO, DIBUJADO.
 *
 * ============================================================================
 * QUÉ ENSEÑA, Y QUÉ NO ENSEÑABA LA PANTALLA
 * ============================================================================
 *
 * Cortejo tenía tarjetas: una por tramo, cada una con su barra y sus avatares.
 * Están bien para trabajar —se abren, se asigna, se pasa lista— y hay una cosa
 * que no se ve en ninguna: LA FORMA DEL CORTEJO. Cuántos tramos van delante
 * del paso, cuál es largo y cuál corto, por dónde está el hueco.
 *
 * Esto es esa forma, en una franja por cuerpo:
 *
 *   Cortejo de Cristo   [cruz de guía][· cirio 1º ·][insignias][ PASO ]
 *
 * ============================================================================
 * EL ANCHO DE CADA BLOQUE ES SU AFORO
 * ============================================================================
 *
 * Y esa es la idea entera. Un tramo de cuarenta ocupa el doble de calle que
 * uno de veinte, así que ocupa el doble de franja. Con todos los bloques
 * iguales esto sería una lista de nombres en horizontal, que ya es la tabla.
 *
 * El relleno de cada bloque es lo que lleva cubierto. Un cortejo a medio
 * montar se ve de un vistazo: los bloques claros son los huecos.
 *
 * Se dibuja a partir de los tramos y del reparto, que son los mismos datos que
 * usan las tarjetas, así que SE ACTUALIZA SOLO según se crean cuerpos y
 * tramos. No hay nada que guardar ni que sincronizar.
 *
 * ============================================================================
 * EL PASO VA AL FINAL, Y ES UN SUPUESTO
 * ============================================================================
 *
 * El cortejo de un paso camina DELANTE de él: el paso cierra su propio
 * cortejo. Es como va en todas partes, y por eso se dibuja así.
 *
 * Lo que puede no cuadrar: una hermandad que lleve la banda detrás del paso la
 * tendrá apuntada como un tramo más, y aquí saldrá antes del paso, no después.
 * Se queda dicho porque es un supuesto del dibujo y no un dato de la
 * hermandad; los tramos y su orden sí son suyos y salen tal cual.
 *
 * ============================================================================
 * NO SE FÍA DEL COLOR
 * ============================================================================
 *
 * Cada bloque lleva escrito su número y su «5/40». Quien no distinga el
 * relleno del hueco —o lo imprima en blanco y negro— lee lo mismo. El aviso de
 * incidencia y el de exceso de aforo llevan señal además de color.
 */

/** Alto mínimo de un bloque para que quepa su número; por debajo no se lee. */
const ANCHO_MINIMO = '3.2rem'

export default function EsquemaCortejo({
  tramos,
  repartos,
  tituloCuerpo,
  onAbrirTramo,
}: {
  tramos: Tramo[]
  /** tramo.id → sus asignaciones, tal como las da `repartoPorTramo`. */
  repartos: Map<string, Asignacion[]>
  tituloCuerpo: (cuerpo: string) => string
  onAbrirTramo: (id: string) => void
}) {
  const cuerpos = cuerposPresentes(tramos)
  if (cuerpos.length === 0) return null

  return (
    <section className="esquema" aria-labelledby="esquema-titulo">
      <h2 className="esquema__titulo" id="esquema-titulo">Cómo queda el cortejo</h2>
      <p className="esquema__lead">
        Cada bloque es un tramo y su ancho es su aforo. Lo oscuro es lo que ya está cubierto.
        El paso cierra su cortejo.
      </p>

      {cuerpos.map((cuerpo) => {
        const delCuerpo = tramosDeCuerpo(cuerpo, tramos)
        if (delCuerpo.length === 0) return null

        /* `aforoDeCuerpo` y no una suma propia: es el mismo número que
           enseñan las cifras de arriba de la pantalla, y dos cuentas del
           mismo dato acaban discrepando. */
        const aforo = aforoDeCuerpo(cuerpo, tramos)
        const cubiertos = delCuerpo.reduce(
          (n, t) => n + (repartos.get(t.id) ?? []).filter((a) => a.estado !== 'Excede aforo').length,
          0,
        )

        return (
          <div className="esquema__cuerpo" key={cuerpo}>
            <h3 className="esquema__cuerpo-nombre">
              {tituloCuerpo(cuerpo)}
              <span className="esquema__cuerpo-cuenta">{cubiertos} de {aforo} puestos</span>
            </h3>

            {/*
              `role="img"` con el cortejo entero descrito: quien usa lector de
              pantalla no va tramo por tramo oyendo «botón, botón, botón», oye
              de una vez cómo queda. Los botones siguen ahí para quien navega
              con teclado y quiere abrir uno.
            */}
            <div
              className="esquema__fila"
              role="img"
              aria-label={`${tituloCuerpo(cuerpo)}: ${delCuerpo
                .map((t, i) => {
                  const dentro = (repartos.get(t.id) ?? []).filter((a) => a.estado !== 'Excede aforo').length
                  return `${i + 1}, ${t.nombre}, ${dentro} de ${t.capacidad}`
                })
                .join('; ')}. Al final, el paso.`}
            >
              {delCuerpo.map((t, i) => {
                const suyas = repartos.get(t.id) ?? []
                const dentro = suyas.filter((a) => a.estado !== 'Excede aforo').length
                const excede = suyas.filter((a) => a.estado === 'Excede aforo').length
                const incidencias = suyas.filter((a) => a.estado === 'Con incidencia').length
                /*
                 * El relleno se topa en el 100 %: un tramo con más gente que
                 * sitios no puede pintar un bloque más largo que su bloque, y
                 * el exceso se dice con su señal, que es más claro que una
                 * barra que se sale.
                 */
                const pct = t.capacidad > 0 ? Math.min(100, (dentro / t.capacidad) * 100) : 0
                return (
                  <button
                    key={t.id}
                    type="button"
                    className={`esquema__tramo${excede > 0 ? ' esquema__tramo--excede' : ''}${incidencias > 0 ? ' esquema__tramo--incidencia' : ''}`}
                    /*
                     * `flex-grow` con el aforo: ahí está la idea. Y el
                     * `flex-basis` a cero para que el reparto lo mande el
                     * aforo y no lo que mida el texto de dentro — con
                     * `auto`, un tramo de nombre largo y aforo pequeño se
                     * quedaba más ancho que uno de cuarenta.
                     */
                    style={{ flexGrow: Math.max(1, t.capacidad), flexBasis: 0, minWidth: ANCHO_MINIMO }}
                    onClick={() => onAbrirTramo(t.id)}
                    title={`${t.nombre}${t.tipo ? ` · ${t.tipo}` : ''} — ${dentro} de ${t.capacidad}`}
                  >
                    <span className="esquema__relleno" style={{ width: `${pct}%` }} aria-hidden="true" />
                    <span className="esquema__orden">{i + 1}</span>
                    {/*
                      EL NOMBRE SE ENSEÑA SI CABE, y quien decide si cabe es el
                      ancho del bloque, no su aforo. Son cosas distintas: un
                      tramo de cuarenta en un cortejo de nueve tramos puede
                      quedar más estrecho que uno de ocho en un cortejo de
                      tres. Por eso va con una «container query» sobre el
                      propio bloque y no con un umbral de capacidad, que
                      acertaría unas veces y otras no.

                      Y se escribe SIEMPRE en el HTML: lo que se esconde es
                      con CSS, así que el lector de pantalla lo lee aunque el
                      bloque sea de cincuenta píxeles.
                    */}
                    <span className="esquema__nombre">{t.nombre}</span>
                    <span className="esquema__cuenta">{dentro}/{t.capacidad}</span>
                    {/* Señal, no solo color: esto se imprime y se mira de lejos. */}
                    {excede > 0 && <span className="esquema__señal" title={`${excede} por encima del aforo`}>!</span>}
                    {excede === 0 && incidencias > 0 && (
                      <span className="esquema__señal" title={`${incidencias} con incidencia`}>?</span>
                    )}
                  </button>
                )
              })}
              <span className="esquema__paso" title={`Paso de ${tituloCuerpo(cuerpo)}`}>Paso</span>
            </div>
          </div>
        )
      })}
    </section>
  )
}

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'

/**
 * UNA TABLA QUE NO CABE, Y QUE LO DICE.
 *
 * ============================================================================
 * EL PROBLEMA, MEDIDO
 * ============================================================================
 *
 * `.table-card` lleva `overflow-x: auto`, así que una tabla ancha se desliza
 * de lado. Funciona. Lo que no hay es NADA que diga que se desliza.
 *
 * Medido en las diez pantallas con tabla: solo dos se desbordan de verdad.
 *
 *   · Personal y permisos: 1.993 px en un hueco de 1.313 en escritorio —se
 *     esconden 680— y 1.993 en 308 en un móvil, donde se esconden 1.685.
 *   · Informes, solo en móvil: 720 px en 355.
 *
 * En Personal, la columna que queda cortada justo en el borde es «Campañas y
 * proyectos». Alguien puede no enterarse nunca de que ese permiso existe: la
 * tabla se ve entera, con su última columna pegada al canto, y nada sugiere
 * que haya más.
 *
 * ============================================================================
 * POR QUÉ NO SE RESUELVE SOLO CON CSS
 * ============================================================================
 *
 * El truco clásico es pintar una sombra en el fondo del contenedor con
 * `background-attachment: local`, que se esconde sola al llegar al final. No
 * vale aquí: las celdas de estas tablas son BLANCAS OPACAS —medido—, y el
 * fondo del contenedor va por detrás de ellas. La sombra quedaría tapada.
 *
 * Y «¿hay más a la derecha?» no se puede preguntar en CSS. Así que se mide en
 * el navegador, que es quien lo sabe.
 *
 * ============================================================================
 * LO QUE AÑADE, Y POR QUÉ CADA COSA
 * ============================================================================
 *
 *   · UN AVISO EN TEXTO, solo cuando sobra tabla, y que dice hacia dónde
 *     sigue. Un degradado en el borde es más bonito y no se puede leer en
 *     voz alta; esto se lee.
 *   · `tabindex="0"` y `role="region"` CUANDO se desborda. Una zona que se
 *     desliza y no se puede enfocar no se puede recorrer con el teclado: con
 *     ratón se arrastra y con teclado no hay manera de llegar a la última
 *     columna. Y solo cuando se desborda, porque una parada de tabulador que
 *     no lleva a ninguna parte estorba a quien navega así.
 *
 * Se vuelve a medir al cambiar el tamaño de la ventana y al cambiar la propia
 * tabla —un filtro quita columnas y deja de sobrar—, con `ResizeObserver`
 * sobre el contenedor y sobre lo que lleva dentro.
 */
export default function TablaAncha({
  children,
  className = '',
  /** Qué es esta tabla, para quien la oiga anunciada al llegar con el teclado. */
  nombre,
}: {
  children: ReactNode
  className?: string
  nombre: string
}) {
  const caja = useRef<HTMLDivElement>(null)
  const [sobra, setSobra] = useState(0)
  const [quedaDerecha, setQuedaDerecha] = useState(false)

  const mirar = useCallback(() => {
    const e = caja.current
    if (!e) return
    /*
     * UN PÍXEL DE MARGEN. `scrollWidth` y `clientWidth` se redondean distinto
     * según el zoom del navegador, y sin margen una tabla que cabe justa
     * enseñaba el aviso a unos sí y a otros no.
     */
    const dems = Math.max(0, e.scrollWidth - e.clientWidth)
    setSobra(dems > 1 ? dems : 0)
    setQuedaDerecha(e.scrollLeft + e.clientWidth < e.scrollWidth - 1)
  }, [])

  useEffect(() => {
    const e = caja.current
    if (!e) return
    mirar()
    /* El contenedor cambia con la ventana; lo de dentro, con los filtros. */
    const ro = new ResizeObserver(mirar)
    ro.observe(e)
    if (e.firstElementChild) ro.observe(e.firstElementChild)
    e.addEventListener('scroll', mirar, { passive: true })
    return () => {
      ro.disconnect()
      e.removeEventListener('scroll', mirar)
    }
  }, [mirar])

  return (
    <>
      <div
        ref={caja}
        className={`table-card ${className}`.trim()}
        /*
         * Solo cuando sobra tabla: una parada de tabulador que no lleva a
         * ninguna parte estorba a quien navega con teclado.
         */
        tabIndex={sobra > 0 ? 0 : undefined}
        role={sobra > 0 ? 'region' : undefined}
        aria-label={sobra > 0 ? `${nombre}. Se desliza de lado para ver el resto.` : undefined}
      >
        {children}
      </div>
      {sobra > 0 && (
        <p className="tabla-ancha__aviso" aria-hidden="true">
          {quedaDerecha
            ? 'La tabla sigue a la derecha — deslízala para ver el resto.'
            : 'Has llegado al final de la tabla.'}
        </p>
      )}
    </>
  )
}

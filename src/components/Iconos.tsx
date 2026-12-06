/**
 * LOS DOS ICONOS QUE DICEN «QUIÉN ERES».
 *
 * ============================================================================
 * POR QUÉ ESTÁN AQUÍ Y NO DIBUJADOS EN CADA PANTALLA
 * ============================================================================
 *
 * Porque el mismo significado sale en DOS sitios y tiene que verse igual en los
 * dos:
 *
 *   · La pantalla de entrada (`/entrar`), donde se elige camino.
 *   · El botón «Mi área de hermano» de la barra de arriba del panel, para quien
 *     además de llevar la hermandad es hermano.
 *
 * Estaban dibujados a mano en cada fichero. Eso funciona hasta el día que se
 * cambia uno: el otro se queda con el dibujo viejo y nadie se da cuenta, porque
 * son dos pantallas que no se miran a la vez. Es el mismo motivo por el que la
 * marca vive en `Logo.tsx` y hay una prueba que impide copiarla.
 *
 * ----------------------------------------------------------------------------
 * POR QUÉ ESTOS DOS DIBUJOS
 * ----------------------------------------------------------------------------
 *
 * Han sido tres parejas. Primero una PERSONA genérica y un MALETÍN, los dos de
 * una librería de iconos: se entendían y podrían estar en cualquier
 * aplicación del mundo, y el maletín además decía lo que no era —una junta de
 * gobierno no es una oficina, no cobra y no ficha—.
 *
 * Después una MEDALLA y un LIBRO DE REGLAS, que ya eran de este mundo. Y
 * ahora:
 *
 *   · EL NAZARENO CON SU CIRIO es el hermano en la calle. No hay objeto que
 *     diga «soy hermano» mejor que la persona que sale.
 *
 *   · LA VARA Y LA PLUMA CRUZADAS son el cargo: la vara es el bastón de
 *     mando del cortejo y la pluma lo que firma las actas. Gobierno y
 *     escribanía, que es exactamente lo que hace quien entra por ahí.
 *
 * Siguen siendo PAREJA, que es la condición: dos cosas del mismo mundo que se
 * leen juntas.
 *
 * ----------------------------------------------------------------------------
 * LO QUE NO CABE A 24 px, Y POR QUÉ ESTO NO ES EL DIBUJO QUE LLEGÓ
 * ----------------------------------------------------------------------------
 *
 * Los dos vienen de dos láminas de 1024 px con mucho más detalle: el nazareno
 * lleva embozo, cruz al cuello y la llama del cirio dibujada; la vara remata
 * en una cruz florenzada de doce lóbulos.
 *
 * Nada de eso sobrevive a 24 px con un trazo de 1,7: un hueco de dos píxeles
 * se cierra y queda una mancha. Esto no es una reducción de aquellas láminas,
 * es un dibujo nuevo que dice lo mismo con lo que cabe. Si algún día hay que
 * enseñarlas grandes —una portada, un cartel— hay que usar las láminas, no
 * estos iconos ampliados.
 *
 * ----------------------------------------------------------------------------
 * DETALLES DE DIBUJO
 * ----------------------------------------------------------------------------
 *
 * Misma retícula (24) y mismo grosor de trazo (1,7) que el resto de iconos de
 * la aplicación, para que no canten al lado de los del menú. Las puntas van
 * redondeadas: la hendidura del plumín acaba en un trazo suelto y a tope
 * cuadrado parece cortada con tijera.
 *
 * Y se miran A LOS CUATRO TAMAÑOS a los que salen de verdad —160, 48, 24 y
 * 16— con `scripts/caza/ver-iconos.mjs`. Un icono se dibuja mirándolo grande
 * y se usa a 24: entre una cosa y otra se pierde la mitad. Las tres primeras
 * versiones del nazareno se leían como una letra «A» y no se vio hasta
 * pintarlas pequeñas.
 *
 * El color NO se decide aquí: va con `currentColor`, como la marca. En la
 * pantalla de entrada son dorados sobre granate y en la barra de arriba
 * heredan el color del botón.
 */

/** Lo común a los dos, para que no puedan separarse en el grosor ni la rejilla. */
const COMUN = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.7,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
} as const



/**
 * EL NAZARENO CON SU CIRIO.
 *
 * ============================================================================
 * QUÉ DIBUJA Y QUÉ SE HA DEJADO FUERA
 * ============================================================================
 *
 * El dibujo que llegó —a 1024 px— lleva capirote, los dos ojos, el embozo, la
 * caída del antifaz sobre los hombros, una cruz colgada al cuello y el cirio
 * al lado, con su llama. A 24 px eso no cabe: el embozo y la cruz quedan en
 * dos manchas de medio píxel y lo único que consiguen es ensuciar la
 * silueta, que es lo que de verdad se reconoce.
 *
 * Se queda: el capirote, los dos ojos, la caída sobre los hombros y el cirio.
 * El capirote solo ya es inconfundible; el cirio es lo que lo pone en la
 * calle y no en una fotografía.
 *
 * ============================================================================
 * LA LLAMA ES UN TRAZO, NO UNA FORMA CERRADA
 * ============================================================================
 *
 * Una llama cerrada a este tamaño es un punto negro. Dibujada con dos curvas
 * que se juntan arriba, se lee como llama incluso a 16 px, que es como sale
 * en el botón de la barra.
 */
export function IconoNazareno() {
  return (
    <svg {...COMUN}>
      {/*
        PICO, CUELLO Y HOMBROS, EN UN SOLO CONTORNO.

        El cuello es lo que hace que esto sea una persona y no un cono. Sin
        él —sin que la silueta se estreche a la altura de la barbilla y se
        vuelva a abrir— el icono es un triángulo, y a 24 px un triángulo es
        una señal de tráfico. Los ojos ayudan en grande, pero a 16 px se
        pierden: lo único que aguanta a ese tamaño es la silueta, así que la
        silueta tiene que decirlo todo.
      */}
      <path d="M12 2.2 9.1 13.9c-.2 1.6-.1 2.4.35 3.1-2.1 1-4.3 2.4-5.65 5.1h16.4c-1.35-2.7-3.55-4.1-5.65-5.1.45-.7.55-1.5.35-3.1L12 2.2Z" />
      {/*
        LOS OJOS, DOS PUNTOS. Dos rayas a la misma altura el ojo las une y
        lee un travesaño: dentro de una silueta en punta, eso es una «A», y
        así se leyeron las tres primeras versiones de este icono.
      */}
      <path d="M10.7 12.7h.01M13.3 12.7h.01" />
    </svg>
  )
}

/**
 * LA VARA Y LA PLUMA, CRUZADAS.
 *
 * ============================================================================
 * POR QUÉ ESTE PAR Y NO UN MALETÍN
 * ============================================================================
 *
 * Quien entra por aquí es secretaría y junta de gobierno. La VARA es el
 * bastón de mando que llevan en el cortejo —con su cruz arriba— y la PLUMA es
 * con lo que se firman las actas. Cruzadas, se leen como un escudo de cargo:
 * gobierno y escribanía, que es exactamente lo que hace esa gente.
 *
 * Y son del mismo mundo que el nazareno de al lado. Ese era el fallo del
 * maletín que había antes: una junta de gobierno no es una oficina.
 *
 * ============================================================================
 * LA CRUZ DE LA VARA, SIMPLIFICADA
 * ============================================================================
 *
 * En el dibujo que llegó es una cruz florenzada, con los brazos rematados en
 * tres lóbulos cada uno. A 24 px eso son doce curvas en un espacio de cuatro
 * píxeles: se convierte en un borrón. Aquí es una cruz griega con el nudo de
 * la vara debajo, que a este tamaño se lee como lo que es.
 */
export function IconoVaraYPluma() {
  return (
    <svg {...COMUN}>
      {/* La vara: de su cruz, arriba a la izquierda, a la contera abajo. */}
      <path d="M7.4 7.8 16.6 20.8" />
      {/* La cruz, de brazos largos: corta se convierte en un cuadrado. */}
      <path d="M6.7 2.6v4.8M4.2 4.6h5" />
      {/* La pluma: la caña, cruzando a la vara. */}
      <path d="M15.3 9.1 7 20.8" />
      {/*
        EL PLUMÍN, CON HOMBROS.

        Un triángulo a secas con el trazo de 1,7 se rellena y queda una punta
        de flecha —fue la versión anterior—. Lo que distingue un plumín de
        una flecha no es el hueco de dentro, que a este tamaño no sobrevive:
        son los HOMBROS, el ensanche donde el plumín se monta en la caña.
        Dibujados, se lee plumín aunque el interior se cierre.
      */}
      <path d="M13.3 8 19.9 2.6 17.4 10.6Z" />
      {/* La hendidura, del pico hacia la base. */}
      <path d="M19.9 2.6 16.8 6.4" />
    </svg>
  )
}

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

/* ===========================================================================
 * LOS ICONOS DE LAS CIFRAS.
 * ===========================================================================
 *
 * La propuesta de interfaz pone un cuadradito teñido con un dibujo a la
 * izquierda de cada cifra de cabecera. Viven aquí por lo mismo que los dos de
 * arriba: «cobrado» sale en Papeletas, en Cuotas y en Tesorería, y si cada
 * pantalla se lo dibuja, el día que se cambie uno los otros se quedan con el
 * viejo y nadie lo ve, porque no se miran a la vez.
 *
 * Son de línea, como todos los de la aplicación, y heredan el color: el tono
 * lo pone el cuadradito de detrás, no el trazo.
 * ========================================================================= */

/** Una papeleta de sitio: el billete con su muesca. */
export function IconoPapeleta() {
  return (
    <svg {...COMUN}>
      <path d="M3 8.5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v1.2a2.3 2.3 0 0 0 0 4.6v1.2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-1.2a2.3 2.3 0 0 0 0-4.6Z" />
      <path d="M14 7.4v9.2" strokeDasharray="1.6 1.9" />
    </svg>
  )
}

/** Dinero cobrado: monedas apiladas, de canto. */
export function IconoMonedas() {
  return (
    <svg {...COMUN}>
      <ellipse cx="12" cy="6.6" rx="7.5" ry="2.9" />
      <path d="M4.5 6.6v4.4c0 1.6 3.36 2.9 7.5 2.9s7.5-1.3 7.5-2.9V6.6" />
      <path d="M4.5 11v4.4c0 1.6 3.36 2.9 7.5 2.9s7.5-1.3 7.5-2.9V11" />
    </svg>
  )
}

/** Hecho: el visto dentro de su círculo. */
export function IconoHecho() {
  return (
    <svg {...COMUN}>
      <circle cx="12" cy="12" r="8.6" />
      <path d="m8.2 12.3 2.6 2.6 5-5.4" />
    </svg>
  )
}

/** Algo que mirar: el triángulo de aviso. */
export function IconoAviso() {
  return (
    <svg {...COMUN}>
      <path d="M10.6 3.9 2.9 17.3A1.6 1.6 0 0 0 4.3 19.7h15.4a1.6 1.6 0 0 0 1.4-2.4L13.4 3.9a1.6 1.6 0 0 0-2.8 0Z" />
      <path d="M12 9.3v4" />
      <path d="M12 16.2h.01" />
    </svg>
  )
}

/** Hermanos: dos siluetas. El censo, la gente. */
export function IconoHermanos() {
  return (
    <svg {...COMUN}>
      <circle cx="9" cy="8" r="3.4" />
      <path d="M2.8 20c0-3.4 2.8-5.4 6.2-5.4s6.2 2 6.2 5.4" />
      <path d="M16.4 5.2a3.4 3.4 0 0 1 0 6.3" />
      <path d="M18 14.9c2.1.5 3.6 2.1 3.6 4.4" />
    </svg>
  )
}

/** Un alta nueva: la silueta con su cruz. */
export function IconoAltaNueva() {
  return (
    <svg {...COMUN}>
      <circle cx="10" cy="8" r="3.6" />
      <path d="M3.6 20c0-3.5 2.9-5.6 6.4-5.6 1.2 0 2.3.25 3.2.7" />
      <path d="M18 14.6v5.2M15.4 17.2h5.2" />
    </svg>
  )
}

/** Un escudo: la identidad de la hermandad. */
export function IconoEscudo() {
  return (
    <svg {...COMUN}>
      <path d="M12 3.1 4.6 5.8v6c0 4.3 3 7.6 7.4 9.1 4.4-1.5 7.4-4.8 7.4-9.1v-6Z" />
      <path d="M12 8.2v5.6M9.6 10.4h4.8" />
    </svg>
  )
}

/** Una paleta de pintor: los colores de la casa. */
export function IconoPaleta() {
  return (
    <svg {...COMUN}>
      <path d="M12 3.2c-4.9 0-8.8 3.6-8.8 8.1 0 4.5 3.9 8.1 8.8 8.1.9 0 1.6-.7 1.6-1.6 0-.4-.17-.8-.44-1.1a1.6 1.6 0 0 1 1.2-2.7h1.9c2.6 0 4.6-2 4.6-4.5 0-3.6-3.6-6.3-8.8-6.3Z" />
      <path d="M7.4 11.5h.01M10.1 8.1h.01M14.3 8.1h.01" />
    </svg>
  )
}

/** Un documento: los papeles, lo que se firma y se presenta. */
export function IconoDocumento() {
  return (
    <svg {...COMUN}>
      <path d="M13.6 3.2H7a2 2 0 0 0-2 2v13.6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8.6Z" />
      <path d="M13.6 3.2v5.4H19" />
      <path d="M8.6 13h6.8M8.6 16.4h4.6" />
    </svg>
  )
}

/** Entra dinero: la flecha que sube. */
export function IconoEntra() {
  return (
    <svg {...COMUN}>
      <path d="M6.4 17.6 17.6 6.4" />
      <path d="M9.6 6.4h8v8" />
    </svg>
  )
}

/** Sale dinero: la flecha que baja. */
export function IconoSale() {
  return (
    <svg {...COMUN}>
      <path d="M6.4 6.4 17.6 17.6" />
      <path d="M17.6 9.6v8h-8" />
    </svg>
  )
}

/** Cuadrar cuentas: la balanza. */
export function IconoBalanza() {
  return (
    <svg {...COMUN}>
      <path d="M12 4.2v15.6M7 19.8h10" />
      <path d="M4.4 9.4h15.2M7.6 8.6 4.4 9.4 7.6 8.6Z" />
      <path d="M4.4 9.4 2 14.6a2.7 2.7 0 0 0 4.8 0Z" />
      <path d="M19.6 9.4 22 14.6a2.7 2.7 0 0 1-4.8 0Z" />
      <path d="M12 6.4 4.4 9.4M12 6.4l7.6 3" />
    </svg>
  )
}

/** Un recibo: lo que se emite y se cobra. */
export function IconoRecibo() {
  return (
    <svg {...COMUN}>
      <path d="M5.4 3.2v17.6l2.2-1.5 2.2 1.5 2.2-1.5 2.2 1.5 2.2-1.5 2.2 1.5V3.2Z" />
      <path d="M8.8 8.4h6.4M8.8 12.2h4.2" />
    </svg>
  )
}

/** El tiempo que falta: el reloj. */
export function IconoReloj() {
  return (
    <svg {...COMUN}>
      <circle cx="12" cy="12" r="8.6" />
      <path d="M12 7.2V12l3.2 1.9" />
    </svg>
  )
}

/** Un porcentaje. */
export function IconoPorcentaje() {
  return (
    <svg {...COMUN}>
      <path d="M18.6 5.4 5.4 18.6" />
      <circle cx="7.8" cy="7.8" r="2.4" />
      <circle cx="16.2" cy="16.2" r="2.4" />
    </svg>
  )
}

/** Capas apiladas: los tramos, los proyectos, lo que va por partes. */
export function IconoCapas() {
  return (
    <svg {...COMUN}>
      <path d="M12 3.4 2.9 8 12 12.6 21.1 8Z" />
      <path d="m2.9 12.6 9.1 4.6 9.1-4.6" />
      <path d="m2.9 17 9.1 4.6 9.1-4.6" />
    </svg>
  )
}

/** Un candado: quién puede entrar. */
export function IconoCandado() {
  return (
    <svg {...COMUN}>
      <rect x="4.6" y="10.4" width="14.8" height="10.2" rx="2.2" />
      <path d="M8.2 10.4V7.6a3.8 3.8 0 0 1 7.6 0v2.8" />
    </svg>
  )
}

/** Un portapapeles: la lista de cosas que repasar. */
export function IconoLista() {
  return (
    <svg {...COMUN}>
      <rect x="5" y="4.6" width="14" height="16" rx="2" />
      <path d="M9 3.2h6v3H9Z" />
      <path d="M8.8 11h6.4M8.8 15h4.2" />
    </svg>
  )
}

/** Un calendario: la agenda. */
export function IconoCalendario() {
  return (
    <svg {...COMUN}>
      <rect x="3.6" y="5.2" width="16.8" height="15.4" rx="2.2" />
      <path d="M3.6 10h16.8M8.4 3.2v4M15.6 3.2v4" />
    </svg>
  )
}

/** Un visto dentro de una casilla: lo que ya está hecho. */
export function IconoTarea() {
  return (
    <svg {...COMUN}>
      <rect x="4" y="4" width="16" height="16" rx="3" />
      <path d="m8.4 12.2 2.6 2.6 4.6-5" />
    </svg>
  )
}

/** Un embudo: los filtros, lo que deja pasar y lo que no. */
export function IconoEmbudo() {
  return (
    <svg {...COMUN}>
      <path d="M3.4 4.6h17.2l-6.6 7.8v6.4l-4 2.6v-9Z" />
    </svg>
  )
}

/** Un megáfono: lo que se anuncia, los comunicados. */
export function IconoMegafono() {
  return (
    <svg {...COMUN}>
      <path d="M3.4 9.6v4.8h3.4l6.4 4.2V5.4L6.8 9.6Z" />
      <path d="M17 9a4.2 4.2 0 0 1 0 6" />
      <path d="M19.6 6.6a7.6 7.6 0 0 1 0 10.8" />
    </svg>
  )
}

/** Un avión de papel: lo ya enviado. */
export function IconoEnviado() {
  return (
    <svg {...COMUN}>
      <path d="M21.4 3.2 2.6 10.4l7 2.8Z" />
      <path d="M21.4 3.2 9.6 13.2l1.2 7.2 3-4.1Z" />
    </svg>
  )
}

/** Un mundo con sus meridianos: lo que sale a internet. */
export function IconoGlobo() {
  return (
    <svg {...COMUN}>
      <circle cx="12" cy="12" r="8.6" />
      <path d="M3.4 12h17.2" />
      <path d="M12 3.4c2.2 2.4 3.4 5.4 3.4 8.6s-1.2 6.2-3.4 8.6c-2.2-2.4-3.4-5.4-3.4-8.6S9.8 5.8 12 3.4Z" />
    </svg>
  )
}

/** Una caja de archivo: los enseres, lo guardado. */
export function IconoCaja() {
  return (
    <svg {...COMUN}>
      <path d="M3.2 7.6 12 3.4l8.8 4.2v8.8L12 20.6l-8.8-4.2Z" />
      <path d="M3.2 7.6 12 11.8l8.8-4.2M12 11.8v8.8" />
    </svg>
  )
}

/** Un pincel: restaurar, lo que hay que arreglar. */
export function IconoPincel() {
  return (
    <svg {...COMUN}>
      <path d="M18.4 3.6a2.4 2.4 0 0 1 2 4l-7.6 7.6-3.4-3.4Z" />
      <path d="M9.4 11.8 7 14.2c-1 1-1.2 2.4-1.8 3.4-.4.7-1 1.2-1.8 1.4 1.3 1.3 3.2 1.6 4.6.8 1-.6 1.6-1.6 2.4-2.4l2.4-2.4Z" />
    </svg>
  )
}

/** Un billete con flecha: lo que sale prestado. */
export function IconoPrestamo() {
  return (
    <svg {...COMUN}>
      <rect x="3" y="6.4" width="18" height="11.2" rx="2" />
      <path d="M8.4 12h7.2M13.2 9.6 15.6 12l-2.4 2.4" />
    </svg>
  )
}

/** Un escudo con visto: lo asegurado, lo que está cubierto. */
export function IconoAsegurado() {
  return (
    <svg {...COMUN}>
      <path d="M12 3.2 4.8 5.8v5.8c0 4.1 2.9 7.3 7.2 8.7 4.3-1.4 7.2-4.6 7.2-8.7V5.8Z" />
      <path d="m9 11.8 2.2 2.2 4-4.2" />
    </svg>
  )
}

/** Un archivador: el archivo documental. */
export function IconoArchivador() {
  return (
    <svg {...COMUN}>
      <path d="M3 7.4h18v11.2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z" />
      <path d="M3 7.4 4.6 4h14.8L21 7.4" />
      <path d="M9.6 12h4.8" />
    </svg>
  )
}

/** Un documento con cruz: lo que acaba de entrar. */
export function IconoDocumentoNuevo() {
  return (
    <svg {...COMUN}>
      <path d="M13.6 3.2H7a2 2 0 0 0-2 2v13.6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8.6Z" />
      <path d="M13.6 3.2v5.4H19" />
      <path d="M12 11.8v5.2M9.4 14.4h5.2" />
    </svg>
  )
}

/** Una cesta de la compra: la tienda, la caja. */
export function IconoCesta() {
  return (
    <svg {...COMUN}>
      <path d="M3.4 8.6h17.2l-1.6 9.4a2 2 0 0 1-2 1.6H7a2 2 0 0 1-2-1.6Z" />
      <path d="M8.4 8.6 12 3.6l3.6 5" />
    </svg>
  )
}

/*
  LOS TRES QUE FALTABAN PARA LOS FILTROS DE ESTADO.
  ---------------------------------------------------------------------------
  Los filtros de Tesorería ya llevan su dibujo: en una fila de cinco pastillas
  iguales hay que leerlas todas para encontrar «Gastos», y con la flecha se ve
  sin leer. Al llevar lo mismo a Papeletas, Cuotas y Cortejo aparecieron tres
  significados que no tenían dibujo, y estirar uno que ya existe habría roto
  la regla que sostiene todo esto: EL MISMO DIBUJO SIGNIFICA LO MISMO EN TODA
  LA APLICACIÓN. La balanza es «por conciliar» en Tesorería; no puede ser
  además «excede aforo» en Cortejo.
*/

/** Un círculo tachado: no aplica, está fuera de la cuenta. */
export function IconoNoAplica() {
  return (
    <svg {...COMUN}>
      <circle cx="12" cy="12" r="8.6" />
      <path d="m6.2 17.8 11.6-11.6" />
    </svg>
  )
}

/** Una flecha que da media vuelta: lo que vino y se volvió. */
export function IconoDevuelto() {
  return (
    <svg {...COMUN}>
      <path d="M8.6 5.4 4.2 9.8l4.4 4.4" />
      <path d="M4.2 9.8h10.2a5 5 0 0 1 0 10H9" />
    </svg>
  )
}

/** Una caja con algo que se sale por arriba: pasa de lo que cabe. */
export function IconoDesborde() {
  return (
    <svg {...COMUN}>
      <path d="M4.4 12.6v5.6a2 2 0 0 0 2 2h11.2a2 2 0 0 0 2-2v-5.6" />
      <path d="M12 15.4V3.6" />
      <path d="m7.8 7.8 4.2-4.2 4.2 4.2" />
    </svg>
  )
}

/*
  LOS DIBUJOS DE LAS CATEGORÍAS.
  ---------------------------------------------------------------------------
  Los filtros de Comunicados, Archivo e Inventario no son estados —pagado,
  pendiente, en mora— sino CATEGORÍAS: un canal, un tipo de papel, una clase
  de enser. Y esas categorías las edita cada hermandad: salen de `useLista`
  sobre un catálogo, con unos valores de fábrica que se pueden cambiar.

  Eso obliga a algo que los filtros de estado no necesitaban: una pastilla con
  un valor que NO conocemos tiene que llevar dibujo igual. Si no, la hermandad
  que renombre «Orfebrería» a «Plata» se encuentra una fila con cinco dibujos
  y un hueco, que se lee como un fallo. Por eso existe `IconoEtiqueta`: es el
  dibujo de «una categoría, sin más», y lo lleva todo lo que no reconocemos.
*/

/** Una etiqueta colgando: una categoría cualquiera, la que sea. */
export function IconoEtiqueta() {
  return (
    <svg {...COMUN}>
      <path d="M3.6 11.4V4.8a1.2 1.2 0 0 1 1.2-1.2h6.6l9 9-7.8 7.8-9-9Z" />
      <path d="M7.6 7.6h.01" />
    </svg>
  )
}

/** Un sobre: el correo. */
export function IconoSobre() {
  return (
    <svg {...COMUN}>
      <rect x="2.8" y="5" width="18.4" height="14" rx="2" />
      <path d="m3.4 6.4 8.6 6.2 8.6-6.2" />
    </svg>
  )
}

/** Un teléfono de mano: el mensaje corto. */
export function IconoMovil() {
  return (
    <svg {...COMUN}>
      <rect x="6.6" y="2.6" width="10.8" height="18.8" rx="2.4" />
      <path d="M10.6 18.4h2.8" />
    </svg>
  )
}

/** Dos bocadillos: una conversación, no un aviso suelto. */
export function IconoChat() {
  return (
    <svg {...COMUN}>
      <path d="M8.6 13.4H5.4L2.8 16V6.4a1.8 1.8 0 0 1 1.8-1.8h8.6a1.8 1.8 0 0 1 1.8 1.8v1.2" />
      <path d="M9.6 9.4h9.8a1.8 1.8 0 0 1 1.8 1.8v9.4l-2.6-2.6h-9a1.8 1.8 0 0 1-1.8-1.8v-5a1.8 1.8 0 0 1 1.8-1.8Z" />
    </svg>
  )
}

/** Una campanilla: el aviso que salta en el teléfono. */
export function IconoCampanilla() {
  return (
    <svg {...COMUN}>
      <path d="M18 8.4a6 6 0 1 0-12 0c0 6-2.4 7.6-2.4 7.6h16.8S18 14.4 18 8.4Z" />
      <path d="M13.8 19.6a2 2 0 0 1-3.6 0" />
    </svg>
  )
}

/** Tres puntos unidos: lo que se reparte por ahí fuera. */
export function IconoCompartir() {
  return (
    <svg {...COMUN}>
      <circle cx="18.2" cy="5.4" r="2.4" />
      <circle cx="5.8" cy="12" r="2.4" />
      <circle cx="18.2" cy="18.6" r="2.4" />
      <path d="m7.9 10.8 8.2-4.3M7.9 13.2l8.2 4.3" />
    </svg>
  )
}

/** Un libro abierto: las reglas. */
export function IconoLibro() {
  return (
    <svg {...COMUN}>
      <path d="M2.8 4.6h5.6a3.2 3.2 0 0 1 3.6 3.2v11.6a2.4 2.4 0 0 0-2.6-1.8H2.8Z" />
      <path d="M21.2 4.6h-5.6a3.2 3.2 0 0 0-3.6 3.2v11.6a2.4 2.4 0 0 1 2.6-1.8h6.6Z" />
    </svg>
  )
}

/** Una pluma sobre una línea: lo que se firma. */
export function IconoFirma() {
  return (
    <svg {...COMUN}>
      <path d="M3.6 20.4h16.8" />
      <path d="M5.6 16.4 16.2 5.8a2.3 2.3 0 0 1 3.2 3.2L8.8 19.6l-4 1 .8-4.2Z" />
    </svg>
  )
}

/** Un papel doblado con sus líneas: el boletín que se reparte. */
export function IconoPeriodico() {
  return (
    <svg {...COMUN}>
      <path d="M4.4 5.4h12.2v14H6.2a1.8 1.8 0 0 1-1.8-1.8Z" />
      <path d="M16.6 8.6h3v8.8a2.2 2.2 0 0 1-2.2 2.2" />
      <path d="M7.2 8.6h6.6M7.2 11.6h6.6M7.2 14.6h4" />
    </svg>
  )
}

/** Una carpeta: el expediente, con lo suyo dentro. */
export function IconoCarpeta() {
  return (
    <svg {...COMUN}>
      <path d="M3.4 7.4a2 2 0 0 1 2-2h3.8l2 2.4h7.4a2 2 0 0 1 2 2v8.8a2 2 0 0 1-2 2H5.4a2 2 0 0 1-2-2Z" />
    </svg>
  )
}

/*
  Un cáliz: la orfebrería.

  SEGUNDA VERSIÓN, Y POR QUÉ. El primero tenía la copa estrecha y el pie
  dibujado con una curva, y a 15 px —que es el tamaño al que sale dentro de
  una pastilla de filtro— se leía como un RELOJ DE ARENA. Medido en la foto,
  no deducido. Copa ancha y poco honda, pie de dos rayas rectas: menos dibujo
  y se reconoce.
*/
export function IconoCaliz() {
  return (
    <svg {...COMUN}>
      <path d="M4.6 3.8h14.8c0 5-3.3 7.6-7.4 7.6S4.6 8.8 4.6 3.8Z" />
      <path d="M12 11.4v6.4" />
      <path d="M7.2 20.2h9.6" />
    </svg>
  )
}

/*
  Un paño colgado, con el borde de abajo ondulado: lo textil.

  SEGUNDA VERSIÓN. El primero llevaba dos pliegues dentro y una caída curva, y
  a 15 px los tres trazos se juntaban en una mancha que parecía un cubo. Sin
  pliegues y con la onda más marcada se reconoce la tela.
*/
export function IconoTextil() {
  return (
    <svg {...COMUN}>
      <path d="M4.2 3.6h15.6v11.8c-1.3 0-1.3 2.6-2.6 2.6s-1.3-2.6-2.6-2.6-1.3 2.6-2.6 2.6-1.3-2.6-2.6-2.6-1.3 2.6-2.6 2.6S5.5 15.4 4.2 15.4Z" />
    </svg>
  )
}

/*
  Un cirio encendido: el enser de culto.

  La llama va SEPARADA del cuerpo y el cuerpo es ancho: juntos y estrechos,
  a 15 px el conjunto se leía como un frasco.
*/
export function IconoCirio() {
  return (
    <svg {...COMUN}>
      <path d="M12 2.2s2.6 2.2 2.6 3.9a2.6 2.6 0 0 1-5.2 0C9.4 4.4 12 2.2 12 2.2Z" />
      <rect x="7.6" y="10.2" width="8.8" height="11.2" rx="1.6" />
    </svg>
  )
}

/*
  Una túnica colgada: hombros anchos, cuerpo recto y el cuello en medio.

  SEGUNDA VERSIÓN, Y ESTA SÍ QUE HACÍA FALTA. La primera llevaba el capirote
  encima, y a 15 px el cono con el cuerpo debajo se leía exactamente como un
  CANDADO. Fuera el capirote: la prenda sola se reconoce, y además es lo que
  se guarda en el almacén —el capirote va aparte—.
*/
export function IconoTunica() {
  return (
    <svg {...COMUN}>
      <path d="M9 3.2 4.2 6.4l1.8 4 2-1v9.4h8V9.4l2 1 1.8-4L15 3.2Z" />
      <path d="M9 3.2a3 3 0 0 0 6 0" />
    </svg>
  )
}

/*
  Un sillón de frente: respaldo, brazos, asiento y dos patas.

  TERCERA VERSIÓN, y las dos anteriores están aquí porque cuestan tiempo:
  la primera era una silla de frente hecha con dos verticales y dos
  horizontales, y a 15 px era una H; la segunda, la misma silla de perfil,
  y la pata izquierda caía JUSTO en la línea del respaldo, así que se veía
  un palo largo y una rayita, un «⊢». Lo que sobrevive a 15 px no son los
  trazos: es la SILUETA. El sillón la tiene y la silla no.
*/
export function IconoMueble() {
  return (
    <svg {...COMUN}>
      <path d="M5.6 10.6V6.8a2.2 2.2 0 0 1 2.2-2.2h8.4a2.2 2.2 0 0 1 2.2 2.2v3.8" />
      <path d="M3.9 10.6a2.1 2.1 0 0 1 2.1 2.1v2.1h12v-2.1a2.1 2.1 0 1 1 4.2 0v6.1H1.8v-6.1a2.1 2.1 0 0 1 2.1-2.1Z" />
    </svg>
  )
}

/*
  Una impresora: lo que sale en papel.

  Hacía falta porque el panel de la papeleta elegía entre la versión de móvil
  y la física con DOS EMOJIS —📱 y 🖨️—, y un emoji no es un icono: lo dibuja
  el sistema operativo, así que cada persona ve uno distinto, no hereda el
  color del texto y al lado de los treinta y tres dibujos de esta casa
  desentona como una pegatina.
*/
export function IconoImprimir() {
  return (
    <svg {...COMUN}>
      <path d="M6.6 9.2V3.6h10.8v5.6" />
      <path d="M6.6 17.4H4.8a1.8 1.8 0 0 1-1.8-1.8v-4.6a1.8 1.8 0 0 1 1.8-1.8h14.4a1.8 1.8 0 0 1 1.8 1.8v4.6a1.8 1.8 0 0 1-1.8 1.8h-1.8" />
      <rect x="6.6" y="14.4" width="10.8" height="6" rx="1" />
    </svg>
  )
}

/*
  Una chincheta de mapa: dónde es.

  Otro emoji menos. El panel del evento ponía «📍 Casa de hermandad», y un
  emoji lo dibuja el sistema operativo: cada persona ve uno distinto, no
  hereda el color del texto —el de la chincheta sale rojo chillón al lado de
  un gris— y desentona entre los demás dibujos de esta casa.
*/
export function IconoLugar() {
  return (
    <svg {...COMUN}>
      <path d="M12 21.4s7-5.6 7-11a7 7 0 1 0-14 0c0 5.4 7 11 7 11Z" />
      <circle cx="12" cy="10.2" r="2.6" />
    </svg>
  )
}

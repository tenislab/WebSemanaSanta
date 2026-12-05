/**
 * EL ORDEN DE LA LISTA DE PAPELETAS.
 *
 * ============================================================================
 * EL DESPLEGABLE QUE NO ORDENABA NADA
 * ============================================================================
 *
 * La pantalla tenía un desplegable con dos opciones —«Por nº de hermano» y
 * «Por antigüedad»— y las dos daban LA MISMA LISTA.
 *
 * El número de hermano es el puesto en el escalafón, y el escalafón se lleva
 * por antigüedad: el nº 1 es el hermano más antiguo. Así que ordenar por
 * antigüedad y desempatar por número —que era literalmente lo que hacía el
 * código— es ordenar por número dando un rodeo.
 *
 * No es una pega de gusto: un control que promete dos cosas y hace una sola
 * se prueba, no cambia nada, y a partir de ahí quien lo usa deja de fiarse de
 * los demás controles de la pantalla.
 *
 * DONDE SÍ SE SEPARAN LOS DOS DATOS, que no es lo mismo que decir que son
 * iguales siempre:
 *
 *   · `antiguedad` es el AÑO de alta; `numero` es el PUESTO.
 *   · Quien no tiene número —un hermano civil, uno de baja— se iba al final
 *     con el `|| Infinity` en las dos ramas, así que ahí tampoco cambiaban.
 *   · En una hermandad que haya renumerado mal, los dos se separan de verdad.
 *     Y ahí la lista buena sigue siendo la del número, porque es la que se
 *     usa para repartir el cortejo: el reparto va por número, no por año.
 *
 * Por eso el que se queda es el número, y no al revés.
 */
export default async function ({ cargar, caso }) {
  const { fuente, fuenteDeLasPapeletas, sinComentarios } = await import('./fuentes.mjs')
  const bruta = await fuenteDeLasPapeletas()
  /*
   * SIN COMENTARIOS: el comentario que explica por qué se quitó el
   * desplegable nombra sus dos opciones, así que buscándolas en la fuente con
   * comentarios estas comprobaciones se quedarían VERDES con el desplegable
   * puesto otra vez. Ya ha pasado cinco veces en este repositorio.
   */
  const p = sinComentarios(bruta)

  caso('la pantalla de papeletas sigue siendo esta (si no, esto no vigila nada)',
    true, /papeletas/i.test(p) && p.length > 5000)

  /* --- EL DESPLEGABLE NO VUELVE --- */
  caso('no hay desplegable de orden', false, /<option value="antiguedad">/.test(p))
  caso('ni su opción por número', false, /<option value="numero">/.test(p))
  caso('ni el estado que lo guardaba', false, /setOrden/.test(p))

  /*
   * --- Y LA LISTA SIGUE ORDENADA POR NÚMERO ---
   *
   * ESTO SE MIRA FICHERO A FICHERO, Y NO EN LA PANTALLA PEGADA. Al romperlo a
   * propósito se quedó VERDE: `papeletas/impresion.ts` tiene la MISMA línea de
   * orden —el listado impreso se ordena igual que el de la pantalla, que es lo
   * correcto—, así que buscándola en los dos ficheros pegados la encontraba
   * allí aunque en la tabla ya no estuviera.
   *
   * De paso sale gratis un guardia que no había: que los dos sigan ordenando
   * IGUAL. El día que uno cambie y el otro no, el papel que se lleva al
   * reparto dirá otra cosa que la pantalla desde la que se ha impreso.
   */
  const ORDEN_POR_NUMERO = /\.sort\(\(a, b\) => \(a\.hermano\.numero \|\| Infinity\) - \(b\.hermano\.numero \|\| Infinity\)\)/
  const tabla = sinComentarios(await fuente('src/pages/app/Papeletas.tsx'))
  const impreso = sinComentarios(await fuente('src/pages/app/papeletas/impresion.ts'))
  caso('la tabla de la pantalla se ordena por número de hermano', true, ORDEN_POR_NUMERO.test(tabla))
  caso('y el listado que se imprime, exactamente igual', true, ORDEN_POR_NUMERO.test(impreso))
  /*
   * EL `|| Infinity` ES LA MITAD QUE IMPORTA. Sin él, quien no tiene número
   * —un hermano civil, uno de baja— entra como 0 y se pone EL PRIMERO de la
   * lista, por delante del nº 1. Es el tipo de cosa que no da error y que se
   * ve el día que alguien imprime el listado para el reparto.
   */
  caso('quien no tiene número se va al final, no al principio', true,
    /a\.hermano\.numero \|\| Infinity/.test(tabla))

  /*
   * --- LA COLUMNA DE ANTIGÜEDAD SE QUEDA ---
   *
   * Se quitó el ORDEN, no el dato. El año de alta se sigue viendo en su
   * columna: es lo que mira secretaría para resolver un empate a mano.
   */
  caso('la columna de antigüedad sigue en la tabla', true, /<th[^>]*>Antigüedad<\/th>/.test(p))
}

/**
 * CUÁNTAS FILAS POR PÁGINA, A ELECCIÓN.
 *
 * ============================================================================
 * CIEN SIGUEN SIENDO CIEN
 * ============================================================================
 *
 * El número está medido y es el que hace que una hermandad normal no note
 * nada: por debajo de cien filas ni siquiera aparece el paginador, así que el
 * censo de una de ochenta se ve igual que antes de que esto existiera. Eso no
 * se toca, y hay una comprobación aquí abajo que lo vigila.
 *
 * Lo que faltaba es que cien no le vale a todo el mundo. En un portátil de
 * trece pulgadas son diez pantallas de rueda hasta el pie; en Tesorería,
 * donde se repasa el extracto apunte a apunte, veinticinco se revisan de una
 * sentada. Y al revés: para repasar el censo entero, doscientas cincuenta.
 *
 * ============================================================================
 * SE RECUERDA, Y PARA TODAS LAS TABLAS A LA VEZ
 * ============================================================================
 *
 * Una sola clave para toda la aplicación y no una por pantalla: quien trabaja
 * en un portátil estrecho lo hace en Hermanos, en Cuotas y en Tesorería, y
 * tener que elegirlo cinco veces —y que se le olvide en la sexta— es peor que
 * no poder elegirlo.
 */
export default async function ({ cargar, caso }) {
  const { POR_PAGINA, TAMANOS_DE_PAGINA, tamanoGuardado, cuentaDePaginas } = await cargar('src/lib/paginar.ts')
  const { fuente, sinComentarios } = await import('./fuentes.mjs')
  const pag = sinComentarios(await fuente('src/components/Paginador.tsx'))
  const lib = sinComentarios(await fuente('src/lib/paginar.ts'))

  /* LO QUE NO SE PUEDE MOVER. */
  caso('cien siguen siendo cien por defecto', 100, POR_PAGINA)
  caso('y cien es uno de los tamaños que se ofrecen', true, TAMANOS_DE_PAGINA.includes(100))
  caso('los tamaños van de menos a más', true,
    TAMANOS_DE_PAGINA.every((n, i) => i === 0 || n > TAMANOS_DE_PAGINA[i - 1]))

  /*
   * UNA HERMANDAD PEQUEÑA NO VE NADA. Con ochenta filas y el tope en cien
   * hay UNA página, y el paginador —donde vive el selector— no se pinta.
   */
  caso('con ochenta filas y cien de tope, una sola página', 1, cuentaDePaginas(80, 1, 100, false).paginas)
  caso('el paginador no sale con una sola página', true, /if \(p\.paginas <= 1 && !p\.todas\) return null/.test(pag))
  caso('y el selector vive dentro del paginador', true, /className="paginador__tamano"/.test(pag))

  /*
   * UN VALOR RARO EN EL ALMACÉN NO PUEDE DEJAR UNA TABLA EN BLANCO. Si
   * alguien mete «0» o «abc» a mano, se ignora y se usa el de por defecto.
   */
  caso('solo se acepta uno de los tamaños ofrecidos', true,
    /\(TAMANOS_DE_PAGINA as readonly number\[\]\)\.includes\(n\) \? n : null/.test(lib))
  /* Y en ventana privada, leer el almacén LANZA. Sin el try, la pantalla
     entera se cae por no poder leer una preferencia. */
  caso('y si el navegador no deja leer, no se cae', null, tamanoGuardado())
  caso('guardar tampoco se cae', true, /try \{ localStorage\.setItem\(CLAVE_TAMANO/.test(lib))

  /*
   * A LA PRIMERA PÁGINA AL CAMBIAR EL TAMAÑO. Estando en la 7 de 10 y
   * pasando de 100 a 250, la 7 ya no existe y la tabla saldría vacía
   * teniendo datos.
   */
  caso('cambiar el tamaño vuelve a la primera', true,
    /ponerPorPagina: \(n: number\) => \{ setPorPagina\(n\); guardarTamano\(n\); setNumero\(1\); setTodas\(false\) \}/.test(lib))
  /* Y ese recorte ya existía para otro camino: si la lista encoge, el
     número de página podría apuntar a una que ya no está. */
  caso('una página que ya no existe se recorta', 4, cuentaDePaginas(100, 9, 25, false).actual)

  /* Una sola clave, no una por pantalla. */
  caso('la preferencia es de toda la aplicación', true,
    /const CLAVE_TAMANO = 'gobergo-filas-por-pagina'/.test(lib))
  /* El selector dice de qué está contando, para quien lo oiga anunciado. */
  caso('el selector dice de qué cuenta', true, /aria-label=\{`Cuántos \$\{que\} por página`\}/.test(pag))
}

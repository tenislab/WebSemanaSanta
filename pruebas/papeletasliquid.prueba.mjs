/**
 * PAPELETAS, CON LA INTERFAZ DE LA PROPUESTA.
 *
 * ============================================================================
 * LO QUE YA COINCIDÍA Y NO SE HA TOCADO
 * ============================================================================
 *
 * El buscador y las seis pastillas de filtro en una fila sobre el fondo, el
 * avatar con iniciales y el subtítulo «N.º 45 · Activo» debajo del nombre. El
 * dibujo los pone igual que estaban.
 *
 * Y las pastillas de filtro se QUEDAN FUERA de la tarjeta, al revés que en
 * Hermanos. No es incoherencia: en Hermanos eran cuatro filtros raros —bajas,
 * cumpleaños, sesgar, etiquetas— que se usan de higos a brevas; aquí son las
 * seis vistas de la campaña, y saltar entre «Por renovar» y «Pendientes de
 * pago» ES la forma de trabajar de esta pantalla. Esconderlas detrás de un
 * botón sería cobrar un toque por lo más usado.
 *
 * ============================================================================
 * LO QUE HA CAMBIADO
 * ============================================================================
 *
 *   · LAS CIFRAS, en tarjeta y CON ICONO. El icono es lo nuevo de verdad en
 *     toda la aplicación: en una fila de cuatro números iguales es lo que
 *     deja encontrar «lo cobrado» sin leerse las cuatro etiquetas.
 *   · LOS TRES RENGLONES DE CADA CIFRA PASAN A DOS, y se queda el que dice
 *     más: «Pagadas y entregadas» dice qué dinero es ese y «Recaudado» a
 *     secas no. «Entregadas de 33» se come el de abajo para no perderlo.
 *   · LA TABLA, en tarjeta con cabecera y pie.
 *   · LAS PASTILLAS DE ESTADO, llanas.
 */
export default async function ({ cargar, caso }) {
  const { fuente, sinComentarios } = await import('./fuentes.mjs')
  const pap = sinComentarios(await fuente('src/pages/app/Papeletas.tsx'))
  const filas = sinComentarios(await fuente('src/pages/app/papeletas/FilasDeLaCampana.tsx'))
  const iconos = sinComentarios(await fuente('src/components/Iconos.tsx'))
  const css = sinComentarios(await fuente('src/styles/global.css'))

  caso('las cuatro fuentes siguen ahí', true,
    pap.length > 5000 && filas.length > 500 && iconos.length > 1200 && css.length > 50000)

  /* ===================== LAS CIFRAS ===================== */
  caso('las cifras van en tarjetas sueltas', true,
    /className="stat-grid stat-grid--fichas"/.test(pap))
  caso('hay un icono por cifra', 4, (pap.match(/stat-tile__icono stat-tile__icono--|`stat-tile__icono stat-tile__icono--/g) ?? []).length)
  /*
   * EL ICONO NO SE LEE EN VOZ ALTA, Y ES A PROPÓSITO: lo que dice la cifra lo
   * dice su etiqueta, escrita al lado. El dibujo es para encontrarla con el
   * ojo. Un icono anunciado por el lector repetiría la etiqueta.
   */
  caso('y ninguno se anuncia al lector de pantalla', 4,
    (pap.match(/stat-tile__icono[\s\S]{0,80}?aria-hidden="true"/g) ?? []).length)
  /* LO QUE NO SE PIERDE al pasar de tres renglones a dos. */
  caso('sigue diciendo qué dinero es', true, /Pagadas y entregadas/.test(pap))
  caso('y de cuántas son las entregadas', true, /de \{stats\.emitidas\} emitidas/.test(pap))
  caso('y qué campaña es, cuando la hay', true, /Papeletas emitidas · \$\{campana\.anio\}/.test(pap))
  /* Y QUE NO LA HAY, CUANDO NO LA HAY: sin campaña, el número de arriba está
     contado sobre fechas de ejemplo. Lo cazó `convocatoria.prueba.mjs` al
     pasar de tres renglones a dos. */
  caso('y avisa cuando no hay campaña, junto al número', true,
    /estadoCampana !== 'creada' && \(\n              <span className="stat-tile__label stat-tile__label--warn">\{'Sin campaña creada'\}/.test(pap))

  /*
   * LOS ICONOS VIVEN EN `Iconos.tsx`, no dibujados en la pantalla. «Cobrado»
   * sale en Papeletas, en Cuotas y en Tesorería; con el dibujo en cada
   * fichero, el día que se cambia uno los otros se quedan con el viejo y
   * nadie lo ve, porque no se miran a la vez.
   */
  caso('los cuatro iconos son compartidos', true,
    /export function IconoPapeleta/.test(iconos) && /export function IconoMonedas/.test(iconos)
    && /export function IconoHecho/.test(iconos) && /export function IconoAviso/.test(iconos))
  /* La lista del `import` NO se clava palabra por palabra: la pantalla fue
     sumando iconos —los de los filtros, después— y una prueba que exige esos
     cuatro y ningún otro salta por crecer, que no es un fallo. Lo que importa
     es que los cuatro vengan de `Iconos.tsx` y no estén dibujados aquí. */
  const importados = (pap.match(/import \{([^}]*)\} from '\.\.\/\.\.\/components\/Iconos'/) ?? [, ''])[1]
    .split(',').map((x) => x.trim())
  const faltan = ['IconoPapeleta', 'IconoMonedas', 'IconoHecho', 'IconoAviso']
    .filter((n) => !importados.includes(n))
  caso('y la pantalla los importa, no los redibuja', '', faltan.join(', '))
  caso('no queda ningún svg suelto en la fila de cifras', false,
    /stat-tile__icono[^>]*>\s*<svg/.test(pap))

  /*
   * EL TINTE ES EL MISMO 15 % QUE LOS AVATARES. Un cuadrado de color fuerte
   * al lado de cada cifra convierte la franja en un semáforo, y entonces el
   * número —que es lo que se viene a leer— pasa a segundo plano.
   */
  caso('el cuadradito tiñe, no pinta', true,
    /\.stat-tile__icono \{[\s\S]{0,260}color-mix\(in srgb, var\(--tinte, var\(--text-muted\)\) 15%, var\(--bg-sunken\)\)/.test(css))

  /* ===================== LA TABLA ===================== */
  caso('la tabla vive en una tarjeta', true, /<div className="tabla-ficha">/.test(pap))
  caso('con su cabecera', true, /El censo en la campaña <span className="tabla-ficha__cuenta">/.test(pap))
  caso('y su pie con la cuenta y el paginador', true,
    /tabla-ficha__pie[\s\S]{0,420}<Paginador p=\{paginado\}/.test(pap))

  /* LAS PASTILLAS DE FILTRO SE QUEDAN FUERA, a propósito: ver la cabecera. */
  caso('los filtros de la campaña siguen a la vista', true, /className="toolbar"/.test(pap))

  /* ===================== LAS FILAS ===================== */
  caso('el estado va en pastilla llana', true,
    /`pill pill--llano \$\{claseEstado\(r\.estado\)\}`/.test(filas))
  /* El color no es la única señal: el estado se sigue escribiendo. */
  caso('y se sigue escribiendo, no solo pintando', true, /\{r\.estado\}<\/span>/.test(filas))
}

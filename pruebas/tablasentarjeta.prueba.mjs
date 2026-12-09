/**
 * LAS TABLAS, EN TARJETA.
 *
 * ============================================================================
 * LO QUE SE ARREGLA
 * ============================================================================
 *
 * La tabla iba suelta sobre el fondo de la página, con el buscador y los
 * filtros flotando encima sin nada que los uniera a ella y el paginador
 * colgando debajo. Tres trozos que son una sola cosa.
 *
 * Dentro de la tarjeta: arriba qué lista es y cuántas filas se están viendo;
 * en medio la lista; abajo la cuenta y el paginador.
 *
 * ============================================================================
 * Y UNA REGLA QUE SE VOLVIÓ DEL REVÉS
 * ============================================================================
 *
 * `.table-card th:first-child { padding-left: 0 }` existía por un motivo
 * bueno: SIN CAJA, la primera columna se alinea con el título de la pantalla,
 * y el relleno la separaría de todo lo demás.
 *
 * DENTRO DE UNA TARJETA es al revés, y se vio en la foto: la cabecera lleva
 * su relleno de 1,1rem y la primera columna se quedaba pegada al borde,
 * diecisiete píxeles a la izquierda del título que tiene justo encima.
 * Medido: tarjeta en 32, título en 51, texto de la primera celda en 33.
 *
 * De paso, una lección de medir: la primera medición comparaba el BORDE de la
 * celda con el texto del título y decía «no alineados» aunque el CSS ya
 * estuviera bien. El relleno mueve el texto, no la caja.
 */
export default async function ({ cargar, caso }) {
  const { fuente, sinComentarios } = await import('./fuentes.mjs')
  const css = sinComentarios(await fuente('src/styles/global.css'))

  /* ===================== LA ALINEACIÓN ===================== */
  caso('sin tarjeta, la primera columna sigue pegada al margen', true,
    /\.table-card thead th:first-child, \.table-card tbody td:first-child \{ padding-left: 0; \}/.test(css))
  caso('y dentro de la tarjeta recupera su relleno', true,
    /\.tabla-ficha \.table-card thead th:first-child,\n\.tabla-ficha \.table-card tbody td:first-child \{ padding-left: 1\.1rem; \}/.test(css))
  /* El mismo 1,1rem que la cabecera de la tarjeta, o no alinean. */
  caso('con el mismo relleno que la cabecera', true,
    /\.tabla-ficha__cabeza \{[\s\S]{0,200}padding: 0\.85rem 1\.1rem;/.test(css))

  /*
   * ===================== LAS CINCO PANTALLAS =====================
   * Una por una. Lo que hay que saber es que no se ha quedado NINGUNA
   * tabla suelta, no que «alguna» esté en tarjeta.
   */
  const PANTALLAS = [
    ['Tesorería', 'src/pages/app/Tesoreria.tsx', 'Movimientos'],
    ['Comunicados', 'src/pages/app/Comunicados.tsx', 'Comunicados'],
    ['Inventario', 'src/pages/app/Inventario.tsx', 'Piezas'],
    ['Archivo', 'src/pages/app/Archivo.tsx', 'Documentos'],
    ['Cuotas', 'src/pages/app/Cuotas.tsx', 'Recibos'],
  ]
  for (const [nombre, ruta, titulo] of PANTALLAS) {
    const txt = sinComentarios(await fuente(ruta))
    caso(`${nombre}: la tabla va en tarjeta`, true, /<div className="tabla-ficha">/.test(txt))
    caso(`${nombre}: con su cabecera`, true,
      new RegExp(`<h2 className="tabla-ficha__titulo">${titulo} <span className="tabla-ficha__cuenta">`).test(txt))
    caso(`${nombre}: y con su pie`, true, /<div className="tabla-ficha__pie">/.test(txt))
  }

  /*
   * ===================== LAS CUATRO QUE NO ERAN IGUALES =====================
   * Quedaban cuatro tablas fuera, y ninguna se arreglaba con `.tabla-ficha`
   * a secas. Se miran una por una porque cada una falla de otra manera.
   */

  /* ---- PERSONAL: tres tablas que YA viven dentro de una `.settings-card`.
     Meter una tarjeta dentro de otra deja dos bordes a dos milímetros, así
     que la tabla sale a los bordes de la tarjeta que ya hay. ---- */
  const per = sinComentarios(await fuente('src/pages/app/Personal.tsx'))
  caso('Personal: las tres tablas van enmarcadas', 3,
    (per.match(/<div className="tabla-en-tarjeta">/g) ?? []).length)
  caso('Personal: dos de ellas con su cuenta abajo', 2,
    (per.match(/<div className="tabla-en-tarjeta__pie">/g) ?? []).length)
  /* La de permisos no lleva cuenta: no son filas que se cuenten, son los
     cargos que hay, que ya están en la tabla. */
  caso('Personal: y ninguna va en una tarjeta dentro de otra', false,
    /tabla-ficha/.test(per))
  caso('el margen negativo es EXACTAMENTE el relleno de la tarjeta', true,
    /\.settings-card \{[^}]*padding: 1\.3rem 1\.4rem;/.test(css) &&
    /\.tabla-en-tarjeta \{\n  margin-inline: -1\.4rem;/.test(css))
  caso('y las celdas lo recuperan por dentro, para que el texto no se mueva', true,
    /\.tabla-en-tarjeta \.table-card thead th:first-child,\n\.tabla-en-tarjeta \.table-card tbody td:first-child \{ padding-left: 1\.4rem; \}/.test(css))

  /* ---- Y las tres cabeceras de Personal, con su icono. ---- */
  for (const t of ['Hermanos con cargo', 'Accesos sin ficha en el censo', 'Permisos por cargo']) {
    caso(`Personal: «${t}» lleva su icono`, true,
      new RegExp(`settings-card__head--ic"><\\/?[\\s\\S]{0,200}?<h2 className="settings-card__title">${t}</h2>`).test(per.replace(/\n\s*/g, '')))
  }

  /* ---- INFORMES: la tabla iba suelta y el botón de descargar todo flotaba
     encima en una fila aparte. Ahora el botón está en la cabecera de la
     tarjeta, que es donde está en las otras cinco pantallas. ---- */
  const inf = sinComentarios(await fuente('src/pages/app/Informes.tsx'))
  caso('Informes: la tabla va en tarjeta', true, /<div className="tabla-ficha">/.test(inf))
  caso('Informes: con su cabecera y su cuenta', true,
    /<h2 className="tabla-ficha__titulo">\s*Informes guardados <span className="tabla-ficha__cuenta">/.test(inf))
  caso('Informes: y con su pie', true, /<div className="tabla-ficha__pie">/.test(inf))
  caso('Informes: el botón de bajarlos todos, en la cabecera', true,
    /tabla-ficha__cabeza[\s\S]{0,400}Descargar todo en Excel/.test(inf))
  caso('Informes: y ya no en una fila suelta encima', false, /informes-lista__head/.test(inf))
  caso('con el CSS de esa fila retirado también', false, /informes-lista__head/.test(css))
  /* `TablaAncha` cuelga su aviso COMO HERMANO de la tabla, no dentro: sin
     relleno propio se quedaba pegado al borde de la tarjeta. */
  caso('el aviso de «sigue a la derecha» tiene relleno dentro de la tarjeta', true,
    /\.tabla-ficha \.tabla-ancha__aviso \{\n  margin: 0; padding: 0\.6rem 1\.1rem;/.test(css))

  /* ---- CAMPAÑAS: no es una tabla, es una rejilla de tarjetas. Y arrastraba
     un fallo medido en la foto: `.panel + .panel` le metía 1,6rem de margen
     arriba a la segunda y la tercera, y la fila salía descuadrada. ---- */
  caso('en la rejilla, cada campaña lleva su caja', true,
    /\.objetivos > \.panel \{[\s\S]{0,260}border: 1px solid var\(--line\);/.test(css))
  caso('y el margen de «un panel debajo de otro» se anula', true,
    /\.objetivos > \.panel \+ \.panel \{ margin-top: 0; \}/.test(css))
  caso('los botones, pegados abajo, para que la fila cuadre', true,
    /\.objetivos \.campana__acciones, \.objetivos \.proyecto__nueva \{ margin-top: auto; \}/.test(css))
  const cam = sinComentarios(await fuente('src/pages/app/Campanas.tsx'))
  caso('Campañas: la cabecera de pantalla, con icono y sin el rótulo de encima', true,
    /<div className="dash-head__titulo">/.test(cam) && !/className="eyebrow"/.test(cam))

  /*
   * EL PAGINADOR SE MUEVE AL PIE, no se queda colgando dentro de la zona que
   * se desliza: en una tabla ancha se iba de lado con las columnas.
   */
  const tes = sinComentarios(await fuente('src/pages/app/Tesoreria.tsx'))
  caso('el paginador va dentro del pie', true,
    /tabla-ficha__pie[\s\S]{0,400}<Paginador p=\{paginado\} que="apuntes" \/>/.test(tes))
  caso('y ya no dentro de la zona que se desliza', false,
    /<\/table>\n\s*<Paginador/.test(tes))
}

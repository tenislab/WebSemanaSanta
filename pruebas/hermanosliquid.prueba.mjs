/**
 * EL CENSO, CON LA INTERFAZ DE LA PROPUESTA.
 *
 * ============================================================================
 * LO QUE HABÍA, MEDIDO A 1.400 PX
 * ============================================================================
 *
 * 3.941 px de pantalla y una fila de 97. Cuatro trozos sueltos sobre el fondo
 * de la página —cabecera, cifras, barra de herramientas, tabla— sin nada que
 * dijera que son una sola cosa, y un buscador de 1.360 px de ancho para
 * escribir «Rafael».
 *
 * ============================================================================
 * LO QUE SE HA HECHO
 * ============================================================================
 *
 *   · LA CABECERA, de cuatro renglones a dos. Sobraba el antetítulo
 *     «HERMANOS» encima del título «Censo de la hermandad»: la misma palabra
 *     dos veces, una de ellas en versalitas.
 *   · LAS CIFRAS, en una tarjeta: número grande y etiqueta debajo. SIGUEN
 *     SIENDO BOTONES DE FILTRO, que es lo único que no se podía perder.
 *   · LA BARRA DE HERRAMIENTAS, dentro de la tarjeta de la tabla, como su
 *     cabecera. Los cuatro filtros sueltos se van detrás de un botón
 *     «Filtros» QUE DICE CUÁNTOS HAY PUESTOS: un filtro escondido que no
 *     avisa es un filtro que se queda puesto para siempre.
 *   · LAS FILAS, de 97 a 57 px. Fuera el correo de debajo del nombre
 *     —cincuenta direcciones en columna que no se leen nunca—, fuera las
 *     pastillas rellenas (cien manchas de color en una pantalla son cero
 *     manchas de color) y fuera el `⇅` de las columnas por las que no se
 *     está ordenando.
 *   · UN PIE con la cuenta y el paginador, dentro de la tarjeta.
 *
 * Pantalla entera: 3.941 → 3.435 px.
 *
 * ============================================================================
 * NO SE PIERDE NINGUNA FUNCIÓN
 * ============================================================================
 *
 * Exportar, importar e imprimir bajan al icono de descarga. Los cuatro
 * filtros siguen estando, dentro del panel. Ordenar sigue estando: se pulsa
 * la cabecera. La cuenta de hermanos sigue estando, en el pie. Esto es lo que
 * vigilan la mitad de las comprobaciones de abajo.
 */
export default async function ({ cargar, caso }) {
  const { fuente, sinComentarios } = await import('./fuentes.mjs')
  const censo = sinComentarios(await fuente('src/pages/app/Hermanos.tsx'))
  const filas = sinComentarios(await fuente('src/pages/app/censo/FilasDelCenso.tsx'))
  const menu = sinComentarios(await fuente('src/components/MenuAcciones.tsx'))
  const css = sinComentarios(await fuente('src/styles/global.css'))
  /* Con comentarios: hay una comprobación que vigila precisamente uno. */
  const cssCrudo = await fuente('src/styles/global.css')

  caso('las cuatro fuentes siguen ahí', true,
    censo.length > 5000 && filas.length > 800 && menu.length > 500 && css.length > 50000)

  /* ===================== LA CABECERA ===================== */
  caso('el título es la palabra del menú', true, /<h1>Hermanos<\/h1>/.test(censo))
  caso('ya no hay antetítulo repitiendo el título', false, /<p className="eyebrow">Hermanos<\/p>/.test(censo))
  caso('el subtítulo dice qué es esto en una línea', true, /Censo general de tu hermandad\./.test(censo))
  caso('«Exportar» ya no está en la cabecera de la pantalla', false, /<MenuAcciones etiqueta="Exportar">/.test(censo))

  /* ===================== LAS CIFRAS ===================== */
  /*
   * TARJETAS SUELTAS CON SU ICONO, y no una tarjeta con líneas finas. Se
   * hizo primero como una sola, que es como venía en los dos primeros
   * dibujos; los ocho de después las traen sueltas. Ocho contra dos, y los
   * ocho son los últimos.
   */
  caso('la fila de cifras son tarjetas sueltas', true, /className="stat-grid stat-grid--fichas"/.test(censo))
  caso('cada una con su icono', true, /stat-tile__icono stat-tile__icono--\$\{tinte\}/.test(censo))
  /*
   * EL ORDEN VA EN EL HTML Y NO EN `order`. Un lector de pantalla lee el
   * orden del documento: «Registrados, 35» se oye bien y «35, Registrados»
   * no. Si alguien lo invierte con CSS, esto salta.
   */
  const bloqueCifras = censo.slice(censo.indexOf('stat-grid--fichas'), censo.indexOf('stat-grid--fichas') + 1600)
  caso('la etiqueta se escribe antes que el número', true,
    bloqueCifras.indexOf('stat-tile__label') < bloqueCifras.indexOf('stat-tile__value'))
  /* `(^|[;{\s])order:` y no `order:` a secas: «b-order-left» lleva la palabra
     dentro, y el guardia saltaba contra su propia regla. Se cazó al
     escribirlo. */
  caso('y no se reordena con CSS', false,
    /\.stat-grid--fichas[^{]*\{[^}]*(^|[;{\s])order:/.test(css))
  /* LO QUE NO SE PUEDE PERDER: las cifras son el filtro. */
  caso('las cifras siguen siendo botones', true, /className=\{`stat-tile stat-tile--accion/.test(censo))
  caso('y dicen cuál está puesta', true, /aria-pressed=\{filter === f\}/.test(censo))
  /* Aquí la elegida SÍ puede llevar fondo y marco: cada cifra ya es su
     propia tarjeta, así que no se mete una caja dentro de otra. */
  caso('la cifra puesta se marca con su marco', true,
    /\.stat-grid--fichas > \.stat-tile--accion\.is-active[\s\S]{0,300}border-color: var\(--accent-text\)/.test(css))

  /* ===================== LA TARJETA DE LA TABLA ===================== */
  caso('la tabla vive en una tarjeta', true, /<div className="tabla-ficha">/.test(censo))
  caso('con su cabecera', true, /<div className="tabla-ficha__cabeza">/.test(censo))
  caso('que dice qué lista es y cuántos se ven', true,
    /Todos los hermanos <span className="tabla-ficha__cuenta">\{filtered\.length\}<\/span>/.test(censo))
  caso('y con su pie', true, /<div className="tabla-ficha__pie">/.test(censo))
  caso('el pie lleva la cuenta total', true, /\{stats\.total\} hermano\{stats\.total === 1 \? '' : 's'\}/.test(censo))
  caso('y el paginador', true, /tabla-ficha__pie[\s\S]{0,400}<Paginador p=\{paginado\} que="hermanos" \/>/.test(censo))

  /*
   * EL ANCHO DEL BUSCADOR VA EN `flex-basis`.
   *
   * Con `max-width` no se aplicaba: la regla base de la hoja es
   * `input:not([type='checkbox']):not([type='radio']):not([type='range'])
   * :not([type='color'])`, que PARECE un selector de elemento y no lo es —son
   * cuatro selectores de atributo, especificidad (0,4,1)— y le gana a
   * cualquier clase suelta. El buscador salía a 1.360 px.
   */
  caso('el buscador mide por la caja flexible, no por max-width', true,
    /\.tabla-ficha__buscar \{\n  flex: 0 1 22rem;/.test(css))
  /* Este mira la fuente CON comentarios: lo que vigila ES el comentario. El
     de antes decía «ESTO NO PISA NADA», y era falso para la segunda regla;
     un comentario que miente cuesta más que no tener comentario. */
  caso('y el comentario de la regla base ya no dice que no pisa nada', true,
    /LA SEGUNDA SÍ PISA/.test(cssCrudo))
  caso('ya no afirma lo contrario', false, /ESTO NO PISA NADA/.test(cssCrudo))

  /* ===================== LOS FILTROS, DETRÁS DE UN BOTÓN ===================== */
  caso('hay un panel de filtros', true, /<div className="tabla-ficha__filtros">/.test(censo))
  caso('que se abre y se cierra', true, /onClick=\{\(\) => setFiltrosAbiertos\(\(v\) => !v\)\}/.test(censo))
  /* QUE DIGA CUÁNTOS HAY PUESTOS ES LA MITAD DE LA IDEA. */
  caso('el botón dice cuántos filtros hay puestos', true,
    /Filtros\{filtrosPuestos > 0 \? ` \(\$\{filtrosPuestos\}\)` : ''\}/.test(censo))
  caso('la cuenta no incluye las cifras de arriba, que se ven solas', true,
    /filter === 'Baja' \|\| filter === 'Piden la baja' \? 1 : 0/.test(censo))
  /* Y LOS CUATRO FILTROS SIGUEN ESTANDO. Uno por uno. */
  caso('sigue el filtro de bajas', true, /'Baja',\n            \.\.\.\(bajasPedidas\.length > 0/.test(censo))
  caso('sigue el de cumpleaños', true, /Cumplen en \{mesEnCurso\(\)\}/.test(censo))
  caso('sigue el de sesgar', true, /\{sesgoActivo \? '✓ Sesgado' : 'Sesgar'\}/.test(censo))
  caso('sigue el de etiquetas', true, /<option value="">Todas las etiquetas<\/option>/.test(censo))
  /* Y EXPORTAR, IMPORTAR E IMPRIMIR, en el icono de descarga. */
  caso('se puede seguir exportando', true, /onClick=\{\(\) => exportarCsv\(\)\}/.test(censo))
  caso('se puede seguir importando', true, /onClick=\{\(\) => setImportarOpen\(true\)\}/.test(censo))
  caso('se puede seguir imprimiendo', true, /onClick=\{\(\) => window\.print\(\)\}/.test(censo))
  /* Un botón cuyo nombre accesible es un dibujo no se puede nombrar en voz alta. */
  caso('el menú de descarga admite nombre', true, /aria-label=\{titulo\}/.test(menu))
  caso('y se lo han puesto', true, /titulo="Descargar, traer o imprimir el censo"/.test(censo))

  /* ===================== LAS FILAS ===================== */
  caso('el correo ya no va debajo del nombre', false,
    /<span className="row-person__sub">\{h\.email\}<\/span>/.test(filas))
  /* Pero la línea de móvil se queda: ahí lleva Nº, cuota y tramo, que son
     columnas que el móvil esconde. */
  caso('la línea de móvil sigue, con lo que el móvil esconde', true,
    /row-person__sub solo-movil/.test(filas))
  caso('el estado va en pastilla llana', true, /`pill pill--llano \$\{estadoClass\(h\.estado\)\}`/.test(filas))
  caso('la cuota también', true, /`pill pill--llano \$\{cuotaClass\(/.test(filas))
  /*
   * DOS CLASES EN EL SELECTOR, A PROPÓSITO: `.pill--llano` a secas pierde
   * contra `.pill--off` y `.pill--info`, que están más abajo en la hoja. Las
   * filas en baja se quedaban rellenas mientras las demás ya eran llanas.
   */
  caso('la pastilla llana no depende del orden del fichero', true,
    /\.pill\.pill--llano \{/.test(css))
  caso('y el punto se pinta también en los estados de más abajo', true,
    /\.pill--llano\.pill--off::before/.test(css))
  /* EL COLOR NO ES LA ÚNICA SEÑAL: el estado se sigue diciendo con palabras. */
  caso('el estado se sigue escribiendo, no solo pintando', true, /\{h\.estado\}<\/span>/.test(filas))

  caso('la flecha solo sale en la columna por la que se ordena', true,
    /\{orden\.campo === c\.id && \(/.test(censo))
  caso('y ya no hay un ⇅ en las demás', false, /: '⇅'/.test(censo))
  /* Ordenar SIGUE ESTANDO: lo dice el puntero y el subrayado al pasar. */
  caso('se puede seguir ordenando', true, /onClick=\{\(\) => ordenarPor\(c\.id as OrdenCampo\)\}/.test(censo))
  caso('y se nota al pasar por encima', true,
    /\.th-ordenable button:hover \{ text-decoration: underline/.test(css))
}

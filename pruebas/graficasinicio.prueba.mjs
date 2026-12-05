/**
 * LAS GRÁFICAS DE LA PORTADA.
 *
 * ============================================================================
 * POR QUÉ DOS, Y CUÁLES
 * ============================================================================
 *
 * El Inicio tenía cuatro cifras, cuatro botones y tres listas, y ni una sola
 * gráfica. Las cifras contestan «cuánto hay hoy»; lo que no contestaban es
 * «¿vamos bien?», que es para lo que se mira una portada en enero.
 *
 * Se eligieron DOS y no seis: una portada con seis gráficas vuelve a ser lo de
 * «no sabe uno dónde mirar», que es de donde venimos.
 *
 *   1. Cómo va entrando el dinero, mes a mes, con las dos fuentes de ingreso
 *      —cuotas y papeletas— apiladas en la misma columna.
 *   2. En qué estado están las papeletas. La cifra de arriba dice «33
 *      papeletas»: eso no distingue 33 pagadas de 33 sin cobrar.
 *
 * ============================================================================
 * EL FALLO QUE CAZÓ EL NAVEGADOR, Y QUE NO ERA DE LOS DATOS DE MUESTRA
 * ============================================================================
 *
 * La primera versión sumaba así:
 *
 *     if (!c.fechaPago.startsWith('2026')) continue
 *     const mes = Number(c.fechaPago.slice(5, 7)) - 1
 *
 * Y `fecha_pago` es una columna de TEXTO que lleva las fechas de las dos
 * maneras: en ISO («2026-02-05») las que escribe la aplicación, y en español
 * («05 feb 2026») las que vienen de antes. Con una fecha en español el
 * `startsWith` da falso y el `slice` da un mes `NaN`.
 *
 * O sea que una hermandad con las fechas escritas así vería su portada
 * diciendo que no ha entrado un euro en todo el año, con el dinero cobrado. Y
 * una gráfica en blanco NO SE LEE COMO UN FALLO: se lee como un dato.
 *
 * Para eso existe `parseFechaEs`, que ya estaba escrita y entiende las dos.
 */
export default async function ({ cargar, caso }) {
  const { fuente, sinComentarios } = await import('./fuentes.mjs')
  const inicio = sinComentarios(await fuente('src/pages/app/DashboardHome.tsx'))
  const css = await fuente('src/styles/global.css')

  caso('la portada sigue siendo este fichero (si no, esto no vigila nada)',
    true, /dash-graficas/.test(inicio))

  /* --- LAS DOS GRÁFICAS --- */
  caso('la portada pinta las columnas del dinero', true, /<ColumnasPorMes/.test(inicio))
  caso('y las barras de las papeletas', true, /<BarrasHorizontales/.test(inicio))
  caso('salen del juego de gráficas de la casa, no de una librería nueva',
    true, /from '\.\.\/\.\.\/components\/Graficas'/.test(inicio))

  /*
   * --- LA FECHA, CON EL AYUDANTE QUE ENTIENDE LAS DOS FORMAS ---
   *
   * Este es el guardia que importa de todo el fichero.
   */
  caso('el dinero se reparte por mes con parseFechaEs', true, /parseFechaEs\(fecha\)/.test(inicio))
  caso('y no cortando la cadena a mano', false, /fechaPago\.slice\(/.test(inicio))
  caso('ni comparando el año con startsWith', false, /fechaPago\.startsWith\(/.test(inicio))
  /*
   * POR LA FECHA DE PAGO Y NO POR LA DE EMISIÓN: una cuota emitida en enero y
   * cobrada en abril es dinero de abril. Ponerla en enero hace que la gráfica
   * diga que se cobró y luego el banco diga que no.
   */
  caso('se reparte por la fecha de PAGO', true, /sumarPorMes\(deCuotas, c\.fechaPago/.test(inicio))
  caso('y las papeletas, igual', true, /sumarPorMes\(dePapeletas, p\.fechaPago/.test(inicio))

  /*
   * --- LAS PAPELETAS SE CUENTAN, NO SE COBRAN ---
   *
   * `BarrasHorizontales` nació en la tienda y escribía siempre euros. Sin
   * `formato`, la portada decía «33,00 €» donde hay treinta y tres papeletas:
   * un número con la unidad equivocada no es un detalle de formato, es un
   * dato falso en la primera pantalla que se abre por la mañana.
   */
  caso('las barras de papeletas se escriben en papeletas, no en euros',
    true, /formato=\{\(n\) => `\$\{n\} \$\{n === 1 \? 'papeleta' : 'papeletas'\}`\}/.test(inicio))
  const graficas = sinComentarios(await fuente('src/components/Graficas.tsx'))
  caso('y la gráfica admite que le digan cómo escribir el valor',
    true, /formato = formatCurrency/.test(graficas) && /\{formato\(f\.valor\)\}/.test(graficas))
  caso('sin dejar el euro clavado en la fila', false, /barra-valor">\{formatCurrency/.test(graficas))

  /*
   * --- EL ORDEN DE LOS ESTADOS NO SE MUEVE ---
   *
   * Ordenar las barras por tamaño hace que bailen de sitio cada vez que
   * alguien cobra una papeleta, y entonces hay que leer las etiquetas en vez
   * de mirar. El orden es el del camino que recorre una papeleta.
   */
  caso('los estados van en el orden del proceso', true,
    /const ORDEN = \['Solicitada', 'Asignada', 'Pagada', 'Entregada', 'Anulada', 'Renuncia'\]/.test(inicio))
  caso('y no ordenados por tamaño', false, /papeletasPorEstado[\s\S]{0,400}\.sort\(\(a, b\) => b\.valor - a\.valor\)/.test(inicio))

  /*
   * --- UNA PORTADA VACÍA NO ENSEÑA DOS RECUADROS VACÍOS ---
   *
   * Una hermandad recién creada no tiene ni un cobro. Dos marcos en blanco el
   * primer día dicen «esto no funciona».
   */
  caso('no se pintan si no ha entrado un euro', true,
    /hayDineroQueEnsenar = dineroPorMes\.some\(/.test(inicio) && /hayDineroQueEnsenar &&/.test(inicio))
  caso('y cada una respeta los permisos de su módulo', true,
    /visible\('tesoreria'\) && hayDineroQueEnsenar/.test(inicio) && /visible\('papeletas'\) &&/.test(inicio))

  /*
   * --- EL RECUADRO DE CRISTAL ---
   *
   * El Inicio tiene un degradado de fondo con el color de la hermandad, y un
   * panel translúcido lo deja pasar en vez de taparlo.
   *
   * Pero la legibilidad NO se fía del desenfoque: donde no haya
   * `backdrop-filter`, `--glass-surface` sigue siendo un color con alfa y el
   * texto se lee igual. Por eso se comprueba que el fondo sea el token y no
   * un `transparent` que dependa del filtro.
   */
  const panel = css.slice(css.indexOf('.dash-graficas {'), css.indexOf('.dash-graficas .grafica'))
  caso('el panel de gráficas tiene su regla', true, panel.length > 100)
  caso('es de cristal', true, /backdrop-filter: blur\(/.test(panel))
  caso('con el prefijo que necesita Safari', true, /-webkit-backdrop-filter: blur\(/.test(panel))
  caso('y el fondo es un color con alfa, no transparente a secas',
    true, /background: var\(--glass-surface\)/.test(panel))
  caso('las gráficas de dentro pierden su marco: no hay tarjeta dentro de tarjeta',
    true, /\.dash-graficas \.grafica \{[\s\S]{0,160}border: 0;[\s\S]{0,80}background: none/.test(css))

  /*
   * --- LOS COLORES SON LOS MEDIDOS ---
   *
   * No se eligen aquí: son los dos de la casa, que están validados con el
   * medidor —ΔE 19,4 en deuteranopía en tema claro y 8,2 en oscuro, los dos
   * por encima del 8 que se pide— y cambian solos con el tema porque son
   * variables CSS.
   */
  caso('usa los colores de gráfica de la casa', true,
    /var\(--grafica-mostrador\)/.test(inicio) && /var\(--grafica-internet\)/.test(inicio))
  caso('y no un color escrito a mano en la portada', false,
    /color: '#[0-9a-fA-F]{6}'/.test(inicio))

  /*
   * --- EL JUEGO DE GRÁFICAS YA NO SE LLAMA «DE LA TIENDA» ---
   *
   * Nació ahí, pero desde que lo usa la portada el nombre era mentira. Y que
   * una pantalla y otra se lean igual es la mitad del asunto.
   */
  caso('no queda ningún import del nombre viejo', false, /GraficasTienda/.test(graficas + inicio))
}

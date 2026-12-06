/**
 * EL CORTEJO DIBUJADO.
 *
 * ============================================================================
 * QUÉ FALTABA
 * ============================================================================
 *
 * Cortejo tenía tarjetas: una por tramo, con su barra y sus avatares. Sirven
 * para trabajar —abrir un tramo, asignar, pasar lista— y hay una cosa que no
 * se ve en ninguna: LA FORMA DEL CORTEJO. Cuántos tramos van delante del paso,
 * cuál es largo y cuál corto, por dónde está el hueco.
 *
 * Llegó pedido así: «en cortejo haz una pequeña representación de cómo
 * quedarían, para que sea visual y se actualice según se creen cortejos».
 *
 * ============================================================================
 * LA IDEA ENTERA ES QUE EL ANCHO SEA EL AFORO
 * ============================================================================
 *
 * Un tramo de cuarenta ocupa el doble de calle que uno de veinte, así que
 * ocupa el doble de franja. Con todos los bloques iguales esto sería la tabla
 * puesta en horizontal, que ya existe.
 *
 * Medido en el navegador con el cortejo de muestra —tramos de 3, 8, 40 y 40—:
 * 55, 123, 554 y 554 píxeles. Es decir, proporcional.
 *
 * Y se dibuja a partir de los tramos y del reparto, los mismos datos que usan
 * las tarjetas, así que se actualiza solo. No hay nada que guardar.
 */
export default async function ({ cargar, caso }) {
  const { fuente, sinComentarios } = await import('./fuentes.mjs')
  const bruto = await fuente('src/components/EsquemaCortejo.tsx')
  const esquema = sinComentarios(bruto)
  const pantalla = sinComentarios(await fuente('src/pages/app/Cortejo.tsx'))
  const css = await fuente('src/styles/global.css')

  caso('el esquema sigue existiendo (si no, esto no vigila nada)', true, esquema.length > 1000)
  caso('y la pantalla de Cortejo lo pinta', true, /<EsquemaCortejo/.test(pantalla))

  /*
   * --- EL ANCHO ES EL AFORO ---
   *
   * El guardia que importa. `flexGrow` con la capacidad, y `flexBasis` a CERO:
   * con `auto`, el reparto lo manda lo que mida el texto de dentro y un tramo
   * de nombre largo y aforo pequeño se queda más ancho que uno de cuarenta.
   */
  caso('el ancho de cada bloque es su aforo', true, /flexGrow: Math\.max\(1, t\.capacidad\)/.test(esquema))
  caso('y el texto de dentro no manda en el reparto', true, /flexBasis: 0/.test(esquema))

  /*
   * --- EL ESQUEMA ES EL CORTEJO ENTERO, NO EL FILTRADO ---
   *
   * Con el filtro puesto enseñaría medio cortejo con la misma pinta que el
   * completo, y entonces el dibujo miente sobre la forma, que es lo único
   * para lo que está. Para mirar un trozo están las tarjetas, que sí filtran.
   */
  caso('el esquema recibe los tramos sin filtrar', true, /<EsquemaCortejo\s*\n\s*tramos=\{tramos\}/.test(pantalla))
  caso('y no los filtrados', false, /<EsquemaCortejo[\s\S]{0,200}tramos=\{tramosFiltrados\}/.test(pantalla))

  /*
   * --- EL RELLENO NO SE SALE ---
   *
   * Un tramo con más gente que sitios no puede pintar un bloque más largo que
   * su propio bloque. El exceso se dice con su señal, que es más claro que
   * una barra que se desborda.
   */
  caso('el relleno se topa en el 100 %', true, /Math\.min\(100, \(dentro \/ t\.capacidad\) \* 100\)/.test(esquema))
  caso('y un tramo sin aforo no divide por cero', true, /t\.capacidad > 0 \?/.test(esquema))

  /*
   * --- NO SE FÍA DEL COLOR ---
   *
   * Esto se imprime en blanco y negro y se mira de lejos el día de la salida.
   * Cada bloque lleva escrito su número y su «5/40», y los dos avisos llevan
   * una señal además del color.
   */
  caso('cada bloque dice su cuenta con números', true, /\{dentro\}\/\{t\.capacidad\}/.test(esquema))
  caso('el exceso de aforo lleva señal, no solo color', true, /esquema__señal[\s\S]{0,120}>!</.test(esquema))
  caso('y la incidencia también', true, /esquema__señal[\s\S]{0,200}>\?</.test(esquema))
  caso('las dos señales dicen en texto cuántas son', true,
    /title=\{`\$\{excede\} por encima del aforo`\}/.test(esquema) && /title=\{`\$\{incidencias\} con incidencia`\}/.test(esquema))
  /*
   * Y LA SEÑAL SE LEE EN LOS DOS TEMAS.
   *
   * Estaba en `#fff`, que en claro va bien —6 y 7 sobre el rojo y el ámbar
   * oscuros— y en OSCURO daba 2,22:1 y 1,99:1: ahí esos dos colores son
   * claros, así que era blanco sobre rosa. El «!» del tramo que excede aforo
   * casi no se veía, y es el único aviso de esa barra. Lo cazó el barrido de
   * contraste de las quince pantallas, no la vista: en claro se ve perfecto,
   * que es donde se miró al hacerlo.
   *
   * `--bg` lo arregla en los dos de una vez: el fondo de la página es claro
   * en tema claro y oscuro en tema oscuro, y un color de estado se elige
   * siempre para destacar CONTRA ese fondo, así que tinta y relleno quedan
   * en extremos opuestos sin escribir dos reglas.
   */
  caso('la tinta de la señal es el fondo de la página, no blanco fijo', true,
    /\.esquema__tramo--excede \.esquema__señal \{[^}]*color: var\(--bg\)/.test(css) &&
    /\.esquema__tramo--incidencia \.esquema__señal \{[^}]*color: var\(--bg\)/.test(css))
  caso('y no queda el blanco fijo de antes', false,
    /\.esquema__tramo--(excede|incidencia) \.esquema__señal \{[^}]*color: #fff/.test(css))
  const m = await cargar('src/lib/contraste.ts')
  caso('se lee sobre el rojo de los dos temas', true,
    m.contraste('#f3ede2', '#973030') >= 4.5 && m.contraste('#171615', '#e79a95') >= 4.5)
  caso('y sobre el ámbar de los dos temas', true,
    m.contraste('#f3ede2', '#8a5a22') >= 4.5 && m.contraste('#171615', '#e0b067') >= 4.5)

  /*
   * --- EL NOMBRE ESTÁ SIEMPRE, SE VEA O NO ---
   *
   * Se esconde con CSS cuando el bloque es estrecho, así que el lector de
   * pantalla lo lee aunque el bloque mida cincuenta píxeles. Y quien decide
   * si cabe es el ANCHO del bloque, no su aforo: son cosas distintas, porque
   * un tramo de cuarenta en un cortejo de nueve puede quedar más estrecho que
   * uno de ocho en un cortejo de tres.
   */
  caso('el nombre del tramo va siempre en el HTML', true, /className="esquema__nombre">\{t\.nombre\}/.test(esquema))
  /*
   * EL `container-type` SE BUSCA DENTRO DE `.esquema__tramo`, no suelto por la
   * hoja: sale en tres sitios de global.css, y buscándolo suelto esta
   * comprobación se quedaba VERDE al quitárselo al bloque —lo encontraba en el
   * lienzo de la web pública—. Se vio al romperla a propósito.
   */
  const bloque = css.slice(css.indexOf('.esquema__tramo {'), css.indexOf('.esquema__tramo:first-child'))
  caso('la regla del bloque sigue ahí', true, bloque.length > 100)
  caso('y se enseña según el ancho del bloque, no según su aforo', true,
    /container-type: inline-size/.test(bloque) && /@container \(min-width: 8rem\) \{[\s\S]{0,200}\.esquema__nombre/.test(css))

  /*
   * --- UNA SOLA CUENTA DEL AFORO ---
   *
   * El total del cuerpo sale de `aforoDeCuerpo`, que es lo que enseñan
   * también las cifras de arriba de la pantalla. Dos cuentas del mismo dato
   * acaban discrepando, y aquí se verían las dos a la vez.
   */
  caso('el aforo del cuerpo sale del ayudante de siempre', true, /aforoDeCuerpo\(cuerpo, tramos\)/.test(esquema))

  /*
   * --- SE LEE DE UNA VEZ CON LECTOR DE PANTALLA ---
   *
   * Sin el `role="img"` con el cortejo descrito entero, quien usa lector oye
   * «botón, botón, botón» tramo por tramo y no se entera de la forma, que es
   * justo lo que este dibujo aporta.
   */
  caso('la franja se anuncia entera', true, /role="img"/.test(esquema))
  caso('con los tramos y sus cuentas', true, /\$\{i \+ 1\}, \$\{t\.nombre\}, \$\{dentro\} de \$\{t\.capacidad\}/.test(esquema))
  caso('y diciendo que el paso va al final', true, /Al final, el paso/.test(esquema))

  /* --- EL PASO CIERRA CADA CUERPO --- */
  caso('cada cuerpo acaba en su paso', true, /className="esquema__paso"/.test(esquema))

  /*
   * --- EN EL MÓVIL SE DESLIZA, NO SE PARTE ---
   *
   * Con `flex-wrap`, un cortejo de nueve tramos se parte en tres renglones y
   * deja de ser una fila. El dibujo entero vale porque se lee como una
   * procesión: partido no vale nada.
   */
  caso('en el móvil la franja se desliza', true,
    /@media \(max-width: 640px\) \{[\s\S]{0,700}\.esquema__fila \{ overflow-x: auto/.test(css))
  caso('y nunca se parte en renglones', false, /\.esquema__fila \{[^}]*flex-wrap: wrap/.test(css))

  /* --- Y LA ANIMACIÓN DEL RELLENO SE PUEDE APAGAR --- */
  caso('el relleno respeta a quien ha pedido menos movimiento', true,
    /@media \(prefers-reduced-motion: reduce\) \{ \.esquema__relleno \{ transition: none/.test(css))
}

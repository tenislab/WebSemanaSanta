/**
 * LAS CABECERAS DE TARJETA CON ICONO, Y LAS PASTILLAS CON SITIO PARA UNO.
 *
 * ============================================================================
 * PARA QUÉ SIRVE EL DIBUJO, QUE NO ES DECORAR
 * ============================================================================
 *
 * Ajustes, Personal, Campañas, Eventos, Tienda y Cuotas son columnas de cinco
 * o seis tarjetas con el título en el mismo cuerpo y el mismo peso. Al bajar
 * buscando «los datos fiscales» hay que LEER los seis títulos. Con el dibujo
 * se encuentra de un vistazo y se lee uno.
 *
 * Mismo cuadradito y mismo tinte al 15 % que las cifras y que los avatares:
 * tres sitios con la misma receta, no tres recetas.
 *
 * ============================================================================
 * Y AJUSTES PASA A DOS COLUMNAS
 * ============================================================================
 *
 * Era una columna de 640 px: en una pantalla de 1.400 quedaban 760 de crema a
 * la derecha. Los colores salen además a su propia tarjeta —estaban dentro de
 * la del escudo, debajo del subidor, y eran dos cosas distintas en una
 * tarjeta de 520 px.
 */
export default async function ({ cargar, caso }) {
  const { fuente, sinComentarios } = await import('./fuentes.mjs')
  const conf = sinComentarios(await fuente('src/pages/app/Configuracion.tsx'))
  const iconos = sinComentarios(await fuente('src/components/Iconos.tsx'))
  const css = sinComentarios(await fuente('src/styles/global.css'))

  caso('las tres fuentes siguen ahí', true,
    conf.length > 10000 && iconos.length > 2000 && css.length > 50000)

  /* ===================== LA PIEZA COMÚN ===================== */
  caso('hay cuadradito de icono para las cabeceras', true, /\.settings-card__ic \{/.test(css))
  /* El mismo 15 % que las cifras y los avatares: una receta, no tres. */
  caso('y tiñe con la misma receta que las cifras', true,
    /\.settings-card__ic \{[\s\S]{0,300}color-mix\(in srgb, var\(--tinte, var\(--accent-text\)\) 15%, var\(--bg-sunken\)\)/.test(css))
  /*
   * CON TRES HIJOS, `space-between` deja el título flotando en medio. El
   * modificador lo pega al icono y manda a la derecha lo que hubiera.
   */
  caso('con icono, el título va pegado al icono', true,
    /\.settings-card__head--ic \{ justify-content: flex-start/.test(css))

  /* La pastilla, con sitio para su dibujo. */
  caso('las pastillas admiten icono', true, /\.chip svg \{ width: 15px; height: 15px; flex: none; \}/.test(css))
  /*
   * `inline-flex` y no `inline-block`: apoyado en la línea base del texto, el
   * icono quedaba un par de píxeles bajo. Y el icono no se encoge, o con la
   * pastilla apretada se convierte en una raya.
   */
  caso('y lo centran en vez de apoyarlo en la línea base', true,
    /\.chip \{[\s\S]{0,700}display: inline-flex; align-items: center; gap: 0\.4rem;/.test(css))

  /* ===================== AJUSTES ===================== */
  caso('las cuatro tarjetas llevan su icono', 4,
    (conf.match(/<span className="settings-card__ic" aria-hidden="true">/g) ?? []).length)
  /* El icono no se lee en voz alta: lo que dice la tarjeta lo dice su título. */
  caso('y ninguno se anuncia al lector de pantalla', 4,
    (conf.match(/settings-card__ic" aria-hidden="true"/g) ?? []).length)
  caso('los colores salen a su propia tarjeta', true, /<h2 className="settings-card__title">Colores de la hermandad<\/h2>/.test(conf))
  caso('y los dos siguen estando', true,
    /id="colorPrimario"/.test(conf) && /id="colorSecundario"/.test(conf))
  caso('la pantalla va a dos columnas', true,
    /\.settings-layout \{\n  display: grid; grid-template-columns: repeat\(auto-fit, minmax\(21rem, 1fr\)\)/.test(css))
  /* Los datos fiscales son seis campos: partidos en dos columnas de 21rem
     salen de nueve centímetros, así que esa se queda a lo ancho. */
  caso('la de datos fiscales se queda a lo ancho', true,
    /className="settings-card settings-card--ancha"/.test(conf))
  caso('y hay regla para eso', true, /\.settings-card--ancha \{ grid-column: 1 \/ -1; \}/.test(css))

  /* Los iconos nuevos viven en Iconos.tsx, no dibujados en la pantalla. */
  caso('los tres iconos nuevos son compartidos', true,
    /export function IconoEscudo/.test(iconos) && /export function IconoPaleta/.test(iconos)
    && /export function IconoDocumento/.test(iconos))
  caso('y la pantalla los importa', true,
    /import \{ IconoEscudo, IconoPaleta, IconoDocumento, IconoPapeleta \}/.test(conf))
}

/**
 * LA CABECERA DE PANTALLA, CON SU ICONO.
 *
 * ============================================================================
 * POR QUÉ ES PIEZA COMÚN Y NO ADORNO DE UNA PANTALLA
 * ============================================================================
 *
 * Cinco de los trece dibujos —Archivo, Comunicados, Tesorería, Inventario y
 * el área del hermano— traen lo mismo arriba a la izquierda: un cuadradito
 * grande y teñido con el dibujo de la pantalla, y a su derecha el antetítulo,
 * el título y la frase de qué es esto. Cinco de trece es un patrón, no un
 * capricho de una.
 *
 * Y para qué sirve, que no es decorar: con la navegación abajo y media
 * aplicación dentro de «Más», se llega a pantallas sin saber bien a cuál. La
 * miga de pan lo dice con palabras y esto lo dice con un dibujo, que es lo
 * que se ve antes de leer.
 *
 * ============================================================================
 * EL MISMO DIBUJO EN LOS TRES SITIOS
 * ============================================================================
 *
 * El icono de una pantalla sale en la barra de abajo, en la paleta y ahora en
 * su cabecera. Si cada sitio dibuja el suyo, el día que se cambie uno los
 * otros se quedan con el viejo. Por eso TODOS salen de `Iconos.tsx` y lo que
 * se vigila abajo es que ninguna pantalla se lo dibuje a mano.
 */
export default async function ({ cargar, caso }) {
  const { fuente, sinComentarios } = await import('./fuentes.mjs')
  const css = sinComentarios(await fuente('src/styles/global.css'))

  caso('hay cuadradito para la cabecera', true, /\.dash-head__ic \{/.test(css))
  /* Mismo tinte que las cifras, los avatares y las cabeceras de tarjeta: una
     receta, no cuatro. */
  caso('tiñe, no pinta', true,
    /\.dash-head__ic \{[\s\S]{0,320}color-mix\(in srgb, var\(--tinte, var\(--accent-text\)\) 13%, var\(--bg-sunken\)\)/.test(css))
  caso('el envoltorio coloca icono y texto en renglón', true,
    /\.dash-head__titulo \{ display: flex; align-items: center; gap: 1rem;/.test(css))
  /* Redondo donde el dibujo lo pide: Inventario. */
  caso('se puede pedir redondo', true, /\.dash-head__ic--redondo \{ border-radius: 50%; \}/.test(css))
  /*
   * EN MÓVIL ENCOGE. Sesenta píxeles de dibujo al lado de un título de dos
   * renglones dejan el título en una columna de siete letras.
   */
  caso('en móvil encoge', true, /\.dash-head__ic \{ width: 44px; height: 44px;/.test(css))

  /*
   * ===================== LAS TRECE PANTALLAS =====================
   * Una por una: lo que se quiere saber es que no se ha quedado NINGUNA
   * sin cabecera, no que «alguna» la tenga.
   */
  const PANTALLAS = [
    ['Hermanos', 'src/pages/app/Hermanos.tsx'],
    ['Papeletas', 'src/pages/app/Papeletas.tsx'],
    ['Cuotas', 'src/pages/app/Cuotas.tsx'],
    ['Tesorería', 'src/pages/app/Tesoreria.tsx'],
    ['Cortejo', 'src/pages/app/Cortejo.tsx'],
    ['Comunicados', 'src/pages/app/Comunicados.tsx'],
    ['Informes', 'src/pages/app/Informes.tsx'],
    ['Personal', 'src/pages/app/Personal.tsx'],
    ['Eventos', 'src/pages/app/Eventos.tsx'],
    ['Inventario', 'src/pages/app/Inventario.tsx'],
    ['Archivo', 'src/pages/app/Archivo.tsx'],
    ['Tienda', 'src/pages/app/Tienda.tsx'],
  ]
  for (const [nombre, ruta] of PANTALLAS) {
    const txt = sinComentarios(await fuente(ruta))
    caso(`${nombre} lleva su icono de cabecera`, true, /className="dash-head__ic[^"]*" aria-hidden="true"><Icono\w+ \/>/.test(txt))
    /* El dibujo no se lee en voz alta: el título está escrito justo al lado. */
    caso(`${nombre}, y no se lee en voz alta`, true, /dash-head__ic[^>]*aria-hidden="true"/.test(txt))
  }
}

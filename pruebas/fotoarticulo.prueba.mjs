/**
 * LA FOTO DEL ARTÍCULO EN EL MOSTRADOR.
 *
 * ============================================================================
 * EL CAMPO YA ESTABA. LO QUE FALTABA ERA ENSEÑARLO
 * ============================================================================
 *
 * `Producto.fotoUrl` existía, se guarda en la base (`foto_url`), se edita en
 * la pestaña «Artículos» con `CampoImagen` y la tienda de la web pública ya
 * lo pintaba. El único sitio donde no salía era justo donde más falta hace:
 * el mostrador.
 *
 * Y quien está en el mostrador no vende por código: vende señalando lo que el
 * hermano acaba de coger de la mesa. Una medalla y un llavero se distinguen
 * por la foto de un vistazo; por «ART-003» y «ART-007», no.
 *
 * ============================================================================
 * SIN FOTO NO QUEDA UN HUECO GRIS
 * ============================================================================
 *
 * Va la inicial del artículo sobre el tono que le toca por su nombre, el
 * mismo truco que los avatares del censo. Una hermandad que no haya subido
 * ninguna foto —que son todas el primer día— sigue viendo ocho tarjetas
 * distintas entre sí en vez de ocho rectángulos iguales.
 */
export default async function ({ cargar, caso }) {
  const { fuente, sinComentarios } = await import('./fuentes.mjs')
  const caja = sinComentarios(await fuente('src/pages/app/tienda/PanelVender.tsx'))
  const db = sinComentarios(await fuente('src/lib/db/tienda.ts'))
  const css = sinComentarios(await fuente('src/styles/global.css'))

  caso('las tres fuentes siguen ahí', true, caja.length > 5000 && db.length > 1000 && css.length > 50000)

  /* El campo, de punta a punta: si alguien lo quita de la base, esto salta. */
  caso('el campo se guarda', true, /foto_url: p\.fotoUrl \?\? null/.test(db))
  caso('y se lee', true, /fotoUrl: \(r\.foto_url as string \| null\) \?\? undefined/.test(db))

  caso('el mostrador enseña la foto', true, /<img src=\{p\.fotoUrl\} alt="" loading="lazy" \/>/.test(caja))
  caso('y la cesta su miniatura', true, /caja__foto caja__foto--mini/.test(caja))
  /*
   * SIN FOTO, LA INICIAL CON SU TONO. Lo importante es que NO sea un hueco
   * gris: el primer día una hermandad no tiene ninguna foto subida.
   */
  caso('sin foto sale la inicial', true, /\(p\.nombre\.trim\(\)\[0\] \?\? '·'\)\.toUpperCase\(\)/.test(caja))
  caso('con el tono del artículo', true, /tonoDe\(p\.nombre\)\.fondo/.test(caja))
  caso('y el tono sale de la misma función que los avatares', true,
    /import \{ tonoDe \} from '\.\.\/\.\.\/\.\.\/lib\/hermanoFicha'/.test(caja))
  /* La foto es decoración: el nombre y el código están escritos al lado. */
  caso('la foto no se anuncia al lector de pantalla', 2,
    (caja.match(/caja__foto[\s\S]{0,320}?aria-hidden="true"/g) ?? []).length)

  /*
   * `aspect-ratio` y `object-fit: cover` y no un alto fijo: las fotos vienen
   * de un móvil y de un escáner, verticales y horizontales mezcladas. Con
   * alto fijo la fila quedaba a ocho alturas distintas.
   */
  caso('todas las tarjetas miden igual, recortando', true,
    /\.caja__foto \{[\s\S]{0,200}aspect-ratio: 4 \/ 3/.test(css))
  caso('y la foto se recorta en vez de deformarse', true,
    /\.caja__foto img \{[^}]*object-fit: cover/.test(css))

  /*
   * --- Y UNA REGLA, NO DOS ---
   *
   * Al añadir la miniatura se escribió una SEGUNDA regla `.caja__linea-cabeza`
   * más abajo en la hoja. Pisaba la primera entera y se llevaba por delante
   * el `space-between` que empuja el importe a la derecha. Lo cazó la foto de
   * pantalla, no la lectura.
   */
  caso('la cabecera de la línea se declara una sola vez', 1,
    (css.match(/\n\.caja__linea-cabeza \{/g) ?? []).length)
  caso('y conserva el empuje del importe a la derecha', true,
    /\.caja__linea-cabeza \{ display: flex; justify-content: space-between; align-items: center;/.test(css))
}

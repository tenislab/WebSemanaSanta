/**
 * `.assign-box`: UN GRUPO DE CAMPOS, NO UNA LOSA.
 *
 * ============================================================================
 * QUÉ ERA Y POR QUÉ SE CAMBIÓ
 * ============================================================================
 *
 * Una tarjeta rellena de `--bg-sunken` con borde y redondeo, usada en 47
 * ficheros. En la ficha de un hermano salían SIETE seguidas —corregir la
 * ficha, contacto, foto, etiquetas, cobro, administración— con las secciones
 * de al lado ya sin marco desde la ronda de interfaz. La mezcla es lo que
 * canta.
 *
 * ============================================================================
 * POR QUÉ NO ERA UN `background: none` Y YA
 * ============================================================================
 *
 * Son GRUPOS DE FORMULARIO, y tienen dos cosas delicadas:
 *
 *   1. Sin ningún marco se pierde el agrupado: deja de verse dónde empieza y
 *      acaba cada bloque de campos. Por eso queda un filete arriba.
 *   2. Los campos de dentro iban rellenos de `--bg-raised` para destacar
 *      sobre el fondo hundido de la caja. Quitado ese fondo, un campo blanco
 *      dentro de un cajón blanco DESAPARECE.
 *
 * Así que se midió antes de tocar nada, con `scripts/caza/ver-cajas-de-
 * formulario.mjs`: ocho pantallas, los dos temas, y de cada caja el fondo que
 * tiene detrás y el de su campo. Ninguna se apoya en el fondo de la página;
 * todas van dentro de algo elevado. Por eso los campos pueden usar el fondo
 * de control de la casa.
 *
 * ============================================================================
 * Y LO QUE ENCONTRÓ LA MEDIDA SIN BUSCARLO
 * ============================================================================
 *
 * La regla de los campos nombraba `input[type='text']`, `select` y
 * `textarea`. Un `input[type='email']` o un `type='tel'` NO entraban, así que
 * se quedaban con el fondo de la regla base —marfil— mientras el campo de
 * texto de al lado salía blanco: DOS COLORES DE CAMPO EN EL MISMO
 * FORMULARIO. Medido en la ficha del hermano, uno debajo del otro.
 */
export default async function ({ cargar, caso }) {
  const { fuente } = await import('./fuentes.mjs')
  const css = await fuente('src/styles/global.css')

  function bloqueDe(selector) {
    const i = css.indexOf(selector)
    if (i < 0) return null
    const abre = css.indexOf('{', i)
    let nivel = 0
    for (let j = abre; j < css.length; j += 1) {
      if (css[j] === '{') nivel += 1
      else if (css[j] === '}') { nivel -= 1; if (nivel === 0) return css.slice(abre + 1, j) }
    }
    return null
  }

  const caja = bloqueDe('.assign-box {')
  caso('la regla de la caja sigue ahí (si no, esto no vigila nada)', true, !!caja && caja.length > 60)

  /* --- YA NO ES UNA LOSA --- */
  caso('la caja no lleva relleno', true, /background: none/.test(caja ?? ''))
  caso('ni borde alrededor', true, /border: 0/.test(caja ?? ''))
  caso('ni redondeo', true, /border-radius: 0/.test(caja ?? ''))
  /*
   * PERO SIGUE AGRUPANDO. Este es el que importa: sin el filete, dos grupos
   * seguidos se leen como un formulario largo y no se sabe qué guarda cada
   * botón «Guardar».
   */
  caso('pero se sigue viendo dónde empieza cada grupo', true,
    /border-top: 1px solid var\(--line\)/.test(caja ?? ''))
  /*
   * Una caja dentro de otra no repite el filete: serían dos rayas pegadas, y
   * la de dentro no separa nada que la de fuera no separase ya.
   */
  caso('una caja dentro de otra no repite el filete', true,
    /\.assign-box \.assign-box \{ border-top: 0; padding-top: 0; \}/.test(css))

  /*
   * --- UN SOLO COLOR DE CAMPO ---
   *
   * La regla de los campos ya no pone fondo: todos usan el de la regla base.
   * Si alguien se lo devuelve, vuelven los dos colores en el mismo formulario
   * —porque la lista de tipos no los cubre todos— y además el campo se
   * perdería dentro de un cajón del mismo color.
   */
  const campos = bloqueDe(".assign-box__row select,")
  caso('la regla de los campos sigue ahí', true, !!campos && campos.length > 40)
  caso('los campos no llevan fondo propio', false, /background:/.test(campos ?? ''))
  caso('pero sí su tamaño de grupo', true, /padding: 0\.6rem 0\.7rem/.test(campos ?? ''))

  /*
   * --- Y UN CAMPO SE VE SIEMPRE, AUNQUE LOS FONDOS SE PAREZCAN ---
   *
   * El fondo de control (`--bg`) y el de una superficie elevada
   * (`--bg-raised`) son parecidos a propósito —marfil sobre blanco—. Lo que
   * garantiza que el campo se vea no es el relleno: es su BORDE, que viene de
   * la regla base. Si alguien se lo quita a la regla base, los campos
   * desaparecen en toda la aplicación, no solo aquí.
   */
  const base = bloqueDe('select,\ntextarea {')
  caso('la regla base de los controles sigue ahí', true, !!base && base.length > 60)
  caso('y todo control lleva su borde', true, /border: 1px solid var\(--line-strong\)/.test(base ?? ''))
  caso('con el fondo de control de la casa', true, /background: var\(--bg\)/.test(base ?? ''))

  /*
   * --- LOS TRES FONDOS SON TRES, EN LOS DOS TEMAS ---
   *
   * `--bg` (el control), `--bg-raised` (lo elevado) y `--bg-sunken` (lo
   * hundido). El día que dos de ellos coincidan, un campo queda del mismo
   * color que lo que tiene detrás en alguna pantalla, y eso no da error: da
   * un formulario en el que no se ve dónde se escribe.
   */
  const claro = bloqueDe(':root {')
  const oscuro = bloqueDe(":root[data-theme='dark']")
  const valor = (token, bloque) => {
    const m = [...(bloque ?? '').matchAll(new RegExp(`${token}:\\s*([^;]+);`, 'g'))].pop()
    if (!m) return null
    const bruto = m[1].trim()
    const dentro = bruto.match(/^var\((--[\w-]+)\)$/)
    return dentro ? valor(dentro[1], claro) : bruto
  }
  for (const [tema, bloque] of [['claro', claro], ['oscuro', oscuro]]) {
    const tres = ['--bg', '--bg-raised', '--bg-sunken'].map((t) => valor(t, bloque))
    caso(`los tres fondos del tema ${tema} se leen`, true, tres.every((v) => !!v))
    caso(`y son tres distintos en el tema ${tema}`, 3, new Set(tres).size)
  }
}

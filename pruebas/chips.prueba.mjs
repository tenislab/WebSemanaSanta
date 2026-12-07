/**
 * LOS FILTROS DICEN CUÁL ESTÁ PUESTO, Y NO SOLO CON EL COLOR.
 *
 * De los treinta y nueve botones que se pintan con `chip--active`, treinta y
 * cuatro no llevaban `aria-pressed` ni `aria-current`: el único sitio donde
 * constaba qué filtro estaba aplicado era el tono del fondo. Quien use un
 * lector de pantalla no se enteraba, y quien no distinga bien los colores
 * tampoco.
 *
 * Cinco sí lo llevaban, así que el patrón bueno también estaba escrito en casa.
 *
 * `aria-pressed` y no `aria-current`: un chip es un botón de dos estados
 * —puesto o no puesto—, mientras que `aria-current` es para «el sitio en el que
 * estás» de una navegación. El paginador sí usa `aria-current`, que ahí es lo
 * correcto.
 */
export default async function ({ caso }) {
  const { readFile, readdir } = await import('node:fs/promises')

  const ficheros = []
  const pilas = ['src']
  while (pilas.length) {
    const d = pilas.pop()
    for (const e of await readdir(d, { withFileTypes: true })) {
      const ruta = `${d}/${e.name}`
      if (e.isDirectory()) pilas.push(ruta)
      else if (/\.tsx$/.test(e.name)) ficheros.push(ruta)
    }
  }

  const mudos = []
  let total = 0
  for (const ruta of ficheros.sort()) {
    const txt = await readFile(ruta, 'utf8')
    let i = 0
    while (true) {
      const j = txt.indexOf('<button', i)
      if (j < 0) break
      // El elemento hasta su `>`, contando llaves: un `className={`…`}` lleva
      // dentro llaves y un `>` puede caer en medio de una expresión.
      let fin = txt.indexOf('>', j)
      while (fin > 0 && (txt.slice(j, fin).split('{').length !== txt.slice(j, fin).split('}').length)) {
        fin = txt.indexOf('>', fin + 1)
      }
      if (fin < 0) break
      const el = txt.slice(j, fin + 1)
      i = fin + 1
      if (!el.includes('chip--active')) continue
      total += 1
      /*
       * TRES FORMAS CORRECTAS, NO UNA.
       *
       * `aria-pressed` es lo que lleva un filtro: un botón que se queda
       * hundido. `aria-current` es lo que lleva el sitio donde estás. Y en
       * una FILA DE PESTAÑAS —`role="tab"`— lo correcto es `aria-selected`:
       * `aria-pressed` ahí está mal, porque una pestaña no es un interruptor
       * que se queda pulsado, es una de varias y solo una está elegida.
       *
       * Esto se amplió al partir la ficha del hermano en pestañas: reutilizan
       * `.chip` —una fila de pastillas que cambia lo que se mira se pinta
       * igual en toda la aplicación— y la regla las daba por mudas estando
       * bien marcadas. Lo que NO se afloja es el fondo: una pastilla que solo
       * se distingue por el color sigue saltando.
       */
      if (/aria-pressed|aria-current/.test(el)) continue
      if (/role="tab"/.test(el) && /aria-selected/.test(el)) continue
      mudos.push(`${ruta}:${txt.slice(0, j).split('\n').length}`)
    }
  }

  // Que se hayan encontrado: con cero chips, la lista vacía de abajo saldría
  // verde sin haber mirado nada.
  caso('se encuentran los chips de filtro', true, total >= 35)
  caso('ninguno dice su estado solo con el color', [], mudos)
}

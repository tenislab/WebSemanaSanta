/**
 * LAS PASTILLAS DE FILTRO, CON SU DIBUJO.
 *
 * ============================================================================
 * QUÉ SE ARREGLA
 * ============================================================================
 *
 * Una fila de pastillas iguales hay que leerla entera. En Tesorería eran
 * cinco; en Papeletas son siete, y cuatro de las siete empiezan por lo mismo
 * —«Renovadas», «No renovadas», «Nuevas», «Por renovar»—, así que había que
 * leerlas palabra a palabra para no pulsar la de al lado. En Cortejo, los dos
 * avisos de la pantalla —«Con incidencia» y «Excede aforo»— se confundían al
 * mirar de refilón.
 *
 * El dibujo ACOMPAÑA, no sustituye: el texto se queda entero. Quien no
 * distinga un reloj de un círculo sigue leyendo la palabra.
 *
 * ============================================================================
 * LAS DOS REGLAS QUE VIGILA ESTE FICHERO
 * ============================================================================
 *
 * 1. EL MISMO DIBUJO SIGNIFICA LO MISMO EN TODA LA APLICACIÓN. Es lo que
 *    sostiene que sirvan de algo: si la balanza es «por conciliar» en
 *    Tesorería y además «excede aforo» en Cortejo, deja de ser un atajo y
 *    pasa a ser ruido. Por eso se dibujaron tres iconos nuevos en vez de
 *    estirar los que había.
 *
 * 2. UNA FILA NO SE QUEDA COJA. Los filtros de Comunicados, Archivo e
 *    Inventario no son estados sino CATEGORÍAS, y esas categorías las edita
 *    cada hermandad. Una pastilla con un valor que no conocemos tiene que
 *    llevar dibujo igual —la etiqueta genérica—, o la hermandad que renombre
 *    «Orfebrería» a «Plata» se encuentra cinco dibujos y un hueco, que se lee
 *    como un fallo y no como «esta categoría es tuya».
 *
 * Y «Todos» va SIN dibujo, en las nueve pantallas: es la de partida, es corta
 * y no compite con ninguna. Eso también se vigila, porque es la clase de
 * detalle que se pierde al copiar una pantalla en otra.
 */
export default async function ({ caso }) {
  const { fuente, sinComentarios } = await import('./fuentes.mjs')
  const iconos = await fuente('src/components/Iconos.tsx')

  /* ===================== LOS ICONOS NUEVOS EXISTEN ===================== */
  const NUEVOS = [
    'IconoNoAplica', 'IconoDevuelto', 'IconoDesborde',
    'IconoEtiqueta', 'IconoSobre', 'IconoMovil', 'IconoChat', 'IconoCampanilla',
    'IconoCompartir', 'IconoLibro', 'IconoFirma', 'IconoPeriodico', 'IconoCarpeta',
    'IconoCaliz', 'IconoTextil', 'IconoCirio', 'IconoTunica', 'IconoMueble',
  ]
  for (const n of NUEVOS) {
    caso(`existe ${n}`, true, new RegExp(`export function ${n}\\(\\)`).test(iconos))
  }
  /* Todos con la misma receta: el mismo trazo, el mismo grosor y el mismo
     `aria-hidden`, que es lo que hace que una fila de seis se vea como una
     familia y no como seis iconos de seis sitios. */
  const sinComun = NUEVOS.filter((n) => {
    const cuerpo = (iconos.match(new RegExp(`export function ${n}\\(\\)[\\s\\S]*?</svg>`)) ?? [''])[0]
    return !/<svg \{\.\.\.COMUN\}>/.test(cuerpo)
  })
  caso('y todos usan la receta común', '', sinComun.join(', '))

  /* ===================== CADA PANTALLA, LA SUYA ===================== */
  const P = async (r) => sinComentarios(await fuente(r))
  const pap = await P('src/pages/app/Papeletas.tsx')
  const cuo = await P('src/pages/app/Cuotas.tsx')
  const cor = await P('src/pages/app/Cortejo.tsx')
  const inv = await P('src/pages/app/Inventario.tsx')
  const arc = await P('src/pages/app/Archivo.tsx')
  const com = await P('src/pages/app/Comunicados.tsx')
  const tie = await P('src/pages/app/Tienda.tsx')
  const cam = await P('src/pages/app/Campanas.tsx')
  const tes = await P('src/pages/app/Tesoreria.tsx')

  caso('Papeletas: «Por renovar» lleva el reloj', true, /'Por renovar' \? <IconoReloj \/>/.test(pap))
  caso('Papeletas: «Renovadas», el visto', true, /'Renovadas' \? <IconoHecho \/>/.test(pap))
  caso('Papeletas: «No renovadas», el círculo tachado', true, /'No renovadas' \? <IconoNoAplica \/>/.test(pap))
  caso('Cuotas: «En mora» lleva el aviso', true, /'En mora' \? <IconoAviso \/>/.test(cuo))
  caso('Cuotas: «Devuelta», la flecha que da la vuelta', true, /'Devuelta' \? <IconoDevuelto \/>/.test(cuo))
  caso('Cuotas: y la otra fila, la de la situación, también', true, /'noAplica' \? <IconoNoAplica \/>/.test(cuo))
  caso('Cortejo: «Excede aforo» tiene dibujo PROPIO', true, /'Excede aforo' \? <IconoDesborde \/>/.test(cor))
  caso('Inventario: cada categoría, la suya', true, /case 'Orfebrería': return <IconoCaliz \/>/.test(inv))
  caso('Archivo: y los tipos de papel', true, /case 'Regla': return <IconoLibro \/>/.test(arc))
  caso('Comunicados: y los canales', true, /case 'WhatsApp': return <IconoChat \/>/.test(com))
  caso('Tienda: las pestañas llevan el suyo', true, /icono: <IconoMonedas \/>/.test(tie))
  caso('Campañas: también sus dos pestañas', true, /<IconoMonedas \/>\n\s*Campañas/.test(cam))

  /* ===================== LA FILA NO SE QUEDA COJA ===================== */
  for (const [nombre, txt, fn] of [
    ['Inventario', inv, 'iconoDeCategoria'],
    ['Archivo', arc, 'iconoDeCategoria'],
    ['Comunicados', com, 'iconoDeCanal'],
  ]) {
    caso(`${nombre}: una categoría que no conocemos lleva la etiqueta genérica`, true,
      new RegExp(`function ${fn}\\(c: string\\) \\{[\\s\\S]*?default: return <IconoEtiqueta \\/>`).test(txt))
  }

  /* ===================== «TODOS» VA SIN DIBUJO ===================== */
  /*
   * Es la de partida y es corta: un dibujo ahí no ahorra nada y rompe la
   * cabecera de la fila. Se comprueba de una manera que sobrevive a que
   * cambien los demás: que en ningún sitio se escriba el caso 'Todos' con un
   * icono detrás.
   */
  const conIconoEnTodos = []
  for (const [nombre, txt] of [['Papeletas', pap], ['Cuotas', cuo], ['Cortejo', cor],
    ['Inventario', inv], ['Archivo', arc], ['Comunicados', com], ['Tesorería', tes]]) {
    if (/'Tod[oa]s' \? <Icono/.test(txt)) conIconoEnTodos.push(nombre)
    if (/case 'Todos': return <Icono/.test(txt)) conIconoEnTodos.push(nombre)
  }
  caso('«Todos» no lleva dibujo en ninguna', '', conIconoEnTodos.join(', '))
  /* Y en las tres de categorías se salta explícitamente, que es la forma en
     que esas filas dicen «esta no». */
  for (const [nombre, txt, fn] of [['Inventario', inv, 'iconoDeCategoria'],
    ['Archivo', arc, 'iconoDeCategoria'], ['Comunicados', com, 'iconoDeCanal']]) {
    caso(`${nombre}: y se salta a propósito`, true,
      new RegExp(`\\{f === 'Todos' \\? null : ${fn}\\(f\\)\\}`).test(txt))
  }

  /* ===================== NADIE REPITE DIBUJO ===================== */
  /*
   * La regla de arriba, comprobada de verdad: dos significados distintos no
   * pueden compartir dibujo. Se mira dentro de una misma fila de filtros,
   * que es donde se ve el choque.
   */
  for (const [nombre, txt] of [['Papeletas', pap], ['Cortejo', cor], ['Tesorería', tes]]) {
    const usados = [...txt.matchAll(/\? <(Icono\w+) \/>/g)].map((m) => m[1])
    const repes = usados.filter((x, i) => usados.indexOf(x) !== i)
    caso(`${nombre}: ningún dibujo sale dos veces en la misma fila`, '', [...new Set(repes)].join(', '))
  }
}

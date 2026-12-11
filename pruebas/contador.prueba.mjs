/**
 * QUE EL NUMERITO DEL MENÚ CUENTE LO QUE ENSEÑA LA PANTALLA.
 *
 * ============================================================================
 * EL PROBLEMA QUE ESTO VIGILA
 * ============================================================================
 *
 * Hay DOS sitios que saben qué cosas esperan respuesta:
 *
 *   · `avisosPendientes()` en `src/lib/notificaciones.ts`, que hace la lista de
 *     la pantalla.
 *   · `avisos_que_esperan()` en `supabase/contador-de-avisos.sql`, que hace el
 *     número del menú.
 *
 * Dos implementaciones de la misma idea, y eso siempre acaba igual: alguien
 * añade un tipo de aviso nuevo, lo pone en la pantalla, y el numerito no lo
 * cuenta. El resultado es peor que no tener numerito, porque el numerito dice
 * «0» y la gente se fía: deja de entrar a mirar y la cosa se queda esperando.
 *
 * No se puede evitar teniendo una sola implementación —el número TIENE que
 * salir de la base, o habría que cargar cinco tablas en todas las pantallas—
 * así que se evita mecánicamente: cada tipo de aviso está contado en el SQL o
 * está en la lista de excepciones, con su motivo escrito. No hay tercera
 * opción, y añadir un tipo obliga a elegir.
 */
export default async function ({ cargar, caso }) {
  const { readFile } = await import('node:fs/promises')
  const m = await cargar('src/lib/notificaciones.ts')
  const sql = await readFile('supabase/contador-de-avisos.sql', 'utf8')

  /*
   * LOS TIPOS QUE EXISTEN, sacados del código y no escritos aquí a mano: una
   * lista a mano se queda vieja el día que se añade un tipo, o sea el día en
   * que esta prueba tendría que saltar.
   */
  const src = await readFile('src/lib/notificaciones.ts', 'utf8')
  const nombres = (src.match(/const NOMBRES: Record<TipoAviso, string> = \{([\s\S]*?)\n  \}/) ?? ['', ''])[1]
  const tipos = [...nombres.matchAll(/^\s{4}(\w+):/gm)].map((x) => x[1])
  caso('se leen los tipos de aviso del código', true, tipos.length >= 7)

  /*
   * DE QUÉ TABLA SALE CADA UNO. Ya no se escribe aquí: sale de
   * `TIPOS_QUE_CUENTA_LA_BASE`, que vive junto al código. Estaba copiado en
   * esta prueba, y una lista copiada es media lista: la de aquí se quedó sin
   * los comunicados programados y la prueba siguió en verde mientras el
   * numerito contaba algo que la pantalla no sabía enseñar.
   */
  const DE_DONDE = m.TIPOS_QUE_CUENTA_LA_BASE

  const sinDecidir = tipos.filter((t) => {
    if (m.NO_CUENTAN_EN_EL_MENU[t]) return false          // decidido: fuera, con motivo
    const tabla = DE_DONDE[t]
    if (!tabla) return true                               // tipo nuevo que nadie ha situado
    return !new RegExp(`from ${tabla}\\b`).test(sql)      // decidido: dentro, y contado
  })
  caso('cada tipo de aviso está contado en el menú o excluido a propósito', [], sinDecidir)
  if (sinDecidir.length > 0) {
    console.log('    → añádelo a `avisos_que_esperan()` o a NO_CUENTAN_EN_EL_MENU con su motivo')
  }

  /*
   * ============================================================================
   * Y AHORA AL REVÉS, QUE ES LA DIRECCIÓN QUE DOLIÓ
   * ============================================================================
   *
   * Todo lo de arriba comprueba que cada tipo QUE LA APLICACIÓN CONOCE esté
   * contado o excluido. No comprobaba nada en el otro sentido, y por ahí se
   * coló el fallo: la base contaba SIETE cosas y `TipoAviso` solo tenía SEIS
   * de ellas. Los comunicados programados sumaban en el numerito y no existían
   * como aviso, así que la barra decía «2» y la pantalla «No hay nada
   * esperando».
   *
   * Llegó reportado tal cual: «ha dejado de funcionar, dice que hay dos pero
   * no se ve nada». Y un contador que dice que hay algo y una pantalla que
   * dice que no es PEOR que no tener contador: a la tercera se deja de mirar
   * el número, y con él se dejan de mirar las altas y las bajas.
   *
   * Así que: cada cuenta del SQL tiene que tener su tipo en la aplicación.
   */
  const cuerpo = (sql.match(/create or replace function avisos_que_esperan[\s\S]*?\n\$\$;/) ?? [''])[0]
  const tablasQueCuenta = [...new Set([...cuerpo.matchAll(/from (\w+)/g)].map((x) => x[1]))]
  caso('se leen las cuentas del SQL', true, tablasQueCuenta.length >= 7)
  const sinTipo = tablasQueCuenta.filter((t) => !Object.values(DE_DONDE).includes(t))
  caso('la base no cuenta nada que la pantalla no sepa enseñar', [], sinTipo)
  if (sinTipo.length > 0) {
    console.log('    → el numerito sumaría algo que al entrar no se ve. Dale su `TipoAviso`.')
  }
  /* Y al revés dentro de la propia lista: un tipo apuntado como «lo cuenta la
     base» cuya tabla no sale en el SQL es una mentira al contrario. */
  const prometidosQueNoEstan = Object.entries(DE_DONDE)
    .filter(([, tabla]) => !new RegExp(`from ${tabla}\\b`).test(cuerpo))
    .map(([t]) => t)
  caso('y todo lo que la lista promete está contado de verdad', [], prometidosQueNoEstan)
  /* Ninguno puede estar en las dos listas: o cuenta o no cuenta. */
  caso('ningún tipo está en las dos listas a la vez', [],
    Object.keys(DE_DONDE).filter((t) => m.NO_CUENTAN_EN_EL_MENU[t]))
  /* Y ninguno puede faltar de las dos. */
  caso('ni falta de las dos', [],
    tipos.filter((t) => !DE_DONDE[t] && !m.NO_CUENTAN_EN_EL_MENU[t]))

  /*
   * LOS COMUNICADOS PROGRAMADOS, con nombre y apellidos: es el que faltaba, y
   * una prueba que solo comprueba la mecánica se queda en verde el día que
   * alguien borra el tipo «para simplificar».
   */
  caso('los comunicados programados son un aviso de la pantalla', true,
    !!DE_DONDE.comunicadoProgramado)
  caso('y se arman con la MISMA regla que el SQL', true,
    typeof m.comunicadoVencido === 'function'
    && m.comunicadoVencido({ estado: 'Programado', fechaProgramada: '2020-01-01' }, '2026-01-01') === true
    && m.comunicadoVencido({ estado: 'Programado', fechaProgramada: '2030-01-01' }, '2026-01-01') === false
    && m.comunicadoVencido({ estado: 'Enviado', fechaProgramada: '2020-01-01' }, '2026-01-01') === false
    && m.comunicadoVencido({ estado: 'Programado', fechaProgramada: null }, '2026-01-01') === false)
  /* El día exacto SÍ cuenta: el SQL usa `<=`. Un comunicado programado para
     hoy que no apareciera hasta mañana es un comunicado que sale tarde. */
  caso('y el día justo cuenta, como en el SQL', true,
    m.comunicadoVencido({ estado: 'Programado', fechaProgramada: '2026-01-01' }, '2026-01-01'))

  /*
   * Y LAS EXCEPCIONES LLEVAN MOTIVO. Una lista de excepciones sin motivos es
   * una forma educada de apagar la prueba: al siguiente que le estorbe, mete
   * otro tipo y ya está.
   */
  caso('y las excepciones dicen por qué', [],
    Object.entries(m.NO_CUENTAN_EN_EL_MENU)
      .filter(([, motivo]) => !motivo || motivo.length < 20)
      .map(([t]) => t))

  /*
   * «Hermanos sin cuota» es la única excepción de hoy, y es la correcta: no es
   * algo que HAYA LLEGADO, es un estado de la hermandad. No hay nadie
   * esperando, no se resuelve contestando, y estaría en el contador todo el año
   * hasta emitir las cuotas. Un numerito que no baja nunca se deja de mirar, y
   * con él se dejan de mirar los que sí importaban.
   */
  caso('los hermanos sin cuota no cuentan en el menú', true,
    !!m.NO_CUENTAN_EN_EL_MENU.sinCuota)

  // --- TODAS LAS CUENTAS VAN ACOTADAS A LA HERMANDAD ---
  /*
   * `avisos_que_esperan()` es `security definer`, o sea que SE SALTA RLS. Si
   * una de las cuentas se dejara el `hermandad_id`, el numerito sumaría lo de
   * todas las hermandades del proyecto. No daría error: daría un número más
   * grande, que es la clase de fallo que nadie mira dos veces.
   */
  /*
   * Se trocea por «select count(*) from», no con una expresión que intente
   * casar el paréntesis de cierre: el primer `)` que aparece después es el de
   * `hermandad_actual()`, así que una expresión perezosa corta el trozo justo
   * antes de lo que hay que comprobar y da que TODAS están mal. Me pasó.
   */
  const trozos = sql.split('select count(*) from').slice(1)
  /*
   * SIETE. Eran seis; la séptima son los comunicados programados a los que ya
   * les tocaba salir, y es distinta de las otras: no hay nadie esperando
   * respuesta. Cuenta porque un comunicado programado NO sale hasta que alguien
   * abre Comunicados —para saber a quién va hace falta el censo, que solo está
   * cargado allí— así que el numerito es lo que hace que alguien entre.
   *
   * El número está escrito a mano a propósito: cambiarlo obliga a venir aquí y
   * a decidir si la cuenta nueva de verdad tiene que estar en el menú, en vez
   * de que se cuele una que no baja nunca.
   */
  caso('cuenta siete cosas', 7, trozos.length)
  caso('y las siete van acotadas a la hermandad', [],
    trozos.filter((t) => !/hermandad_id = hermandad_actual\(\)/.test(t))
      .map((t) => t.trim().split(/\s/)[0]))

  /*
   * Y LA SÉPTIMA BAJA SOLA EN CUANTO SALE. Es la condición de todo contador:
   * el que no baja se deja de mirar, y con él se dejan de mirar los que sí
   * importaban. Al mandarse, el comunicado pasa a «Enviado» y deja de contar.
   */
  caso('el comunicado programado deja de contar al salir', true,
    /from comunicados[\s\S]{0,200}?estado = 'Programado'/.test(sql))
  // Y solo cuentan los VENCIDOS: uno programado para dentro de un mes no es
  // nada pendiente, es un plan.
  caso('y solo cuentan los que ya tocaban', true,
    /fecha_programada <= to_char\(current_date/.test(sql))

  /*
   * LA BAJA MIRA LAS DOS COLUMNAS. `baja_solicitada` es «lo ha pedido» y
   * `estado = 'Baja'` es «se ha tramitado»: sin la segunda, el número no
   * bajaría nunca al tramitarla y el menú se quedaría con un aviso fijo.
   */
  caso('la baja deja de contar al tramitarla', true,
    /baja_solicitada and estado <> 'Baja'/.test(sql))

  // --- Y NO LANZA NUNCA ---
  /*
   * Una base atrasada no tiene esta función, y la llamada da 404. Si eso
   * lanzara, un adorno del menú dejaría a la hermandad sin poder entrar.
   */
  caso('sin base de datos el contador es cero', 0, await m.contarAvisosQueEsperan())

  /*
   * --- Y EL NUMERITO ESTÁ EN LA NAVEGACIÓN, no solo contado ---
   *
   * Vivía en `AppShell.tsx`, en la barra lateral. Al irse la navegación abajo
   * se mudó a `BarraInferior.tsx`, así que es ahí donde hay que mirar. Lo que
   * se vigila es lo mismo de siempre: que se pinte, que sea solo el de
   * Notificaciones, que con cero no salga nada y que se diga en palabras.
   */
  const shell = await readFile('src/components/AppShell.tsx', 'utf8')
  const barra = await readFile('src/components/BarraInferior.tsx', 'utf8')
  caso('la navegación lo pinta', true, /barra__cuantos/.test(barra))
  caso('solo en Notificaciones', true, /s\.to === '\/app\/notificaciones' && avisos > 0/.test(barra))
  // Con cero no se pinta nada: un «0» permanente es ruido, no información.
  caso('y con cero no sale nada', true, /avisos > 0 &&/.test(barra))
  /*
   * Y QUE SE VEA CON EL GRUPO PLEGADO. Notificaciones está dentro de «Más»:
   * sin esto, lo que espera respuesta no se ve hasta que a alguien se le
   * ocurre abrir el grupo, que es justo el agujero que este contador vino a
   * tapar. Por eso la pestaña que lo contenga lleva su propio punto.
   */
  caso('y la pestaña del grupo avisa con un punto', true, /barra__punto/.test(barra))
  /*
   * Se vuelve a preguntar al entrar y al salir de Notificaciones, que es donde
   * se resuelven: si no, el número se quedaría clavado después de atenderlos.
   */
  caso('se actualiza al pasar por Notificaciones', true,
    /\}, \[enNotificaciones\]\)/.test(shell))
  // Un «3» suelto no dice nada a quien navega con lector de pantalla.
  caso('y se dice en palabras para quien no lo ve', true, /cosas esperan/.test(barra))

  const css = await readFile('src/styles/global.css', 'utf8')
  caso('y tiene estilo', true, /\.barra__cuantos \{/.test(css) && /\.barra__punto \{/.test(css))
}
